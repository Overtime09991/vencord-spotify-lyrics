# Overtime Spotify

**Vencord Spotify Plugin mit Lyrics** (Userplugin) von Overtime: Spotify direkt in Discord, mit Player, mitlaufenden Lyrics, Playlists und Millionen Designs.

> Client-Mods wie Vencord verstoßen gegen die Nutzungsbedingungen von Discord. Benutzung auf eigenes Risiko.
> Dieses Projekt ist nicht von Spotify, Discord oder Vencord und wird nicht von ihnen unterstützt. **Beta:** Fehler bitte unter "Issues" melden.

## In 3 Schritten (Windows)

1. Oben auf **Code > Download ZIP** klicken und die ZIP **entpacken**.
2. **`Installieren.cmd`** doppelklicken. Fehlen Git oder Node.js, fragt der Installer und holt sie für dich.
3. In Discord: **Einstellungen > Vencord > Plugins > SpotifyLyrics** einschalten und Discord neu starten.

Danach Spotify unter **Einstellungen > Verbindungen** verknüpfen, ein Lied abspielen, einmal Pause und Play drücken. Mit `Strg + Alt + L` öffnet sich das große Fenster.

## Was drin ist

- **Mini-Player** unten links, frei verschiebbar, mit optionaler Lyrics-Zeile über dem Textfeld
- **Großes Fenster**, verschiebbar und in der Größe ziehbar
- **Lyrics** mit Karaoke-Füllung, Vollbild (`F`) und Kino-Modus (`C`)
- **Playlists, Lieblingssongs, Künstler, Alben, Warteschlange, Suche, Gerätewahl**
- **Herz-Knopf, Lieder zu Playlists hinzufügen, deine Spotify-Charts**
- **Designs:** Baukasten, Galerie mit Nummern zum Teilen, eigene Hintergrundbilder
- **Deko:** Rahmen, Jahreszeiten, Partikel, Maskottchen, Cover-Rahmen, eigene Sticker
- **Rückblick und Erfolge:** Level, Serien, Top-Lieder, deine Hörzeiten, als Bild zum Teilen
- **Lyrics-Quiz:** welche Zeile kommt als Nächstes?
- **Schnellsuche** mit `Strg + Alt + K`: Lieder finden und alles per Tastatur
- **Chat-Befehle** `/overtime-song` und `/overtime-rueckblick`
- **Jahreszeiten** mit eigenen Motiven
- **3D-Oberfläche:** schwebende Flächen, Karten neigen sich zur Maus
- **Song-Karte** als Bild zum Einfügen in den Chat
- Sparmodus ohne Animationen

## Lieblingssongs, Herz und Charts

Dafür braucht jeder eine **eigene** kostenlose Spotify-App. Spotify verlangt dafür derzeit Premium.

1. [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard) öffnen, **Create app**
2. Redirect URI: `http://127.0.0.1:43879/callback`
3. **Web API** ankreuzen und speichern
4. Im Fenster unter **Lieblingssongs** die Client ID einfügen und anmelden

Das Client Secret wird nicht gebraucht. Trag es nirgends ein.

## Probleme

- **Vencord lädt nach einem Update nicht mehr** (betraf Version 3): Projekt neu herunterladen, `Installieren.cmd` ausführen, Discord ganz neu starten.
- **Nach einem Discord-Update ist alles weg:** `Installieren.cmd` noch einmal ausführen.
- **Keine Lyrics:** Nicht jedes Lied hat welche.
- **Steuerknöpfe tun nichts:** Dafür braucht es in der Regel Spotify Premium.

## Automatische Updates

Das Plugin sucht kurz nach dem Start und dann alle sechs Stunden nach einer neuen Version, installiert sie und sagt Bescheid. Sie läuft nach dem nächsten Neustart von Discord.

- Installiert wird nur, was mit dem **geheimen Schlüssel des Autors signiert** ist. Der liegt nicht auf GitHub.
- Nie zurück auf eine ältere Version, und es werden nur die Quelldateien dieses Plugins ersetzt.
- Lässt sich die neue Version nicht bauen, kommt die alte zurück.
- Abschalten: im Fenster unter **Einstellungen > Verhalten > Updates**.

Mit eingeschalteten Updates vertraust du dem Autor, dass auf deinem PC neuer Code läuft. Wer das nicht will, schaltet sie ab.

## Deine Daten

- Für die Lyrics gehen Titel, Künstler, Album und Länge an [lrclib.net](https://lrclib.net).
- Für Updates lädt das Plugin Dateien von GitHub.
- Spotify-Anmeldung, Verlauf, Statistik, Designs, Bilder und Sticker bleiben auf deinem PC. Die Anmeldung liegt dort unverschlüsselt in Discords Speicher.
- Es gibt keinen eigenen Server und keine Auswertung.

## English

**Overtime Spotify** is a Vencord userplugin that brings Spotify into Discord: mini player, synced lyrics, playlists, liked songs, charts and a theme builder. The interface is currently in German. To install on Windows, download this repository as a ZIP, extract it and run `Installieren.cmd`. Client mods are against Discord's Terms of Service; use at your own risk. Not affiliated with Spotify, Discord or Vencord.

## Lizenz

[GPL-3.0-or-later](LICENSE), wie Vencord.
