export type RoutePath = '/' | '/play' | '/puzzles' | '/analysis' | '/archive' | '/profile';

export type PlayMode = 'bot' | 'friend' | 'local';

export type BoardThemeId = 'classic' | 'walnut' | 'ocean' | 'slate';

export interface BoardTheme {
  id: BoardThemeId;
  name: string;
  light: string;
  dark: string;
  highlightLight: string;
  highlightDark: string;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardTheme> = {
  classic: {
    id: 'classic',
    name: 'Classic Green',
    light: '#EEEED2',
    dark: '#769656',
    highlightLight: '#F7F769',
    highlightDark: '#BACA2B',
  },
  walnut: {
    id: 'walnut',
    name: 'Walnut Wood',
    light: '#F0D9B5',
    dark: '#B58863',
    highlightLight: '#F7EC74',
    highlightDark: '#DAC34B',
  },
  ocean: {
    id: 'ocean',
    name: 'Ocean Blue',
    light: '#DEE3E6',
    dark: '#8CA2AD',
    highlightLight: '#F7F769',
    highlightDark: '#BACA2B',
  },
  slate: {
    id: 'slate',
    name: 'Tournament Slate',
    light: '#D9DCE0',
    dark: '#5C6B7A',
    highlightLight: '#F7F769',
    highlightDark: '#BACA2B',
  },
};

export interface TimeControl {
  id: string;
  label: string;
  category: 'bullet' | 'blitz' | 'rapid';
  initialSeconds: number;
  incrementSeconds: number;
}

export const TIME_CONTROLS: TimeControl[] = [
  { id: '1+0', label: '1+0', category: 'bullet', initialSeconds: 60, incrementSeconds: 0 },
  { id: '2+1', label: '2+1', category: 'bullet', initialSeconds: 120, incrementSeconds: 1 },
  { id: '3+0', label: '3+0', category: 'blitz', initialSeconds: 180, incrementSeconds: 0 },
  { id: '3+2', label: '3+2', category: 'blitz', initialSeconds: 180, incrementSeconds: 2 },
  { id: '5+0', label: '5+0', category: 'blitz', initialSeconds: 300, incrementSeconds: 0 },
  { id: '10+0', label: '10+0', category: 'rapid', initialSeconds: 600, incrementSeconds: 0 },
  { id: '15+10', label: '15+10', category: 'rapid', initialSeconds: 900, incrementSeconds: 10 },
];

export interface BotProfile {
  id: string;
  name: string;
  elo: number;
  avatar: string;
  bio: string;
  depth: number;
  blunderRate: number;
}

export type GameResult = '1-0' | '0-1' | '1/2-1/2';

export interface GameRecord {
  id: string;
  date: string;
  mode: PlayMode;
  timeControl: string;
  category: 'bullet' | 'blitz' | 'rapid';
  whiteName: string;
  whiteElo: number;
  blackName: string;
  blackElo: number;
  playerColor: 'w' | 'b';
  result: GameResult;
  termination: string;
  pgn: string;
  opening: string;
  eloDelta: number;
  movesCount: number;
}

export interface PlayerProfile {
  username: string;
  avatar: string;
  ratings: {
    bullet: number;
    blitz: number;
    rapid: number;
    puzzles: number;
  };
  puzzleStreak: number;
  puzzleBestStreak: number;
  puzzleRushBest: number;
  soundMuted: boolean;
  boardTheme: BoardThemeId;
}

export type MoveClassification =
  | 'brilliant'
  | 'best'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface AnalysisMove {
  ply: number;
  san: string;
  fen: string;
  evalCp: number;
  mateIn?: number;
  classification: MoveClassification;
  bestMoveSan?: string;
}

export interface PuzzleItem {
  id: string;
  title: string;
  rating: number;
  theme: string;
  fen: string;
  moves: string[];
}

export interface ToastMessage {
  id: string;
  text: string;
  type?: 'info' | 'success' | 'warning' | 'error';
}
