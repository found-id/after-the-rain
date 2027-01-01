@echo off
cd /d "%~dp0"
title After the Rain
where node >nul 2>nul && (node tools\serve.mjs 8080 --open & pause & exit /b)
where py >nul 2>nul && (start "" http://127.0.0.1:8080/ & py -m http.server 8080 --bind 127.0.0.1 & pause & exit /b)
echo Butuh Node.js atau Python untuk menjalankan server lokal.
pause
