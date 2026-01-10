'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  createInitialBoard, 
  getLegalMoves, 
  makeMove, 
  isInCheck, 
  isStalemate,
  isKingCaptured,
  PIECE_SYMBOLS,
  type Board, 
  type Position, 
  type PieceColor 
} from '@/lib/chess-logic';

export default function LocalGamePage() {
  const [board, setBoard] = useState<Board>(createInitialBoard());
  const [currentTurn, setCurrentTurn] = useState<PieceColor>('white');
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [legalMoves, setLegalMoves] = useState<Position[]>([]);
  const [gameStatus, setGameStatus] = useState<'active' | 'checkmate' | 'stalemate' | 'king_captured'>('active');
  const [winner, setWinner] = useState<PieceColor | null>(null);
  const [moveHistory, setMoveHistory] = useState<Array<{ from: Position; to: Position; piece: string }>>([]);

  const inCheck = gameStatus === 'active' ? isInCheck(board, currentTurn) : false;

  const handleSquareClick = (row: number, col: number) => {
    if (gameStatus !== 'active') return;

    const clickedPiece = board[row][col];

    // If we have a selected piece
    if (selectedSquare) {
      // Check if clicking on a legal move destination
      const isLegalMove = legalMoves.some(m => m.row === row && m.col === col);
      
      if (isLegalMove) {
        // Make the move
        const piece = board[selectedSquare.row][selectedSquare.col];
        const newBoard = makeMove(board, selectedSquare, { row, col });
        setBoard(newBoard);
        
        // Record move
        if (piece) {
          setMoveHistory(prev => [...prev, {
            from: selectedSquare,
            to: { row, col },
            piece: PIECE_SYMBOLS[piece.color][piece.type]
          }]);
        }

        // Switch turn
        const nextTurn: PieceColor = currentTurn === 'white' ? 'black' : 'white';
        setCurrentTurn(nextTurn);

        // Check game status - in relaxed mode, check if king was captured
        if (isKingCaptured(newBoard, nextTurn)) {
          setGameStatus('king_captured');
          setWinner(currentTurn);
        } else if (isStalemate(newBoard, nextTurn)) {
          // If stalemate while in check = checkmate, otherwise draw
          if (isInCheck(newBoard, nextTurn)) {
            setGameStatus('checkmate');
            setWinner(currentTurn);
          } else {
            setGameStatus('stalemate');
          }
        }

        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }

      // If clicking on another piece of current turn, select it instead
      if (clickedPiece && clickedPiece.color === currentTurn) {
        setSelectedSquare({ row, col });
        setLegalMoves(getLegalMoves(board, { row, col }));
        return;
      }

      // Otherwise deselect
      setSelectedSquare(null);
      setLegalMoves([]);
      return;
    }

    // No piece selected - select if it's current turn's piece
    if (clickedPiece && clickedPiece.color === currentTurn) {
      setSelectedSquare({ row, col });
      setLegalMoves(getLegalMoves(board, { row, col }));
    }
  };

  const handleNewGame = () => {
    setBoard(createInitialBoard());
    setCurrentTurn('white');
    setSelectedSquare(null);
    setLegalMoves([]);
    setGameStatus('active');
    setWinner(null);
    setMoveHistory([]);
  };

  const isSelected = (row: number, col: number) => 
    selectedSquare?.row === row && selectedSquare?.col === col;

  const isLegalMoveSquare = (row: number, col: number) =>
    legalMoves.some(m => m.row === row && m.col === col);

  const isKingInCheck = (row: number, col: number) => {
    const piece = board[row][col];
    return inCheck && piece?.type === 'king' && piece.color === currentTurn;
  };

  return (
    <div className="min-h-screen">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-green-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between p-4 sm:p-6 max-w-7xl mx-auto">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-2xl sm:text-3xl">♔</span>
          <span className="text-lg sm:text-xl font-bold gradient-text">Chess Arena</span>
        </Link>
        
        <div className="flex items-center gap-2 sm:gap-4">
          <span className="px-2 sm:px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs sm:text-sm font-medium">
            Local Game
          </span>
          <Link
            href="/"
            className="px-3 sm:px-4 py-2 text-slate-400 hover:text-white transition-colors text-sm sm:text-base"
          >
            ← Home
          </Link>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-8">
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">Local Multiplayer</h1>
          <p className="text-slate-400 text-sm sm:text-base">Play with a friend on the same device - no login required!</p>
        </div>

        <div className="flex flex-col lg:grid lg:grid-cols-[1fr_300px] gap-4 sm:gap-8">
          {/* Chess Board */}
          <div className="flex flex-col items-center">
            {/* Current turn indicator */}
            <div className={`mb-3 sm:mb-4 px-4 sm:px-6 py-2 sm:py-3 rounded-xl font-medium text-base sm:text-lg ${
              currentTurn === 'white' 
                ? 'bg-white/10 text-white border border-white/20' 
                : 'bg-slate-800 text-slate-200 border border-slate-700'
            }`}>
              {gameStatus === 'active' ? (
                <>
                  <span className="mr-2">{currentTurn === 'white' ? '♔' : '♚'}</span>
                  {currentTurn === 'white' ? "White's" : "Black's"} Turn
                  {inCheck && <span className="ml-2 text-red-400">- CHECK!</span>}
                </>
              ) : gameStatus === 'king_captured' ? (
                <span className="text-red-400">
                  💀 King Captured! {winner === 'white' ? 'White' : 'Black'} Wins!
                </span>
              ) : gameStatus === 'checkmate' ? (
                <span className="text-yellow-400">
                  🏆 Checkmate! {winner === 'white' ? 'White' : 'Black'} Wins!
                </span>
              ) : (
                <span className="text-slate-400">🤝 Stalemate - Draw!</span>
              )}
            </div>

            {/* Board */}
            <div className="chess-board-responsive grid grid-cols-[auto_repeat(8,1fr)] gap-0">
              {/* Empty corner */}
              <div className="chess-label" />
              
              {/* Column labels */}
              {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((col) => (
                <div key={col} className="chess-col-label flex items-center justify-center text-slate-400 font-medium">
                  {col}
                </div>
              ))}

              {board.map((row, rowIndex) => (
                <React.Fragment key={rowIndex}>
                  {/* Row label */}
                  <div className="chess-label flex items-center justify-center text-slate-400 font-medium">
                    {8 - rowIndex}
                  </div>

                  {row.map((piece, colIndex) => {
                    const isLight = (rowIndex + colIndex) % 2 === 0;
                    const selected = isSelected(rowIndex, colIndex);
                    const isLegalTarget = isLegalMoveSquare(rowIndex, colIndex);
                    const kingCheck = isKingInCheck(rowIndex, colIndex);

                    return (
                      <div
                        key={`${rowIndex}-${colIndex}`}
                        onClick={() => handleSquareClick(rowIndex, colIndex)}
                        className={`
                          chess-square flex items-center justify-center relative
                          transition-all duration-150 cursor-pointer
                          ${isLight ? 'bg-[#b3d9ff]' : 'bg-[#0077b6]'}
                          ${selected ? 'ring-4 ring-yellow-400 ring-inset z-10' : ''}
                          ${kingCheck ? 'bg-red-500' : ''}
                          hover:brightness-110 active:brightness-90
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
                            className={`select-none drop-shadow-md ${piece.color === 'white' ? 'text-white' : 'text-black'}`}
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

            {/* New Game Button */}
            <button
              onClick={handleNewGame}
              className="mt-4 sm:mt-6 px-5 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-medium rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg hover:shadow-green-500/25 text-sm sm:text-base"
            >
              🔄 New Game
            </button>
          </div>

          {/* Sidebar */}
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-4 sm:gap-6">
            {/* How to Play */}
            <div className="glass rounded-xl p-4 sm:p-6">
              <h3 className="font-semibold text-base sm:text-lg mb-3 sm:mb-4 flex items-center gap-2">
                <span>📖</span> How to Play
              </h3>
              <ul className="text-slate-400 text-xs sm:text-sm space-y-1 sm:space-y-2">
                <li>• White moves first</li>
                <li>• Click a piece to select it</li>
                <li>• Click a highlighted square to move</li>
                <li>• Take turns with your friend</li>
                <li>• Checkmate to win!</li>
              </ul>
            </div>

            {/* Move History */}
            <div className="glass rounded-xl p-4 sm:p-6">
              <h3 className="font-semibold text-base sm:text-lg mb-3 sm:mb-4">Move History</h3>
              
              {moveHistory.length > 0 ? (
                <div className="max-h-32 sm:max-h-64 overflow-y-auto space-y-1 sm:space-y-2">
                  {moveHistory.map((move, i) => (
                    <div key={i} className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="text-slate-500">#{i + 1}</span>
                      <span className="text-base sm:text-lg">{move.piece}</span>
                      <span className="font-mono text-slate-300">
                        {String.fromCharCode(97 + move.from.col)}{8 - move.from.row} →{' '}
                        {String.fromCharCode(97 + move.to.col)}{8 - move.to.row}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 text-xs sm:text-sm">No moves yet</p>
              )}
            </div>

            {/* Game Stats */}
            <div className="glass rounded-xl p-4 sm:p-6 col-span-2 lg:col-span-1">
              <h3 className="font-semibold text-base sm:text-lg mb-3 sm:mb-4">Game Stats</h3>
              <div className="flex flex-row lg:flex-col gap-4 sm:gap-3">
                <div className="flex items-center justify-between flex-1">
                  <span className="text-slate-400 text-sm">Total Moves</span>
                  <span className="font-medium">{moveHistory.length}</span>
                </div>
                <div className="flex items-center justify-between flex-1">
                  <span className="text-slate-400 text-sm">Status</span>
                  <span className={`font-medium capitalize text-sm ${
                    gameStatus === 'king_captured' ? 'text-red-400' :
                    gameStatus === 'checkmate' ? 'text-yellow-400' : 
                    gameStatus === 'stalemate' ? 'text-slate-400' : 'text-green-400'
                  }`}>
                    {gameStatus === 'king_captured' ? 'King Captured' : gameStatus}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
