import React, { useState, useEffect, useMemo } from 'react';
import { Chess, Square } from 'chess.js';
import { Flame, Lightbulb, ArrowRight, RotateCcw, Timer, Zap } from 'lucide-react';
import { ChessBoard } from '../components/ChessBoard';
import { PUZZLES } from '../data/puzzles';
import { BoardThemeId, PlayerProfile } from '../types/chess';
import { soundEngine } from '../utils/sound';

interface PuzzlesPageProps {
  profile: PlayerProfile;
  boardTheme: BoardThemeId;
  onUpdatePuzzleStats: (solved: boolean, rushScore?: number) => void;
}

export const PuzzlesPage: React.FC<PuzzlesPageProps> = ({
  profile,
  boardTheme,
  onUpdatePuzzleStats,
}) => {
  const [mode, setMode] = useState<'rated' | 'rush'>('rated');
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [status, setStatus] = useState<'solving' | 'correct' | 'wrong'>('solving');
  const [hintText, setHintText] = useState<string | null>(null);

  const [rushActive, setRushActive] = useState(false);
  const [rushTime, setRushTime] = useState(180);
  const [rushStrikes, setRushStrikes] = useState(0);
  const [rushScore, setRushScore] = useState(0);

  const puzzle = PUZZLES[puzzleIdx % PUZZLES.length];
  const chess = useMemo(() => new Chess(puzzle.fen), [puzzle.fen]);
  const turn = chess.turn();

  useEffect(() => {
    if (!rushActive) return;
    const interval = window.setInterval(() => {
      setRushTime((t) => {
        if (t <= 1) {
          setRushActive(false);
          onUpdatePuzzleStats(false, rushScore);
          soundEngine.gameEnd();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [rushActive, rushScore, onUpdatePuzzleStats]);

  const startRush = () => {
    setMode('rush');
    setPuzzleIdx(0);
    setRushTime(180);
    setRushStrikes(0);
    setRushScore(0);
    setRushActive(true);
    setStatus('solving');
    setHintText(null);
    soundEngine.gameStart();
  };

  const nextPuzzle = () => {
    setPuzzleIdx((i) => (i + 1) % PUZZLES.length);
    setStatus('solving');
    setHintText(null);
  };

  const handleMove = (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n'): boolean => {
    if (status !== 'solving') return false;
    const expectedUci = puzzle.moves[0];
    const moveUci = `${from}${to}${promotion || ''}`;
    const isCorrect = moveUci === expectedUci || `${from}${to}` === expectedUci;

    if (isCorrect) {
      soundEngine.puzzleCorrect();
      setStatus('correct');
      if (mode === 'rated') {
        onUpdatePuzzleStats(true);
      } else if (rushActive) {
        const nextScore = rushScore + 1;
        setRushScore(nextScore);
        setTimeout(() => {
          nextPuzzle();
        }, 450);
      }
      return true;
    } else {
      soundEngine.puzzleWrong();
      setStatus('wrong');
      if (mode === 'rated') {
        onUpdatePuzzleStats(false);
      } else if (rushActive) {
        const nextStrikes = rushStrikes + 1;
        setRushStrikes(nextStrikes);
        if (nextStrikes >= 3) {
          setRushActive(false);
          onUpdatePuzzleStats(false, rushScore);
          soundEngine.gameEnd();
        } else {
          setTimeout(() => {
            nextPuzzle();
          }, 500);
        }
      }
      return false;
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-4 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
      <div className="w-full max-w-[min(640px,calc(100vh-11rem))] mx-auto">
        <ChessBoard
          fen={puzzle.fen}
          onMove={handleMove}
          flipped={turn === 'b'}
          disabled={status !== 'solving' || (mode === 'rush' && !rushActive)}
          themeId={boardTheme}
          playerColor={turn}
        />
      </div>

      <div className="bg-[#262421] rounded-xl border border-white/10 p-5 flex flex-col justify-between gap-5 lg:h-[min(640px,calc(100vh-5rem))]">
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 bg-[#1F1E1B] p-1 rounded-lg">
            <button
              onClick={() => {
                setMode('rated');
                setRushActive(false);
                setStatus('solving');
              }}
              className={`py-2 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                mode === 'rated' ? 'bg-[#81B64C] text-white' : 'text-[#8B8987] hover:text-white'
              }`}
            >
              Rated Puzzles
            </button>
            <button
              onClick={() => setMode('rush')}
              className={`py-2 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                mode === 'rush' ? 'bg-[#81B64C] text-white' : 'text-[#8B8987] hover:text-white'
              }`}
            >
              Puzzle Rush
            </button>
          </div>

          {mode === 'rated' ? (
            <>
              <div className="flex items-center justify-between bg-[#1F1E1B] rounded-xl p-3.5 border border-white/5">
                <div>
                  <div className="text-xs text-[#8B8987]">Puzzle Rating</div>
                  <div className="text-xl font-mono font-bold text-white tabular-nums">
                    {profile.ratings.puzzles}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[#8B8987]">Streak</div>
                  <div className="text-xl font-mono font-bold text-[#E58F2A] flex items-center gap-1 tabular-nums">
                    {profile.puzzleStreak} <Flame className="w-4 h-4" />
                  </div>
                </div>
              </div>

              <div className="bg-[#1F1E1B] rounded-xl p-4 border border-white/5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">{puzzle.title}</span>
                  <span className="px-2 py-0.5 rounded bg-white/10 font-mono text-xs text-[#C3C2C0]">
                    {puzzle.rating}
                  </span>
                </div>
                <div className="text-xs text-[#8B8987]">Theme: {puzzle.theme}</div>
                <div className="mt-1 text-xs font-semibold text-[#81B64C]">
                  {turn === 'w' ? 'White to move' : 'Black to move'}
                </div>
              </div>

              {status === 'correct' && (
                <div className="bg-[#81B64C]/20 border border-[#81B64C]/40 text-[#81B64C] rounded-xl p-3 text-sm font-bold text-center">
                  Correct! Great find!
                </div>
              )}
              {status === 'wrong' && (
                <div className="bg-[#CA3431]/20 border border-[#CA3431]/40 text-[#CA3431] rounded-xl p-3 text-sm font-bold text-center">
                  Incorrect move. Try again!
                </div>
              )}

              {hintText && (
                <div className="bg-[#F7C631]/15 border border-[#F7C631]/30 text-[#F7C631] rounded-xl p-3 text-xs font-medium">
                  Hint: Move piece from <span className="font-mono font-bold">{hintText}</span>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#1F1E1B] rounded-xl p-3.5 border border-white/5">
                  <div className="text-xs text-[#8B8987] flex items-center gap-1">
                    <Timer className="w-3.5 h-3.5" /> Time
                  </div>
                  <div className="text-2xl font-mono font-bold text-white mt-1 tabular-nums">
                    {Math.floor(rushTime / 60)}:{(rushTime % 60).toString().padStart(2, '0')}
                  </div>
                </div>
                <div className="bg-[#1F1E1B] rounded-xl p-3.5 border border-white/5">
                  <div className="text-xs text-[#8B8987] flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5 text-[#F7C631]" /> Score
                  </div>
                  <div className="text-2xl font-mono font-bold text-[#81B64C] mt-1 tabular-nums">
                    {rushScore}
                  </div>
                </div>
              </div>

              <div className="bg-[#1F1E1B] rounded-xl p-3.5 border border-white/5 flex items-center justify-between">
                <span className="text-xs text-[#C3C2C0]">Strikes</span>
                <div className="flex gap-1.5 text-sm">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className={i < rushStrikes ? 'text-[#CA3431]' : 'text-white/15'}
                    >
                      ✖
                    </span>
                  ))}
                </div>
              </div>

              {!rushActive && (
                <button
                  onClick={startRush}
                  className="w-full py-3 rounded-lg bg-[#81B64C] hover:bg-[#95CC5E] text-white font-bold text-sm border-b-4 border-[#45753C] cursor-pointer"
                >
                  {rushStrikes >= 3 || rushTime === 0 ? 'Play Again' : 'Start Puzzle Rush'}
                </button>
              )}
            </div>
          )}
        </div>

        {mode === 'rated' && (
          <div className="flex gap-2">
            <button
              onClick={() => setHintText(puzzle.moves[0].slice(0, 2).toUpperCase())}
              className="flex-1 py-2.5 rounded-lg bg-[#3C3A37] hover:bg-[#4A4844] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Lightbulb className="w-4 h-4 text-[#F7C631]" /> Hint
            </button>
            {status === 'wrong' ? (
              <button
                onClick={() => setStatus('solving')}
                className="flex-1 py-2.5 rounded-lg bg-[#3C3A37] hover:bg-[#4A4844] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Retry
              </button>
            ) : (
              <button
                onClick={nextPuzzle}
                className="flex-1 py-2.5 rounded-lg bg-[#81B64C] hover:bg-[#95CC5E] text-white text-xs font-bold flex items-center justify-center gap-1.5 border-b-4 border-[#45753C] cursor-pointer"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
