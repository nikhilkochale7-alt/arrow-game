# Glossy Level-Complete SVG Asset Kit

This pack recreates the visual language of the supplied Level Complete reference:
warm ivory/cream surfaces, chocolate-brown linework, glossy gold, soft pink, and
subtle raised highlights/shadows.

## Font match
- **Display/headings:** Fredoka Bold (700). Closest match to the rounded, friendly
  headline lettering in the reference.
- **Labels and numbers:** Nunito ExtraBold (800–900).
- These are Google Fonts with the SIL Open Font License. The game stylesheet loads
  them from Google Fonts; an internet connection is required for the web font files.
  If offline use is required, install/download Fredoka and Nunito from Google Fonts
  and place their licensed WOFF2 files locally.

## Transparent SVG icons
- trophy.svg
- leaf-sprig.svg
- moves.svg
- sparkle.svg
- heart.svg
- star-gold.svg
- star-empty.svg
- star-medal.svg
- restart.svg
- home.svg
- crown.svg
- stopwatch.svg

All icon SVGs have transparent outer backgrounds and scalable vector artwork.

## UI surface SVGs
- main-card.svg
- score-panel.svg
- stat-tile.svg
- pill.svg
- next-level-button.svg
- icon-button.svg

These are component backgrounds, so the cream/gold/brown surface itself is part of
the SVG by design. The surrounding canvas remains transparent.

## Game integration
The complete game ZIP includes these assets under `assets/scorecard/`.
The victory/replay controls use the SVG restart icon. The Level Complete card uses
Fredoka for display text and Nunito for labels/numbers, with the existing game logic,
live values, and button IDs preserved.

## Colours sampled/approximated from the reference
- Warm cream: #FFF4E8 / #F9F1E8
- Chocolate: #754B35 / #3E261D
- Caramel: #A85B2C
- Gold: #FFC72C
- Pink: #FF4F91
