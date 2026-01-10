import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import Game from '@/models/Game';
import { verifyToken, getTokenFromHeader } from '@/lib/auth';

// POST leave/resign from a game
export async function POST(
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
    const isWhite = game.whitePlayer.toString() === payload.userId;
    const isBlack = game.blackPlayer.toString() === payload.userId;

    if (!isWhite && !isBlack) {
      return NextResponse.json(
        { error: 'Not authorized to leave this game' },
        { status: 403 }
      );
    }

    // Can only leave active games
    if (game.status !== 'active') {
      return NextResponse.json(
        { error: 'Game is already finished' },
        { status: 400 }
      );
    }

    // The player who leaves loses (resigns)
    // Winner is the other player
    const winner = isWhite ? 'black' : 'white';

    game.status = 'resigned';
    game.winner = winner;
    game.updatedAt = new Date();
    await game.save();

    return NextResponse.json({
      message: 'You have resigned from the game',
      winner,
    });
  } catch (error) {
    console.error('Leave game error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
