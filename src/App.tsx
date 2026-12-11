import { useState, useCallback, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { HomePage } from './pages/HomePage';
import { PlayPage } from './pages/PlayPage';
import { PuzzlesPage } from './pages/PuzzlesPage';
import { AnalysisPage } from './pages/AnalysisPage';
import { ArchivePage } from './pages/ArchivePage';
import { ProfilePage } from './pages/ProfilePage';
import {
  BOARD_THEMES,
  BoardThemeId,
  GameRecord,
  PlayerProfile,
  PlayMode,
  RoutePath,
  ToastMessage,
} from './types/chess';
import { loadGames, loadProfile, saveGame, saveProfile, clearGames } from './utils/storage';
import { soundEngine } from './utils/sound';

export function App() {
  const [route, setRoute] = useState<RoutePath>('/' as RoutePath);
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [games, setGames] = useState<GameRecord[]>(() => loadGames());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [playParams, setPlayParams] = useState<{
    mode?: PlayMode;
    botId?: string;
    tc?: string;
  }>({});
  const [reviewPgn, setReviewPgn] = useState<string | undefined>(undefined);

  useEffect(() => {
    soundEngine.muted = profile.soundMuted;
  }, [profile.soundMuted]);

  const addToast = useCallback(
    (text: string, type: ToastMessage['type'] = 'info') => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, text, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3000);
    },
    []
  );

  const handleNavigate = useCallback(
    (
      nextRoute: RoutePath,
      params?: { mode?: PlayMode; botId?: string; tc?: string; reviewPgn?: string }
    ) => {
      if (params?.mode || params?.botId || params?.tc) {
        setPlayParams({ mode: params.mode, botId: params.botId, tc: params.tc });
      }
      if (params?.reviewPgn !== undefined) {
        setReviewPgn(params.reviewPgn);
      }
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleUpdateProfile = useCallback((next: PlayerProfile) => {
    setProfile(next);
    saveProfile(next);
  }, []);

  const handleToggleSound = useCallback(() => {
    const nextMuted = !profile.soundMuted;
    soundEngine.muted = nextMuted;
    handleUpdateProfile({ ...profile, soundMuted: nextMuted });
  }, [profile, handleUpdateProfile]);

  const handleCycleTheme = useCallback(() => {
    const keys = Object.keys(BOARD_THEMES) as BoardThemeId[];
    const idx = keys.indexOf(profile.boardTheme);
    const nextTheme = keys[(idx + 1) % keys.length];
    handleUpdateProfile({ ...profile, boardTheme: nextTheme });
    addToast(`Theme: ${BOARD_THEMES[nextTheme].name}`, 'info');
  }, [profile, handleUpdateProfile, addToast]);

  const handleGameComplete = useCallback(
    (record: GameRecord) => {
      const updatedGames = saveGame(record);
      setGames(updatedGames);

      if (record.eloDelta !== 0) {
        const nextRatings = {
          ...profile.ratings,
          [record.category]: Math.max(100, profile.ratings[record.category] + record.eloDelta),
        };
        handleUpdateProfile({ ...profile, ratings: nextRatings });
      }
    },
    [profile, handleUpdateProfile]
  );

  const handleUpdatePuzzleStats = useCallback(
    (solved: boolean, rushScore?: number) => {
      const nextStreak = solved ? profile.puzzleStreak + 1 : 0;
      const nextBestStreak = Math.max(profile.puzzleBestStreak, nextStreak);
      const nextRushBest =
        rushScore !== undefined ? Math.max(profile.puzzleRushBest, rushScore) : profile.puzzleRushBest;
      const nextPuzzleElo =
        rushScore === undefined
          ? Math.max(100, profile.ratings.puzzles + (solved ? 12 : -9))
          : profile.ratings.puzzles;

      handleUpdateProfile({
        ...profile,
        ratings: { ...profile.ratings, puzzles: nextPuzzleElo },
        puzzleStreak: nextStreak,
        puzzleBestStreak: nextBestStreak,
        puzzleRushBest: nextRushBest,
      });
    },
    [profile, handleUpdateProfile]
  );

  const handleResetData = useCallback(() => {
    localStorage.clear();
    clearGames();
    setProfile(loadProfile());
    setGames([]);
  }, []);

  return (
    <div className="min-h-screen bg-[#302E2B] text-white flex flex-col lg:flex-row">
      <Sidebar
        currentRoute={route}
        onNavigate={(r) => handleNavigate(r)}
        soundMuted={profile.soundMuted}
        onToggleSound={handleToggleSound}
        boardTheme={profile.boardTheme}
        onCycleTheme={handleCycleTheme}
      />

      <main className="flex-1 pt-12 pb-16 lg:pt-0 lg:pb-0 min-w-0">
        {route === '/' && (
          <HomePage profile={profile} games={games} onNavigate={handleNavigate} />
        )}
        {route === '/play' && (
          <PlayPage
            profile={profile}
            boardTheme={profile.boardTheme}
            initialMode={playParams.mode}
            initialBotId={playParams.botId}
            initialTc={playParams.tc}
            onGameComplete={handleGameComplete}
            onNavigate={handleNavigate}
            onToast={addToast}
          />
        )}
        {route === '/puzzles' && (
          <PuzzlesPage
            profile={profile}
            boardTheme={profile.boardTheme}
            onUpdatePuzzleStats={handleUpdatePuzzleStats}
          />
        )}
        {route === '/analysis' && (
          <AnalysisPage
            boardTheme={profile.boardTheme}
            initialPgn={reviewPgn}
            onToast={addToast}
          />
        )}
        {route === '/archive' && (
          <ArchivePage games={games} onNavigate={handleNavigate} />
        )}
        {route === '/profile' && (
          <ProfilePage
            profile={profile}
            games={games}
            onUpdateProfile={handleUpdateProfile}
            onResetData={handleResetData}
            onToast={addToast}
          />
        )}
      </main>

      <ToastContainer toasts={toasts} />
    </div>
  );
}

export default App;
