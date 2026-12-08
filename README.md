# PLIX GAME — Full-Screen Video & Denser Arrow Update

## Start on Windows
1. Extract the ZIP into a normal folder.
2. Open the extracted `PLIX-GAME-FULL-FOLDER` folder.
3. Double-click `START_GAME.bat`.
4. Keep the command window open while playing. The game opens at `http://localhost:8080`.
5. Press `Ctrl+C` in the command window to stop the local server.

The launcher uses Python 3's built-in HTTP server. If Python is missing, install Python 3 and enable **Add Python to PATH**.

## Final changes in this build

### Full-screen cage-unlock and congratulations video
- The original combined cage-exit clip is no longer part of the victory sequence; see the final single-video update below.
- Uses dynamic viewport sizing (`100dvh`) for mobile browser bars and phone portrait/landscape layouts.
- Added iPhone `viewport-fit=cover` support.
- Keeps the award panel and Next Level button above the video.

### Arrow pattern density
- Targets roughly 10 additional arrows per successive level.
- Progression reaches a mobile-friendly ceiling of about 150 arrows, so arrows remain readable and tappable on phones.
- Uses more 2-cell short arrows to fill small empty spaces, while retaining longer multi-bend arrows.
- Preserves the existing visible arrow stroke thickness and arrow colours.
- Keeps one direction per individual arrow.
- Uses shape-area-aware grid sizing to keep different animal/object silhouettes similarly dense.
- Solvability checks and fallback generation remain enabled.

## Preserved
- Existing cream/brown UI theme and blue hover glow.
- All 100 levels unlocked.
- Rescue and victory videos, level map, lives, hints, sound and campaign flow.
- Existing arrow thickness.

## Validation
- `game.js` passed Node.js syntax validation.
- The complete project archive passed ZIP integrity validation.
- The generator was exercised with dog, heart, butterfly, elephant and rabbit patterns at high density. Browser testing on a physical phone is still recommended for final visual confirmation.


## Responsive, performance and score-card update
- Congratulations video uses `object-fit: contain` so the complete 16:9 frame and heading remain visible on portrait phones; warm cream letterboxing is used where aspect ratios differ instead of cropping the video.
- Victory score card uses the game's cream, brown and muted-gold palette and the existing Outfit / Plus Jakarta Sans fonts. Multicolour emoji decorations are hidden from the score card.
- Arrow exits use distance-based timing, avoiding the old per-grid-cell minimum delay. The current exit speed is slightly reduced for more comfortable play.
- Arrow hit strokes are narrowed to reduce neighbouring-arrow selection overlap on dense boards.
- Animation frames reuse cached SVG path references rather than querying the DOM every frame, reducing avoidable work and stutter.
- Swipe input suppresses the synthetic follow-up click to prevent duplicate tap effects.

## Board interaction update (19 Nov 2026)
- Hover glow is isolated to the single arrow under the pointer.
- A wrong arrow retains a red visual state for the rest of the level.
- The same arrow can only consume one life for its repeated blocked taps; after its blocker is removed it becomes selectable while retaining its red history.
- Idea highlights a safe arrow in yellow and waits for the player to tap it.
- Board-only zoom is available beside Idea. Tap the scale button to reveal explicit zoom-out, reset and zoom-in controls. Mouse wheel, touch pinch, and drag/pan are supported; the board is clamped to its viewport. Header, lives, footer and boosters remain fixed.
- Pinch and pan gestures are tracked even when they begin over an arrow, and those gestures are prevented from becoming accidental arrow moves.
- Grid Booster toggles visual exit-direction guide lines. The guide overlay does not intercept arrow clicks, and the guides disappear immediately after a valid arrow is selected for escape.


## Latest victory and scorecard update
- Replaced the looping rescue-character video with the newly supplied `assets/character-unlock.webm`.
- Replaced the cage escape intro with the newly supplied `assets/victory-sequence.mp4`.
- Added `assets/character-unlocked-celebration.mp4` as the final freed-character celebration clip.
- The prior two-stage win sequence has been replaced by the single congratulations-video sequence described below.
- Score card uses the requested brown/cream/gold palette.
- Score, overall best score (persisted across sessions), time, lives left, moves, and 1–3 stars update on every win.
- Star rating: 1 = completed, 2 = good, 3 = excellent.
- Score card actions: level map/home, next level, replay.


## Final single-video victory screen update
- Removed `assets/victory-sequence.mp4` (the boy-coming-out-of-the-cage clip) from the project.
- Victory now plays only `assets/character-unlocked-celebration.mp4`.
- The score card appears one second after the congratulations video begins, while that video continues behind it.
- Rebuilt the score card as a compact landscape-first layout that fits in one frame.
- Removed internal scrolling; the full score, best score, time, lives, moves, star rating, and action buttons are visible together.
- Score values remain on a single line. The card adapts for portrait phones and short landscape screens.


