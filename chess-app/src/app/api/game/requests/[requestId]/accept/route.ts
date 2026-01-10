import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import GameRequest from '@/models/GameRequest';
import Game from '@/models/Game';
import { verifyToken, getTokenFromHeader } from '@/lib/auth';
import { createInitialBoard } from '@/lib/chess-logic';

// POST accept a game request and create a game
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ requestId: string }> }
) {
  try {
    await connectToDatabase();

    const { requestId } = await params;
    
    const authHeader = request.headers.get('authorization');
    const token = getTokenFromHeader(authHeader);

    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // Atomically find and update the request - only if still pending
    // This prevents race conditions where a request is cancelled between find and update
    const gameRequest = await GameRequest.findOneAndUpdate(
      { 
        _id: requestId, 
        status: 'pending'  // Only match if still pending
      },
      { status: 'accepted' },
      { new: true }
    );

    if (!gameRequest) {
      // Request either doesn't exist or is no longer pending
      return NextResponse.json(
        { error: 'Request is no longer available. It may have been cancelled or already accepted.' },
        { status: 400 }
      );
    }

    // Cannot accept your own request
    if (gameRequest.playerId.toString() === payload.userId) {
      // Revert the status change since this was an invalid accept
      await GameRequest.findByIdAndUpdate(requestId, { status: 'pending' });
      return NextResponse.json(
        { error: 'Cannot accept your own request' },
        { status: 400 }
      );
    }

    // Create the game - requestor plays white, acceptor plays black
    const game = await Game.create({
      whitePlayer: gameRequest.playerId,
      whitePlayerName: gameRequest.playerName,
      blackPlayer: payload.userId,
      blackPlayerName: payload.username,
      board: createInitialBoard(),
      currentTurn: 'white',
      status: 'active',
    });

    return NextResponse.json({
      message: 'Game started',
      gameId: game._id.toString(),
    });
  } catch (error) {
    console.error('Accept request error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
