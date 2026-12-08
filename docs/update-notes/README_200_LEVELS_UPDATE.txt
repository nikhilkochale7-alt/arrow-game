200-LEVEL UPDATE  (only the level / pattern difficulty logic was changed)
=========================================================================

What changed
- Campaign is now 200 levels (was 100). One constant controls it: MAX_LEVEL in game.js.
  HUD, level map, win screen, save/resume and "next level" all follow it.
- Levels 1-100 keep the original arrow-count ramp. Levels 101-200 keep climbing:
  ~120 arrows at level 101 up to ~190 at level 200.
- NEW PATTERNS: 22 new silhouettes (drop, shield, cloud, leaf, house, fish, mushroom,
  pine tree, pear, butterfly, rocket, cat, rabbit, crown, tulip, big arrow, snowflake,
  sunburst, galaxy, castle, ripple, dumbbell, mountains). They unlock in tiers:
    1-10 simple | 11-30 symbols | 31-60 petals/stars/house | 61-100 irregular + objects
    101-140 animals/objects | 141-200 intricate multi-lobed patterns.
  Levels 101+ never go back to the simple circle/diamond outlines.
- HARDER LOGIC AFTER LEVEL 100: fewer arrows free at the start, more twists, and longer
  blocking chains (a board needs ~15 -> ~28 "waves" to clear instead of ~14).
- MIXED ARROW SIZES: the generator now scores every board for size variety and rejects
  boards where all arrows look alike (needs a healthy share of short AND long arrows).
- Arrow count is steered toward each level's target, so a level is reliably fuller
  than the ones before it.
- HUD badge: levels 151-200 show "Master" (levels 81-150 stay "Expert").

Safety
- Every generated board is still checked for solvability (all 200 levels tested, 0 failures).
- Nothing else (UI, videos, lives, hints, zoom, timer mode, sounds) was touched.
