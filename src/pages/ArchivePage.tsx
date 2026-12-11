import React, { useState, useMemo } from 'react';
import { Search, Archive, Download, LineChart } from 'lucide-react';
import { GameRecord, PlayMode, RoutePath } from '../types/chess';

interface ArchivePageProps {
  games: GameRecord[];
  onNavigate: (route: RoutePath, params?: { reviewPgn?: string }) => void;
}

export const ArchivePage: React.FC<ArchivePageProps> = ({ games, onNavigate }) => {
  const [search, setSearch] = useState('');
  const [resultFilter, setResultFilter] = useState<'all' | 'win' | 'loss' | 'draw'>('all');
  const [modeFilter, setModeFilter] = useState<'all' | PlayMode>('all');

  const filtered = useMemo(() => {
    return games.filter((g) => {
      const opp = g.playerColor === 'w' ? g.blackName : g.whiteName;
      if (search && !opp.toLowerCase().includes(search.toLowerCase())) return false;

      const won =
        (g.playerColor === 'w' && g.result === '1-0') ||
        (g.playerColor === 'b' && g.result === '0-1');
      const draw = g.result === '1/2-1/2';

      if (resultFilter === 'win' && !won) return false;
      if (resultFilter === 'loss' && (won || draw)) return false;
      if (resultFilter === 'draw' && !draw) return false;

      if (modeFilter !== 'all' && g.mode !== modeFilter) return false;
      return true;
    });
  }, [games, search, resultFilter, modeFilter]);

  const downloadPgn = (g: GameRecord) => {
    const blob = new Blob([g.pgn], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chessarena-${g.id}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1100px] mx-auto p-4 sm:p-6 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-extrabold text-white">Game Archive</h1>
          <span className="px-2.5 py-0.5 rounded-full bg-[#262421] border border-white/10 font-mono text-xs text-[#C3C2C0]">
            {games.length}
          </span>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#8B8987] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search opponent..."
            className="w-full bg-[#262421] border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-[#81B64C]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {(['all', 'win', 'loss', 'draw'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setResultFilter(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                resultFilter === r
                  ? 'bg-[#81B64C] text-white'
                  : 'bg-[#262421] text-[#C3C2C0] hover:bg-[#3C3A37]'
              }`}
            >
              {r === 'all' ? 'All Results' : `${r}s`}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5">
          {(['all', 'bot', 'friend', 'local'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setModeFilter(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                modeFilter === m
                  ? 'bg-[#81B64C] text-white'
                  : 'bg-[#262421] text-[#C3C2C0] hover:bg-[#3C3A37]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#262421] border border-white/10 rounded-xl p-12 text-center flex flex-col items-center gap-3">
          <Archive className="w-10 h-10 text-[#8B8987]" />
          <p className="text-sm text-[#C3C2C0]">No games found</p>
          <button
            onClick={() => onNavigate('/play')}
            className="px-5 py-2.5 rounded-lg bg-[#81B64C] hover:bg-[#95CC5E] text-white font-bold text-sm border-b-4 border-[#45753C] cursor-pointer"
          >
            Play a Game
          </button>
        </div>
      ) : (
        <>
          <div className="hidden md:block bg-[#262421] border border-white/10 rounded-xl overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#1F1E1B] text-xs text-[#8B8987] uppercase">
                <tr>
                  <th className="px-4 py-3">Opponent</th>
                  <th className="px-4 py-3">Result</th>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Opening</th>
                  <th className="px-4 py-3">Moves</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((g) => {
                  const opp = g.playerColor === 'w' ? g.blackName : g.whiteName;
                  const oppElo = g.playerColor === 'w' ? g.blackElo : g.whiteElo;
                  const won =
                    (g.playerColor === 'w' && g.result === '1-0') ||
                    (g.playerColor === 'b' && g.result === '0-1');
                  const draw = g.result === '1/2-1/2';

                  return (
                    <tr key={g.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-semibold text-white">
                        {opp} <span className="text-xs font-mono text-[#8B8987]">({oppElo})</span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-bold ${
                            won
                              ? 'bg-[#81B64C]/20 text-[#81B64C]'
                              : draw
                              ? 'bg-white/10 text-[#C3C2C0]'
                              : 'bg-[#CA3431]/20 text-[#CA3431]'
                          }`}
                        >
                          {won ? 'Win' : draw ? 'Draw' : 'Loss'}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#C3C2C0]">{g.timeControl}</td>
                      <td className="px-4 py-3 text-xs text-[#C3C2C0] max-w-[200px] truncate">
                        {g.opening}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#8B8987]">{g.movesCount}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            onClick={() => onNavigate('/analysis', { reviewPgn: g.pgn })}
                            className="px-2.5 py-1 rounded bg-[#81B64C] hover:bg-[#95CC5E] text-white text-xs font-bold cursor-pointer"
                          >
                            Review
                          </button>
                          <button
                            onClick={() => downloadPgn(g)}
                            className="p-1.5 rounded bg-[#3C3A37] hover:bg-[#4A4844] text-white cursor-pointer"
                            title="Download PGN"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden flex flex-col gap-3">
            {filtered.map((g) => {
              const opp = g.playerColor === 'w' ? g.blackName : g.whiteName;
              const won =
                (g.playerColor === 'w' && g.result === '1-0') ||
                (g.playerColor === 'b' && g.result === '0-1');
              const draw = g.result === '1/2-1/2';

              return (
                <div
                  key={g.id}
                  className="bg-[#262421] border border-white/10 rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-white truncate">vs {opp}</div>
                    <div className="text-xs text-[#8B8987] mt-0.5">
                      {g.timeControl} • {won ? 'Win' : draw ? 'Draw' : 'Loss'}
                    </div>
                  </div>
                  <button
                    onClick={() => onNavigate('/analysis', { reviewPgn: g.pgn })}
                    className="px-3 py-1.5 rounded-lg bg-[#81B64C] text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <LineChart className="w-3.5 h-3.5" /> Review
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
