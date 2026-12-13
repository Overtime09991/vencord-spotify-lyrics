# SpotifyLyrics für Vencord

**Vencord Spotify Plugin mit Lyrics** (Userplugin). Spotify direkt in Discord: kleiner Player unten links, großes Fenster mit Lyrics, Playlists und Lieblingssongs, dazu ein Design-Baukasten.

> **Beta.** Noch nicht auf vielen PCs getestet. Fehler bitte unter "Issues" melden, am besten mit Screenshot.

> Client-Mods wie Vencord verstoßen gegen die Nutzungsbedingungen von Discord. Benutzung auf eigenes Risiko.
> Dieses Projekt ist nicht von Spotify, Discord oder Vencord und wird nicht von ihnen unterstützt.

## Was drin ist

- **Mini-Player** unten links, frei verschiebbar, mit optionaler Lyrics-Zeile über dem Textfeld
- **Großes Fenster** (`Strg + Alt + L`), verschiebbar und in der Größe ziehbar
- **Lyrics** mit Karaoke-Füllung, Vollbild (`F`) und Kino-Modus (`C`)
- **Playlists, Lieblingssongs, Künstler, Alben, Warteschlange, Suche, Gerätewahl**
- **Herz-Knopf, Lieder zu Playlists hinzufügen, deine Spotify-Charts**
- **Designs:** Baukasten, Galerie mit Nummern zum Teilen, eigene Hintergrundbilder
- **Show:** Plattenspieler und Discord in den Farben des Albumcovers
- **Partikel** (Schnee, Sterne, Funken und mehr) und **Song-Karte** als Bild zum Einfügen in den Chat
- **Deko:** Rahmen, Jahreszeiten, Maskottchen, Cover-Rahmen, Sticker, eigene Balken und Knöpfe, Effekte über ganz Discord
- Sparmodus ohne Animationen

## Installation (Windows)

Du brauchst [Git](https://git-scm.com) und [Node.js 24](https://nodejs.org).

1. Oben auf **Code > Download ZIP** klicken und die ZIP entpacken.
2. `Installieren.cmd` doppelklicken und den Anweisungen folgen.
3. In Discord: **Einstellungen > Vencord > Plugins > SpotifyLyrics** einschalten, Discord neu starten.
4. Spotify unter **Einstellungen > Verbindungen** verknüpfen, ein Lied abspielen, einmal Pause und Play drücken.

Der Installer legt Vencord nach `C:\Users\DEINNAME\Vencord`. Diesen Ordner nicht löschen.

### Von Hand

```powershell
git clone https://github.com/Vendicated/Vencord
cd Vencord
corepack pnpm install --frozen-lockfile
mkdir src\userplugins
# den Ordner spotifyLyrics nach src\userplugins\ kopieren
corepack pnpm build
corepack pnpm inject
```

## Lieblingssongs, Herz und Charts einrichten

Dafür braucht jeder eine **eigene** kostenlose Spotify-App. Spotify verlangt dafür derzeit Premium.

1. [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) öffnen, **Create app**
2. Redirect URI: `http://127.0.0.1:43879/callback`
3. **Web API** ankreuzen und speichern
4. Im Plugin-Fenster unter **Lieblingssongs** die Client ID einfügen und anmelden

Das Client Secret wird nicht gebraucht. Trag es nirgends ein.

## Automatische Updates

Das Plugin sucht eine Minute nach dem Start und dann alle sechs Stunden nach einer neuen Version, installiert sie und sagt Bescheid. Sie läuft nach dem nächsten Neustart von Discord.

- Installiert wird nur, was mit dem **geheimen Schlüssel des Autors signiert** ist. Der liegt nicht auf GitHub.
- Nie zurück auf eine ältere Version, und es werden nur die Quelldateien dieses Plugins ersetzt.
- Lässt sich die neue Version nicht bauen, kommt die alte zurück.
- Abschalten: im Plugin-Fenster unter **Einstellungen > Verhalten > Updates**.

Wichtig: Mit eingeschalteten Updates vertraust du dem Autor, dass auf deinem PC neuer Code läuft. Wer das nicht will, schaltet sie ab.

## Deine Daten

- Für die Lyrics gehen Titel, Künstler, Album und Länge an [lrclib.net](https://lrclib.net).
- Die Spotify-Anmeldung, Verlauf, Statistik, Designs und Bilder bleiben auf deinem PC. Die Anmeldung liegt dort unverschlüsselt in Discords Speicher.
- Für Updates lädt das Plugin Dateien von GitHub.
- Es gibt keinen eigenen Server und keine Auswertung.

## Gut zu wissen

- Die Steuerknöpfe brauchen in der Regel Spotify Premium.
- Nicht jedes Lied hat Lyrics.

## Lizenz

[GPL-3.0-or-later](LICENSE), wie Vencord.

## English

A Vencord userplugin that brings Spotify into Discord: mini player, synced lyrics, playlists, liked songs, charts and a theme builder. The interface is in German. To install on Windows, get Git and Node.js 24, download this repository as a ZIP, extract it and run `Installieren.cmd`. Client mods are against Discord's Terms of Service; use at your own risk. Not affiliated with Spotify, Discord or Vencord.
