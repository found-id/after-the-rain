@echo off
cd /d "%~dp0"
if not exist "Rilis\Windows\AfterTheRain.exe" (echo Game belum dibungkus. Jalankan BUNGKUS.bat dulu. & pause & exit /b 1)
start "" "Rilis\Windows\AfterTheRain.exe" %*
