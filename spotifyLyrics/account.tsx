/* SPDX-License-Identifier: GPL-3.0-or-later */
import { del, get as dbGet, set as dbSet } from "@api/DataStore";
import { PluginNative } from "@utils/types";
import { showToast, useEffect, useState } from "@webpack/common";

import { I } from "./icons";

// alles, was über deine eigene Spotify-Anmeldung läuft
const Native = VencordNative.pluginHelpers.SpotifyLyrics as PluginNative<typeof import("./native")>;

export const LOGIN = "SpotifyLyrics_login";
// Stand der Berechtigungen; ältere Anmeldungen durften nur lesen
export const SCOPES = 2;
export interface Login { clientId: string; refresh: string; scopes?: number; }

export const toast = (text: string) => showToast({ text } as any);

// immer nacheinander: Spotify tauscht den Schlüssel manchmal aus, zwei gleichzeitig würden sich stören
let chain: Promise<unknown> = Promise.resolve();
export function queued<T>(run: () => Promise<T>): Promise<T> {
    const next = chain.then(run);
    chain = next.catch(() => { });
    return next;
}

export const own = (method: string, path: string, body?: object) => queued(async () => {
    const login = await dbGet<Login>(LOGIN);
    if (!login) throw { status: 401 };
    if (login.scopes !== SCOPES) throw { status: 403, old: true };
    if (!Native.spotifyCall) throw { status: 0, restart: true };

    const res = await Native.spotifyCall(login.clientId, login.refresh, method, path, body);
    if (res.refresh && res.refresh !== login.refresh) await dbSet(LOGIN, { ...login, refresh: res.refresh });
    if (!res.status || res.status >= 300) throw { status: res.status };
    return res.body as any;
});

export function why(error: any) {
    if (error?.restart) return "Bitte Discord einmal ganz beenden und neu starten.";
    if (error?.old || error?.status === 401) return "Bitte unter ⚙ → Konto neu anmelden.";
    if (error?.status === 403) return "Spotify erlaubt das deiner App nicht.";
    return `Spotify antwortet nicht (Fehler ${error?.status ?? "unbekannt"}).`;
}

// Anmelden bzw. Berechtigungen erweitern; gibt eine Meldung zurück, wenn es nicht geklappt hat
export async function signIn(clientId: string): Promise<string | null> {
    if (!/^[0-9a-z]{32}$/i.test(clientId)) return "Die Client ID hat genau 32 Zeichen.";
    if (!Native.spotifyCall) return "Bitte Discord einmal ganz beenden und neu starten.";
    const refresh = await Native.spotifyLogin(clientId);
    if (!refresh) return "Anmeldung nicht abgeschlossen.";
    await dbSet(LOGIN, { clientId, refresh, scopes: SCOPES });
    hearts.clear();
    return null;
}

export const signOut = () => del(LOGIN);

// gemerkt, welche Lieder ein Herz haben; alle Herzen auf dem Bildschirm bleiben gleich
const hearts = new Map<string, boolean>();
const listeners = new Set<() => void>();

export async function setHeart(uri: string, on: boolean, changed: () => void) {
    try {
        await own(on ? "PUT" : "DELETE", `/me/library?uris=${encodeURIComponent(uri)}`);
        hearts.set(uri, on);
        listeners.forEach(update => update());
        toast(on ? "Zu Lieblingssongs hinzugefügt" : "Aus Lieblingssongs entfernt");
        changed();
    } catch (error) {
        toast(why(error));
    }
}

export const isHearted = (uri: string) => own("GET", `/me/library/contains?uris=${encodeURIComponent(uri)}`).then(body => !!body?.[0]);

export function Heart({ uri, onChange }: { uri: string; onChange(): void; }) {
    const [, setVersion] = useState(0);

    useEffect(() => {
        const update = () => setVersion(v => v + 1);
        listeners.add(update);
        return () => { listeners.delete(update); };
    }, []);

    useEffect(() => {
        if (hearts.has(uri)) return;
        isHearted(uri).then(on => {
            hearts.set(uri, on);
            listeners.forEach(update => update());
        }, () => { });
    }, [uri]);

    const on = hearts.get(uri);
    return (
        <button className={on ? "vc-heart on" : "vc-heart"} title={on ? "Aus Lieblingssongs entfernen" : "Gefällt mir"} onClick={() => setHeart(uri, !on, onChange)}>
            <I n="heart" />
        </button>
    );
}