## Latest Idea Hint and Exit Guide behavior
- Each new match/level and each replay starts with exactly 3 Idea hints.
- The Idea-selected arrow is highlighted yellow along its full existing path (shaft and head).
- The hinted arrow remains fixed in place: no pulsing, scaling, translating, floating, or separate triangle animation.
- Blue dashed exit guides are slightly darker for visibility.
- Exit guides stay visible after successful arrow removals and are removed only when the player toggles the Show Arrow Exit Guide button off (or starts a new level).


## Timer Mode update
- Added a `MODE` selector with Normal Mode and Timer Mode. The existing 100-level map remains available in both modes.
- Timer Mode asks for a player name before starting. The name and mode preference are remembered on this device.
- Normal Mode remains untimed and does not show the coin wallet or timer.
- Timer Mode starts at 10:00 on Level 1 and adds 15 seconds for every level after that. The countdown is shown as `MM:SS` in the top-right header.
- The timer turns red at 2:00 remaining. Alerts with sound and on-screen messages appear at 2:00, 1:00 and 0:30; the last 30 seconds use a stronger pulse.
- A completed Timer Mode match awards `50 + (level × 5)` coins. The coin wallet is saved in local storage.
- One additional life costs 50 coins and can be bought from the plus control next to the hearts. A life can also be purchased from the Out of Lives screen.
- When time expires, the player can buy 2 extra minutes for 75 coins or restart the level. Insufficient balance messages show the required and current coin amounts.
- The timer pauses while the level map or mode selector is open, resumes when returning to the match, and stops when the level is won or the match ends.
- The arrow exit animation speed was reduced from the previous 3600 px/s setting to 2850 px/s for slightly slower, more readable movement.

## Timer Mode validation notes
- `game.js` passed Node.js syntax validation.
- The HTML was parsed and the new mode, timer, wallet and purchase controls were verified with unique IDs.
- CSS brace balance and the complete ZIP archive were checked.
- Automated live browser interaction testing was blocked by the browser environment's local-page access restriction; test the game locally with `START_GAME.bat` on your machine.


## November 19 UI and gameplay update
- Removed the extra plus-life control beside hearts; Timer Mode life purchase remains in the Out of Lives dialog.
- Added a 30-coin purchase for 2 extra minutes when Timer Mode expires.
- Removed visible shape names and difficulty badge.
- Added hamburger menu for mute, level map, mode change, Timer Mode leaderboard, and restart.
- Restart now asks for confirmation.
- Added 25%, 50%, 75%, and 100% progress milestones.
- Timer Mode awards 20 coins per completed level.
- Added 20-coin Idea hint purchase after free hints are exhausted.
- Added a local Timer Mode leaderboard with player, best level, score, and completion time.


## Player profile and resume update
- Coin wallet moved to the right side of the header; hamburger menu remains at the far right.
- Header title changed to ARROW PUZZLE.
- Removed the fullscreen/scale icon and its +/- toolbar. Mouse wheel and two-finger pinch zoom remain enabled on the board.
- Added player profiles separately for Normal and Timer modes.
- New player names start at Level 1 with zero progress and zero coins.
- Existing players can be selected and choose Continue or Restart from Level 1.
- Continue restores the saved board, arrow states, lives, hints, level, coins, and remaining timer.
- Mistake-arrow exit guide line becomes red; hinted-arrow exit guide line becomes yellow.
- Timer leaderboard now displays trophy wins and sorts by trophies, then score, then level.
- Arrow exit animation speed adjusted from 2850 to 2500 for a slightly calmer movement.


## Auto level progression + procedural patterns update (applied on Copy4)
- Old animal/object silhouettes removed. Every level gets its own procedurally generated outline (circle, rounded square, diamond, hexagon, octagon, heart, plus, triangle, pentagon, egg, star, flower, clover, blob, gear, spiky star). Same level = same pattern on replay/resume; no family repeats within 4 levels.
- Reference-style snake-maze arrows: long snaking arrows, nested U-shapes, spirals and short fillers.
- Level 1: small shape, ~6 long calm arrows. Each level adds ~1.15 arrows (Level 100 ~ 110-130), shapes grow to fill the board, grid gets finer (16 -> 40), arrows become shorter and twistier, fewer arrows are free at the start.
- Cage / boy area stays in the centre of every shape; no arrow or exit ray touches it.
- Every level is solvable (all 100 verified) and generates in under ~70 ms.
- Copy4's popup / out-of-lives / time-up / coin changes are untouched.

## Latest update — brown brand header and scrollbar-free responsive layout
- Uses the supplied glossy brown Arrow Puzzle banner in the home and gameplay headers.
- Hides visible scrollbars across the interface while preserving access to long content panels.
- Adds responsive viewport sizing for mobile, tablet, desktop and short landscape screens.
- Preserves the existing arrow board, rescue cage, game rules, levels, videos and progression.
- See `README_HEADER_RESPONSIVE_UPDATE.txt` for details.
