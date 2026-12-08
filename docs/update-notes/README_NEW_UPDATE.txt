ARROW PUZZLE — NEW UPDATE

Requested changes included:
- New cute Arrow Puzzle home screen using the existing warm cream / brown palette.
- Main, Daily and Me navigation with Awards, Achievements, Settings, Help, About Game, Privacy Rights and Privacy Preferences pages.
- Daily Challenge and Timer Mode entry cards.
- The leaderboard stays in the existing hamburger game menu; the always-visible strip and Excel export are removed.
- Only Daily Challenge and Timer Mode wins are saved to the competitive leaderboard. Normal campaign play is excluded.
- Local browser backup plus Django SQL API integration. SQLite is the default database; PostgreSQL can be configured with DATABASE_URL.

IMPORTANT BACKEND NOTE:
A live shared SQL leaderboard needs the Django server running and deployed. Follow leaderboard_server/README_DJANGO_SQL_SETUP.md and configure api-config.js. Without the server, the game keeps competitive records locally on that browser and clearly indicates that the SQL server is not connected.

Open the game folder in Antigravity and run index.html through a local web server (or use START_GAME.bat). Do not open the file directly with file:// when testing database sync.
