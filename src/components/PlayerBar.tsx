import React from 'react';

interface PlayerBarProps {
  name: string;
  elo: number;
  avatar: string;
  timeSeconds: number;
  isActive: boolean;
  materialAdvantage?: number;
  capturedPieces?: string[];
  isBot?: boolean;
}

const PIECE_SYMBOLS: Record<string, string> = {
  p: '♟',
  n: '♞',
  b: '♝',
  r: '♜',
  q: '♛',
};

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  name,
  elo,
  avatar,
  timeSeconds,
  isActive,
  materialAdvantage = 0,
  capturedPieces = [],
}) => {
  const isUrgent = isActive && timeSeconds <= 10 && timeSeconds > 0;

  return (
    <div className="h-12 flex items-center justify-between gap-2 px-1">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 rounded-lg bg-[#262421] border border-white/10 flex items-center justify-center text-lg shrink-0">
          {avatar}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-sm text-white truncate">{name}</span>
            <span className="text-xs font-mono text-[#8B8987] tabular-nums">({elo})</span>
          </div>
          {(capturedPieces.length > 0 || materialAdvantage > 0) && (
            <div className="flex items-center gap-1 text-xs text-[#C3C2C0] leading-none mt-0.5">
              <span className="tracking-tighter">
                {capturedPieces.map((p, idx) => (
                  <span key={idx}>{PIECE_SYMBOLS[p] || ''}</span>
                ))}
              </span>
              {materialAdvantage > 0 && (
                <span className="text-[11px] font-mono text-[#8B8987] font-semibold">
                  +{materialAdvantage}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div
        className={`px-3 py-1.5 rounded-lg font-mono text-lg font-bold tabular-nums transition-colors duration-150 shrink-0 ${
          isUrgent
            ? 'clock-urgent'
            : isActive
            ? 'bg-white text-[#1F1E1B] shadow-md'
            : 'bg-[#262421] text-[#8B8987] border border-white/10'
        }`}
      >
        {formatClock(timeSeconds)}
      </div>
    </div>
  );
};
