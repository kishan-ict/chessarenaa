export const THEMES = [
  {
    id: 'classic',
    name: 'Classic Green',
    background: '#302E2B',
    lightSquares: '#81B64C',
    darkSquares: '#262421',
  },
  {
    id: 'walnut',
    name: 'Walnut Wood',
    background: '#302E2B',
    lightSquares: '#E8D5C4',
    darkSquares: '#262421',
  },
  {
    id: 'slate',
    name: 'Slate Blue',
    background: '#302E2B',
    lightSquares: '#D0E0F0',
    darkSquares: '#1A2332',
  },
  {
    id: 'midnight',
    name: 'Midnight Dark',
    background: '#302E2B',
    lightSquares: '#E0E0E0',
    darkSquares: '#2C3E50',
  },
] as const;

export const DEFAULT_THEME = 'classic';