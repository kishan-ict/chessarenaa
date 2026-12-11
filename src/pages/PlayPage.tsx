import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Chess, Square } from 'chess.js';
import Peer, { DataConnection } from 'peerjs';
import {
  Bot,
  Users,
  MonitorSmartphone,
  Copy,
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  FlipVertical,
  Flag,
  Handshake,
  MessageSquare,
  Send,
  RotateCcw,
  LineChart,
} from 'lucide-react';
import { ChessBoard } from '../components/ChessBoard';
import { PlayerBar } from '../components/PlayerBar';
import { BOTS } from '../data/bots';
import {
  BoardThemeId,
  GameRecord,
  GameResult,
  PlayerProfile,
  PlayMode,
  RoutePath,
  TIME_CONTROLS,
} from '../types/chess';
import { findBestMove } from '../engine/chessAI';
import { detectOpening } from '../utils/openings';
import { soundEngine } from '../utils/sound';

interface PlayPageProps {
  profile: PlayerProfile;
  boardTheme: BoardThemeId;
  initialMode?: PlayMode;
  initialBotId?: string;
  initialTc?: string;
  onGameComplete: (record: GameRecord) => void;
  onNavigate: (route: RoutePath, params?: { reviewPgn?: string }) => void;
  onToast: (text: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

type GamePhase = 'setup' | 'playing' | 'gameover';

interface P2PMessage {
  type: 'init' | 'move' | 'resign' | 'draw_offer' | 'draw_accept' | 'chat';
  from?: Square;
  to?: Square;
  promotion?: 'q' | 'r' | 'b' | 'n';
  tcId?: string;
  hostColor?: 'w' | 'b';
  hostName?: string;
  hostElo?: number;
  text?: string;
}

function computeMaterial(chess: Chess) {
  const board = chess.board();
  const values: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const startCounts: Record<string, number> = { p: 8, n: 2, b: 2, r: 2, q: 1 };
  const wCounts: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const bCounts: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  let wMat = 0;
  let bMat = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.type === 'k') continue;
      if (p.color === 'w') {
        wMat += values[p.type];
        wCounts[p.type]++;
      } else {
        bMat += values[p.type];
        bCounts[p.type]++;
      }
    }
  }

  const capturedByWhite: string[] = [];
  const capturedByBlack: string[] = [];
  (['q', 'r', 'b', 'n', 'p'] as const).forEach((t) => {
    for (let i = 0; i < Math.max(0, startCounts[t] - bCounts[t]); i++) capturedByWhite.push(t);
    for (let i = 0; i < Math.max(0, startCounts[t] - wCounts[t]); i++) capturedByBlack.push(t);
  });

  return {
    wAdv: Math.max(0, wMat - bMat),
    bAdv: Math.max(0, bMat - wMat),
    capturedByWhite,
    capturedByBlack,
  };
}

