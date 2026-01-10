'use client';

import React from 'react';
import { useAuth } from '@/contexts/AuthContext';

interface GameRequest {
  _id: string;
  playerId: string;
  playerName: string;
  status: string;
  createdAt: string;
}

interface RequestTableProps {
  requests: GameRequest[];
  onAccept: (requestId: string) => void;
  isLoading?: boolean;
}

export default function RequestTable({ requests, onAccept, isLoading = false }: RequestTableProps) {
  const { user } = useAuth();

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="bg-slate-800/50 backdrop-blur rounded-xl p-8 text-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto" />
        <p className="mt-4 text-slate-400">Loading requests...</p>
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="bg-slate-800/50 backdrop-blur rounded-xl p-8 text-center">
        <p className="text-slate-400 text-lg">No pending game requests</p>
        <p className="text-slate-500 text-sm mt-2">Be the first to request a game!</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/50 backdrop-blur rounded-xl overflow-hidden">
      {/* Desktop Table View */}
      <table className="w-full hidden sm:table">
        <thead>
          <tr className="bg-slate-700/50">
            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300 uppercase tracking-wider">
              Player
            </th>
            <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300 uppercase tracking-wider">
              Requested
            </th>
            <th className="px-6 py-4 text-right text-sm font-semibold text-slate-300 uppercase tracking-wider">
              Action
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-700/50">
          {requests.map((request) => {
            const isOwnRequest = request.playerId === user?.id;
            
            return (
              <tr 
                key={request._id}
                className="hover:bg-slate-700/30 transition-colors"
              >
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                      {request.playerName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-white font-medium">
                        {request.playerName}
                        {isOwnRequest && (
                          <span className="ml-2 text-xs text-blue-400">(You)</span>
                        )}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="text-slate-400">{formatTime(request.createdAt)}</span>
                </td>
                <td className="px-6 py-4 text-right">
                  {isOwnRequest ? (
                    <span className="text-slate-500 text-sm">Waiting for opponent...</span>
                  ) : (
                    <button
                      onClick={() => onAccept(request._id)}
                      className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-medium rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-lg hover:shadow-green-500/25"
                    >
                      Accept & Play
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Mobile Card View */}
      <div className="sm:hidden divide-y divide-slate-700/50">
        {requests.map((request) => {
          const isOwnRequest = request.playerId === user?.id;
          
          return (
            <div 
              key={request._id}
              className="p-4 hover:bg-slate-700/30 transition-colors"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
                    {request.playerName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-white font-medium text-sm">
                      {request.playerName}
                      {isOwnRequest && (
                        <span className="ml-2 text-xs text-blue-400">(You)</span>
                      )}
                    </p>
                    <p className="text-slate-500 text-xs">{formatTime(request.createdAt)}</p>
                  </div>
                </div>
              </div>
              <div className="mt-2">
                {isOwnRequest ? (
                  <span className="text-slate-500 text-sm flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                    Waiting for opponent...
                  </span>
                ) : (
                  <button
                    onClick={() => onAccept(request._id)}
                    className="w-full px-4 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-medium rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all shadow-lg active:scale-95"
                  >
                    Accept & Play
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
