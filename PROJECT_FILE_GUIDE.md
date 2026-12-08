# Mainarrow — Project File Guide

This project is organized into clean folders for easier navigation. No gameplay, design, UI, functionality, or features were changed—only file paths and references were updated where files moved.

## Root Entry & Launchers
- `index.html` — main game entry page (kept at root for local server and static hosting)
- `START_GAME.bat` / `PLAY_GAME.bat` — Windows local web server launchers (`http://localhost:8080`)
- `START_GLOBAL_WALLET_SERVER.bat` — Windows launcher for the optional Django backend
- `PLAY_THE_GAME_FIRST.txt` — quick-start launch notes
- `README.md` — project overview and history

## Frontend Source (`src/`)
- `src/css/styles.css` — game and UI styling
- `src/js/game.js` — core game logic
- `src/js/api-config.js` — backend API base URL configuration

## Assets (`assets/`)
- `assets/backgrounds/` — game background images
- `assets/character/` — rescue character animations and celebration videos (`character-unlock.webm`, `character-unlock-poster.png`, `character-unlocked-celebration.mp4`)
- `assets/cute/` — brand logos and decorative SVG/PNG assets
- `assets/out-of-lives/` — out-of-lives modal artwork
- `assets/scorecard/` — level-complete scorecard artwork and asset pack guide
- `assets/time-up/` — time-up modal artwork
- `assets/ui-icons/` — navigation and menu icons

## Backend (`leaderboard_server/`)
- `leaderboard_server/` — Django SQL leaderboard and shared-wallet server

## Documentation & Previews (`docs/`)
- `docs/previews/` — visual preview screenshots and SVGs
- `docs/update-notes/` — historical build and update notes
