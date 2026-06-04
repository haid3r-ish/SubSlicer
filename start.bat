@echo off
title SubSlicer – One‑Click Setup
cd /d "%~dp0"
echo ================================================
echo   SubSlicer – Setup
echo ================================================
echo.

:: Check Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed.
    echo Please download and install it from https://nodejs.org/
    echo Then run this setup again.
    pause
    exit /b 1
)

:: Install backend dependencies (if missing)
if not exist "backend\node_modules\" (
    echo Installing backend dependencies...
    cd backend
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install dependencies.
        pause
        exit /b 1
    )
    cd ..
)

echo.
echo How would you like to run the SubSlicer server?
echo   [1] Manual  – double‑click a desktop shortcut to start/stop
echo   [2] Auto    – server runs automatically when you log in
echo.
choice /C 12 /N /M "Enter 1 or 2: "
if errorlevel 2 goto AUTO
if errorlevel 1 goto MANUAL

:MANUAL
echo.
echo Creating desktop toggle shortcut...
set "DESKTOP=%USERPROFILE%\Desktop"
set "TOGGLE=%~dp0toggle.bat"

:: Create toggle.bat (compact start/stop script)
echo @echo off > "%TOGGLE%"
echo setlocal enabledelayedexpansion >> "%TOGGLE%"
echo cd /d "%%~dp0" >> "%TOGGLE%"
echo set PIDFILE=backend\.server.pid >> "%TOGGLE%"
echo if exist "%%PIDFILE%%" ( >> "%TOGGLE%"
echo   set /p PID=^<"%%PIDFILE%%" >> "%TOGGLE%"
echo   tasklist /FI "PID eq %%PID%%" 2^>NUL ^| find /I "%%PID%%" ^>NUL >> "%TOGGLE%"
echo   if not errorlevel 1 ( >> "%TOGGLE%"
echo     echo Stopping SubSlicer server... >> "%TOGGLE%"
echo     taskkill /PID %%PID%% /F ^>NUL 2^>NUL >> "%TOGGLE%"
echo     del "%%PIDFILE%%" ^>NUL 2^>NUL >> "%TOGGLE%"
echo     echo Server stopped. >> "%TOGGLE%"
echo     timeout /t 2 ^>NUL >> "%TOGGLE%"
echo     exit /b >> "%TOGGLE%"
echo   ) else ( >> "%TOGGLE%"
echo     del "%%PIDFILE%%" ^>NUL 2^>NUL >> "%TOGGLE%"
echo   ) >> "%TOGGLE%"
echo ) >> "%TOGGLE%"
echo echo Starting SubSlicer server... >> "%TOGGLE%"
echo start /B node backend\server.js ^>NUL 2^>NUL >> "%TOGGLE%"
echo powershell -Command "Get-Process node ^| Where-Object {$_.MainWindowTitle -eq '' -and $_.ProcessName -eq 'node'} ^| Select-Object -ExpandProperty Id ^| Set-Content -Path '%%PIDFILE%%'" ^>NUL 2^>NUL >> "%TOGGLE%"
echo echo Server started. >> "%TOGGLE%"
echo timeout /t 2 ^>NUL >> "%TOGGLE%"

:: Create shortcut on desktop
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$WshShell = New-Object -ComObject WScript.Shell; $Shortcut = $WshShell.CreateShortcut('%DESKTOP%\SubSlicer Toggle.lnk'); $Shortcut.TargetPath = '%TOGGLE%'; $Shortcut.WorkingDirectory = '%~dp0'; $Shortcut.IconLocation = '%SystemRoot%\System32\imageres.dll,65'; $Shortcut.Save()"
echo Desktop shortcut created: "SubSlicer Toggle"
goto EXTENSION

:AUTO
echo.
echo Setting up automatic start (runs when you log in)...
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "VBS=%STARTUP%\subslicer-server.vbs"
echo Set WshShell = CreateObject("WScript.Shell") > "%VBS%"
echo WshShell.CurrentDirectory = "%~dp0" >> "%VBS%"
echo WshShell.Run "node backend\server.js", 0, False >> "%VBS%"
echo Automatic start enabled. (To remove, delete "%VBS%")
goto EXTENSION

:EXTENSION
echo.
echo ------------------------------------------------------
echo   HOW TO INSTALL THE BROWSER EXTENSION
echo ------------------------------------------------------
echo 1. Open Chrome or Edge.
echo 2. Go to: chrome://extensions/   (or edge://extensions/)
echo 3. Turn ON "Developer mode" (top right).
echo 4. Click "Load unpacked" and select:
echo    %~dp0extension
echo.
echo Press any key to close...
pause
exit /b