export const PlayPage: React.FC<PlayPageProps> = ({
  profile,
  boardTheme,
  initialMode = 'bot',
  initialBotId,
  initialTc,
  onGameComplete,
  onNavigate,
  onToast,
}) => {
  const [setupTab, setSetupTab] = useState<PlayMode>(initialMode);
  const [selectedBotId, setSelectedBotId] = useState(initialBotId || BOTS[1].id);
  const [selectedTcId, setSelectedTcId] = useState(initialTc || '5+0');
  const [playAs, setPlayAs] = useState<'w' | 'b' | 'random'>('w');
  const [autoFlipLocal, setAutoFlipLocal] = useState(false);

  const [phase, setPhase] = useState<GamePhase>('setup');
  const [chess, setChess] = useState(() => new Chess());
  const [fenHistory, setFenHistory] = useState<string[]>([new Chess().fen()]);
  const [sanHistory, setSanHistory] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [viewPly, setViewPly] = useState<number | null>(null);

  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [flipped, setFlipped] = useState(false);
  const [whiteTime, setWhiteTime] = useState(300);
  const [blackTime, setBlackTime] = useState(300);

  const [gameOverInfo, setGameOverInfo] = useState<{
    result: GameResult;
    reason: string;
    eloDelta: number;
  } | null>(null);

  const [confirmResign, setConfirmResign] = useState(false);
  const [drawOffered, setDrawOffered] = useState(false);

  const [roomCode, setRoomCode] = useState<string>('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [p2pStatus, setP2pStatus] = useState<'idle' | 'waiting' | 'connected'>('idle');
  const [opponentName, setOpponentName] = useState('Opponent');
  const [opponentElo, setOpponentElo] = useState(1200);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: string; text: string }>>([]);

  const peerRef = useRef<Peer | null>(null);
  const connRef = useRef<DataConnection | null>(null);
  const botTimeoutRef = useRef<number | null>(null);

  const selectedBot = useMemo(
    () => BOTS.find((b) => b.id === selectedBotId) || BOTS[0],
    [selectedBotId]
  );
  const selectedTc = useMemo(
    () => TIME_CONTROLS.find((t) => t.id === selectedTcId) || TIME_CONTROLS[4],
    [selectedTcId]
  );

  const finishGame = useCallback(
    (result: GameResult, reason: string, currentChess: Chess) => {
      setPhase('gameover');
      soundEngine.gameEnd();

      let eloDelta = 0;
      if (setupTab === 'bot' || setupTab === 'friend') {
        const won =
          (playerColor === 'w' && result === '1-0') ||
          (playerColor === 'b' && result === '0-1');
        const draw = result === '1/2-1/2';
        eloDelta = won ? 8 : draw ? 0 : -8;
      }

      setGameOverInfo({ result, reason, eloDelta });

      const oppName =
        setupTab === 'bot'
          ? selectedBot.name
          : setupTab === 'friend'
          ? opponentName
          : 'Local Player 2';
      const oppElo =
        setupTab === 'bot'
          ? selectedBot.elo
          : setupTab === 'friend'
          ? opponentElo
          : profile.ratings[selectedTc.category];

      const record: GameRecord = {
        id: `${Date.now()}`,
        date: new Date().toISOString(),
        mode: setupTab,
        timeControl: selectedTc.label,
        category: selectedTc.category,
        whiteName: playerColor === 'w' ? profile.username : oppName,
        whiteElo: playerColor === 'w' ? profile.ratings[selectedTc.category] : oppElo,
        blackName: playerColor === 'b' ? profile.username : oppName,
        blackElo: playerColor === 'b' ? profile.ratings[selectedTc.category] : oppElo,
        playerColor,
        result,
        termination: reason,
        pgn: currentChess.pgn(),
        opening: detectOpening(currentChess.history()),
        eloDelta,
        movesCount: Math.ceil(currentChess.history().length / 2),
      };
      onGameComplete(record);
    },
    [setupTab, playerColor, selectedBot, opponentName, opponentElo, profile, selectedTc, onGameComplete]
  );

  const startNewGame = useCallback(
    (forcedColor?: 'w' | 'b') => {
      if (botTimeoutRef.current) window.clearTimeout(botTimeoutRef.current);
      const fresh = new Chess();
      const chosenColor: 'w' | 'b' =
        forcedColor || (playAs === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : playAs);

      setChess(fresh);
      setFenHistory([fresh.fen()]);
      setSanHistory([]);
      setLastMove(null);
      setViewPly(null);
      setPlayerColor(chosenColor);
      setFlipped(chosenColor === 'b');
      setWhiteTime(selectedTc.initialSeconds);
      setBlackTime(selectedTc.initialSeconds);
      setGameOverInfo(null);
      setConfirmResign(false);
      setDrawOffered(false);
      setPhase('playing');
      soundEngine.gameStart();
    },
    [playAs, selectedTc]
  );

  const applyMove = useCallback(
    (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n', fromRemote = false): boolean => {
      if (phase !== 'playing') return false;
      const next = new Chess(chess.fen());
      try {
        const move = next.move({ from, to, promotion: promotion || 'q' });
        if (!move) {
          soundEngine.illegal();
          return false;
        }

        if (next.inCheck()) soundEngine.check();
        else if (move.captured) soundEngine.capture();
        else if (move.san === 'O-O' || move.san === 'O-O-O') soundEngine.castle();
        else if (move.promotion) soundEngine.promote();
        else soundEngine.move();

        if (move.color === 'w') {
          setWhiteTime((t) => t + selectedTc.incrementSeconds);
        } else {
          setBlackTime((t) => t + selectedTc.incrementSeconds);
        }

        setChess(next);
        setFenHistory((prev) => [...prev, next.fen()]);
        setSanHistory((prev) => [...prev, move.san]);
        setLastMove({ from: move.from, to: move.to });
        setViewPly(null);

        if (setupTab === 'local' && autoFlipLocal) {
          setFlipped(next.turn() === 'b');
        }

        if (setupTab === 'friend' && !fromRemote && connRef.current?.open) {
          connRef.current.send({ type: 'move', from, to, promotion } as P2PMessage);
        }

        if (next.isGameOver()) {
          if (next.isCheckmate()) {
            const winner: GameResult = next.turn() === 'w' ? '0-1' : '1-0';
            finishGame(winner, 'Checkmate', next);
          } else if (next.isStalemate()) {
            finishGame('1/2-1/2', 'Stalemate', next);
          } else if (next.isThreefoldRepetition()) {
            finishGame('1/2-1/2', 'Threefold Repetition', next);
          } else {
            finishGame('1/2-1/2', 'Draw', next);
          }
        }

        return true;
      } catch {
        soundEngine.illegal();
        return false;
      }
    },
    [phase, chess, selectedTc.incrementSeconds, setupTab, autoFlipLocal, finishGame]
  );

  useEffect(() => {
    if (phase !== 'playing' || setupTab !== 'bot') return;
    if (chess.turn() === playerColor || chess.isGameOver()) return;

    botTimeoutRef.current = window.setTimeout(() => {
      const best = findBestMove(chess.fen(), selectedBot.depth, selectedBot.blunderRate);
      if (best) {
        applyMove(best.from, best.to, best.promotion as 'q' | 'r' | 'b' | 'n' | undefined);
      }
    }, 350);

    return () => {
      if (botTimeoutRef.current) window.clearTimeout(botTimeoutRef.current);
    };
  }, [phase, setupTab, chess, playerColor, selectedBot, applyMove]);

  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = window.setInterval(() => {
      if (chess.turn() === 'w') {
        setWhiteTime((t) => {
          if (t <= 1) {
            finishGame('0-1', 'Timeout', chess);
            return 0;
          }
          if (t === 11) soundEngine.lowTime();
          return t - 1;
        });
      } else {
        setBlackTime((t) => {
          if (t <= 1) {
            finishGame('1-0', 'Timeout', chess);
            return 0;
          }
          if (t === 11) soundEngine.lowTime();
          return t - 1;
        });
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [phase, chess, finishGame]);

  const setupConnection = useCallback(
    (conn: DataConnection, isHost: boolean) => {
      connRef.current = conn;
      conn.on('open', () => {
        setP2pStatus('connected');
        onToast('Opponent connected!', 'success');
        if (isHost) {
          const chosenColor: 'w' | 'b' =
            playAs === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : playAs;
          conn.send({
            type: 'init',
            tcId: selectedTcId,
            hostColor: chosenColor,
            hostName: profile.username,
            hostElo: profile.ratings[selectedTc.category],
          } as P2PMessage);
          startNewGame(chosenColor);
        }
      });

      conn.on('data', (raw) => {
        const msg = raw as P2PMessage;
        if (msg.type === 'init' && !isHost) {
          if (msg.tcId) setSelectedTcId(msg.tcId);
          if (msg.hostName) setOpponentName(msg.hostName);
          if (msg.hostElo) setOpponentElo(msg.hostElo);
          const guestColor: 'w' | 'b' = msg.hostColor === 'w' ? 'b' : 'w';
          startNewGame(guestColor);
        } else if (msg.type === 'move' && msg.from && msg.to) {
          applyMove(msg.from, msg.to, msg.promotion, true);
        } else if (msg.type === 'resign') {
          const winner: GameResult = playerColor === 'w' ? '1-0' : '0-1';
          finishGame(winner, 'Opponent Resigned', chess);
        } else if (msg.type === 'draw_offer') {
          setDrawOffered(true);
          onToast('Opponent offered a draw', 'info');
        } else if (msg.type === 'draw_accept') {
          finishGame('1/2-1/2', 'Draw by Agreement', chess);
        } else if (msg.type === 'chat' && msg.text) {
          setChatMessages((prev) => [...prev, { sender: opponentName, text: msg.text! }]);
        }
      });

      conn.on('close', () => {
        setP2pStatus('idle');
        onToast('Opponent disconnected', 'warning');
      });
    },
    [playAs, selectedTcId, profile, selectedTc.category, startNewGame, applyMove, playerColor, finishGame, chess, opponentName, onToast]
  );

  const createP2PRoom = () => {
    if (peerRef.current) peerRef.current.destroy();
    const code = `ca-${Math.random().toString(36).substring(2, 8)}`;
    const peer = new Peer(code);
    peerRef.current = peer;
    setRoomCode(code);
    setP2pStatus('waiting');

    peer.on('connection', (conn) => {
      setupConnection(conn, true);
    });
    peer.on('error', () => {
      onToast('Connection error. Try again.', 'error');
      setP2pStatus('idle');
    });
  };

  const joinP2PRoom = () => {
    const code = joinCodeInput.trim();
    if (!code) return;
    if (peerRef.current) peerRef.current.destroy();
    const peer = new Peer();
    peerRef.current = peer;
    peer.on('open', () => {
      const conn = peer.connect(code);
      setupConnection(conn, false);
    });
    peer.on('error', () => {
      onToast('Could not find room code', 'error');
    });
  };

  useEffect(() => {
    return () => {
      if (peerRef.current) peerRef.current.destroy();
    };
  }, []);

  const displayedFen = viewPly !== null ? fenHistory[viewPly] : chess.fen();
  const material = useMemo(() => computeMaterial(new Chess(displayedFen)), [displayedFen]);
  const openingName = useMemo(() => detectOpening(sanHistory), [sanHistory]);

  const topIsBlack = !flipped;
  const topName =
    setupTab === 'bot'
      ? selectedBot.name
      : setupTab === 'friend'
      ? opponentName
      : topIsBlack
      ? 'Black'
      : 'White';
  const topElo =
    setupTab === 'bot'
      ? selectedBot.elo
      : setupTab === 'friend'
      ? opponentElo
      : profile.ratings[selectedTc.category];
  const topAvatar = setupTab === 'bot' ? selectedBot.avatar : '👤';

  const bottomName = setupTab === 'local' ? (topIsBlack ? 'White' : 'Black') : profile.username;
  const bottomElo = profile.ratings[selectedTc.category];
  const bottomAvatar = profile.avatar;

  const movePairs = useMemo(() => {
    const pairs: Array<{ num: number; w?: string; b?: string; wPly: number; bPly: number }> = [];
    for (let i = 0; i < sanHistory.length; i += 2) {
      pairs.push({
        num: i / 2 + 1,
        w: sanHistory[i],
        b: sanHistory[i + 1],
        wPly: i + 1,
        bPly: i + 2,
      });
    }
    return pairs;
  }, [sanHistory]);

  const sendChat = (text: string) => {
    if (!text.trim()) return;
    setChatMessages((prev) => [...prev, { sender: 'You', text }]);
    if (connRef.current?.open) {
      connRef.current.send({ type: 'chat', text } as P2PMessage);
    }
    setChatInput('');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-4 grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
      <div className="w-full max-w-[min(640px,calc(100vh-11rem))] mx-auto flex flex-col gap-2">
        <PlayerBar
          name={topName}
          elo={topElo}
          avatar={topAvatar}
          timeSeconds={topIsBlack ? blackTime : whiteTime}
          isActive={phase === 'playing' && chess.turn() === (topIsBlack ? 'b' : 'w')}
          materialAdvantage={topIsBlack ? material.bAdv : material.wAdv}
          capturedPieces={topIsBlack ? material.capturedByBlack : material.capturedByWhite}
        />

        <div className="relative">
          <ChessBoard
            fen={displayedFen}
            onMove={(from, to, promo) => applyMove(from, to, promo)}
            flipped={flipped}
            disabled={phase !== 'playing' || viewPly !== null}
            themeId={boardTheme}
            lastMove={lastMove}
            playerColor={setupTab === 'local' ? 'both' : playerColor}
          />

          {phase === 'gameover' && gameOverInfo && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center z-40 p-4">
              <div className="bg-[#262421] border border-white/15 rounded-xl p-6 w-full max-w-sm shadow-2xl text-center flex flex-col gap-4">
                <div>
                  <div className="text-2xl font-extrabold text-white">
                    {gameOverInfo.result === '1/2-1/2'
                      ? 'Draw'
                      : (playerColor === 'w' && gameOverInfo.result === '1-0') ||
                        (playerColor === 'b' && gameOverInfo.result === '0-1')
                      ? 'You Won!'
                      : setupTab === 'local'
                      ? gameOverInfo.result === '1-0'
                        ? 'White Won!'
                        : 'Black Won!'
                      : 'You Lost'}
                  </div>
                  <div className="text-xs text-[#C3C2C0] mt-1">by {gameOverInfo.reason}</div>
                </div>

                {gameOverInfo.eloDelta !== 0 && (
                  <div className="flex justify-center">
                    <span
                      className={`px-3 py-1 rounded-full font-mono text-sm font-bold ${
                        gameOverInfo.eloDelta > 0
                          ? 'bg-[#81B64C]/20 text-[#81B64C]'
                          : 'bg-[#CA3431]/20 text-[#CA3431]'
                      }`}
                    >
                      {gameOverInfo.eloDelta > 0 ? `+${gameOverInfo.eloDelta}` : gameOverInfo.eloDelta} Elo
                    </span>
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => onNavigate('/analysis', { reviewPgn: chess.pgn() })}
                    className="w-full py-2.5 rounded-lg bg-[#81B64C] hover:bg-[#95CC5E] text-white font-bold text-sm border-b-4 border-[#45753C] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LineChart className="w-4 h-4" /> Game Review
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => startNewGame()}
                      className="py-2 rounded-lg bg-[#3C3A37] hover:bg-[#4A4844] text-white font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" /> Rematch
                    </button>
                    <button
                      onClick={() => setPhase('setup')}
                      className="py-2 rounded-lg bg-[#3C3A37] hover:bg-[#4A4844] text-white font-semibold text-sm cursor-pointer"
                    >
                      New Game
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <PlayerBar
          name={bottomName}
          elo={bottomElo}
          avatar={bottomAvatar}
          timeSeconds={topIsBlack ? whiteTime : blackTime}
          isActive={phase === 'playing' && chess.turn() === (topIsBlack ? 'w' : 'b')}
          materialAdvantage={topIsBlack ? material.wAdv : material.bAdv}
          capturedPieces={topIsBlack ? material.capturedByWhite : material.capturedByBlack}
        />
      </div>

      <div className="bg-[#262421] rounded-xl border border-white/10 lg:h-[min(640px,calc(100vh-5rem))] flex flex-col overflow-hidden">
        {phase === 'setup' ? (
          <div className="flex flex-col h-full">
            <div className="grid grid-cols-3 border-b border-white/10 bg-[#1F1E1B]">
              {[
                { id: 'bot', label: 'Play Bots', icon: <Bot className="w-4 h-4" /> },
                { id: 'friend', label: 'Play Friend', icon: <Users className="w-4 h-4" /> },
                { id: 'local', label: 'Pass & Play', icon: <MonitorSmartphone className="w-4 h-4" /> },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSetupTab(t.id as PlayMode)}
                  className={`py-3 text-xs font-bold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                    setupTab === t.id
                      ? 'border-[#81B64C] text-white bg-[#262421]'
                      : 'border-transparent text-[#8B8987] hover:text-white'
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
              {setupTab === 'bot' && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    {BOTS.map((bot) => {
                      const selected = bot.id === selectedBotId;
                      return (
                        <button
                          key={bot.id}
                          onClick={() => setSelectedBotId(bot.id)}
                          className={`p-3 rounded-xl bg-[#1F1E1B] text-left transition-all cursor-pointer ${
                            selected
                              ? 'ring-2 ring-[#81B64C]'
                              : 'border border-white/5 hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xl">{bot.avatar}</span>
                            <div>
                              <div className="text-xs font-bold text-white">{bot.name}</div>
                              <div className="text-[11px] font-mono text-[#81B64C]">{bot.elo}</div>
                            </div>
                          </div>
                          <p className="text-[11px] text-[#8B8987] line-clamp-2">{bot.bio}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#C3C2C0] mb-1.5">
                      Time Control
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {TIME_CONTROLS.map((tc) => (
                        <button
                          key={tc.id}
                          onClick={() => setSelectedTcId(tc.id)}
                          className={`px-2.5 py-1.5 rounded-lg font-mono text-xs font-bold cursor-pointer ${
                            selectedTcId === tc.id
                              ? 'bg-[#81B64C] text-white'
                              : 'bg-[#1F1E1B] text-[#C3C2C0] hover:bg-[#3C3A37]'
                          }`}
                        >
                          {tc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#C3C2C0] mb-1.5">
                      Play As
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['w', 'random', 'b'] as const).map((c) => (
                        <button
                          key={c}
                          onClick={() => setPlayAs(c)}
                          className={`py-2 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                            playAs === c
                              ? 'bg-[#81B64C] text-white'
                              : 'bg-[#1F1E1B] text-[#C3C2C0] hover:bg-[#3C3A37]'
                          }`}
                        >
                          {c === 'w' ? 'White' : c === 'b' ? 'Black' : 'Random'}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {setupTab === 'friend' && (
                <div className="flex flex-col gap-5">
                  <div className="bg-[#1F1E1B] rounded-xl p-4 border border-white/5 flex flex-col gap-3">
                    <h3 className="text-sm font-bold text-white">Create Room</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {TIME_CONTROLS.slice(2, 6).map((tc) => (
                        <button
                          key={tc.id}
                          onClick={() => setSelectedTcId(tc.id)}
                          className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold cursor-pointer ${
                            selectedTcId === tc.id
                              ? 'bg-[#81B64C] text-white'
                              : 'bg-[#262421] text-[#C3C2C0]'
                          }`}
                        >
                          {tc.label}
                        </button>
                      ))}
                    </div>
                    {p2pStatus === 'idle' ? (
                      <button
                        onClick={createP2PRoom}
                        className="w-full py-2.5 rounded-lg bg-[#81B64C] hover:bg-[#95CC5E] text-white font-bold text-sm border-b-4 border-[#45753C] cursor-pointer"
                      >
                        Generate Room Code
                      </button>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2">
                          <code className="flex-1 bg-[#262421] px-3 py-2 rounded-lg font-mono text-sm text-[#81B64C] border border-white/10">
                            {roomCode}
                          </code>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(roomCode);
                              onToast('Room code copied!', 'success');
                            }}
                            className="p-2 rounded-lg bg-[#3C3A37] hover:bg-[#4A4844] text-white cursor-pointer"
                            title="Copy Room Code"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="text-xs text-[#F7C631] animate-pulse font-medium">
                          Waiting for opponent to join...
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="bg-[#1F1E1B] rounded-xl p-4 border border-white/5 flex flex-col gap-3">
                    <h3 className="text-sm font-bold text-white">Join Room</h3>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={joinCodeInput}
                        onChange={(e) => setJoinCodeInput(e.target.value)}
                        placeholder="Enter room code..."
                        className="flex-1 bg-[#262421] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#81B64C]"
                      />
                      <button
                        onClick={joinP2PRoom}
                        className="px-4 py-2 rounded-lg bg-[#3C3A37] hover:bg-[#4A4844] text-white font-bold text-sm cursor-pointer"
                      >
                        Join
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {setupTab === 'local' && (
                <div className="flex flex-col gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#C3C2C0] mb-1.5">
                      Time Control
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {TIME_CONTROLS.map((tc) => (
                        <button
                          key={tc.id}
                          onClick={() => setSelectedTcId(tc.id)}
                          className={`px-2.5 py-1.5 rounded-lg font-mono text-xs font-bold cursor-pointer ${
                            selectedTcId === tc.id
                              ? 'bg-[#81B64C] text-white'
                              : 'bg-[#1F1E1B] text-[#C3C2C0] hover:bg-[#3C3A37]'
                          }`}
                        >
                          {tc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center justify-between bg-[#1F1E1B] p-3 rounded-lg cursor-pointer">
                    <span className="text-sm font-medium text-white">Auto-Flip Board on Turn</span>
                    <input
                      type="checkbox"
                      checked={autoFlipLocal}
                      onChange={(e) => setAutoFlipLocal(e.target.checked)}
                      className="accent-[#81B64C] w-4 h-4"
                    />
                  </label>
                </div>
              )}
            </div>

            {setupTab !== 'friend' && (
              <div className="p-4 border-t border-white/10 bg-[#1F1E1B]">
                <button
                  onClick={() => startNewGame()}
                  className="w-full py-3 rounded-lg bg-[#81B64C] hover:bg-[#95CC5E] text-white font-bold text-base border-b-4 border-[#45753C] active:translate-y-0.5 transition-all cursor-pointer"
                >
                  {setupTab === 'bot' ? 'Play' : 'Start Local Game'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col h-full">
            <div className="px-4 py-3 border-b border-white/10 bg-[#1F1E1B] flex items-center justify-between gap-2">
              <span className="px-2 py-0.5 rounded bg-[#81B64C]/20 text-[#81B64C] font-mono text-xs font-bold">
                {selectedTc.label}
              </span>
              <span className="text-xs font-medium text-[#C3C2C0] truncate">{openingName}</span>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {movePairs.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-[#8B8987]">
                  Make the first move on the board
                </div>
              ) : (
                <div className="flex flex-col text-sm font-mono">
                  {movePairs.map((pair, idx) => (
                    <div
                      key={pair.num}
                      className={`grid grid-cols-[40px_1fr_1fr] items-center px-2 py-1 rounded ${
                        idx % 2 === 0 ? 'bg-white/[0.02]' : ''
                      }`}
                    >
                      <span className="text-xs text-[#8B8987]">{pair.num}.</span>
                      <button
                        onClick={() => setViewPly(pair.wPly)}
                        className={`text-left px-2 py-0.5 rounded cursor-pointer ${
                          (viewPly ?? sanHistory.length) === pair.wPly
                            ? 'bg-[#81B64C]/30 text-white font-bold'
                            : 'text-[#C3C2C0] hover:bg-white/5'
                        }`}
                      >
                        {pair.w}
                      </button>
                      {pair.b ? (
                        <button
                          onClick={() => setViewPly(pair.bPly)}
                          className={`text-left px-2 py-0.5 rounded cursor-pointer ${
                            (viewPly ?? sanHistory.length) === pair.bPly
                              ? 'bg-[#81B64C]/30 text-white font-bold'
                              : 'text-[#C3C2C0] hover:bg-white/5'
                          }`}
                        >
                          {pair.b}
                        </button>
                      ) : (
                        <span />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-3 py-2 border-t border-white/10 bg-[#1F1E1B] flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setViewPly(0)}
                  className="p-1.5 rounded hover:bg-white/10 text-[#C3C2C0] cursor-pointer"
                  title="Start"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    setViewPly((p) => Math.max(0, (p ?? sanHistory.length) - 1))
                  }
                  className="p-1.5 rounded hover:bg-white/10 text-[#C3C2C0] cursor-pointer"
                  title="Previous"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    setViewPly((p) =>
                      p === null ? null : p + 1 >= sanHistory.length ? null : p + 1
                    )
                  }
                  className="p-1.5 rounded hover:bg-white/10 text-[#C3C2C0] cursor-pointer"
                  title="Next"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewPly(null)}
                  className="p-1.5 rounded hover:bg-white/10 text-[#C3C2C0] cursor-pointer"
                  title="Live"
                >
                  <ChevronsRight className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={() => setFlipped((f) => !f)}
                className="p-1.5 rounded hover:bg-white/10 text-[#C3C2C0] cursor-pointer"
                title="Flip Board"
              >
                <FlipVertical className="w-4 h-4" />
              </button>
            </div>

            {phase === 'playing' && (
              <div className="p-3 border-t border-white/10 flex items-center gap-2">
                {drawOffered ? (
                  <button
                    onClick={() => {
                      if (connRef.current?.open) {
                        connRef.current.send({ type: 'draw_accept' } as P2PMessage);
                      }
                      finishGame('1/2-1/2', 'Draw by Agreement', chess);
                    }}
                    className="flex-1 py-2 rounded-lg bg-[#81B64C] text-white text-xs font-bold cursor-pointer"
                  >
                    Accept Draw
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      if (setupTab === 'friend' && connRef.current?.open) {
                        connRef.current.send({ type: 'draw_offer' } as P2PMessage);
                        onToast('Draw offer sent', 'info');
                      } else {
                        finishGame('1/2-1/2', 'Draw by Agreement', chess);
                      }
                    }}
                    className="flex-1 py-2 rounded-lg bg-[#3C3A37] hover:bg-[#4A4844] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Handshake className="w-4 h-4" /> Draw
                  </button>
                )}

                {confirmResign ? (
                  <button
                    onClick={() => {
                      if (setupTab === 'friend' && connRef.current?.open) {
                        connRef.current.send({ type: 'resign' } as P2PMessage);
                      }
                      const winner: GameResult =
                        setupTab === 'local'
                          ? chess.turn() === 'w'
                            ? '0-1'
                            : '1-0'
                          : playerColor === 'w'
                          ? '0-1'
                          : '1-0';
                      finishGame(winner, 'Resignation', chess);
                    }}
                    className="flex-1 py-2 rounded-lg bg-[#CA3431] text-white text-xs font-bold cursor-pointer"
                  >
                    Confirm Resign
                  </button>
                ) : (
                  <button
                    onClick={() => setConfirmResign(true)}
                    className="flex-1 py-2 rounded-lg bg-[#3C3A37] hover:bg-[#CA3431]/80 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Flag className="w-4 h-4" /> Resign
                  </button>
                )}

                {setupTab === 'friend' && (
                  <button
                    onClick={() => setChatOpen((o) => !o)}
                    className="p-2 rounded-lg bg-[#3C3A37] hover:bg-[#4A4844] text-white cursor-pointer"
                    title="Chat"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}

            {setupTab === 'friend' && chatOpen && (
              <div className="border-t border-white/10 bg-[#1F1E1B] p-2.5 flex flex-col gap-2 max-h-44">
                <div className="flex-1 overflow-y-auto text-xs flex flex-col gap-1">
                  {chatMessages.map((m, i) => (
                    <div key={i}>
                      <span className="font-bold text-[#81B64C]">{m.sender}: </span>
                      <span className="text-[#C3C2C0]">{m.text}</span>
                    </div>
                  ))}
                </div>
                <div className="flex gap-1">
                  {['Good luck!', 'GG!'].map((preset) => (
                    <button
                      key={preset}
                      onClick={() => sendChat(preset)}
                      className="px-2 py-0.5 rounded bg-[#262421] text-[10px] text-[#C3C2C0] hover:text-white cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendChat(chatInput)}
                    placeholder="Say something..."
                    className="flex-1 bg-[#262421] rounded px-2 py-1 text-xs text-white focus:outline-none"
                  />
                  <button
                    onClick={() => sendChat(chatInput)}
                    className="p-1.5 rounded bg-[#81B64C] text-white cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
