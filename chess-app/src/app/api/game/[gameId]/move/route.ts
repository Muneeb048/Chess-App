import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import Game from '@/models/Game';
import { verifyToken, getTokenFromHeader } from '@/lib/auth';
import { isValidMove, makeMove, getGameStatus, type PieceColor } from '@/lib/chess-logic';

// POST make a move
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

    const { from, to } = await request.json();

    if (!from || !to || 
        typeof from.row !== 'number' || typeof from.col !== 'number' ||
        typeof to.row !== 'number' || typeof to.col !== 'number') {
      return NextResponse.json(
        { error: 'Invalid move format' },
        { status: 400 }
      );
    }

    const game = await Game.findById(gameId);
    if (!game) {
      return NextResponse.json(
        { error: 'Game not found' },
        { status: 404 }
      );
    }

    if (game.status !== 'active') {
      return NextResponse.json(
        { error: 'Game is already finished' },
        { status: 400 }
      );
    }

    // Check if it's the player's turn
    const playerColor: PieceColor = 
      game.whitePlayer.toString() === payload.userId ? 'white' : 'black';

    if (game.blackPlayer.toString() !== payload.userId && 
        game.whitePlayer.toString() !== payload.userId) {
      return NextResponse.json(
        { error: 'Not a player in this game' },
        { status: 403 }
      );
    }

    if (game.currentTurn !== playerColor) {
      return NextResponse.json(
        { error: 'Not your turn' },
        { status: 400 }
      );
    }

    // Validate the move
    if (!isValidMove(game.board, from, to, game.currentTurn)) {
      return NextResponse.json(
        { error: 'Invalid move' },
        { status: 400 }
      );
    }

    // Make the move
    const piece = game.board[from.row][from.col];
    const captured = game.board[to.row][to.col];
    const newBoard = makeMove(game.board, from, to);
    const nextTurn: PieceColor = game.currentTurn === 'white' ? 'black' : 'white';

    // Check game status
    const status = getGameStatus(newBoard, nextTurn);

    // Update game
    game.board = newBoard;
    game.currentTurn = nextTurn;
    game.moves.push({
      from,
      to,
      piece,
      captured: captured || undefined,
      timestamp: new Date(),
    });

    if (status.status !== 'active') {
      game.status = status.status;
      game.winner = status.winner;
    }

    game.updatedAt = new Date();
    await game.save();

    return NextResponse.json({
      success: true,
      game: {
        id: game._id.toString(),
        board: game.board,
        currentTurn: game.currentTurn,
        status: game.status,
        winner: game.winner,
        inCheck: status.inCheck,
      },
    });
  } catch (error) {
    console.error('Move error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
