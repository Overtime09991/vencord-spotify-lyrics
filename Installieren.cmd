@echo off
setlocal
title Overtime Spotify - Installation
set "COREPACK_ENABLE_DOWNLOAD_PROMPT=0"
set "ZIEL=%USERPROFILE%\Vencord"

echo.
echo   Overtime Spotify fuer Vencord
echo   Hinweis: Vencord verstoesst gegen die Nutzungsbedingungen von Discord.
echo   Benutzung auf eigenes Risiko.
echo.

if not exist "%~dp0spotifyLyrics\index.tsx" (
    echo Bitte die ZIP zuerst entpacken: Rechtsklick, "Alle extrahieren".
    goto ende
)

set "FEHLT="
where git >nul 2>&1 || set "FEHLT=1"
where node >nul 2>&1 || set "FEHLT=1"
if not defined FEHLT goto programme_da

where winget >nul 2>&1 || (
    echo Bitte Git ^(git-scm.com^) und Node.js LTS ^(nodejs.org^) installieren und das hier neu starten.
    goto ende
)
echo Git und/oder Node.js fehlen. Sie werden mit winget von Microsoft installiert.
echo Windows fragt dabei eventuell nach Erlaubnis.
choice /c JN /m "Jetzt installieren"
if errorlevel 2 goto ende
where git >nul 2>&1 || winget install --id Git.Git -e --source winget
where node >nul 2>&1 || winget install --id OpenJS.NodeJS.LTS -e --source winget
rem das offene Fenster kennt die neuen Programme noch nicht
set "PATH=%PATH%;%ProgramFiles%\Git\cmd;%ProgramFiles%\nodejs"
where git >nul 2>&1 || goto neustart
where node >nul 2>&1 || goto neustart

:programme_da
where corepack >nul 2>&1 || call npm install -g corepack

if not exist "%ZIEL%\package.json" (
    echo Lade Vencord herunter ...
    git clone https://github.com/Vendicated/Vencord "%ZIEL%" || goto fehler
)

echo Kopiere das Plugin ...
xcopy "%~dp0spotifyLyrics" "%ZIEL%\src\userplugins\spotifyLyrics" /E /I /Y >nul || goto fehler

cd /d "%ZIEL%" || goto fehler
echo Baue Vencord, das dauert etwas ...
call corepack pnpm install --frozen-lockfile || goto fehler
call corepack pnpm build || goto fehler

echo.
echo Jetzt Discord KOMPLETT beenden (unten rechts beim Tray), dann eine Taste druecken.
pause >nul
echo Im Installer Discord auswaehlen und Enter druecken.
call corepack pnpm inject || goto fehler

echo.
echo Fertig! Discord starten, dann: Einstellungen - Vencord - Plugins - SpotifyLyrics einschalten.
goto ende

:neustart
echo.
echo Installiert. Bitte dieses Fenster schliessen und Installieren.cmd noch einmal starten.
goto ende

:fehler
echo.
echo Es gab einen Fehler. Schick einen Screenshot von diesem Fenster.

:ende
echo.
pause
