import React, { useState, useEffect, useMemo } from 'react';
import { Chess, Square } from 'chess.js';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  FlipVertical,
  RotateCcw,
  Undo2,
  Download,
  Upload,
  Cpu,
} from 'lucide-react';
import { ChessBoard } from '../components/ChessBoard';
import { evaluatePosition } from '../engine/chessAI';
import { detectOpening } from '../utils/openings';
import { AnalysisMove, BoardThemeId, MoveClassification } from '../types/chess';
import { soundEngine } from '../utils/sound';

interface AnalysisPageProps {
  boardTheme: BoardThemeId;
  initialPgn?: string;
  onToast: (text: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

const CLASS_COLORS: Record<MoveClassification, string> = {
  brilliant: '#1BADA6',
  best: '#81B64C',
  good: '#95CC5E',
  inaccuracy: '#F7C631',
  mistake: '#E58F2A',
  blunder: '#CA3431',
};

function classifyDelta(cpLoss: number): MoveClassification {
  if (cpLoss <= 15) return 'best';
  if (cpLoss <= 45) return 'good';
  if (cpLoss <= 100) return 'inaccuracy';
  if (cpLoss <= 220) return 'mistake';
  return 'blunder';
}

export const AnalysisPage: React.FC<AnalysisPageProps> = ({
  boardTheme,
  initialPgn,
  onToast,
}) => {
  const [tab, setTab] = useState<'review' | 'analysis' | 'io'>(initialPgn ? 'review' : 'analysis');
  const [fenHistory, setFenHistory] = useState<string[]>([new Chess().fen()]);
  const [sanHistory, setSanHistory] = useState<string[]>([]);
  const [viewPly, setViewPly] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [fenInput, setFenInput] = useState('');
  const [pgnInput, setPgnInput] = useState(initialPgn || '');
  const [analysisMoves, setAnalysisMoves] = useState<AnalysisMove[]>([]);

  const loadPgnString = (pgn: string) => {
    if (!pgn || !pgn.trim()) {
      const fresh = new Chess();
      setFenHistory([fresh.fen()]);
      setSanHistory([]);
      setViewPly(0);
      setPgnInput('');
      return;
    }
    try {
      const c = new Chess();
      c.loadPgn(pgn);
      const history = c.history();
      const replay = new Chess();
      const fens = [replay.fen()];
      for (const san of history) {
        replay.move(san);
        fens.push(replay.fen());
      }
      setFenHistory(fens);
      setSanHistory(history);
      setViewPly(fens.length - 1);
      setPgnInput(pgn);
      onToast('PGN loaded successfully', 'success');
    } catch {
      onToast('Invalid PGN format', 'error');
    }
  };

  useEffect(() => {
    if (initialPgn) {
      loadPgnString(initialPgn);
    }
  }, [initialPgn]);

  useEffect(() => {
    if (sanHistory.length === 0) {
      setAnalysisMoves([]);
      return;
    }

    const computed: AnalysisMove[] = [];
    let prevEval = 0;
    for (let i = 0; i < sanHistory.length; i++) {
      const fen = fenHistory[i + 1];
      const { evalCp, bestMoveSan } = evaluatePosition(fen, 1);
      const isWhiteMove = i % 2 === 0;
      const cpLoss = isWhiteMove ? Math.max(0, prevEval - evalCp) : Math.max(0, evalCp - prevEval);
      computed.push({
        ply: i + 1,
        san: sanHistory[i],
        fen,
        evalCp,
        classification: classifyDelta(cpLoss),
        bestMoveSan,
      });
      prevEval = evalCp;
    }
    setAnalysisMoves(computed);
  }, [fenHistory, sanHistory]);

  const currentFen = fenHistory[viewPly] || fenHistory[0];
  const currentEval = useMemo(() => evaluatePosition(currentFen, 2), [currentFen]);
  const openingName = useMemo(() => detectOpening(sanHistory.slice(0, viewPly)), [sanHistory, viewPly]);

  const evalPawns = currentEval.evalCp / 100;
  const whitePct = Math.min(95, Math.max(5, 50 + evalPawns * 5));

  const handleBoardMove = (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n'): boolean => {
    const c = new Chess(currentFen);
    try {
      const move = c.move({ from, to, promotion: promotion || 'q' });
      if (!move) return false;
      soundEngine.move();
      const nextFens = [...fenHistory.slice(0, viewPly + 1), c.fen()];
      const nextSans = [...sanHistory.slice(0, viewPly), move.san];
      setFenHistory(nextFens);
      setSanHistory(nextSans);
      setViewPly(nextFens.length - 1);
      return true;
    } catch {
      return false;
    }
  };

  const chartData = useMemo(
    () =>
      analysisMoves.map((m) => ({
        ply: m.ply,
        san: m.san,
        eval: Math.max(-10, Math.min(10, m.evalCp / 100)),
      })),
    [analysisMoves]
  );

  const accuracyStats = useMemo(() => {
    const counts: Record<MoveClassification, number> = {
      brilliant: 0,
      best: 0,
      good: 0,
      inaccuracy: 0,
      mistake: 0,
      blunder: 0,
    };
    let wScore = 0;
    let wCount = 0;
    let bScore = 0;
    let bCount = 0;

    analysisMoves.forEach((m, idx) => {
      counts[m.classification]++;
      const pts =
        m.classification === 'best'
          ? 100
          : m.classification === 'good'
          ? 88
          : m.classification === 'inaccuracy'
          ? 65
          : m.classification === 'mistake'
          ? 40
          : 15;
      if (idx % 2 === 0) {
        wScore += pts;
        wCount++;
      } else {
        bScore += pts;
        bCount++;
      }
    });

    return {
      counts,
      whiteAcc: wCount > 0 ? Math.round(wScore / wCount) : 100,
      blackAcc: bCount > 0 ? Math.round(bScore / bCount) : 100,
    };
  }, [analysisMoves]);

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-4 grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 items-start">
      <div className="w-full max-w-[min(660px,calc(100vh-8rem))] mx-auto flex gap-2.5 items-stretch">
        <div className="w-7 rounded-lg overflow-hidden bg-[#1F1E1B] border border-white/10 flex flex-col justify-end relative shrink-0">
          <div
            style={{ height: `${flipped ? 100 - whitePct : whitePct}%` }}
            className="w-full bg-white transition-all duration-300"
          />
          <span
            className={`absolute left-0 right-0 text-center font-mono text-[10px] font-bold ${
              evalPawns >= 0 ? 'bottom-1 text-[#1F1E1B]' : 'top-1 text-white'
            }`}
          >
            {evalPawns >= 0 ? `+${evalPawns.toFixed(1)}` : evalPawns.toFixed(1)}
          </span>
        </div>

        <div className="flex-1">
          <ChessBoard
            fen={currentFen}
            onMove={handleBoardMove}
            flipped={flipped}
            themeId={boardTheme}
          />
        </div>
      </div>

      <div className="bg-[#262421] rounded-xl border border-white/10 lg:h-[min(640px,calc(100vh-5rem))] flex flex-col overflow-hidden">
        <div className="grid grid-cols-3 border-b border-white/10 bg-[#1F1E1B]">
          {[
            { id: 'review', label: 'Game Review' },
            { id: 'analysis', label: 'Analysis' },
            { id: 'io', label: 'Import / Export' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as 'review' | 'analysis' | 'io')}
              className={`py-3 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                tab === t.id
                  ? 'border-[#81B64C] text-white bg-[#262421]'
                  : 'border-transparent text-[#8B8987] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          {tab === 'review' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#1F1E1B] rounded-xl p-3 border border-white/5 text-center">
                  <div className="text-xs text-[#8B8987]">White Accuracy</div>
                  <div className="text-2xl font-mono font-bold text-white mt-0.5 tabular-nums">
                    {accuracyStats.whiteAcc}%
                  </div>
                </div>
                <div className="bg-[#1F1E1B] rounded-xl p-3 border border-white/5 text-center">
                  <div className="text-xs text-[#8B8987]">Black Accuracy</div>
                  <div className="text-2xl font-mono font-bold text-white mt-0.5 tabular-nums">
                    {accuracyStats.blackAcc}%
                  </div>
                </div>
              </div>

              {chartData.length > 0 && (
                <div className="h-28 bg-[#1F1E1B] rounded-xl p-2 border border-white/5">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <ReferenceLine y={0} stroke="#4A4844" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#262421',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="eval"
                        stroke="#81B64C"
                        fill="#81B64C"
                        fillOpacity={0.25}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 text-xs">
                {(['best', 'inaccuracy', 'mistake', 'blunder'] as const).map((cls) => (
                  <div
                    key={cls}
                    className="bg-[#1F1E1B] rounded-lg px-2.5 py-2 flex items-center justify-between"
                  >
                    <span className="capitalize text-[#C3C2C0]">{cls}</span>
                    <span
                      className="font-mono font-bold"
                      style={{ color: CLASS_COLORS[cls] }}
                    >
                      {accuracyStats.counts[cls]}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'analysis' && (
            <>
              <div className="bg-[#1F1E1B] rounded-xl p-3.5 border border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[#81B64C]" />
                  <div>
                    <div className="text-xs text-[#8B8987]">Engine Best Move</div>
                    <div className="text-sm font-mono font-bold text-white">
                      {currentEval.bestMoveSan || 'Game Over'}
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded bg-[#262421] font-mono text-xs font-bold text-[#81B64C]">
                  {evalPawns >= 0 ? `+${evalPawns.toFixed(1)}` : evalPawns.toFixed(1)}
                </span>
              </div>

              <div className="text-xs text-[#C3C2C0] bg-[#1F1E1B] px-3 py-2 rounded-lg">
                Opening: <span className="text-white font-semibold">{openingName}</span>
              </div>
            </>
          )}

          {tab === 'io' && (
            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#C3C2C0] mb-1.5">
                  Current FEN
                </label>
                <div className="flex gap-2">
                  <input
                    value={fenInput || currentFen}
                    onChange={(e) => setFenInput(e.target.value)}
                    className="flex-1 bg-[#1F1E1B] border border-white/10 rounded-lg px-2.5 py-2 font-mono text-xs text-white focus:outline-none focus:border-[#81B64C]"
                  />
                  <button
                    onClick={() => {
                      try {
                        const c = new Chess(fenInput || currentFen);
                        setFenHistory([c.fen()]);
                        setSanHistory([]);
                        setViewPly(0);
                        onToast('FEN loaded', 'success');
                      } catch {
                        onToast('Invalid FEN', 'error');
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-[#3C3A37] hover:bg-[#4A4844] text-xs font-bold text-white cursor-pointer"
                  >
                    Load
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#C3C2C0] mb-1.5">
                  PGN Import / Export
                </label>
                <textarea
                  rows={5}
                  value={pgnInput}
                  onChange={(e) => setPgnInput(e.target.value)}
                  placeholder="Paste PGN here..."
                  className="w-full bg-[#1F1E1B] border border-white/10 rounded-lg p-2.5 font-mono text-xs text-white focus:outline-none focus:border-[#81B64C]"
                />
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => loadPgnString(pgnInput)}
                    className="flex-1 py-2 rounded-lg bg-[#81B64C] hover:bg-[#95CC5E] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" /> Load PGN
                  </button>
                  <button
                    onClick={() => {
                      const blob = new Blob([pgnInput || sanHistory.join(' ')], { type: 'text/plain' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'chessarena-game.pgn';
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="flex-1 py-2 rounded-lg bg-[#3C3A37] hover:bg-[#4A4844] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Download .pgn
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab !== 'io' && (
            <div className="flex-1 overflow-y-auto bg-[#1F1E1B] rounded-xl p-2 border border-white/5">
              {sanHistory.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-[#8B8987]">
                  Play moves on the board or load a PGN
                </div>
              ) : (
                <div className="flex flex-wrap gap-1 font-mono text-xs">
                  {sanHistory.map((san, idx) => {
                    const cls = analysisMoves[idx]?.classification;
                    return (
                      <button
                        key={idx}
                        onClick={() => setViewPly(idx + 1)}
                        className={`px-2 py-1 rounded flex items-center gap-1 cursor-pointer ${
                          viewPly === idx + 1
                            ? 'bg-[#81B64C] text-white font-bold'
                            : 'text-[#C3C2C0] hover:bg-white/5'
                        }`}
                      >
                        {idx % 2 === 0 && (
                          <span className="text-[#8B8987]">{idx / 2 + 1}.</span>
                        )}
                        <span>{san}</span>
                        {cls && (
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: CLASS_COLORS[cls] }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-3 py-2.5 border-t border-white/10 bg-[#1F1E1B] flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setViewPly(0)}
              className="p-1.5 rounded hover:bg-white/10 text-[#C3C2C0] cursor-pointer"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewPly((p) => Math.max(0, p - 1))}
              className="p-1.5 rounded hover:bg-white/10 text-[#C3C2C0] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewPly((p) => Math.min(fenHistory.length - 1, p + 1))}
              className="p-1.5 rounded hover:bg-white/10 text-[#C3C2C0] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewPly(fenHistory.length - 1)}
              className="p-1.5 rounded hover:bg-white/10 text-[#C3C2C0] cursor-pointer"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                if (viewPly > 0) {
                  setFenHistory((f) => f.slice(0, viewPly));
                  setSanHistory((s) => s.slice(0, viewPly - 1));
                  setViewPly((p) => p - 1);
                }
              }}
              className="p-1.5 rounded hover:bg-white/10 text-[#C3C2C0] cursor-pointer"
              title="Undo"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setFenHistory([new Chess().fen()]);
                setSanHistory([]);
                setViewPly(0);
              }}
              className="p-1.5 rounded hover:bg-white/10 text-[#C3C2C0] cursor-pointer"
              title="Reset Board"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setFlipped((f) => !f)}
              className="p-1.5 rounded hover:bg-white/10 text-[#C3C2C0] cursor-pointer"
              title="Flip Board"
            >
              <FlipVertical className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
