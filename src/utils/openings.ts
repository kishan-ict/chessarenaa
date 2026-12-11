const OPENINGS: Array<{ moves: string[]; name: string }> = [
  { moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'], name: 'Sicilian Defense: Najdorf' },
  { moves: ['e4', 'c5'], name: 'Sicilian Defense' },
  { moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'], name: 'Ruy Lopez' },
  { moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'], name: 'Italian Game' },
  { moves: ['e4', 'e5', 'Nf3', 'Nf6'], name: "Petrov's Defense" },
  { moves: ['e4', 'e5', 'f4'], name: "King's Gambit" },
  { moves: ['e4', 'e6'], name: 'French Defense' },
  { moves: ['e4', 'c6'], name: 'Caro-Kann Defense' },
  { moves: ['e4', 'd5'], name: 'Scandinavian Defense' },
  { moves: ['d4', 'd5', 'c4'], name: "Queen's Gambit" },
  { moves: ['d4', 'd5', 'Bf4'], name: 'London System' },
  { moves: ['d4', 'Nf6', 'c4', 'g6'], name: "King's Indian Defense" },
  { moves: ['d4', 'Nf6', 'c4', 'e6'], name: 'Nimzo / Queen’s Indian' },
  { moves: ['c4'], name: 'English Opening' },
  { moves: ['Nf3'], name: 'Réti Opening' },
  { moves: ['e4'], name: "King's Pawn Opening" },
  { moves: ['d4'], name: "Queen's Pawn Opening" },
];

export function detectOpening(sanHistory: string[]): string {
  if (sanHistory.length === 0) return 'Starting Position';
  for (const op of OPENINGS) {
    if (sanHistory.length >= op.moves.length) {
      let match = true;
      for (let i = 0; i < op.moves.length; i++) {
        if (sanHistory[i] !== op.moves[i]) {
          match = false;
          break;
        }
      }
      if (match) return op.name;
    }
  }
  return 'Custom / Irregular Opening';
}
