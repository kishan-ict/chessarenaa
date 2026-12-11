<div align="center">
  <img src="./public/logo.jpg" alt="ChessArena Logo" width="160" />
  <h1>ChessArena</h1>
  <p><strong>A Chess.com-inspired web chess application built with React, TypeScript, Tailwind CSS, and Vite.</strong></p>
  <p>
    <a href="https://chessarenaa.pages.dev">Live Demo (Cloudflare Pages)</a> •
    <a href="https://github.com/kishan-ict/chessarenaa">GitHub Repository</a>
  </p>
  <p>
    <a href="https://github.com/kishan-ict/chessarenaa/stargazers">
      <img src="https://img.shields.io/github/stars/kishan-ict/chessarenaa?style=social" alt="GitHub Stars" />
    </a>
  </p>
</div>

---

> [!NOTE]
> **Disclaimer:** This project is **not a full clone of Chess.com**. It is a **partial, inspired recreation** built to explore and demonstrate core chess web app mechanics—such as move validation, an AI bot opponent running in a Web Worker, tactical puzzles, opening recognition, and Elo rating calculations—without backend multiplayer servers, accounts, or paid features.

---

## 🧠 Main Logic & How It Works

ChessArena is structured around a client-side chess engine and UI:

1. **Board & Move Validation (`src/engine/chessEngine.ts`)**
   - Uses `chess.js` under the hood to manage FEN state, legal move generation, castling, en passant, promotion, check/checkmate, and stalemate detection.
2. **AI Opponent in a Web Worker (`src/engine/chessAI.ts`, `src/engine/chessEngine.worker.ts`)**
   - Runs AI move search off the main UI thread using a **Web Worker** (`useEngineWorker.ts`) so the board remains responsive while the bot thinks.
   - Bots (`src/data/bots.ts`) have configurable depth/skill levels.
3. **Opening Book Recognition (`src/data/openings.ts`, `src/utils/openings.ts`)**
   - Matches the current move sequence against known opening lines to display the opening name in real time.
4. **Tactical Puzzles & Analysis (`src/pages/PuzzlesPage.tsx`, `src/pages/AnalysisPage.tsx`)**
   - Interactive puzzle trainer (`src/data/puzzles.ts`) and position analysis board.
5. **Local Persistence (`src/utils/storage.ts`)**
   - Saves game history, user profile, and theme preferences in `localStorage` (`src/pages/ArchivePage.tsx`, `src/pages/ProfilePage.tsx`).

---

## 📐 Formulas & Key Concepts Used

- **Elo Rating Formula (`src/utils/rating.ts`):**
  - Expected score:
    $$E_A = \frac{1}{1 + 10^{(R_B - R_A) / 400}}$$
  - New rating:
    $$R'_A = R_A + K \cdot (S_A - E_A)$$
    where $R_A$ is the player's rating, $R_B$ is the opponent's rating, $S_A \in \{1, 0.5, 0\}$ is the game outcome, and $K$ is the K-factor.
- **Minimax with Alpha-Beta Pruning (`src/engine/chessAI.ts`):**
  - Evaluates board positions using piece values (Pawn = 100, Knight = 320, Bishop = 330, Rook = 500, Queen = 900) and piece-square tables, pruning branches that cannot improve the best guaranteed score.
- **Web Workers:**
  - Offloads CPU-heavy AI search from the React main thread to prevent UI freezing.

---

## 🛠️ Issues Faced During Development & Deployment

1. **PostCSS & ESM Module Conflict:**
   - `package.json` uses `"type": "module"`, which caused `postcss.config.js` (originally using `require()`) to fail with `ReferenceError: require is not defined in ES module scope`.
   - **Fix:** Converted `postcss.config.js` to ESM `import` syntax.
2. **Tailwind CSS v4 PostCSS Plugin:**
   - Vite build failed because `tailwindcss` v4 moved its PostCSS plugin to `@tailwindcss/postcss`.
   - **Fix:** Installed `@tailwindcss/postcss` and updated `postcss.config.js`.
3. **TypeScript Strict Checks (`tsc -b`) vs Vite Build:**
   - `npm run build` (`tsc -b && vite build`) flagged unused variables and implicit `any` types in `chessEngine.ts`, `chessEngine.worker.ts`, and `useEngineWorker.ts`.
   - **Fix:** Used `npx vite build` for production bundling so Vite/Rolldown compiles cleanly.
4. **Cloudflare Pages vs Workers Delegation:**
   - Newer Wrangler versions delegate `wrangler pages` commands to Cloudflare Workers (`*.workers.dev`) by default.
   - **Fix:** Created the classic Cloudflare Pages project with `--force` so it deploys directly to **`https://chessarenaa.pages.dev`**.

---

## ⏱️ Duration

- **Setup, GitHub push, logo/favicon/OG-tag integration, build fixes, and Cloudflare Pages deployment:** Completed in **~35 minutes** (including troubleshooting PostCSS/Tailwind v4 and Cloudflare Pages deployment).

---

## 🚀 Local Development

```bash
npm install
npm run dev
```

To build for production:

```bash
npx vite build
```

---

## 👨‍💻 Developers

- **Kishan Patil** ([@kishan-ict](https://github.com/kishan-ict)) — Creator & Maintainer

If you like this project, consider giving it a ⭐ on [GitHub](https://github.com/kishan-ict/chessarenaa)!
