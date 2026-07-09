@echo off
setlocal
set "TARGET=%LOCALAPPDATA%\LoggerHelper"
set "SRC=%~dp0"

echo ============================================================
echo  Logger Helper - Installer
echo ============================================================
echo.

if exist "%TARGET%" (
    echo Updating existing installation at:
    echo   %TARGET%
) else (
    echo Installing to:
    echo   %TARGET%
    mkdir "%TARGET%" >nul 2>nul
)

echo.
echo Copying files...
robocopy "%SRC%." "%TARGET%" /E /XF install.bat /NFL /NDL /NJH /NJS >nul

echo.
echo Removing Windows' "downloaded from the internet" flag from the copied
echo files (otherwise Windows blocks the extension's script files)...
powershell -NoProfile -Command "Get-ChildItem -LiteralPath '%TARGET%' -Recurse | Unblock-File" >nul 2>nul

echo.
echo Opening Edge extensions page and the install folder...
start msedge "edge://extensions"
start "" "%TARGET%"

echo.
echo ============================================================
echo  TO FINISH INSTALLING / UPDATING:
echo   1. In the Edge tab that just opened, turn on
echo      "Developer mode" (left-hand toggle).
echo   2a. First-time install: click "Load unpacked" and select
echo       the folder that just opened:
echo         %TARGET%
echo   2b. Updating an existing install: just click the reload
echo       icon on the "Logger Helper" extension card.
echo ============================================================
echo.
pause
