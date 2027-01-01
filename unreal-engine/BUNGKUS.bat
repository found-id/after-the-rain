@echo off
rem Membungkus game jadi .exe mandiri di folder Rilis
cd /d "%~dp0"
for /d %%D in ("E:\UnrealEngine\UE_5.*") do set "UE=%%D"
call "%UE%\Engine\Build\BatchFiles\RunUAT.bat" BuildCookRun -project="%cd%\AfterTheRain.uproject" -noP4 -platform=Win64 -clientconfig=Development -build -cook -stage -pak -archive -archivedirectory="%cd%\Rilis" -nodebuginfo -ubtargs="-MaxParallelActions=2" -utf8output -unattended
