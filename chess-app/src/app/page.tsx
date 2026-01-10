'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';

export default function Home() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  const handlePlayClick = () => {
    if (user) {
      router.push('/lobby');
    } else {
      router.push('/auth/signin');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <main className="min-h-screen relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-cyan-500/5 rounded-full blur-3xl" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 flex items-center justify-between p-4 sm:p-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <span className="text-3xl sm:text-4xl">♔</span>
          <span className="text-xl sm:text-2xl font-bold gradient-text">Chess Arena</span>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-4">
          {user ? (
            <>
              <span className="text-slate-400 text-sm sm:text-base hidden sm:inline">Welcome, <span className="text-white font-medium">{user.username}</span></span>
              <Link 
                href="/lobby"
                className="px-4 sm:px-6 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white font-medium rounded-lg hover:from-blue-700 hover:to-cyan-700 transition-all text-sm sm:text-base"
              >
                Lobby
              </Link>
            </>
          ) : (
            <Link 
              href="/auth/signin"
              className="px-4 sm:px-6 py-2 glass rounded-lg text-white font-medium hover:bg-white/10 transition-all text-sm sm:text-base"
            >
              Sign In
            </Link>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-20 pb-16 sm:pb-32">
        <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
          {/* Left Content */}
          <div className="space-y-6 sm:space-y-8 text-center lg:text-left">
            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-bold leading-tight">
              <span className="gradient-text">Checkmate</span>
              <br />
              Your Friends
              <br />
              <span className="text-slate-400">Online</span>
            </h1>
            
            <p className="text-lg sm:text-xl text-slate-400 max-w-lg mx-auto lg:mx-0">
              Experience the thrill of chess in real-time. Challenge players, 
              prove your strategy, and become the ultimate champion.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 justify-center lg:justify-start">
              <button
                onClick={handlePlayClick}
                className="group px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-base sm:text-lg font-semibold rounded-xl hover:from-blue-700 hover:to-cyan-700 transition-all shadow-lg hover:shadow-cyan-500/25 btn-glow flex items-center justify-center gap-2"
              >
                <span>Play Online</span>
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>

              <Link
                href="/local"
                className="group px-6 sm:px-8 py-3 sm:py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white text-base sm:text-lg font-semibold rounded-xl hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg hover:shadow-green-500/25 flex items-center justify-center gap-2"
              >
                <span>👥 Local Play</span>
              </Link>
              
              {!user && (
                <Link
                  href="/auth/signup"
                  className="px-6 sm:px-8 py-3 sm:py-4 glass text-white text-base sm:text-lg font-semibold rounded-xl hover:bg-white/10 transition-all text-center"
                >
                  Create Account
                </Link>
              )}
            </div>

            {/* Stats */}
            <div className="flex flex-wrap justify-center lg:justify-start gap-6 sm:gap-12 pt-6 sm:pt-8">
              <div className="text-center lg:text-left">
                <p className="text-2xl sm:text-3xl font-bold text-white">Real-time</p>
                <p className="text-slate-500 text-sm sm:text-base">Live Gameplay</p>
              </div>
              <div className="text-center lg:text-left">
                <p className="text-2xl sm:text-3xl font-bold text-white">Instant</p>
                <p className="text-slate-500 text-sm sm:text-base">Matchmaking</p>
              </div>
              <div className="text-center lg:text-left">
                <p className="text-2xl sm:text-3xl font-bold text-white">Free</p>
                <p className="text-slate-500 text-sm sm:text-base">To Play</p>
              </div>
            </div>
          </div>

          {/* Right Content - Chess Board Preview */}
          <div className="relative order-first lg:order-last">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 rounded-3xl blur-xl" />
            <div className="relative glass rounded-2xl sm:rounded-3xl p-4 sm:p-8 animate-pulse-glow mx-auto max-w-sm sm:max-w-md lg:max-w-none">
              {/* Mini chess board preview */}
              <div className="grid grid-cols-8 gap-0 rounded-lg overflow-hidden shadow-2xl">
                {Array.from({ length: 64 }, (_, i) => {
                  const row = Math.floor(i / 8);
                  const col = i % 8;
                  const isLight = (row + col) % 2 === 0;
                  
                  // Initial pieces setup
                  const pieces: { [key: number]: string } = {
                    0: '♜', 1: '♞', 2: '♝', 3: '♛', 4: '♚', 5: '♝', 6: '♞', 7: '♜',
                    8: '♟', 9: '♟', 10: '♟', 11: '♟', 12: '♟', 13: '♟', 14: '♟', 15: '♟',
                    48: '♙', 49: '♙', 50: '♙', 51: '♙', 52: '♙', 53: '♙', 54: '♙', 55: '♙',
                    56: '♖', 57: '♘', 58: '♗', 59: '♕', 60: '♔', 61: '♗', 62: '♘', 63: '♖',
                  };
                  
                  return (
                    <div
                      key={i}
                      className={`aspect-square flex items-center justify-center text-lg sm:text-2xl lg:text-3xl
                        ${isLight ? 'bg-[#b3d9ff]' : 'bg-[#0077b6]'}
                      `}
                    >
                      {pieces[i] && (
                        <span className={row < 2 ? 'text-black' : 'text-white drop-shadow-md'}>
                          {pieces[i]}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
        <h2 className="text-2xl sm:text-3xl font-bold text-center mb-8 sm:mb-12">
          Why <span className="gradient-text">Chess Arena</span>?
        </h2>
        
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-8">
          <div className="glass rounded-2xl p-8 hover:bg-white/10 transition-all">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-2xl mb-6">
              ⚡
            </div>
            <h3 className="text-xl font-semibold mb-3">Real-time Play</h3>
            <p className="text-slate-400">
              Instant move updates with SSE technology. See your opponent&apos;s moves the moment they happen.
            </p>
          </div>
          
          <div className="glass rounded-2xl p-8 hover:bg-white/10 transition-all">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center text-2xl mb-6">
              🎮
            </div>
            <h3 className="text-xl font-semibold mb-3">Easy Matchmaking</h3>
            <p className="text-slate-400">
              Request a game and wait for challengers, or join an existing request. Simple and quick.
            </p>
          </div>
          
          <div className="glass rounded-2xl p-8 hover:bg-white/10 transition-all">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-2xl mb-6">
              👑
            </div>
            <h3 className="text-xl font-semibold mb-3">Full Chess Rules</h3>
            <p className="text-slate-400">
              Complete chess rules including check detection, checkmate, and all standard piece movements.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 py-6 sm:py-8 mt-12 sm:mt-20 safe-area-bottom">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-slate-500 text-sm sm:text-base text-center sm:text-left">© 2026 Chess Arena. All rights reserved.</p>
          <div className="flex items-center gap-2">
            <span className="text-xl sm:text-2xl">♔</span>
            <span className="font-medium gradient-text text-sm sm:text-base">Chess Arena</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
