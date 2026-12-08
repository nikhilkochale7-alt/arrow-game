ARROW PUZZLE — BORDERLESS UI UPDATE

This update removes visible outline/border strokes from the three reference popup/screen families:
1. Timer Mode — Time's Up
2. Out of Lives
3. Level Complete / Scorecard

DESIGN CHANGE
- Removed outer card borders and inset frame lines.
- Removed outlines from title ribbons, balance panels, offer panels, stat tiles and action buttons.
- Removed the inner pseudo-element frame lines from the dialog cards and victory scorecard.
- Replaced hard edges with soft, diffuse shadows and warm cream/caramel gradients.
- Removed the score/best-score cell divider line for a cleaner score panel.
- Removed CSS frames around the SVG/PNG image elements.

SVG ARTWORK
The original SVG artwork is retained. The internal strokes that make the alarm clock,
coins, broken heart, trophy, stars and other illustrations readable are intentionally
preserved; only UI/container borders and CSS frames were removed.

FUNCTIONALITY
- No game JavaScript or gameplay logic was changed.
- Time's Up still uses the existing 30-coin / +2-minute action and Restart Level action.
- Out of Lives still uses the existing 50-coin Buy 1 Life and Try Again actions.
- Level Complete keeps its live score, best score, time, lives, moves, home, next-level and replay actions.

PREVIEWS
- PREVIEW_BORDERLESS_ALL_POPUPS.png
- PREVIEW_BORDERLESS_TIME_UP.png
- PREVIEW_BORDERLESS_OUT_OF_LIVES.png
- PREVIEW_BORDERLESS_LEVEL_COMPLETE.png

RUN
Extract the ZIP and launch START_GAME.bat.
