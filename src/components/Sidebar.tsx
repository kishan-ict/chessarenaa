import React from 'react';
import {
  Home,
  Swords,
  Puzzle,
  LineChart,
  Archive,
  User,
  Volume2,
  VolumeX,
  Palette,
  Crown,
} from 'lucide-react';
import { BOARD_THEMES, BoardThemeId, RoutePath } from '../types/chess';

interface SidebarProps {
  currentRoute: RoutePath;
  onNavigate: (route: RoutePath) => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  boardTheme: BoardThemeId;
  onCycleTheme: () => void;
}

const NAV_ITEMS: Array<{ path: RoutePath; label: string; icon: React.ReactNode }> = [
  { path: '/', label: 'Home', icon: <Home className="w-5 h-5" /> },
  { path: '/play', label: 'Play', icon: <Swords className="w-5 h-5" /> },
  { path: '/puzzles', label: 'Puzzles', icon: <Puzzle className="w-5 h-5" /> },
  { path: '/analysis', label: 'Analysis', icon: <LineChart className="w-5 h-5" /> },
  { path: '/archive', label: 'Archive', icon: <Archive className="w-5 h-5" /> },
  { path: '/profile', label: 'Profile', icon: <User className="w-5 h-5" /> },
];

const MOBILE_TABS: RoutePath[] = ['/', '/play', '/puzzles', '/analysis', '/profile'];

export const Sidebar: React.FC<SidebarProps> = ({
  currentRoute,
  onNavigate,
  soundMuted,
  onToggleSound,
  boardTheme,
  onCycleTheme,
}) => {
  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex w-[210px] shrink-0 bg-[#262421] border-r border-white/10 h-screen sticky top-0 flex-col justify-between select-none">
        <div>
          {/* Brand */}
          <button
            onClick={() => onNavigate('/')}
            className="w-full px-5 py-5 flex items-center gap-2.5 text-left hover:bg-white/5 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-[#81B64C] flex items-center justify-center shadow-md border-b-2 border-[#45753C]">
              <Crown className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-white">
              Chess<span className="text-[#81B64C]">Arena</span>
            </span>
          </button>

          {/* Nav Links */}
          <nav className="mt-2 flex flex-col gap-0.5">
            {NAV_ITEMS.map((item) => {
              const active = currentRoute === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => onNavigate(item.path)}
                  className={`w-full flex items-center gap-3 px-5 py-3 text-sm font-semibold transition-all duration-150 cursor-pointer ${
                    active
                      ? 'border-l-4 border-[#81B64C] bg-white/5 text-white'
                      : 'border-l-4 border-transparent text-[#C3C2C0] hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className={active ? 'text-[#81B64C]' : 'text-[#8B8987]'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Bar */}
        <div className="p-3 border-t border-white/10 flex flex-col gap-2">
          <button
            onClick={onToggleSound}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#1F1E1B] hover:bg-[#3C3A37] text-xs font-medium text-[#C3C2C0] hover:text-white transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {soundMuted ? <VolumeX className="w-4 h-4 text-[#CA3431]" /> : <Volume2 className="w-4 h-4 text-[#81B64C]" />}
              {soundMuted ? 'Sound Muted' : 'Sound On'}
            </span>
          </button>

          <button
            onClick={onCycleTheme}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#1F1E1B] hover:bg-[#3C3A37] text-xs font-medium text-[#C3C2C0] hover:text-white transition-colors cursor-pointer"
            title="Switch Board Theme"
          >
            <span className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#81B64C]" />
              {BOARD_THEMES[boardTheme].name}
            </span>
            <span
              className="w-3.5 h-3.5 rounded-sm border border-white/20"
              style={{ backgroundColor: BOARD_THEMES[boardTheme].dark }}
            />
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-12 bg-[#262421] border-b border-white/10 z-40 px-4 flex items-center justify-between">
        <button
          onClick={() => onNavigate('/')}
          className="flex items-center gap-2 cursor-pointer"
        >
          <div className="w-7 h-7 rounded-md bg-[#81B64C] flex items-center justify-center border-b-2 border-[#45753C]">
            <Crown className="w-4 h-4 text-white" />
          </div>
          <span className="font-extrabold text-base tracking-tight text-white">
            Chess<span className="text-[#81B64C]">Arena</span>
          </span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('/archive')}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              currentRoute === '/archive' ? 'bg-white/10 text-[#81B64C]' : 'text-[#C3C2C0] hover:bg-white/5'
            }`}
            aria-label="Game Archive"
          >
            <Archive className="w-5 h-5" />
          </button>
          <button
            onClick={onToggleSound}
            className="p-2 rounded-lg text-[#C3C2C0] hover:bg-white/5 transition-colors cursor-pointer"
            aria-label="Toggle Sound"
          >
            {soundMuted ? <VolumeX className="w-5 h-5 text-[#CA3431]" /> : <Volume2 className="w-5 h-5 text-[#81B64C]" />}
          </button>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#262421] border-t border-white/10 z-40 flex items-center justify-around px-1">
        {NAV_ITEMS.filter((item) => MOBILE_TABS.includes(item.path)).map((item) => {
          const active = currentRoute === item.path;
          return (
            <button
              key={item.path}
              onClick={() => onNavigate(item.path)}
              className={`flex flex-col items-center justify-center gap-1 py-1 px-3 rounded-lg transition-colors cursor-pointer ${
                active ? 'text-[#81B64C]' : 'text-[#8B8987] hover:text-white'
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-semibold">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
