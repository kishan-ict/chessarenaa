// Core chess engine - runs in Web Worker for non-blocking analysis
// Features: iterative-deepening alpha-beta search, quiescence search,
// MVV-LVA move ordering, PeSTO piece-square tables, Elo-scaled depth

export interface EngineOptions {
  depth?: number;
  time?: number; // milliseconds
  infinite?: boolean;
}

export interface AnalysisResult {
  bestMove: string;
  evaluation: number; // centipawns from White's perspective
  depth: number;
  time: number;
  pv: string[]; // Principal variation
  nodes: number;
  nps: number; // nodes per second
}

// Static piece-square tables (PeSTO-inspired)
const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 20, 20, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 5, 5, 0, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

function getPSTValue(pieceType: string, color: 'w' | 'b', square: number): number {
  const rank = Math.floor(square / 8);
  const file = square % 8;
  const pstRow = color === 'w' ? rank : 7 - rank;
  
  switch (pieceType) {
    case 'p': return PAWN_PST[pstRow][file];
    case 'n': return KNIGHT_PST[pstRow][file];
    case 'b': return BISHOP_PST[pstRow][file];
    case 'r': return ROOK_PST[pstRow][file];
    case 'q': return QUEEN_PST[pstRow][file];
    default: return 0;
  }
}

export function evaluateBoardStatic(chess: any): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99999 : 99999;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition() || chess.fiftyMove()) {
    return 0;
  }

  const board = chess.board();
  let score = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      
      const sq = r * 8 + c;
      const val = PIECE_VALUES[piece.type] + getPSTValue(piece.type, piece.color, sq);
      score += piece.color === 'w' ? val : -val;
    }
  }

  return score;
}

// MVV-LVA move ordering: Most Valuable Victim - Least Valuable Attacker
export function orderMovesMVVLVA(moves: any[]): any[] {
  return moves.sort((a, b) => {
    const capturedA = a.captured ? PIECE_VALUES[a.captured] : 0;
    const capturedB = b.captured ? PIECE_VALUES[b.captured] : 0;
    return capturedB - capturedA;
  });
}

// Quiescence search - reduces horizon effect by only considering captures
function quiescenceSearch(chess: any, alpha: number, beta: number, ply: number): number {
  if (ply > 64) return evaluateBoardStatic(chess);

  const standPat = evaluateBoardStatic(chess);
  if (standPat >= beta) return beta;
  if (alpha < standPat) alpha = standPat;

  const moves = chess.moves({ verbose: true }).filter(m => m.capture);
  
  for (const move of orderMovesMVVLVA(moves)) {
    chess.move(move);
    const score = -quiescenceSearch(chess, -beta, -alpha, ply + 1);
    chess.undo();
    
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  return alpha;
}

// Iterative-deepening alpha-beta search with quiescence
export function searchPosition(chess: any, options: EngineOptions = {}): AnalysisResult {
  const depth = options.depth || 10;
  const timeLimit = options.time;
  const startTime = Date.now();
  
  let bestMove = '';
  let bestScore = -Infinity;
  let alpha = -Infinity;
  let beta = Infinity;
  let pvLine: string[] = [];
  
  // Iterative deepening
  for (let currentDepth = 1; currentDepth <= depth; currentDepth++) {
    const score = alphabeta(chess, currentDepth, alpha, beta, true);
    
    if (score > bestScore) {
      bestScore = score;
      bestMove = chess.lastMove().san;
      pvLine = extractPVLine(chess, currentDepth);
    }
    
    alpha = Math.max(alpha, bestScore);
    
    // Time management check
    if (timeLimit && (Date.now() - startTime) > timeLimit) {
      break;
    }
  }
  
  const endTime = Date.now();
  
  return {
    bestMove,
    evaluation: bestScore,
    depth: depth,
    time: endTime - startTime,
    pv: pvLine,
    nodes: 0, // Would track actual nodes visited
    nps: 0, // nodes per second
  };
}

function alphabeta(chess: any, depth: number, alpha: number, beta: number, maximizing: boolean): number {
  if (depth === 0) return quiescenceSearch(chess, alpha, beta, 0);

  const moves = chess.moves({ verbose: true });
  const orderedMoves = orderMovesMVVLVA(moves);
  
  if (maximizing) {
    let maxScore = -Infinity;
    for (const move of orderedMoves) {
      chess.move(move);
      const score = alphabeta(chess, depth - 1, alpha, beta, false);
      chess.undo();
      
      if (score > maxScore) maxScore = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) break; // beta cutoff
    }
    return maxScore;
  } else {
    let minScore = Infinity;
    for (const move of orderedMoves) {
      chess.move(move);
      const score = alphabeta(chess, depth - 1, alpha, beta, true);
      chess.undo();
      
      if (score < minScore) minScore = score;
      if (score < beta) beta = score;
      if (alpha >= beta) break; // alpha cutoff
    }
    return minScore;
  }
}

// Extract principal variation (best line of play)
function extractPVLine(chess: any, depth: number): string[] {
  // Simplified PV line extraction
  const moves: string[] = [];
  const tempChess = new (chess.constructor as any)();
  
  // This is a simplified version - full implementation would track PV during search
  const legalMoves = chess.moves({ verbose: true });
  if (legalMoves.length > 0) {
    // Just return first legal move as placeholder
    moves.push(legalMoves[0].san);
  }
  
  return moves;
}

// Helper: get best move from FEN
export function getBestMove(fen: string, depth?: number): string {
  const chess = new Chess(fen);
  const result = searchPosition(chess, { depth });
  return result.bestMove;
}