# ChessArena

A production-grade, zero-cost, Chess.com-style web application built with React, TypeScript, Tailwind CSS, `chess.js`, `recharts`, and `peerjs`.

## Features
- **Play vs. Bots**: 6 AI bot personalities (400–2100 Elo) powered by alpha-beta minimax + piece-square tables.
- **Play a Friend (P2P)**: Zero-cost WebRTC multiplayer via `peerjs` with live clocks, chat, draw offers, and resign.
- **Pass & Play**: Local 2-player mode with optional auto-flip.
- **Tactics Puzzles & Puzzle Rush**: Rated puzzles with streak/Elo tracking and 3-minute, 3-strike Puzzle Rush.
- **Post-Game Analysis**: Evaluation bar, accuracy %, `recharts` evaluation swing chart, move classification, and FEN/PGN import & export.
- **Game Archive & Profile**: `localStorage` persistence for ratings, board themes, and game history.

## Local Setup
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npm run preview
```
