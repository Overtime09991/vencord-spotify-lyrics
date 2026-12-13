@echo off
setlocal
title SpotifyLyrics Installer
set "COREPACK_ENABLE_DOWNLOAD_PROMPT=0"
set "ZIEL=%USERPROFILE%\Vencord"

echo SpotifyLyrics fuer Vencord
echo Hinweis: Vencord verstoesst gegen die Nutzungsbedingungen von Discord.
echo.

if not exist "%~dp0spotifyLyrics\index.tsx" (
    echo Bitte die ZIP zuerst entpacken: Rechtsklick, "Alle extrahieren".
    goto ende
)

where git >nul 2>&1 || (
    echo Git fehlt. Installieren von https://git-scm.com und dann neu starten.
    goto ende
)
where node >nul 2>&1 || (
    echo Node.js fehlt. Version 24 von https://nodejs.org installieren und dann neu starten.
    goto ende
)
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

:fehler
echo.
echo Es gab einen Fehler. Schick einen Screenshot von diesem Fenster.

:ende
echo.
pause
