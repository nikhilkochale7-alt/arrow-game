@echo off
setlocal
cd /d "%~dp0"
title PLIX GAME - Local Server

echo.
echo ==========================================
echo          PLIX GAME - STARTING
echo ==========================================
echo.

REM Open the game in Chrome/default browser after the server has had time to start.
start "" /B cmd /c "timeout /t 2 /nobreak >nul & start "" http://localhost:8080"

REM Start a local web server from this folder.
where py >nul 2>nul
if %errorlevel%==0 (
    echo Server starting at http://localhost:8080
    echo Keep this window open while playing.
    echo Press CTRL+C to stop the server.
    echo.
    py -3 -m http.server 8080 --bind 127.0.0.1
) else (
    where python >nul 2>nul
    if %errorlevel%==0 (
        echo Server starting at http://localhost:8080
        echo Keep this window open while playing.
        echo Press CTRL+C to stop the server.
        echo.
        python -m http.server 8080 --bind 127.0.0.1
    ) else (
        echo Python was not found.
        echo Install Python 3 from https://www.python.org/downloads/
        echo During installation, enable "Add Python to PATH".
        pause
    )
)
endlocal
