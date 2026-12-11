import React, { useState } from 'react';
import {
  Bot,
  Users,
  Puzzle,
  LineChart,
  Flame,
  Zap,
  Clock,
  Trophy,
  ChevronRight,
  Play,
} from 'lucide-react';
import { BOTS } from '../data/bots';
import { GameRecord, PlayerProfile, RoutePath } from '../types/chess';

interface HomePageProps {
  profile: PlayerProfile;
  games: GameRecord[];
  onNavigate: (route: RoutePath, params?: { mode?: 'bot' | 'friend' | 'local'; botId?: string; tc?: string; reviewPgn?: string }) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ profile, games, onNavigate }) => {
  const [quickTc, setQuickTc] = useState('5+0');
  const [quickBotId, setQuickBotId] = useState(BOTS[1].id);

  const recentGames = games.slice(0, 5);

  const stats = games.reduce(
    (acc, g) => {
      const won =
        (g.playerColor === 'w' && g.result === '1-0') ||
        (g.playerColor === 'b' && g.result === '0-1');
      const draw = g.result === '1/2-1/2';
      if (won) acc.wins++;
      else if (draw) acc.draws++;
      else acc.losses++;
      return acc;
    },
    { wins: 0, draws: 0, losses: 0 }
  );
  const totalGames = stats.wins + stats.draws + stats.losses;

  return (
    <div className="max-w-[1200px] mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 flex flex-col gap-6">
        <div className="bg-[#262421] border border-white/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-xl bg-[#1F1E1B] border border-white/10 flex items-center justify-center text-3xl">
              {profile.avatar}
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">{profile.username}</h1>
              <p className="text-xs text-[#8B8987]">Ready for your next match</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
            <div className="px-3 py-1.5 rounded-lg bg-[#1F1E1B] border border-white/5 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#F7C631]" />
              <span className="text-xs text-[#C3C2C0]">Bullet</span>
              <span className="text-xs font-mono font-bold text-white tabular-nums">{profile.ratings.bullet}</span>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-[#1F1E1B] border border-white/5 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[#E58F2A]" />
              <span className="text-xs text-[#C3C2C0]">Blitz</span>
              <span className="text-xs font-mono font-bold text-white tabular-nums">{profile.ratings.blitz}</span>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-[#1F1E1B] border border-white/5 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#81B64C]" />
              <span className="text-xs text-[#C3C2C0]">Rapid</span>
              <span className="text-xs font-mono font-bold text-white tabular-nums">{profile.ratings.rapid}</span>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-[#1F1E1B] border border-white/5 flex items-center gap-1.5">
              <Puzzle className="w-3.5 h-3.5 text-[#1BADA6]" />
              <span className="text-xs text-[#C3C2C0]">Puzzles</span>
              <span className="text-xs font-mono font-bold text-white tabular-nums">{profile.ratings.puzzles}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => onNavigate('/play', { mode: 'bot' })}
            className="bg-[#262421] hover:bg-[#2C2A27] border border-white/5 rounded-xl p-5 text-left transition-all duration-150 flex items-center gap-4 group cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-[#81B64C]/15 text-[#81B64C] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Bot className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-base text-white">Play vs. Bots</h2>
              <p className="text-xs text-[#8B8987] truncate">Challenge 6 AI personalities from 400 to 2100 Elo</p>
            </div>
          </button>

          <button
            onClick={() => onNavigate('/play', { mode: 'friend' })}
            className="bg-[#262421] hover:bg-[#2C2A27] border border-white/5 rounded-xl p-5 text-left transition-all duration-150 flex items-center gap-4 group cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-[#1BADA6]/15 text-[#1BADA6] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Users className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-base text-white">Play a Friend</h2>
              <p className="text-xs text-[#8B8987] truncate">Instant zero-cost P2P WebRTC room link</p>
            </div>
          </button>

          <button
            onClick={() => onNavigate('/puzzles')}
            className="bg-[#262421] hover:bg-[#2C2A27] border border-white/5 rounded-xl p-5 text-left transition-all duration-150 flex items-center gap-4 group cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-[#E58F2A]/15 text-[#E58F2A] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Puzzle className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-base text-white">Solve Puzzles</h2>
              <p className="text-xs text-[#8B8987] truncate">Sharpen your tactics with Rated & Puzzle Rush</p>
            </div>
          </button>

          <button
            onClick={() => onNavigate('/analysis')}
            className="bg-[#262421] hover:bg-[#2C2A27] border border-white/5 rounded-xl p-5 text-left transition-all duration-150 flex items-center gap-4 group cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-[#F7C631]/15 text-[#F7C631] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <LineChart className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-base text-white">Analysis Board</h2>
              <p className="text-xs text-[#8B8987] truncate">Evaluate lines, import PGN/FEN & find blunders</p>
            </div>
          </button>
        </div>

        <div className="bg-[#262421] border border-white/10 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base text-white">Recent Games</h2>
            {games.length > 0 && (
              <button
                onClick={() => onNavigate('/archive')}
                className="text-xs font-semibold text-[#81B64C] hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                View All <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {recentGames.length === 0 ? (
            <div className="py-8 text-center flex flex-col items-center gap-3">
              <p className="text-sm text-[#8B8987]">No completed games yet. Play your first match!</p>
              <button
                onClick={() => onNavigate('/play', { mode: 'bot' })}
                className="px-5 py-2.5 rounded-lg bg-[#81B64C] hover:bg-[#95CC5E] text-white font-bold text-sm border-b-4 border-[#45753C] active:translate-y-0.5 transition-all cursor-pointer"
              >
                Start First Match
              </button>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-white/5">
              {recentGames.map((g) => {
                const won =
                  (g.playerColor === 'w' && g.result === '1-0') ||
                  (g.playerColor === 'b' && g.result === '0-1');
                const draw = g.result === '1/2-1/2';
                const opponent = g.playerColor === 'w' ? g.blackName : g.whiteName;
                const oppElo = g.playerColor === 'w' ? g.blackElo : g.whiteElo;

                return (
                  <div key={g.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center shrink-0 ${
                          won
                            ? 'bg-[#81B64C]/20 text-[#81B64C]'
                            : draw
                            ? 'bg-white/10 text-[#C3C2C0]'
                            : 'bg-[#CA3431]/20 text-[#CA3431]'
                        }`}
                      >
                        {won ? 'W' : draw ? 'D' : 'L'}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          vs {opponent} <span className="text-xs font-mono text-[#8B8987]">({oppElo})</span>
                        </div>
                        <div className="text-xs text-[#8B8987] truncate">
                          {g.timeControl} • {g.opening}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => onNavigate('/analysis', { reviewPgn: g.pgn })}
                      className="px-3 py-1.5 rounded-lg bg-[#3C3A37] hover:bg-[#4A4844] text-xs font-semibold text-white transition-colors shrink-0 cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-4 flex flex-col gap-6">
        <div className="bg-[#262421] border border-white/10 rounded-xl p-5 flex flex-col gap-4">
          <h2 className="font-bold text-base text-white flex items-center gap-2">
            <Play className="w-4 h-4 text-[#81B64C] fill-[#81B64C]" />
            Quick Start
          </h2>

          <div>
            <label className="block text-xs font-semibold text-[#C3C2C0] mb-2">Time Control</label>
            <div className="grid grid-cols-3 gap-2">
              {['3+0', '5+0', '10+0'].map((tc) => (
                <button
                  key={tc}
                  onClick={() => setQuickTc(tc)}
                  className={`py-2 rounded-lg font-mono text-sm font-bold transition-colors cursor-pointer ${
                    quickTc === tc
                      ? 'bg-[#81B64C] text-white'
                      : 'bg-[#1F1E1B] text-[#C3C2C0] hover:bg-[#3C3A37]'
                  }`}
                >
                  {tc}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#C3C2C0] mb-2">Opponent Bot</label>
            <select
              value={quickBotId}
              onChange={(e) => setQuickBotId(e.target.value)}
              className="w-full bg-[#1F1E1B] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#81B64C]"
            >
              {BOTS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.avatar} {b.name} ({b.elo})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => onNavigate('/play', { mode: 'bot', botId: quickBotId, tc: quickTc })}
            className="w-full py-3 rounded-lg bg-[#81B64C] hover:bg-[#95CC5E] text-white font-bold text-base border-b-4 border-[#45753C] active:translate-y-0.5 transition-all cursor-pointer"
          >
            Play Now
          </button>
        </div>

        <div className="bg-[#262421] border border-white/10 rounded-xl p-5 flex flex-col gap-4">
          <h2 className="font-bold text-base text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#F7C631]" />
            Stats & Streaks
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#1F1E1B] rounded-lg p-3 border border-white/5">
              <div className="text-xs text-[#8B8987]">Puzzle Streak</div>
              <div className="text-xl font-mono font-bold text-[#E58F2A] mt-0.5 tabular-nums">
                {profile.puzzleStreak} 🔥
              </div>
            </div>
            <div className="bg-[#1F1E1B] rounded-lg p-3 border border-white/5">
              <div className="text-xs text-[#8B8987]">Rush Best</div>
              <div className="text-xl font-mono font-bold text-[#1BADA6] mt-0.5 tabular-nums">
                {profile.puzzleRushBest}
              </div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs text-[#C3C2C0] mb-1.5">
              <span>W / D / L</span>
              <span className="font-mono tabular-nums">
                {stats.wins} / {stats.draws} / {stats.losses}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#1F1E1B] overflow-hidden flex">
              {totalGames > 0 ? (
                <>
                  <div
                    style={{ width: `${(stats.wins / totalGames) * 100}%` }}
                    className="bg-[#81B64C]"
                  />
                  <div
                    style={{ width: `${(stats.draws / totalGames) * 100}%` }}
                    className="bg-[#8B8987]"
                  />
                  <div
                    style={{ width: `${(stats.losses / totalGames) * 100}%` }}
                    className="bg-[#CA3431]"
                  />
                </>
              ) : (
                <div className="w-full bg-white/5" />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
