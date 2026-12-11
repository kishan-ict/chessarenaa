// Chess engine hook
// Uses the static chess engine for move analysis and evaluation
// No web worker needed - engine runs in main thread for simplicity

import { useRef, useState, useEffect } from 'react';
import { searchPosition, getBestMove, type AnalysisResult } from '../engine/chessEngine';

export interface EngineAnalysis {
  evaluation: number; // Centipawns from white's perspective
  bestMove: string;
  depth: number;
  time: number;
  pv: string[];
}

export const useEngineWorker = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState<EngineAnalysis | null>(null);

  useEffect(() => {
    // Engine is initialized and ready to use
    setIsInitialized(true);
  }, []);

  const analyzePosition = (fen: string, depth: number = 10): void => {
    try {
      const result: AnalysisResult = searchPosition(
        new (window as any).Chess ? window.Chess : require('chess.js'),
        { depth }
      );
      
      // Convert to our interface
      const analysis: EngineAnalysis = {
        evaluation: result.evaluation,
        bestMove: result.bestMove,
        depth: result.depth,
        time: result.time,
        pv: result.pv,
      };
      
      setLastAnalysis(analysis);
    } catch (e) {
      console.error('Engine analysis error:', e);
    }
  };

  const getBestMove = (fen: string, depth: number = 10): string | null => {
    try {
      const bestMove = getBestMove(fen, depth);
      return bestMove || null;
    } catch (e) {
      console.error('Best move error:', e);
      return null;
    }
  };

  return { analyzePosition, getBestMove, isInitialized, lastAnalysis };
};