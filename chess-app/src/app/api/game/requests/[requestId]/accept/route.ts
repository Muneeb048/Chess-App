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

    // Find the game request
    const gameRequest = await GameRequest.findById(requestId);
    if (!gameRequest) {
      return NextResponse.json(
        { error: 'Request not found' },
        { status: 404 }
      );
    }

    if (gameRequest.status !== 'pending') {
      return NextResponse.json(
        { error: 'Request is no longer available' },
        { status: 400 }
      );
    }

    // Cannot accept your own request
    if (gameRequest.playerId.toString() === payload.userId) {
      return NextResponse.json(
        { error: 'Cannot accept your own request' },
        { status: 400 }
      );
    }

    // Update request status
    gameRequest.status = 'accepted';
    await gameRequest.save();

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
