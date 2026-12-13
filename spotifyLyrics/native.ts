/* SPDX-License-Identifier: GPL-3.0-or-later */
import { CspPolicies, ImageSrc } from "@main/csp";
import { IpcMainInvokeEvent } from "electron";

// Playlist-Bilder liegen auf eigenen Servern von Spotify
CspPolicies["mosaic.scdn.co"] = ImageSrc;
CspPolicies["*.spotifycdn.com"] = ImageSrc;

// Läuft im Hauptprozess, damit Discords Sicherheitsregeln (CSP) die Anfrage nicht blockieren.
export async function fetchLyrics(_: IpcMainInvokeEvent, track: string, artist: string, album: string, seconds: number) {
    const headers = { "User-Agent": "VencordLyricsPlugin/1.0" };

    async function get(path: string, params: Record<string, string>) {
        const res = await fetch(`https://lrclib.net/api/${path}?${new URLSearchParams(params)}`, { headers });
        return res.ok ? res.json() : null;
    }

    try {
        let hit = await get("get", { track_name: track, artist_name: artist, album_name: album, duration: String(seconds) });

        if (!hit?.syncedLyrics) {
            const results: any[] = await get("search", { track_name: track, artist_name: artist }) ?? [];
            // nur Treffer mit passender Länge, sonst laufen die Zeilen asynchron
            hit = results.find(r => r.syncedLyrics && Math.abs(r.duration - seconds) <= 3) ?? hit ?? results[0];
        }

        return { synced: hit?.syncedLyrics ?? null, plain: hit?.plainLyrics ?? null, error: false };
    } catch {
        return { synced: null, plain: null, error: true };
    }
}

export { spotifyCall, spotifyLiked, spotifyLogin } from "./liked";
export { spotifyUpdate } from "./updater";
