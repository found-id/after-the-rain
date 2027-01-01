@echo off
setlocal
cd /d "%~dp0"
set UE=
for /d %%D in ("E:\UnrealEngine\UE_5.*") do set "UE=%%D"
if not defined UE (echo Unreal belum ada di E:\UnrealEngine & exit /b 1)
for %%D in ("%UE%") do set "V=%%~nxD"
set "V=%V:UE_=%"
echo Memakai %UE%
powershell -NoProfile -Command "$p='AfterTheRain.uproject';$t=[IO.File]::ReadAllText($p) -replace '\"EngineAssociation\":\"[^\"]*\"',('\"EngineAssociation\":\"%V%\"');[IO.File]::WriteAllText((Resolve-Path $p),$t)"
call "%UE%\Engine\Build\BatchFiles\Build.bat" AfterTheRainEditor Win64 Development -Project="%cd%\AfterTheRain.uproject" -WaitMutex -MaxParallelActions=2 || exit /b 2
if not exist Saved mkdir Saved
"%UE%\Engine\Binaries\Win64\UnrealEditor-Cmd.exe" "%cd%\AfterTheRain.uproject" -run=pythonscript -script="%cd%\Scripts\build_world.py" -AllowCommandletRendering -unattended -nosplash -stdout
type Saved\build_report.txt
