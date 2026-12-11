import React, { useState, useMemo } from 'react';
import { Chess, Square } from 'chess.js';
import { BOARD_THEMES, BoardThemeId } from '../types/chess';
import { ChessPiece } from './ChessPiece';

interface ChessBoardProps {
  fen: string;
  onMove: (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n') => boolean;
  flipped?: boolean;
  disabled?: boolean;
  themeId?: BoardThemeId;
  lastMove?: { from: Square; to: Square } | null;
  playerColor?: 'w' | 'b' | 'both';
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  onMove,
  flipped = false,
  disabled = false,
  themeId = 'classic',
  lastMove = null,
  playerColor = 'both',
}) => {
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);

  const theme = BOARD_THEMES[themeId] || BOARD_THEMES.classic;

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const board = chess.board();
  const turn = chess.turn();
  const inCheck = chess.inCheck();

  const legalMovesForSelected = useMemo(() => {
    if (!selectedSquare || disabled) return [];
    return chess.moves({ square: selectedSquare, verbose: true });
  }, [chess, selectedSquare, disabled]);

  const legalTargetMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const m of legalMovesForSelected) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [legalMovesForSelected]);

  const canInteractWithTurn = playerColor === 'both' || playerColor === turn;

  const tryMove = (from: Square, to: Square) => {
    if (disabled || !canInteractWithTurn) return false;
    const moves = chess.moves({ square: from, verbose: true });
    const matching = moves.filter((m) => m.to === to);
    if (matching.length === 0) return false;

    if (matching.some((m) => m.promotion)) {
      setPendingPromotion({ from, to });
      return true;
    }

    const ok = onMove(from, to);
    if (ok) {
      setSelectedSquare(null);
    }
    return ok;
  };

  const handleSquareClick = (sq: Square) => {
    if (disabled || !canInteractWithTurn) return;

    if (selectedSquare === sq) {
      setSelectedSquare(null);
      return;
    }

    if (selectedSquare && legalTargetMap.has(sq)) {
      tryMove(selectedSquare, sq);
      return;
    }

    const piece = chess.get(sq);
    if (piece && piece.color === turn) {
      setSelectedSquare(sq);
    } else {
      setSelectedSquare(null);
    }
  };

  const handleDragStart = (e: React.DragEvent, sq: Square) => {
    if (disabled || !canInteractWithTurn) {
      e.preventDefault();
      return;
    }
    const piece = chess.get(sq);
    if (!piece || piece.color !== turn) {
      e.preventDefault();
      return;
    }
    setSelectedSquare(sq);
    e.dataTransfer.setData('text/plain', sq);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e: React.DragEvent, toSq: Square) => {
    e.preventDefault();
    if (disabled || !canInteractWithTurn) return;
    const fromSq = e.dataTransfer.getData('text/plain') as Square;
    if (fromSq && fromSq !== toSq) {
      tryMove(fromSq, toSq);
    }
  };

  const displayRanks = flipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = flipped ? [...FILES].reverse() : FILES;

  return (
    <div className="relative w-full aspect-square rounded overflow-hidden shadow-2xl select-none bg-[#262421]">
      <div className="grid grid-cols-8 grid-rows-8 w-full h-full">
        {displayRanks.map((rank, rIdx) =>
          displayFiles.map((file, fIdx) => {
            const sq = `${file}${rank}` as Square;
            const boardRow = RANKS.indexOf(rank);
            const boardCol = FILES.indexOf(file);
            const isLight = (boardRow + boardCol) % 2 === 0;
            const piece = board[boardRow][boardCol];

            const isSelected = selectedSquare === sq;
            const isLastMove = lastMove?.from === sq || lastMove?.to === sq;
            const isLegalTarget = legalTargetMap.has(sq);
            const isCaptureTarget = legalTargetMap.get(sq) === true;
            const isKingInCheck = inCheck && piece?.type === 'k' && piece?.color === turn;

            let bgColor = isLight ? theme.light : theme.dark;
            if (isSelected || isLastMove) {
              bgColor = isLight ? theme.highlightLight : theme.highlightDark;
            }

            const coordColor = isLight ? theme.dark : theme.light;

            return (
              <div
                key={sq}
                onClick={() => handleSquareClick(sq)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, sq)}
                style={{ backgroundColor: bgColor }}
                className="relative flex items-center justify-center cursor-pointer transition-colors duration-75"
              >
                {/* Check radial glow */}
                {isKingInCheck && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: 'radial-gradient(circle, rgba(202,52,49,0.95) 0%, rgba(202,52,49,0.5) 55%, transparent 80%)',
                    }}
                  />
                )}

                {/* Rank coordinate on left edge */}
                {fIdx === 0 && (
                  <span
                    style={{ color: coordColor }}
                    className="absolute top-0.5 left-1 text-[10px] sm:text-xs font-bold leading-none pointer-events-none"
                  >
                    {rank}
                  </span>
                )}

                {/* File coordinate on bottom edge */}
                {rIdx === 7 && (
                  <span
                    style={{ color: coordColor }}
                    className="absolute bottom-0.5 right-1 text-[10px] sm:text-xs font-bold leading-none pointer-events-none"
                  >
                    {file}
                  </span>
                )}

                {/* Legal move indicator */}
                {isLegalTarget && !isCaptureTarget && (
                  <div className="w-[28%] h-[28%] rounded-full bg-black/20 pointer-events-none z-10" />
                )}
                {isLegalTarget && isCaptureTarget && (
                  <div className="absolute inset-[6%] rounded-full border-[4px] sm:border-[5px] border-black/25 pointer-events-none z-10" />
                )}

                {/* Piece */}
                {piece && (
                  <div
                    draggable={!disabled && canInteractWithTurn && piece.color === turn}
                    onDragStart={(e) => handleDragStart(e, sq)}
                    className="w-[86%] h-[86%] z-20 cursor-grab active:cursor-grabbing transition-transform duration-100 hover:scale-[1.03]"
                  >
                    <ChessPiece type={piece.type} color={piece.color} />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Promotion Modal */}
      {pendingPromotion && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-30">
          <div className="bg-[#262421] border border-white/15 rounded-xl p-3 shadow-2xl flex flex-col items-center gap-2">
            <span className="text-xs font-semibold text-[#C3C2C0] uppercase tracking-wider">
              Promote Pawn
            </span>
            <div className="flex gap-2">
              {(['q', 'r', 'b', 'n'] as const).map((promo) => (
                <button
                  key={promo}
                  onClick={() => {
                    onMove(pendingPromotion.from, pendingPromotion.to, promo);
                    setPendingPromotion(null);
                    setSelectedSquare(null);
                  }}
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg bg-[#3C3A37] hover:bg-[#81B64C] p-1.5 transition-colors cursor-pointer"
                >
                  <ChessPiece type={promo} color={turn} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
