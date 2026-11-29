@echo off
title LAST CLICK - serveur local (laisser cette fenetre ouverte)
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js n'est pas installe : https://nodejs.org & pause & exit /b)
node server.js
pause
