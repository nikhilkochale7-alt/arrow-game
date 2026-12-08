@echo off
setlocal
cd /d "%~dp0leaderboard_server"
if not exist ".venv\Scripts\python.exe" (
  echo Creating Python virtual environment...
  py -3 -m venv .venv
  if errorlevel 1 (
    echo Could not create the virtual environment. Install Python 3.10+ and try again.
    pause
    exit /b 1
  )
)
call ".venv\Scripts\activate.bat"
echo Installing server requirements...
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
if errorlevel 1 (
  echo Server dependency installation failed.
  pause
  exit /b 1
)
echo Applying database migrations...
python manage.py migrate
if errorlevel 1 (
  echo Database migration failed.
  pause
  exit /b 1
)
echo.
echo Global coin wallet API is running at http://127.0.0.1:8000
echo Keep this window open while playing the game.
echo Press Ctrl+C to stop the server.
python manage.py runserver 0.0.0.0:8000
pause
