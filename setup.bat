@echo off
echo ========================================
echo Vibrations Game World - Setup Script
echo ========================================
echo.

echo Step 1: Installing frontend dependencies...
cd frontend
call npm install
if errorlevel 1 (
    echo ERROR: Frontend installation failed!
    pause
    exit /b 1
)
echo ✓ Frontend dependencies installed
echo.

echo Step 2: Installing Cloud Functions dependencies...
cd ..\functions
call npm install
if errorlevel 1 (
    echo ERROR: Functions installation failed!
    pause
    exit /b 1
)
echo ✓ Functions dependencies installed
echo.

echo Step 3: Checking Firebase CLI...
where firebase >nul 2>nul
if errorlevel 1 (
    echo Firebase CLI not found. Installing...
    call npm install -g firebase-tools
)
echo ✓ Firebase CLI ready
echo.

echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Run: firebase login
echo 2. Run: firebase deploy --only firestore
echo 3. Run: firebase deploy --only functions
echo 4. Run: cd frontend ^&^& npm run dev
echo.
echo Or use quick-start.bat to run the dev server
echo.
pause
