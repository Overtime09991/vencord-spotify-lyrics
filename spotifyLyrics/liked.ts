/* SPDX-License-Identifier: GPL-3.0-or-later */
import { IpcMainInvokeEvent, shell } from "electron";
import { createHash, randomBytes } from "crypto";
import { createServer } from "http";

// Eigener Spotify-Login (PKCE, ohne Passwort und ohne Secret), für Lieblingssongs, Herz-Knopf, Playlists und Statistik
const REDIRECT = "http://127.0.0.1:43879/callback";
const validId = (id: string) => /^[0-9a-z]{32}$/i.test(id);

let cancel: (() => void) | undefined;

async function token(params: Record<string, string>) {
    const res = await fetch("https://accounts.spotify.com/api/token", { method: "POST", body: new URLSearchParams(params) });
    return res.ok ? res.json() : null;
}

// wartet auf die Rückkehr aus dem Browser, hört nur auf diesem PC
function waitForCode(state: string, url: string) {
    cancel?.();
    return new Promise<string | null>(resolve => {
        const server = createServer((req, res) => {
            const query = new URL(req.url ?? "/", REDIRECT);
            if (query.pathname !== "/callback" || query.searchParams.get("state") !== state) {
                res.writeHead(404).end();
                return;
            }
            const code = query.searchParams.get("code");
            res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
            res.end(code ? "Fertig! Du kannst zurück zu Discord." : "Abgebrochen.");
            done(code);
        });
        const timer = setTimeout(() => done(null), 3 * 60_000);
        const done = (code: string | null) => {
            clearTimeout(timer);
            server.close();
            cancel = undefined;
            resolve(code);
        };
        cancel = () => done(null);
        server.on("error", () => done(null));
        server.listen(43879, "127.0.0.1", () => shell.openExternal(url));
    });
}

export async function spotifyLogin(_: IpcMainInvokeEvent, clientId: string): Promise<string | null> {
    if (!validId(clientId)) return null;

    const verifier = randomBytes(48).toString("base64url");
    const state = randomBytes(16).toString("hex");
    const query = new URLSearchParams({
        client_id: clientId,
        response_type: "code",
        redirect_uri: REDIRECT,
        scope: "user-library-read user-library-modify user-top-read playlist-read-private playlist-modify-private playlist-modify-public",
        code_challenge_method: "S256",
        code_challenge: createHash("sha256").update(verifier).digest("base64url"),
        state
    });

    const code = await waitForCode(state, `https://accounts.spotify.com/authorize?${query}`);
    if (!code) return null;

    const result = await token({ grant_type: "authorization_code", code, redirect_uri: REDIRECT, client_id: clientId, code_verifier: verifier });
    return result?.refresh_token ?? null;
}

export async function spotifyLiked(_: IpcMainInvokeEvent, clientId: string, refresh: string, offset: number) {
    try {
        if (!validId(clientId)) return { status: 400 };
        const auth = await token({ grant_type: "refresh_token", refresh_token: refresh, client_id: clientId });
        if (!auth) return { status: 401 };

        const res = await fetch(`https://api.spotify.com/v1/me/tracks?limit=50&offset=${Math.max(0, Math.floor(offset))}`, {
            headers: { Authorization: `Bearer ${auth.access_token}` }
        });
        // Spotify tauscht den Schlüssel manchmal aus, den neuen müssen wir behalten
        const next: string = auth.refresh_token ?? refresh;
        if (!res.ok) return { status: res.status, refresh: next };

        const body = await res.json();
        return { status: 200, refresh: next, items: body.items as any[], total: body.total as number };
    } catch {
        return { status: 0 };
    }
}

// nur genau diese Aufrufe darf das Fenster stellen
const ALLOWED: [string, RegExp][] = [
    ["GET", /^\/me\/library\/contains\?uris=[\w%:]+$/],
    ["PUT", /^\/me\/library\?uris=[\w%:]+$/],
    ["DELETE", /^\/me\/library\?uris=[\w%:]+$/],
    ["POST", /^\/playlists\/\w+\/items$/],
    ["POST", /^\/me\/playlists$/],
    ["GET", /^\/me\/top\/(artists|tracks)\?time_range=(short|medium|long)_term&limit=\d+$/]
];

let access: { refresh: string; token: string; until: number; } | null = null;

export async function spotifyCall(_: IpcMainInvokeEvent, clientId: string, refresh: string, method: string, path: string, body?: object) {
    try {
        if (!validId(clientId) || !ALLOWED.some(([m, p]) => m === method && p.test(path))) return { status: 400 };

        if (access?.refresh !== refresh || Date.now() > access.until) {
            const auth = await token({ grant_type: "refresh_token", refresh_token: refresh, client_id: clientId });
            if (!auth) return { status: 401 };
            access = { refresh: auth.refresh_token ?? refresh, token: auth.access_token, until: Date.now() + (auth.expires_in - 60) * 1000 };
        }

        const res = await fetch("https://api.spotify.com/v1" + path, {
            method,
            headers: { Authorization: `Bearer ${access.token}`, ...(body && { "Content-Type": "application/json" }) },
            body: body && JSON.stringify(body)
        });
        const text = await res.text();
        let data: any = null;
        try { data = text ? JSON.parse(text) : null; } catch { }
        return { status: res.status, refresh: access.refresh, body: data };
    } catch {
        return { status: 0 };
    }
}
