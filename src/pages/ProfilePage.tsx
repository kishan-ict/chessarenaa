import React, { useState } from 'react';
import { Zap, Flame, Clock, Puzzle, Trash2, Check } from 'lucide-react';
import { BOARD_THEMES, BoardThemeId, GameRecord, PlayerProfile } from '../types/chess';

interface ProfilePageProps {
  profile: PlayerProfile;
  games: GameRecord[];
  onUpdateProfile: (next: PlayerProfile) => void;
  onResetData: () => void;
  onToast: (text: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

const AVATARS = ['♟️', '♞', '♝', '♜', '♛', '♚', '🦊', '🦁', '🦉'];

export const ProfilePage: React.FC<ProfilePageProps> = ({
  profile,
  games,
  onUpdateProfile,
  onResetData,
  onToast,
}) => {
  const [username, setUsername] = useState(profile.username);
  const [confirmReset, setConfirmReset] = useState(false);

  const saveUsername = () => {
    if (!username.trim()) return;
    onUpdateProfile({ ...profile, username: username.trim() });
    onToast('Profile saved', 'success');
  };

  return (
    <div className="max-w-[1100px] mx-auto p-4 sm:p-6 flex flex-col gap-6">
      <div className="bg-[#262421] border border-white/10 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#1F1E1B] border border-white/10 flex items-center justify-center text-4xl">
            {profile.avatar}
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="bg-[#1F1E1B] border border-white/10 rounded-lg px-3 py-1.5 text-base font-bold text-white focus:outline-none focus:border-[#81B64C]"
              />
              <button
                onClick={saveUsername}
                className="p-2 rounded-lg bg-[#81B64C] hover:bg-[#95CC5E] text-white cursor-pointer"
                title="Save Username"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {AVATARS.map((av) => (
                <button
                  key={av}
                  onClick={() => onUpdateProfile({ ...profile, avatar: av })}
                  className={`w-7 h-7 rounded-md text-sm flex items-center justify-center cursor-pointer ${
                    profile.avatar === av ? 'bg-[#81B64C]/30 ring-1 ring-[#81B64C]' : 'bg-[#1F1E1B]'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="text-sm text-[#8B8987]">
          Total Games: <span className="font-mono font-bold text-white">{games.length}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Bullet', val: profile.ratings.bullet, icon: <Zap className="w-5 h-5 text-[#F7C631]" /> },
          { label: 'Blitz', val: profile.ratings.blitz, icon: <Flame className="w-5 h-5 text-[#E58F2A]" /> },
          { label: 'Rapid', val: profile.ratings.rapid, icon: <Clock className="w-5 h-5 text-[#81B64C]" /> },
          { label: 'Puzzles', val: profile.ratings.puzzles, icon: <Puzzle className="w-5 h-5 text-[#1BADA6]" /> },
        ].map((r) => (
          <div
            key={r.label}
            className="bg-[#262421] border border-white/10 rounded-xl p-4 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#C3C2C0]">{r.label}</span>
              {r.icon}
            </div>
            <div className="text-2xl font-mono font-bold text-white tabular-nums">{r.val}</div>
          </div>
        ))}
      </div>

      <div className="bg-[#262421] border border-white/10 rounded-xl p-6 flex flex-col gap-5">
        <h2 className="text-base font-bold text-white">Board Theme</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
            const theme = BOARD_THEMES[id];
            const active = profile.boardTheme === id;
            return (
              <button
                key={id}
                onClick={() => onUpdateProfile({ ...profile, boardTheme: id })}
                className={`p-3 rounded-xl bg-[#1F1E1B] flex flex-col items-center gap-2 cursor-pointer ${
                  active ? 'ring-2 ring-[#81B64C]' : 'border border-white/5 hover:border-white/20'
                }`}
              >
                <div className="w-12 h-12 rounded overflow-hidden grid grid-cols-2 grid-rows-2">
                  <div style={{ backgroundColor: theme.light }} />
                  <div style={{ backgroundColor: theme.dark }} />
                  <div style={{ backgroundColor: theme.dark }} />
                  <div style={{ backgroundColor: theme.light }} />
                </div>
                <span className="text-xs font-semibold text-white">{theme.name}</span>
              </button>
            );
          })}
        </div>

        <div className="pt-4 border-t border-white/10 flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-[#CA3431]">Danger Zone</div>
            <div className="text-xs text-[#8B8987]">Clear all local ratings and game archive</div>
          </div>
          {confirmReset ? (
            <button
              onClick={() => {
                onResetData();
                setConfirmReset(false);
                onToast('All local data reset', 'info');
              }}
              className="px-4 py-2 rounded-lg bg-[#CA3431] text-white text-xs font-bold cursor-pointer"
            >
              Confirm Reset
            </button>
          ) : (
            <button
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2 rounded-lg bg-[#3C3A37] hover:bg-[#CA3431] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Reset Data
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
