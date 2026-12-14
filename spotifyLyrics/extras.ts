/* SPDX-License-Identifier: GPL-3.0-or-later */
import * as DataStore from "@api/DataStore";

import { clearLog } from "./log";

const HISTORY_KEY = "SpotifyLyrics_history";
const STATS_KEY = "SpotifyLyrics_stats";

export interface Played { id: string; name: string; artist: string; cover: string; }
export interface Stats { songs: Record<string, { label: string; count: number; }>; artists: Record<string, number>; }

export const getHistory = async (): Promise<Played[]> => await DataStore.get(HISTORY_KEY) ?? [];
export const getStats = async (): Promise<Stats> => await DataStore.get(STATS_KEY) ?? { songs: {}, artists: {} };

export async function recordPlay(song: Played) {
    await DataStore.update<Played[]>(HISTORY_KEY, list => [song, ...(list ?? []).filter(s => s.id !== song.id)].slice(0, 30));
    await DataStore.update<Stats>(STATS_KEY, old => {
        const stats = old ?? { songs: {}, artists: {} };
        stats.songs[song.id] = { label: `${song.name} – ${song.artist}`, count: (stats.songs[song.id]?.count ?? 0) + 1 };
        stats.artists[song.artist] = (stats.artists[song.artist] ?? 0) + 1;
        return stats;
    });
}

export async function clearData() {
    await clearLog();
    await DataStore.del("SpotifyLyrics_quizbest");
    await DataStore.del(HISTORY_KEY);
    await DataStore.del(STATS_KEY);
}

// kräftige Farbe aus dem Cover: bunte Pixel zählen stärker als graue
export function coverColor(url: string): Promise<string> {
    return new Promise(resolve => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onerror = () => resolve("#1ed760");
        img.onload = () => {
            try {
                const ctx = Object.assign(document.createElement("canvas"), { width: 24, height: 24 }).getContext("2d")!;
                ctx.drawImage(img, 0, 0, 24, 24);
                const { data } = ctx.getImageData(0, 0, 24, 24);
                let r = 0, g = 0, b = 0, total = 0;
                for (let i = 0; i < data.length; i += 4) {
                    const weight = (Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2])) ** 2 + 1;
                    r += data[i] * weight;
                    g += data[i + 1] * weight;
                    b += data[i + 2] * weight;
                    total += weight;
                }
                // aufhellen, damit man die Farbe auf dunklem Grund sieht
                const boost = Math.max(1, 220 / Math.max(r / total, g / total, b / total, 1));
                resolve(`rgb(${[r, g, b].map(c => Math.min(255, Math.round(c / total * boost))).join(" ")})`);
            } catch {
                resolve("#1ed760");
            }
        };
        img.src = url;
    });
}

const DESIGNS_KEY = "SpotifyLyrics_designs";

export interface SavedDesign { name: string; values: Record<string, any>; }

export const getDesigns = async (): Promise<SavedDesign[]> => await DataStore.get(DESIGNS_KEY) ?? [];

// gleicher Name überschreibt das alte Design
export async function saveDesign(design: SavedDesign) {
    await DataStore.update<SavedDesign[]>(DESIGNS_KEY, list => [...(list ?? []).filter(d => d.name !== design.name), design]);
    return getDesigns();
}

export async function deleteDesign(name: string) {
    await DataStore.update<SavedDesign[]>(DESIGNS_KEY, list => (list ?? []).filter(d => d.name !== name));
    return getDesigns();
}
