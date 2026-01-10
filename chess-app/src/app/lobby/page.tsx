'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import RequestTable from '@/components/RequestTable';

interface GameRequest {
  _id: string;
  playerId: string;
  playerName: string;
  status: string;
  createdAt: string;
}

export default function LobbyPage() {
  const { user, token, logout, isLoading: authLoading } = useAuth();
  const router = useRouter();
  
  const [requests, setRequests] = useState<GameRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasActiveRequest, setHasActiveRequest] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const [error, setError] = useState('');

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/signin');
    }
  }, [user, authLoading, router]);

  // Fetch requests and setup SSE
  const fetchRequests = useCallback(async () => {
    if (!token) return;

    try {
      const res = await fetch('/api/game/requests', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      
      if (res.ok) {
        setRequests(data.requests);
        // Check if user has an active request
        const myRequest = data.requests.find(
          (r: GameRequest) => r.playerId === user?.id && r.status === 'pending'
        );
        setHasActiveRequest(!!myRequest);
      }
    } catch (err) {
      console.error('Failed to fetch requests:', err);
    } finally {
      setIsLoading(false);
    }
  }, [token, user?.id]);

  useEffect(() => {
    fetchRequests();
    
    // Set up SSE for real-time updates
    if (!token) return;

    const eventSource = new EventSource(`/api/game/requests/stream?token=${token}`);
    
    eventSource.addEventListener('requests', (e) => {
      const data = JSON.parse(e.data);
      setRequests(data.requests);
      const myRequest = data.requests.find(
        (r: GameRequest) => r.playerId === user?.id && r.status === 'pending'
      );
      setHasActiveRequest(!!myRequest);
    });

    eventSource.addEventListener('gameStarted', (e) => {
      const data = JSON.parse(e.data);
      router.push(`/game/${data.gameId}`);
    });

    eventSource.onerror = () => {
      // Reconnect after error
      eventSource.close();
      setTimeout(fetchRequests, 5000);
    };

    return () => {
      eventSource.close();
    };
  }, [token, user?.id, router, fetchRequests]);

  const handleRequestGame = async () => {
    if (!token) return;
    
    setIsRequesting(true);
    setError('');

    try {
      const res = await fetch('/api/game/requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to create request');
        return;
      }

      setHasActiveRequest(true);
      fetchRequests();
    } catch {
      setError('Something went wrong');
    } finally {
      setIsRequesting(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!token) return;

    try {
      const res = await fetch('/api/game/requests', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        setHasActiveRequest(false);
        fetchRequests();
      }
    } catch (err) {
      console.error('Failed to cancel request:', err);
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    if (!token) return;

    try {
      const res = await fetch(`/api/game/requests/${requestId}/accept`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (res.ok) {
        router.push(`/game/${data.gameId}`);
      } else {
        setError(data.error || 'Failed to accept request');
      }
    } catch {
      setError('Something went wrong');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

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
        
        <div className="flex items-center gap-2 sm:gap-4">
          <span className="text-slate-400 text-sm hidden sm:inline">
            Playing as <span className="text-white font-medium">{user?.username}</span>
          </span>
          <button
            onClick={logout}
            className="px-3 sm:px-4 py-2 text-slate-400 hover:text-white transition-colors text-sm sm:text-base"
          >
            Logout
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="text-3xl sm:text-4xl font-bold mb-3 sm:mb-4">Game Lobby</h1>
          <p className="text-slate-400 text-base sm:text-lg">
            Request a game or accept a challenge from another player
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300 text-center max-w-md mx-auto">
            {error}
          </div>
        )}

        {/* Request Game Button */}
        <div className="flex justify-center mb-8 sm:mb-12">
          {hasActiveRequest ? (
            <div className="text-center w-full max-w-sm">
              <div className="glass rounded-xl p-4 sm:p-6 mb-4">
                <div className="flex items-center justify-center gap-3 text-base sm:text-lg">
                  <div className="animate-spin w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full" />
                  <span className="text-slate-300">Waiting for an opponent...</span>
                </div>
              </div>
              <button
                onClick={handleCancelRequest}
                className="px-6 py-2 text-slate-400 hover:text-red-400 transition-colors text-sm sm:text-base"
              >
                Cancel Request
              </button>
            </div>
          ) : (
            <button
              onClick={handleRequestGame}
              disabled={isRequesting}
              className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-base sm:text-lg font-semibold rounded-xl hover:from-blue-700 hover:to-cyan-700 transition-all shadow-lg hover:shadow-cyan-500/25 btn-glow disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
            >
              {isRequesting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Requesting...
                </>
              ) : (
                <>
                  <span className="text-2xl">♟</span>
                  Request to Play
                </>
              )}
            </button>
          )}
        </div>

        {/* Game Requests Table */}
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold mb-4 sm:mb-6 flex flex-wrap items-center gap-2 sm:gap-3">
            <span>Open Challenges</span>
            <span className="text-sm font-normal text-slate-500">
              ({requests.length} {requests.length === 1 ? 'player' : 'players'} waiting)
            </span>
          </h2>
          
          <RequestTable 
            requests={requests} 
            onAccept={handleAcceptRequest}
            isLoading={isLoading}
          />
        </div>

        {/* Instructions */}
        <div className="mt-8 sm:mt-12 glass rounded-xl p-4 sm:p-6">
          <h3 className="font-semibold text-base sm:text-lg mb-3">How to Play</h3>
          <ol className="text-slate-400 space-y-2 list-decimal list-inside text-sm sm:text-base">
            <li>Click &quot;Request to Play&quot; to broadcast that you want to play</li>
            <li>Your request will appear in the table for other players to see</li>
            <li>Wait for someone to accept your challenge, or...</li>
            <li>Accept another player&apos;s request to start a game immediately</li>
          </ol>
        </div>
      </main>
    </div>
  );
}
