import { GameRecord, PlayerProfile } from '../types/chess';

const PROFILE_KEY = 'chessarena_profile_v1';
const GAMES_KEY = 'chessarena_games_v1';

const DEFAULT_PROFILE: PlayerProfile = {
  username: 'Grandmaster_You',
  avatar: '♟️',
  ratings: {
    bullet: 1000,
    blitz: 1200,
    rapid: 1250,
    puzzles: 1100,
  },
  puzzleStreak: 0,
  puzzleBestStreak: 0,
  puzzleRushBest: 0,
  soundMuted: false,
  boardTheme: 'classic',
};

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function loadGames(): GameRecord[] {
  try {
    const raw = localStorage.getItem(GAMES_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as GameRecord[];
  } catch {
    return [];
  }
}

export function saveGame(game: GameRecord): GameRecord[] {
  const existing = loadGames();
  const updated = [game, ...existing].slice(0, 100);
  try {
    localStorage.setItem(GAMES_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function clearGames(): void {
  localStorage.removeItem(GAMES_KEY);
}
