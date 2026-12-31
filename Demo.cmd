@echo off
cd /d "%~dp0"
set "TWITCH_CLIENT_ID="
set "TWITCH_USER_TOKEN="
set "TWITCH_USER_ID="
set "OPENAI_API_KEY="
node server.mjs
pause
