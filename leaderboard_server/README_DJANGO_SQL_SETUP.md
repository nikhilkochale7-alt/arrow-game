# Arrow Puzzle SQL leaderboard backend

The game stores only **Daily Challenge** and **Timer Mode** wins in this backend. Normal campaign progress stays local and is not sent to the leaderboard.

## Local setup (SQLite)

1. Install Python 3.10+.
2. In a terminal, open `leaderboard_server`.
3. Run:

```bash
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

4. Open `http://127.0.0.1:8000/api/health/` to check the API. The game's `api-config.js` already points to this local address. For a deployed server, replace it with your HTTPS API origin.
5. Serve the game folder over HTTP (do not use `file://`): from the game folder run `python -m http.server 5500`, then open `http://127.0.0.1:5500`.

The frontend saves a local backup and syncs competitive wins to Django. The in-game leaderboard is still opened from the existing hamburger menu. It is hidden in Normal Mode and only available during Daily Challenge or Timer Mode.

## PostgreSQL

Set `DATABASE_URL` before starting Django, for example:

```bash
DATABASE_URL=postgres://USER:PASSWORD@HOST:5432/arrow_puzzle
DJANGO_SECRET_KEY='use-a-long-random-secret'
DJANGO_DEBUG=0
DJANGO_ALLOWED_HOSTS='your-domain.example'
```

Then run `python manage.py migrate`. For production, configure `api-config.js` with the deployed API origin and restrict CORS origins in `arrow_api/middleware.py` to your frontend domain. The default SQLite database is persistent on the server disk; it is not a shared cloud database until deployed.


## Server-authoritative global coin wallet (Normal + Daily)

Normal Mode and Daily Challenge now use the same Django database wallet. The browser creates one persistent anonymous wallet ID (`plixGlobalWalletId`) and sends all shared coin rewards and purchases to the server. The server balance is authoritative; local storage is only a display cache.

### Start the wallet server locally

From `leaderboard_server`:

```bash
python -m venv .venv
# Windows:
.venv\\Scripts\\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

Keep this server running while playing locally. `api-config.js` points to `http://127.0.0.1:8000` by default. The wallet API is:

- `GET /api/wallet/?wallet_id=...&initial_balance=...` — create/read the server wallet.
- `POST /api/wallet/transaction/` — server validates and applies a fixed reward/purchase:
  - `daily_win`: +5 coins
  - `idea_hint`: -50 coins (Normal or Daily)
  - `life_purchase`: -50 coins (Normal or Daily)
  - `hint_refund`: +50 coins

The client sends an idempotency key for each transaction. The server checks the balance and rejects purchases that would make it negative. Timer Mode retains its separate coin wallet.

### Important deployment note

The default API address is local to the computer running the game. To use the same wallet across different devices, deploy this Django server to a public HTTPS host with a persistent database (PostgreSQL recommended), then set `ARROW_PUZZLE_API_BASE` in `api-config.js` to that HTTPS API origin. The generated wallet ID is per browser installation; to move a wallet to another device, preserve/copy the `plixGlobalWalletId` value or add authenticated player accounts in a future update. Do not expose the development server directly to the public internet.
