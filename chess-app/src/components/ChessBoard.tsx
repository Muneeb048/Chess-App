'use client';

import React from 'react';
import { PIECE_SYMBOLS, getLegalMoves, type Board, type Position, type PieceColor } from '@/lib/chess-logic';

interface ChessBoardProps {
  board: Board;
  currentTurn: PieceColor;
  playerColor: PieceColor;
  onMove: (from: Position, to: Position) => void;
  disabled?: boolean;
  gameStatus?: string;
  inCheck?: boolean;
}

export default function ChessBoard({
  board,
  currentTurn,
  playerColor,
  onMove,
  disabled = false,
  gameStatus = 'active',
  inCheck = false,
}: ChessBoardProps) {
  const [selectedSquare, setSelectedSquare] = React.useState<Position | null>(null);
  const [legalMoves, setLegalMoves] = React.useState<Position[]>([]);

  const isPlayerTurn = currentTurn === playerColor && gameStatus === 'active';

  const handleSquareClick = (row: number, col: number) => {
    if (disabled || !isPlayerTurn) return;

    const clickedPiece = board[row][col];

    // If we have a selected piece
    if (selectedSquare) {
      // Check if clicking on a legal move destination
      const isLegalMove = legalMoves.some(m => m.row === row && m.col === col);
      
      if (isLegalMove) {
        onMove(selectedSquare, { row, col });
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }

      // If clicking on another of our pieces, select it instead
      if (clickedPiece && clickedPiece.color === playerColor) {
        setSelectedSquare({ row, col });
        setLegalMoves(getLegalMoves(board, { row, col }));
        return;
      }

      // Otherwise deselect
      setSelectedSquare(null);
      setLegalMoves([]);
      return;
    }

    // No piece selected - select if it's our piece
    if (clickedPiece && clickedPiece.color === playerColor) {
      setSelectedSquare({ row, col });
      setLegalMoves(getLegalMoves(board, { row, col }));
    }
  };

  const isSelected = (row: number, col: number) => 
    selectedSquare?.row === row && selectedSquare?.col === col;

  const isLegalMoveSquare = (row: number, col: number) =>
    legalMoves.some(m => m.row === row && m.col === col);

  const isKingInCheck = (row: number, col: number) => {
    const piece = board[row][col];
    return inCheck && piece?.type === 'king' && piece.color === currentTurn;
  };

  // For black player, flip the board
  const displayBoard = playerColor === 'black' 
    ? [...board].reverse().map(row => [...row].reverse())
    : board;

  const getRowLabel = (displayRow: number) => {
    const actualRow = playerColor === 'black' ? displayRow : 7 - displayRow;
    return actualRow + 1;
  };

  const getColLabel = (displayCol: number) => {
    const actualCol = playerColor === 'black' ? 7 - displayCol : displayCol;
    return String.fromCharCode(97 + actualCol);
  };

  const getActualPosition = (displayRow: number, displayCol: number): Position => {
    if (playerColor === 'black') {
      return { row: 7 - displayRow, col: 7 - displayCol };
    }
    return { row: displayRow, col: displayCol };
  };

  return (
    <div className="flex flex-col items-center w-full">
      <div className="chess-board-responsive grid grid-cols-[auto_repeat(8,1fr)] gap-0">
        {/* Empty corner */}
        <div className="chess-label" />
        
        {/* Column labels */}
        {Array.from({ length: 8 }, (_, col) => (
          <div key={`col-${col}`} className="chess-col-label flex items-center justify-center text-slate-400 font-medium">
            {getColLabel(col)}
          </div>
        ))}

        {displayBoard.map((row, displayRow) => (
          <React.Fragment key={displayRow}>
            {/* Row label */}
            <div className="chess-label flex items-center justify-center text-slate-400 font-medium">
              {getRowLabel(displayRow)}
            </div>

            {row.map((piece, displayCol) => {
              const { row: actualRow, col: actualCol } = getActualPosition(displayRow, displayCol);
              const isLight = (displayRow + displayCol) % 2 === 0;
              const selected = isSelected(actualRow, actualCol);
              const isLegalTarget = isLegalMoveSquare(actualRow, actualCol);
              const kingCheck = isKingInCheck(actualRow, actualCol);

              return (
                <div
                  key={`${displayRow}-${displayCol}`}
                  onClick={() => handleSquareClick(actualRow, actualCol)}
                  className={`
                    chess-square flex items-center justify-center relative
                    transition-all duration-150 cursor-pointer
                    ${isLight ? 'bg-[#b3d9ff]' : 'bg-[#0077b6]'}
                    ${selected ? 'ring-4 ring-yellow-400 ring-inset z-10' : ''}
                    ${kingCheck ? 'bg-red-500' : ''}
                    ${isPlayerTurn && !disabled ? 'hover:brightness-110 active:brightness-90' : 'cursor-default'}
                  `}
                >
                  {/* Legal move indicator */}
                  {isLegalTarget && !piece && (
                    <div className="absolute w-3 h-3 sm:w-4 sm:h-4 rounded-full bg-black/30" />
                  )}
                  {isLegalTarget && piece && (
                    <div className="absolute inset-0 ring-4 ring-red-500/50 ring-inset rounded-sm" />
                  )}
                  
                  {/* Piece */}
                  {piece && (
                    <span 
                      className={`
                        select-none drop-shadow-md
                        ${piece.color === 'white' ? 'text-white' : 'text-black'}
                      `}
                      style={{ 
                        textShadow: piece.color === 'white' 
                          ? '1px 1px 2px rgba(0,0,0,0.5)' 
                          : '1px 1px 2px rgba(255,255,255,0.3)'
                      }}
                    >
                      {PIECE_SYMBOLS[piece.color][piece.type]}
                    </span>
                  )}
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>

      {/* Game status */}
      <div className="mt-4 text-center">
        {gameStatus === 'active' && (
          <p className={`text-lg font-medium ${isPlayerTurn ? 'text-green-400' : 'text-slate-400'}`}>
            {isPlayerTurn ? "Your turn" : "Opponent's turn"}
            {inCheck && currentTurn === playerColor && " - CHECK!"}
          </p>
        )}
        {gameStatus === 'checkmate' && (
          <p className="text-xl font-bold text-yellow-400">Checkmate!</p>
        )}
        {gameStatus === 'stalemate' && (
          <p className="text-xl font-bold text-slate-400">Stalemate - Draw!</p>
        )}
      </div>
    </div>
  );
}
