@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Chua co Node.js. Tai ban LTS tai https://nodejs.org & pause & exit /b 1)
if not exist node_modules\vite (echo Cai thu vien lan dau, doi vai phut... & call npm install || (pause & exit /b 1))
call npm run dev
pause
