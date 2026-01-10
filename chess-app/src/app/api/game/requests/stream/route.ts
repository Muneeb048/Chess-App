import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { connectToDatabase } from '@/lib/mongodb';
import GameRequest from '@/models/GameRequest';
import Game from '@/models/Game';
import { verifyToken, getTokenFromHeader } from '@/lib/auth';
import { getRedisSubscriber } from '@/lib/redis';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  // Try to get token from Authorization header first, then from query params
  // EventSource API doesn't support custom headers, so we need query param fallback
  const authHeader = request.headers.get('authorization');
  let token = getTokenFromHeader(authHeader);
  
  // Fallback to query parameter (used by EventSource)
  if (!token) {
    const { searchParams } = new URL(request.url);
    token = searchParams.get('token');
  }

  if (!token) {
    return new Response('Unauthorized', { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return new Response('Invalid token', { status: 401 });
  }

  await connectToDatabase();

  // Convert userId to ObjectId for proper MongoDB comparison
  const userObjectId = new mongoose.Types.ObjectId(payload.userId);

  const encoder = new TextEncoder();
  let isConnected = true;

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: string, data: object) => {
        if (!isConnected) return;
        try {
          const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
          controller.enqueue(encoder.encode(message));
        } catch {
          // Controller may be closed
          isConnected = false;
        }
      };

      // Helper to fetch and send current requests
      const sendCurrentRequests = async () => {
        if (!isConnected) return;
        try {
          const requests = await GameRequest.find({ status: 'pending' })
            .sort({ createdAt: -1 })
            .limit(50);
          sendEvent('requests', { requests });
        } catch (error) {
          console.error('Error fetching requests:', error);
        }
      };

      // Track games we've already notified about to prevent duplicate redirects
      const notifiedGames = new Set<string>();

      // Helper to check for active games - only notify once per game
      const checkForActiveGame = async () => {
        if (!isConnected) return;
        try {
          // Only find games created in the last 30 seconds to avoid redirecting to old games
          const thirtySecondsAgo = new Date(Date.now() - 30 * 1000);
          
          const activeGame = await Game.findOne({
            $or: [
              { whitePlayer: userObjectId, status: 'active' },
              { blackPlayer: userObjectId, status: 'active' },
            ],
            createdAt: { $gte: thirtySecondsAgo }
          }).sort({ createdAt: -1 });

          if (activeGame) {
            const gameId = activeGame._id.toString();
            // Only notify if we haven't notified about this game before
            if (!notifiedGames.has(gameId)) {
              notifiedGames.add(gameId);
              sendEvent('gameStarted', { gameId });
            }
          }
        } catch (error) {
          console.error('Error checking for active game:', error);
        }
      };

      // Send initial connection message
      sendEvent('connected', { message: 'Connected to lobby stream' });

      // Send initial data immediately
      await sendCurrentRequests();
      await checkForActiveGame();

      // Subscribe to Redis for instant updates
      let subscriber: ReturnType<typeof getRedisSubscriber> | null = null;
      try {
        subscriber = getRedisSubscriber();
        await subscriber.subscribe('lobby:updates');
        
        subscriber.on('message', async (channel, message) => {
          if (channel === 'lobby:updates' && isConnected) {
            try {
              const data = JSON.parse(message);
              
              // Handle game_started event - check if this user is involved
              if (data.type === 'game_started') {
                if (data.whitePlayerId === payload.userId || data.blackPlayerId === payload.userId) {
                  sendEvent('gameStarted', { gameId: data.gameId });
                }
              }
              
              // Always refresh requests list on any lobby update
              await sendCurrentRequests();
            } catch {
              // If parsing fails, just refresh requests
              await sendCurrentRequests();
            }
          }
        });
      } catch (redisError) {
        console.error('Redis subscription error:', redisError);
        // Continue without Redis - polling will still work
      }

      // Poll for updates every 1 second (reduced from 3 seconds)
      const interval = setInterval(async () => {
        if (!isConnected) {
          clearInterval(interval);
          return;
        }

        await sendCurrentRequests();
        await checkForActiveGame();
      }, 1000);

      // Keep connection alive with heartbeat
      const heartbeat = setInterval(() => {
        if (!isConnected) {
          clearInterval(heartbeat);
          return;
        }
        sendEvent('heartbeat', { timestamp: Date.now() });
      }, 30000);

      // Cleanup on close
      request.signal.addEventListener('abort', () => {
        isConnected = false;
        clearInterval(interval);
        clearInterval(heartbeat);
        
        // Unsubscribe from Redis
        if (subscriber) {
          try {
            subscriber.unsubscribe('lobby:updates');
          } catch {
            // Ignore unsubscribe errors
          }
        }
        
        try {
          controller.close();
        } catch {
          // Controller may already be closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no', // Disable buffering for nginx
    },
  });
}
