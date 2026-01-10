'use client';

import { useState, useEffect, useCallback, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import ChessBoard from '@/components/ChessBoard';
import { type Board, type PieceColor, type Position, isInCheck } from '@/lib/chess-logic';

interface GameState {
  id: string;
  board: Board;
  currentTurn: PieceColor;
  status: string;
  winner?: PieceColor;
  whitePlayerName: string;
  blackPlayerName: string;
  playerColor: PieceColor;
  moves: Array<{
    from: Position;
    to: Position;
    timestamp: string;
  }>;
}

export default function GamePage({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = use(params);
  const { user, token, isLoading: authLoading } = useAuth();
  const router = useRouter();
  
  const [game, setGame] = useState<GameState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isMoving, setIsMoving] = useState(false);
  const [isResigning, setIsResigning] = useState(false);
  const [showResignConfirm, setShowResignConfirm] = useState(false);

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/signin');
    }
  }, [user, authLoading, router]);

  // Fetch game state
  const fetchGame = useCallback(async () => {
    if (!token || !gameId) return;

    try {
      const res = await fetch(`/api/game/${gameId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to load game');
        return;
      }

      setGame(data.game);
    } catch (err) {
      console.error('Failed to fetch game:', err);
      setError('Failed to load game');
    } finally {
      setIsLoading(false);
    }
  }, [token, gameId]);

  useEffect(() => {
    fetchGame();

    // Poll for updates every 2 seconds
    const interval = setInterval(fetchGame, 2000);

    return () => clearInterval(interval);
  }, [fetchGame]);

  const handleMove = async (from: Position, to: Position) => {
    if (!token || !gameId || isMoving) return;

    setIsMoving(true);
    setError('');

    try {
      const res = await fetch(`/api/game/${gameId}/move`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ from, to }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Invalid move');
        return;
      }

      // Update game state
      setGame(prev => prev ? {
        ...prev,
        board: data.game.board,
        currentTurn: data.game.currentTurn,
        status: data.game.status,
        winner: data.game.winner,
      } : null);
    } catch {
      setError('Failed to make move');
    } finally {
      setIsMoving(false);
    }
  };

  const handleResign = async () => {
    if (!token || !gameId || isResigning) return;

    setIsResigning(true);
    setError('');

    try {
      const res = await fetch(`/api/game/${gameId}/leave`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to resign');
        return;
      }

      // Refresh game state
      await fetchGame();
    } catch {
      setError('Failed to resign');
    } finally {
      setIsResigning(false);
      setShowResignConfirm(false);
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-slate-400">Loading game...</p>
        </div>
      </div>
    );
  }

  if (error && !game) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center glass rounded-xl p-8 max-w-md">
          <p className="text-red-400 text-lg mb-4">{error}</p>
          <Link
            href="/lobby"
            className="text-blue-400 hover:text-blue-300"
          >
            ← Back to lobby
          </Link>
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-400">Game not found</p>
      </div>
    );
  }

  const inCheck = isInCheck(game.board, game.currentTurn);
  const isGameOver = game.status !== 'active';

  return (
    <div className="min-h-screen">
      {/* Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between p-4 sm:p-6 max-w-7xl mx-auto">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-2xl sm:text-3xl">♔</span>
          <span className="text-lg sm:text-xl font-bold gradient-text">Chess Arena</span>
        </Link>
        
        <Link
          href="/lobby"
          className="px-3 sm:px-4 py-2 text-slate-400 hover:text-white transition-colors text-sm sm:text-base"
        >
          ← Back to Lobby
        </Link>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-8">
        <div className="flex flex-col lg:grid lg:grid-cols-[1fr_300px] gap-4 sm:gap-8">
          {/* Chess Board */}
          <div className="flex flex-col items-center">
            {/* Opponent info */}
            <div className="glass rounded-xl px-4 sm:px-6 py-2 sm:py-3 mb-3 sm:mb-4 flex items-center gap-2 sm:gap-3 w-full max-w-md lg:max-w-none justify-center">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-slate-600 to-slate-800 flex items-center justify-center text-white font-bold text-sm sm:text-base">
                {game.playerColor === 'white' 
                  ? game.blackPlayerName.charAt(0).toUpperCase()
                  : game.whitePlayerName.charAt(0).toUpperCase()
                }
              </div>
              <div>
                <p className="font-medium text-white text-sm sm:text-base">
                  {game.playerColor === 'white' ? game.blackPlayerName : game.whitePlayerName}
                </p>
                <p className="text-xs sm:text-sm text-slate-400">
                  Playing as {game.playerColor === 'white' ? 'Black' : 'White'}
                </p>
              </div>
              {game.currentTurn !== game.playerColor && game.status === 'active' && (
                <div className="ml-2 sm:ml-4 flex items-center gap-1 sm:gap-2 text-green-400">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  <span className="text-xs sm:text-sm">Their turn</span>
                </div>
              )}
            </div>

            {/* Board */}
            <ChessBoard
              board={game.board}
              currentTurn={game.currentTurn}
              playerColor={game.playerColor}
              onMove={handleMove}
              disabled={isMoving || isGameOver}
              gameStatus={game.status}
              inCheck={inCheck}
            />

            {/* Your info */}
            <div className="glass rounded-xl px-4 sm:px-6 py-2 sm:py-3 mt-3 sm:mt-4 flex items-center gap-2 sm:gap-3 w-full max-w-md lg:max-w-none justify-center">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-white font-bold text-sm sm:text-base">
                {user?.username?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-medium text-white text-sm sm:text-base">{user?.username} (You)</p>
                <p className="text-xs sm:text-sm text-slate-400">
                  Playing as {game.playerColor === 'white' ? 'White' : 'Black'}
                </p>
              </div>
              {game.currentTurn === game.playerColor && game.status === 'active' && (
                <div className="ml-2 sm:ml-4 flex items-center gap-1 sm:gap-2 text-green-400">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  <span className="text-xs sm:text-sm">Your turn</span>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300 text-sm">
                {error}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-4 sm:gap-6">
            {/* Game Status */}
            <div className="glass rounded-xl p-4 sm:p-6">
              <h3 className="font-semibold text-base sm:text-lg mb-3 sm:mb-4">Game Status</h3>
              
              {isGameOver ? (
                <div className="text-center py-4">
                  {game.status === 'checkmate' && (
                    <>
                      <p className="text-3xl mb-2">👑</p>
                      <p className="text-xl font-bold text-yellow-400">Checkmate!</p>
                      <p className="text-slate-400 mt-2">
                        {game.winner === game.playerColor ? 'You won!' : 'You lost'}
                      </p>
                    </>
                  )}
                  {game.status === 'king_captured' && (
                    <>
                      <p className="text-3xl mb-2">💀</p>
                      <p className="text-xl font-bold text-red-400">King Captured!</p>
                      <p className="text-slate-400 mt-2">
                        {game.winner === game.playerColor ? 'You won!' : 'You lost'}
                      </p>
                    </>
                  )}
                  {game.status === 'resigned' && (
                    <>
                      <p className="text-3xl mb-2">🏳️</p>
                      <p className="text-xl font-bold text-orange-400">Resigned</p>
                      <p className="text-slate-400 mt-2">
                        {game.winner === game.playerColor ? 'Opponent resigned - You won!' : 'You resigned'}
                      </p>
                    </>
                  )}
                  {game.status === 'stalemate' && (
                    <>
                      <p className="text-3xl mb-2">🤝</p>
                      <p className="text-xl font-bold text-slate-300">Draw</p>
                      <p className="text-slate-400 mt-2">Stalemate</p>
                    </>
                  )}
                  <Link
                    href="/lobby"
                    className="mt-6 inline-block px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-medium rounded-lg hover:from-blue-700 hover:to-cyan-700 transition-all"
                  >
                    Play Again
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Turn</span>
                    <span className="font-medium capitalize">{game.currentTurn}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Moves</span>
                    <span className="font-medium">{game.moves?.length || 0}</span>
                  </div>
                  {inCheck && (
                    <div className="mt-4 p-3 bg-red-500/20 rounded-lg text-red-300 text-center">
                      ⚠️ Check!
                    </div>
                  )}
                  
                  {/* Resign Button */}
                  <div className="mt-4 pt-4 border-t border-slate-600/50">
                    {showResignConfirm ? (
                      <div className="space-y-2">
                        <p className="text-sm text-slate-400 text-center">Are you sure?</p>
                        <div className="flex gap-2">
                          <button
                            onClick={handleResign}
                            disabled={isResigning}
                            className="flex-1 px-3 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-all disabled:opacity-50"
                          >
                            {isResigning ? 'Resigning...' : 'Yes, Resign'}
                          </button>
                          <button
                            onClick={() => setShowResignConfirm(false)}
                            className="flex-1 px-3 py-2 bg-slate-600 text-white text-sm font-medium rounded-lg hover:bg-slate-500 transition-all"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowResignConfirm(true)}
                        className="w-full px-4 py-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all text-sm"
                      >
                        🏳️ Resign Game
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Move History */}
            <div className="glass rounded-xl p-4 sm:p-6">
              <h3 className="font-semibold text-base sm:text-lg mb-3 sm:mb-4">Move History</h3>
              
              {game.moves && game.moves.length > 0 ? (
                <div className="max-h-32 sm:max-h-64 overflow-y-auto space-y-2">
                  {game.moves.map((move, i) => (
                    <div key={i} className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="text-slate-500">#{i + 1}</span>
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
          </div>
        </div>
      </main>
    </div>
  );
}
