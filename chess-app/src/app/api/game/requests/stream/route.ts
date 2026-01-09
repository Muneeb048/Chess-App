import { NextRequest } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import GameRequest from '@/models/GameRequest';
import Game from '@/models/Game';
import { verifyToken, getTokenFromHeader } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const token = getTokenFromHeader(authHeader);

  if (!token) {
    return new Response('Unauthorized', { status: 401 });
  }

  const payload = verifyToken(token);
  if (!payload) {
    return new Response('Invalid token', { status: 401 });
  }

  await connectToDatabase();

  const encoder = new TextEncoder();
  let isConnected = true;

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: string, data: object) => {
        if (!isConnected) return;
        const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
        controller.enqueue(encoder.encode(message));
      };

      // Send initial connection message
      sendEvent('connected', { message: 'Connected to lobby stream' });

      // Poll for updates every 3 seconds
      const interval = setInterval(async () => {
        if (!isConnected) {
          clearInterval(interval);
          return;
        }

        try {
          // Get pending requests
          const requests = await GameRequest.find({ status: 'pending' })
            .sort({ createdAt: -1 })
            .limit(50);

          sendEvent('requests', { requests });

          // Check if user has an active game or accepted request
          const activeGame = await Game.findOne({
            $or: [
              { whitePlayer: payload.userId, status: 'active' },
              { blackPlayer: payload.userId, status: 'active' },
            ],
          }).sort({ createdAt: -1 });

          if (activeGame) {
            sendEvent('gameStarted', { gameId: activeGame._id.toString() });
          }
        } catch (error) {
          console.error('SSE error:', error);
        }
      }, 3000);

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
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
