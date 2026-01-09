import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import Game from '@/models/Game';
import { verifyToken, getTokenFromHeader } from '@/lib/auth';

// GET game details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  try {
    await connectToDatabase();

    const { gameId } = await params;
    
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

    const game = await Game.findById(gameId);
    if (!game) {
      return NextResponse.json(
        { error: 'Game not found' },
        { status: 404 }
      );
    }

    // Check if user is a player in this game
    const isPlayer = 
      game.whitePlayer.toString() === payload.userId ||
      game.blackPlayer.toString() === payload.userId;

    if (!isPlayer) {
      return NextResponse.json(
        { error: 'Not authorized to view this game' },
        { status: 403 }
      );
    }

    const playerColor = game.whitePlayer.toString() === payload.userId ? 'white' : 'black';

    return NextResponse.json({
      game: {
        id: game._id.toString(),
        board: game.board,
        currentTurn: game.currentTurn,
        status: game.status,
        winner: game.winner,
        whitePlayerName: game.whitePlayerName,
        blackPlayerName: game.blackPlayerName,
        playerColor,
        moves: game.moves,
      },
    });
  } catch (error) {
    console.error('Get game error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
