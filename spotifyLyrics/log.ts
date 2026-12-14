/* SPDX-License-Identifier: GPL-3.0-or-later */
// jedes gehörte Lied mit Zeitpunkt, nur auf diesem PC: Grundlage für Rückblick und Erfolge
import * as DataStore from "@api/DataStore";

const LOG_KEY = "SpotifyLyrics_log";

export interface Play { t: number; id: string; name: string; artist: string; cover: string; ms: number; }

export const getLog = async (): Promise<Play[]> => await DataStore.get(LOG_KEY) ?? [];
export const logPlay = (play: Play) => DataStore.update<Play[]>(LOG_KEY, list => [...(list ?? []), play].slice(-5000));
export const clearLog = () => DataStore.del(LOG_KEY);

const day = (t: number) => new Date(t).toDateString();

export function since(log: Play[], days: number, now = Date.now()) {
    if (!days) return log;
    const from = new Date(now);
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - (days - 1));
    return log.filter(p => p.t >= from.getTime());
}

// Tage in Folge bis heute (oder gestern, damit die Serie morgens nicht weg ist)
export function streak(log: Play[], now = Date.now()) {
    const days = new Set(log.map(p => day(p.t)));
    const date = new Date(now);
    if (!days.has(date.toDateString())) date.setDate(date.getDate() - 1);
    let count = 0;
    while (days.has(date.toDateString())) {
        count++;
        date.setDate(date.getDate() - 1);
    }
    return count;
}

export function top(log: Play[], key: (p: Play) => string, amount = 5) {
    const found = new Map<string, { play: Play; count: number; }>();
    for (const play of log) {
        const entry = found.get(key(play)) ?? { play, count: 0 };
        entry.count++;
        found.set(key(play), entry);
    }
    return [...found.values()].sort((a, b) => b.count - a.count).slice(0, amount);
}

export function summary(log: Play[]) {
    const hours = Array<number>(24).fill(0);
    const week = Array<number>(7).fill(0);
    const perDay: Record<string, number> = {};
    const perSong: Record<string, number> = {};
    for (const p of log) {
        const date = new Date(p.t);
        hours[date.getHours()]++;
        week[(date.getDay() + 6) % 7]++;
        perDay[day(p.t)] = (perDay[day(p.t)] ?? 0) + 1;
        perSong[p.id] = (perSong[p.id] ?? 0) + 1;
    }
    return {
        songs: log.length,
        minutes: Math.round(log.reduce((sum, p) => sum + p.ms, 0) / 60000),
        artists: new Set(log.map(p => p.artist)).size,
        different: Object.keys(perSong).length,
        hours,
        week,
        bestDay: Math.max(0, ...Object.values(perDay)),
        bestSong: Math.max(0, ...Object.values(perSong))
    };
}
