/* SPDX-License-Identifier: GPL-3.0-or-later */
import { del, get as dbGet, set as dbSet } from "@api/DataStore";
import ErrorBoundary from "@components/ErrorBoundary";
import { SpotifyStore } from "@plugins/spotifyControls/SpotifyStore";
import { copyWithToast, insertTextIntoChatInputBox } from "@utils/discord";
import { PluginNative } from "@utils/types";
import { findByPropsLazy } from "@webpack";
import { showToast, useEffect, useMemo, useRef, useState, UserStore } from "@webpack/common";

import { Heart, isHearted, Login, LOGIN, own, queued, SCOPES, setHeart, signIn, toast, why } from "./account";
import { Brand } from "./brand";
import { getHistory, getStats, Played, Stats } from "./extras";
import { I, IconName } from "./icons";
import { Rewind } from "./rewind";

// Discords eigene Spotify-Verbindung, die Patches dafür kommen von SpotifyControls
const Socket = findByPropsLazy("getActiveSocketAndDevice");
const Api = findByPropsLazy("vcSpotifyMarker");

const Native = VencordNative.pluginHelpers.SpotifyLyrics as PluginNative<typeof import("./native")>;
const SAVED = "SpotifyLyrics_liked";
const PAGE = 50;

interface Artist { id: string; name: string; }
interface Entry { album?: any; artists?: Artist[]; id: string; uri: string; name: string; sub: string; cover?: string; big?: string; time?: number; }
interface Page { entries: Entry[]; raw: number; total: number; more: boolean; }
interface Loaded { list: Entry[]; offset: number; total: number; done: boolean; }
type View =
    | { kind: "home" | "now" | "liked" | "search" | "profile" | "settings" | "artists" | "queue" | "rewind" | "quiz"; playlist?: undefined; }
    | { kind: "playlist"; playlist: Entry; }
    | { kind: "artist"; artist: Artist; playlist?: undefined; }
    | { kind: "album"; album: Entry; playlist?: undefined; };

const viewKey = (v: View) => v.kind + (v.kind === "artist" ? v.artist.id : v.kind === "album" ? v.album.id : v.kind === "playlist" ? v.playlist.id : "");

// bleibt, solange Discord läuft: schon Geladenes wird nicht neu angefragt
const cache = new Map<string, Loaded>();
let lastView: View = { kind: "home" };
const past: View[] = [];
// setzt das offene Fenster, damit auch Namen außerhalb springen können
let navigate: (next: View) => void = () => { };

async function get(path: string) {
    const socket = Socket.getActiveSocketAndDevice()?.socket;
    if (!socket) throw { status: 0 };
    const res = await Api.get(socket.accountId, socket.accessToken, { url: "https://api.spotify.com/v1" + path });
    return res.body;
}

const song = (t: any): Entry => ({
    id: t.id ?? t.uri,
    uri: t.uri,
    name: t.name,
    sub: t.artists?.map((a: any) => a.name).join(", ") ?? "",
    cover: t.album?.images?.at(-1)?.url,
    time: t.duration_ms,
    artists: t.artists?.filter((a: any) => a.id),
    album: t.album?.id ? t.album : undefined
});

export function ArtistLinks({ artists }: { artists: Artist[]; }) {
    return (
        <>
            {artists.map((artist, i) => (
                <span key={artist.id ?? artist.name}>
                    {i > 0 && ", "}
                    <a onClick={e => {
                        e.stopPropagation();
                        if (artist.id) navigate({ kind: "artist", artist });
                    }}>{artist.name}</a>
                </span>
            ))}
        </>
    );
}

interface Menu { x: number; y: number; entry: Entry; }
let showMenu: (menu: Menu) => void = () => { };

function TrackMenu() {
    const [menu, setMenu] = useState<Menu | null>(null);
    const [picking, setPicking] = useState(false);
    const [name, setName] = useState("");
    const [hearted, setHearted] = useState<boolean | null>(null);
    showMenu = next => {
        setPicking(false);
        setName("");
        setHearted(null);
        setMenu(next);
        isHearted(next.entry.uri).then(setHearted, () => { });
    };
    if (!menu) return null;

    const { entry } = menu;
    const id = entry.uri.split(":")[2];
    const link = `https://open.spotify.com/track/${id}`;
    const artist = entry.artists?.[0];
    type Item = [IconName, string, () => void];
    const items: Item[] = [
        ["plus", "Als Nächstes spielen", () => enqueue(entry)],
        ["heart", hearted ? "Aus Lieblingssongs entfernen" : "Gefällt mir", () => setHeart(entry.uri, !hearted, forgetLiked)],
        ...(artist ? [["star", "Zum Künstler", () => navigate({ kind: "artist", artist })]] as Item[] : []),
        ...(entry.album ? [["disc", "Zum Album", () => navigate({ kind: "album", album: playlist(entry.album) })]] as Item[] : []),
        ["send", "In den Chat einfügen", () => insertTextIntoChatInputBox(link + " ")],
        ["copy", "Link kopieren", () => copyWithToast(link, "Link kopiert")],
        ["external", "In Spotify öffnen", () => SpotifyStore.openExternal(`/track/${id}`)]
    ];

    // nur Playlists, die dir gehören, darf man ändern
    const mine = (cache.get("playlists")?.list ?? []).filter(p => p.sub === me?.display_name);

    async function addTo(target: Entry) {
        setMenu(null);
        try {
            await own("POST", `/playlists/${target.id}/items`, { uris: [entry.uri] });
            cache.delete(`playlist:${target.id}`);
            toast(`Zu „${target.name}“ hinzugefügt`);
        } catch (error) {
            toast(why(error));
        }
    }

    async function create() {
        const title = name.trim();
        if (!title) return;
        setMenu(null);
        try {
            const made = await own("POST", "/me/playlists", { name: title, public: false });
            await own("POST", `/playlists/${made.id}/items`, { uris: [entry.uri] });
            cache.delete("playlists");
            reloadPlaylists();
            toast(`Playlist „${title}“ erstellt`);
        } catch (error) {
            toast(why(error));
        }
    }

    return (
        <div className="vc-menu-layer" onClick={() => setMenu(null)} onContextMenu={e => {
            e.preventDefault();
            setMenu(null);
        }}>
            <div
                className="vc-menu"
                style={{ left: Math.min(menu.x, window.innerWidth - 250), top: Math.max(10, Math.min(menu.y, window.innerHeight - 380)) }}
                onClick={e => e.stopPropagation()}
            >
                <b>{entry.name}</b>
                {!picking && <>
                    {items.map(([icon, label, run]) => <button key={label} onClick={() => {
                        setMenu(null);
                        run();
                    }}><I n={icon} />{label}</button>)}
                    <button onClick={() => setPicking(true)}><I n="queue" />Zu Playlist hinzufügen …</button>
                </>}
                {picking && <>
                    <button onClick={() => setPicking(false)}><I n="back" />Zurück</button>
                    <input autoFocus type="text" placeholder="Neue Playlist (Enter)" maxLength={60} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && create()} />
                    <div className="vc-menu-list">
                        {mine.map(p => <button key={p.id} onClick={() => addTo(p)}>{p.name}</button>)}
                    </div>
                </>}
            </div>
        </div>
    );
}

let reloadPlaylists: () => void = () => { };

function enqueue(entry: Entry) {
    SpotifyStore._req("post", "/queue", { query: { uri: entry.uri } }).then(
        () => showToast({ text: `„${entry.name}“ kommt als Nächstes` } as any),
        () => showToast({ text: "Ging nicht. Läuft Spotify auf einem Gerät?" } as any)
    );
}

const playlist = (p: any): Entry => ({
    id: p.id,
    uri: p.uri,
    name: p.name,
    sub: p.owner?.display_name ?? "",
    cover: p.images?.at(-1)?.url,
    big: p.images?.[0]?.url
});

function toPage(body: any, items: any[]): Page {
    const entries = items.filter(Boolean).flatMap(item => {
        if (item.type === "playlist") return [playlist(item)];
        const track = item.track?.uri ? item.track : item.item ?? item;
        return track?.uri ? [song(track)] : [];
    });
    return { entries, raw: items.length, total: body.total ?? entries.length, more: !!body.next };
}

const fetchPath = (path: string) => async (offset: number) => {
    const body = await get(`${path}?limit=${PAGE}&offset=${offset}`);
    return toPage(body, body.items ?? []);
};

const fetchLiked = (offset: number) => queued(async (): Promise<Page> => {
    const login = await dbGet<Login>(LOGIN);
    if (!login) throw { status: 401 };
    const res = await Native.spotifyLiked(login.clientId, login.refresh, offset);
    if (res.refresh && res.refresh !== login.refresh) await dbSet(LOGIN, { ...login, refresh: res.refresh });
    if (res.status !== 200 || !res.items) throw { status: res.status };
    const total = res.total as number;
    return { ...toPage({ total }, res.items), more: offset + res.items.length < total };
});

// lädt Seite für Seite alles, die Liste wächst dabei sichtbar mit
function useAll(key: string, fetchPage: (offset: number) => Promise<Page>) {
    const [, setVersion] = useState(0);
    const [error, setError] = useState<any>(null);
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        setError(null);
        let stale = false;

        (async () => {
            let state = cache.get(key) ?? { list: [], offset: 0, total: 0, done: false };
            while (!state.done && !stale) {
                const page = await fetchPage(state.offset);
                if (key === "liked" && !state.offset) {
                    const saved = await dbGet<Loaded>(SAVED);
                    // gleiche Anzahl und gleiches neuestes Lied = nichts hat sich geändert
                    if (saved && saved.total === page.total && saved.list[0]?.id === page.entries[0]?.id) {
                        cache.set(key, saved);
                        if (!stale) setVersion(v => v + 1);
                        return;
                    }
                }
                state = {
                    list: [...state.list, ...page.entries],
                    offset: state.offset + page.raw,
                    total: page.total,
                    done: !page.more || !page.raw
                };
                cache.set(key, state);
                if (key === "liked" && state.done) dbSet(SAVED, state);
                if (!stale) setVersion(v => v + 1);
                // kleine Pause, sonst bremst Spotify uns aus
                if (!state.done) await new Promise(resolve => setTimeout(resolve, 120));
            }
        })().catch(e => !stale && setError(e));

        return () => { stale = true; };
    }, [key, retry]);

    const state = cache.get(key);
    return {
        list: state?.list ?? [],
        total: state?.total ?? 0,
        done: state?.done ?? false,
        error,
        retry: () => setRetry(r => r + 1),
        reload: async () => {
            cache.delete(key);
            if (key === "liked") await del(SAVED);
            setRetry(r => r + 1);
        }
    };
}

function explain(error: any) {
    if (error?.status === 401) return "Anmeldung abgelaufen. Bitte neu anmelden.";
    if (error?.status === 403) return "Spotify erlaubt das nicht.";
    if (error?.status === 429) return "Zu viele Anfragen, warte kurz.";
    if (error?.status === 0) return "Kein Spotify verbunden. Starte kurz ein Lied.";
    return `Spotify antwortet nicht (Fehler ${error?.status ?? "unbekannt"}).`;
}

function play(body: object) {
    SpotifyStore._req("put", "/play", { body })
        .catch(() => showToast({ text: "Abspielen ging nicht. Läuft Spotify auf einem Gerät?" } as any));
}

function playLiked() {
    get("/me").then(
        me => play({ context_uri: `spotify:user:${me.id}:collection` }),
        error => showToast({ text: explain(error) } as any)
    );
}

const clock = (ms = 0) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

function Tracks({ list, current, onPlay }: { list: Entry[]; current?: string; onPlay(entry: Entry, index: number): void; }) {
    const handler = useRef(onPlay);
    handler.current = onPlay;

    return useMemo(() => (
        <>
            {list.map((entry, i) => (
                <div key={entry.id + i} className={entry.id === current ? "vc-track on" : "vc-track"} onClick={() => handler.current(entry, i)} onContextMenu={e => {
                    e.preventDefault();
                    showMenu({ x: e.clientX, y: e.clientY, entry });
                }}>
                    <span>{entry.id === current ? "♪" : i + 1}</span>
                    {entry.cover ? <img src={entry.cover} loading="lazy" /> : <i />}
                    <div className="vc-lyrics-info">
                        <b>{entry.name}</b>
                        <span>{entry.artists?.length ? <ArtistLinks artists={entry.artists} /> : entry.sub}</span>
                    </div>
                    <button title="In die Warteschlange" onClick={e => {
                        e.stopPropagation();
                        enqueue(entry);
                    }}><I n="plus" /></button>
                    <span>{entry.time ? clock(entry.time) : ""}</span>
                </div>
            ))}
        </>
    ), [list, current]);
}

interface Collection {
    cacheKey: string;
    fetchPage(offset: number): Promise<Page>;
    title: string;
    kind: string;
    image?: string;
    current?: string;
    onPlayAll(): void;
    onPlay(entry: Entry, index: number, list: Entry[]): void;
    extra?: any;
}

const SORTS: [string, ((a: Entry, b: Entry) => number)?][] = [
    ["Reihenfolge"],
    ["Titel A–Z", (a, b) => a.name.localeCompare(b.name)],
    ["Künstler A–Z", (a, b) => a.sub.localeCompare(b.sub)],
    ["Kürzeste zuerst", (a, b) => (a.time ?? 0) - (b.time ?? 0)]
];

// großer Kopf mit Bild, darunter alle Lieder
function CollectionView({ cacheKey, fetchPage, title, kind, image, current, onPlayAll, onPlay, extra }: Collection) {
    const { list, total, done, error, retry, reload } = useAll(cacheKey, fetchPage);
    const [filter, setFilter] = useState("");

    const wanted = filter.trim().toLowerCase();
    const [sort, setSort] = useState(0);
    const shown = useMemo(() => {
        const found = wanted ? list.filter(e => `${e.name} ${e.sub}`.toLowerCase().includes(wanted)) : list;
        const [, compare] = SORTS[sort];
        return compare ? [...found].sort(compare) : found;
    }, [list, wanted, sort]);
    const minutes = Math.round(list.reduce((sum, e) => sum + (e.time ?? 0), 0) / 60000);
    const length = `${minutes >= 60 ? `${Math.floor(minutes / 60)} Std. ` : ""}${minutes % 60} Min.`;

    return (
        <div className="vc-page">
            <div className="vc-hero">
                {image && <div className="vc-hero-blur" style={{ backgroundImage: `url(${image})` }} />}
                {image ? <img src={image} /> : <div className="vc-hero-heart">♥</div>}
                <div>
                    <small>{kind}</small>
                    <h1>{title}</h1>
                    <p>
                        {done ? `${list.length} Lieder` : `${total || "…"} Lieder`}
                        {done && minutes > 0 && ` · ${length}`}
                        {!done && !error && total > 0 && ` · lade ${list.length} …`}
                    </p>
                </div>
            </div>

            <div className="vc-actions">
                <button className="vc-play" title="Abspielen" onClick={onPlayAll}>▶</button>
                <button className="vc-lyrics-chip" onClick={() => {
                    SpotifyStore.setShuffle(true);
                    onPlayAll();
                }}><I n="shuffle" />Gemischt</button>
                <button className="vc-lyrics-chip" title="Neu laden" onClick={reload}><I n="reload" /></button>
                <button className="vc-lyrics-chip" title="Sortierung wechseln" onClick={() => setSort((sort + 1) % SORTS.length)}><I n="sort" />{SORTS[sort][0]}</button>
                {extra}
                <input type="text" placeholder="In dieser Liste suchen" value={filter} onChange={e => setFilter(e.target.value)} />
            </div>

            {error && <p className="vc-note">{explain(error)} <button className="vc-lyrics-chip" onClick={retry}>Nochmal</button></p>}
            {done && !list.length && <p className="vc-note">Hier ist noch nichts.</p>}
            <Tracks list={shown} current={current} onPlay={(entry, i) => onPlay(entry, i, shown)} />
        </div>
    );
}

// Lieblingssongs brauchen einen eigenen Login, Discords Verbindung darf sie nicht lesen
function Liked({ current }: { current?: string; }) {
    const [login, setLogin] = useState<Login | null | undefined>(undefined);
    const [clientId, setClientId] = useState("");
    const [status, setStatus] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => { dbGet<Login>(LOGIN).then(saved => setLogin(saved ?? null)); }, []);

    async function connect() {
        setBusy(true);
        setStatus("Im Browser bestätigen …");
        const failed = await signIn(clientId.trim());
        setBusy(false);
        if (failed) return setStatus(failed);

        cache.delete("liked");
        await del(SAVED);
        setStatus("");
        setLogin(await dbGet<Login>(LOGIN) ?? null);
    }

    if (login === undefined) return null;

    if (login) return (
        <CollectionView
            cacheKey="liked"
            fetchPage={fetchLiked}
            title="Lieblingssongs"
            kind="Deine Sammlung"
            current={current}
            onPlayAll={playLiked}
            onPlay={(_, i, list) => play({ uris: list.slice(i, i + 100).map(e => e.uri) })}
            extra={<button className="vc-lyrics-chip" onClick={() => Promise.all([del(LOGIN), del(SAVED)]).then(() => {
                cache.delete("liked");
                setLogin(null);
            })}>Abmelden</button>}
        />
    );

    return (
        <div className="vc-page vc-lyrics-setup">
            <p>Einmal einrichten, dann siehst du hier deine Lieblingssongs:</p>
            <ol>
                <li>Dashboard öffnen und „Create app“ klicken</li>
                <li>Redirect URI: <code>http://127.0.0.1:43879/callback</code></li>
                <li>„Web API“ ankreuzen und speichern</li>
                <li>Client ID hier einfügen (das Secret brauchst du nicht)</li>
            </ol>
            <button className="vc-lyrics-chip" onClick={() => VencordNative.native.openExternal("https://developer.spotify.com/dashboard")}>Dashboard öffnen</button>
            <input type="text" placeholder="Client ID" value={clientId} onChange={e => setClientId(e.target.value)} />
            <button className="vc-lyrics-chip on" disabled={busy} onClick={connect}>Anmelden</button>
            {status && <p>{status}</p>}
        </div>
    );
}

let me: any = null;

function useMe() {
    const [, setLoaded] = useState(!!me);
    useEffect(() => {
        if (!me) get("/me").then(body => { me = body; setLoaded(true); }, () => { });
    }, []);
    return me;
}

// dein Discord-Bild, falls Spotify keins hat
function faces(spotify: any) {
    const user = UserStore.getCurrentUser() as any;
    const discord: string = user.getAvatarURL(undefined, 128);
    return { discord, spotify: spotify?.images?.[0]?.url ?? discord, name: user.globalName ?? user.username };
}

function useHistory() {
    const [history, setHistory] = useState<Played[]>([]);
    useEffect(() => { getHistory().then(setHistory); }, []);
    return useMemo(() => history.map(s => ({ id: s.id, uri: `spotify:track:${s.id}`, name: s.name, sub: s.artist, cover: s.cover })), [history]);
}

const RANGES = [["short_term", "4 Wochen"], ["medium_term", "6 Monate"], ["long_term", "Immer"]] as const;

function TopStats({ current }: { current?: string; }) {
    const [range, setRange] = useState<typeof RANGES[number][0]>("short_term");
    const [data, setData] = useState<{ tracks: Entry[]; artists: any[]; } | null>(null);
    const [status, setStatus] = useState("");

    useEffect(() => {
        let stale = false;
        setData(null);
        setStatus("Lade …");
        Promise.all([
            own("GET", `/me/top/tracks?time_range=${range}&limit=10`),
            own("GET", `/me/top/artists?time_range=${range}&limit=8`)
        ]).then(([tracks, artists]) => {
            if (stale) return;
            setData({ tracks: toPage(tracks, tracks.items ?? []).entries, artists: artists.items ?? [] });
            setStatus("");
        }, error => !stale && setStatus(why(error)));
        return () => { stale = true; };
    }, [range]);

    return (
        <>
            <div className="vc-top vc-range">
                <h3>Deine Spotify-Charts</h3>
                {RANGES.map(([id, label]) => <button key={id} className={range === id ? "vc-lyrics-chip on" : "vc-lyrics-chip"} onClick={() => setRange(id)}>{label}</button>)}
            </div>
            {status && <p className="vc-note">{status}</p>}
            {data && <>
                <div className="vc-cards">
                    {data.artists.map((artist, i) => (
                        <button key={artist.id} onClick={() => navigate({ kind: "artist", artist })}>
                            <img className="round" src={artist.images?.[0]?.url} loading="lazy" />
                            <b>{artist.name}</b>
                            <span>Platz {i + 1}</span>
                        </button>
                    ))}
                </div>
                <Tracks list={data.tracks} current={current} onPlay={(_, i) => play({ uris: data.tracks.slice(i).map(e => e.uri) })} />
            </>}
        </>
    );
}

function Profile({ current, playlists }: { current?: string; playlists: number; }) {
    const account = useMe();
    const history = useHistory();
    const [stats, setStats] = useState<Stats>({ songs: {}, artists: {} });
    useEffect(() => { getStats().then(setStats); }, []);

    const face = faces(account);
    const heard = Object.values(stats.songs).reduce((sum, s) => sum + s.count, 0);
    const artists = Object.entries(stats.artists).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const top = artists[0]?.[1] ?? 1;
    const tiles = [
        ["Playlists", playlists || "–"],
        ["Lieblingssongs", cache.get("liked")?.total ?? "–"],
        ["Gehört", heard],
        ["Künstler", Object.keys(stats.artists).length]
    ];

    return (
        <div className="vc-page">
            <div className="vc-hero">
                <div className="vc-hero-blur" style={{ backgroundImage: `url(${face.spotify})` }} />
                <img className="round" src={face.spotify} />
                <div>
                    <small>Dein Profil</small>
                    <h1>{account?.display_name ?? face.name}</h1>
                    <p className="vc-badges">
                        <img src={face.discord} />{face.name}
                        {account?.product && <b>{account.product === "premium" ? "Spotify Premium" : "Spotify Free"}</b>}
                        {account?.followers && <span>{account.followers.total} Follower</span>}
                    </p>
                </div>
            </div>

            <div className="vc-tiles">
                {tiles.map(([label, value]) => <div key={label as string}><b>{value}</b><span>{label}</span></div>)}
            </div>

            <TopStats current={current} />

            {artists.length > 0 && <div className="vc-top">
                <h3>Deine Top-Künstler</h3>
                {artists.map(([name, count]) => (
                    <div key={name}><span>{name}</span><i><i style={{ width: `${count / top * 100}%` }} /></i><b>{count}×</b></div>
                ))}
            </div>}

            {history.length > 0 && <div className="vc-top"><h3>Zuletzt gehört</h3></div>}
            <Tracks list={history.slice(0, 10)} current={current} onPlay={entry => play({ uris: [entry.uri] })} />
        </div>
    );
}

function Search({ current }: { current?: string; }) {
    const [query, setQuery] = useState("");
    const [list, setList] = useState<Entry[]>([]);
    const [status, setStatus] = useState("");
    const history = useHistory();

    useEffect(() => {
        const text = query.trim();
        setList([]);
        setStatus(text ? "Suche …" : "");
        if (!text) return;

        let stale = false;
        // beim Tippen kurz warten, nicht jeder Buchstabe soll eine Anfrage sein
        const timer = setTimeout(() => get(`/search?type=track&limit=10&q=${encodeURIComponent(text)}`).then(
            body => {
                if (stale) return;
                const found = toPage(body, body.tracks?.items ?? []).entries;
                setList(found);
                setStatus(found.length ? "" : "Nichts gefunden");
            },
            error => !stale && setStatus(explain(error))
        ), 500);

        return () => {
            stale = true;
            clearTimeout(timer);
        };
    }, [query]);

    return (
        <div className="vc-page">
            <div className="vc-actions">
                <input autoFocus type="text" placeholder="Welches Lied suchst du?" value={query} onChange={e => setQuery(e.target.value)} />
            </div>
            {status && <p className="vc-note">{status}</p>}
            <Tracks list={list} current={current} onPlay={(_, i) => play({ uris: list.slice(i).map(e => e.uri) })} />

            {!query.trim() && <>
                <div className="vc-top"><h3>{history.length ? "Zuletzt gehört" : "Tippe oben ein Lied oder einen Künstler ein"}</h3></div>
                <Tracks list={history} current={current} onPlay={entry => play({ uris: [entry.uri] })} />
            </>}
        </div>
    );
}

function ArtistPage({ artist, current }: { artist: Artist; current?: string; }) {
    const [info, setInfo] = useState<any>(null);
    const [top, setTop] = useState<Entry[]>([]);
    const [albums, setAlbums] = useState<any[]>([]);
    const [more, setMore] = useState(false);
    const [status, setStatus] = useState("Lade …");

    async function loadAlbums(offset: number) {
        const body = await get(`/artists/${artist.id}/albums?include_groups=album,single&limit=10&offset=${offset}`);
        setAlbums(old => offset ? [...old, ...body.items] : body.items);
        setMore(!!body.next);
    }

    useEffect(() => {
        get(`/artists/${artist.id}`).then(setInfo, () => { });
        // falls Spotify die Top-Liste nicht herausgibt, tut es auch die Suche
        get(`/artists/${artist.id}/top-tracks?market=from_token`)
            .catch(() => get(`/search?type=track&limit=10&q=${encodeURIComponent(`artist:"${artist.name}"`)}`))
            .then(body => {
                const items = body.tracks?.items ?? body.tracks ?? [];
                setTop(toPage(body, items).entries);
                setStatus("");
            }, error => setStatus(explain(error)));
        loadAlbums(0).catch(() => { });
    }, []);

    const image = info?.images?.[0]?.url;

    return (
        <div className="vc-page">
            <div className="vc-hero">
                {image && <div className="vc-hero-blur" style={{ backgroundImage: `url(${image})` }} />}
                {image ? <img className="round" src={image} /> : <div className="vc-hero-heart">♫</div>}
                <div>
                    <small>Künstler</small>
                    <h1>{artist.name}</h1>
                    <p>
                        {info?.followers && `${info.followers.total.toLocaleString("de-DE")} Follower`}
                        {info?.genres?.length > 0 && ` · ${info.genres.slice(0, 3).join(", ")}`}
                    </p>
                </div>
            </div>

            <div className="vc-actions">
                <button className="vc-play" title="Abspielen" onClick={() => play({ context_uri: `spotify:artist:${artist.id}` })}>▶</button>
                <button className="vc-lyrics-chip" onClick={() => SpotifyStore.openExternal(`/artist/${artist.id}`)}>In Spotify öffnen</button>
            </div>

            <div className="vc-top"><h3>Beliebt</h3></div>
            {status && <p className="vc-note">{status}</p>}
            <Tracks list={top.slice(0, 10)} current={current} onPlay={(_, i) => play({ uris: top.slice(i).map(e => e.uri) })} />

            {albums.length > 0 && <div className="vc-top"><h3>Alben und Singles</h3></div>}
            <div className="vc-cards">
                {albums.map(album => (
                    <button key={album.id} onClick={() => navigate({ kind: "album", album: playlist(album) })}>
                        <img src={album.images?.[0]?.url} loading="lazy" />
                        <b>{album.name}</b>
                        <span>{album.release_date?.slice(0, 4)}</span>
                    </button>
                ))}
            </div>
            {more && <p className="vc-note"><button className="vc-lyrics-chip" onClick={() => loadAlbums(albums.length).catch(() => { })}>Mehr anzeigen</button></p>}
        </div>
    );
}

function AlbumPage({ album, current }: { album: Entry; current?: string; }) {
    // Lieder eines Albums haben kein eigenes Bild, das Albumcover passt zu allen
    const fetchTracks = async (offset: number) => {
        const page = await fetchPath(`/albums/${album.id}/tracks`)(offset);
        return { ...page, entries: page.entries.map(e => ({ ...e, cover: album.cover })) };
    };

    return (
        <CollectionView
            cacheKey={`album:${album.id}`}
            fetchPage={fetchTracks}
            title={album.name}
            kind="Album"
            image={album.big}
            current={current}
            onPlayAll={() => play({ context_uri: album.uri })}
            onPlay={entry => play({ context_uri: album.uri, offset: { uri: entry.uri } })}
        />
    );
}

// alle Künstler aus deinen Lieblingssongs, die häufigsten zuerst
function ArtistsPage() {
    const { list, done, error, retry } = useAll("liked", fetchLiked);
    const [filter, setFilter] = useState("");

    const all = useMemo(() => {
    const found = new Map<string, Artist & { cover?: string; count: number; }>();
    for (const entry of list) for (const artist of entry.artists ?? []) {
        const known = found.get(artist.id);
        if (known) known.count++;
        else found.set(artist.id, { id: artist.id, name: artist.name, cover: entry.cover, count: 1 });
    }
    return [...found.values()].sort((a, b) => b.count - a.count);
    }, [list]);
    const wanted = filter.trim().toLowerCase();
    const shown = all.filter(a => a.name.toLowerCase().includes(wanted)).slice(0, 80);

    return (
        <div className="vc-page">
            <div className="vc-actions">
                <input type="text" placeholder={`${all.length} Künstler durchsuchen`} value={filter} onChange={e => setFilter(e.target.value)} />
            </div>
            {error && <p className="vc-note">
                {error.status === 401 ? "Melde dich zuerst unter „Lieblingssongs“ an." : explain(error)} <button className="vc-lyrics-chip" onClick={retry}>Nochmal</button>
            </p>}
            {!done && !error && <p className="vc-note">Lade deine Lieblingssongs …</p>}
            <div className="vc-cards">
                {shown.map(artist => (
                    <button key={artist.id} onClick={() => navigate({ kind: "artist", artist })}>
                        <img className="round" src={artist.cover} loading="lazy" />
                        <b>{artist.name}</b>
                        <span>{artist.count} {artist.count === 1 ? "Lied" : "Lieder"}</span>
                    </button>
                ))}
            </div>
        </div>
    );
}

function Queue({ current }: { current?: string; }) {
    const [list, setList] = useState<Entry[]>([]);
    const [status, setStatus] = useState("Lade …");

    // bei jedem Songwechsel neu holen
    useEffect(() => {
        let stale = false;
        const timer = setTimeout(() => get("/me/player/queue").then(
            body => {
                if (stale) return;
                const next = toPage(body, body.queue ?? []).entries;
                setList(next);
                setStatus(next.length ? "" : "Die Warteschlange ist leer");
            },
            error => !stale && setStatus(explain(error))
        ), 700);

        return () => {
            stale = true;
            clearTimeout(timer);
        };
    }, [current]);

    return (
        <div className="vc-page">
            <div className="vc-top"><h3>Als Nächstes</h3></div>
            {status && <p className="vc-note">{status}</p>}
            <Tracks list={list} current={current} onPlay={(_, i) => play({ uris: list.slice(i).map(e => e.uri) })} />
        </div>
    );
}

export function Devices() {
    const [list, setList] = useState<any[] | null>(null);

    const toggle = () => list
        ? setList(null)
        : get("/me/player/devices").then(body => setList(body.devices ?? []), error => showToast({ text: explain(error) } as any));

    return (
        <div className="vc-devices">
            <button title="Auf welchem Gerät abspielen?" onClick={toggle}><I n="device" /></button>
            {list && <div>
                {!list.length && <span>Kein Gerät gefunden</span>}
                {list.map(device => (
                    <button key={device.id} className={device.is_active ? "on" : ""} onClick={() => {
                        SpotifyStore._req("put", "", { body: { device_ids: [device.id], play: true } })
                            .catch(() => showToast({ text: "Wechseln ging nicht" } as any));
                        setList(null);
                    }}>{device.name}</button>
                ))}
            </div>}
        </div>
    );
}

interface HomeProps { current?: string; playlists: Entry[]; name: string; open(next: View): void; }

function Home({ current, playlists, name, open }: HomeProps) {
    const history = useHistory();
    const [stats, setStats] = useState<Stats>({ songs: {}, artists: {} });
    useEffect(() => { getStats().then(setStats); }, []);

    const top = useMemo(() => Object.entries(stats.songs)
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 5)
        .map(([id, song]) => ({
            id,
            uri: `spotify:track:${id}`,
            name: history.find(h => h.id === id)?.name ?? song.label,
            sub: `${song.count}× gehört`,
            cover: history.find(h => h.id === id)?.cover
        })), [stats, history]);

    const hour = new Date().getHours();
    const hello = hour < 5 ? "Noch wach" : hour < 11 ? "Guten Morgen" : hour < 18 ? "Hallo" : "Guten Abend";
    const track: any = SpotifyStore.track;
    const cover = track?.album.image?.url;

    return (
        <div className="vc-page">
            <div className="vc-top vc-hello"><h1>{hello}, {name}</h1></div>

            {track && <button className="vc-live" onClick={() => open({ kind: "now" })}>
                <div className="vc-hero-blur" style={{ backgroundImage: `url(${cover})` }} />
                <img src={cover} />
                <div className="vc-lyrics-info">
                    <small>Läuft gerade</small>
                    <b>{track.name}</b>
                    <span>{track.artists.map((a: any) => a.name).join(", ")}</span>
                </div>
                <strong>Lyrics ansehen →</strong>
            </button>}

            <div className="vc-shortcuts">
                <button onClick={() => {
                    const pool = cache.get("liked")?.list ?? history;
                    if (!pool.length) return showToast({ text: "Öffne einmal die Lieblingssongs, dann geht das" } as any);
                    play({ uris: [pool[Math.floor(Math.random() * pool.length)].uri] });
                }}><i><I n="dice" /></i><span>Überrasch mich</span></button>
                <button onClick={() => open({ kind: "liked" })}><i><I n="heart" /></i><span>Lieblingssongs</span></button>
                {playlists.slice(0, 1).map(entry => (
                    <button key={entry.id} onClick={() => open({ kind: "playlist", playlist: entry })}>
                        {entry.cover ? <img src={entry.cover} /> : <i><I n="music" /></i>}
                        <span>{entry.name}</span>
                    </button>
                ))}
            </div>

            {history.length > 0 && <>
                <div className="vc-top"><h3>Zuletzt gehört</h3></div>
                <div className="vc-cards row">
                    {history.slice(0, 8).map(entry => (
                        <button key={entry.uri} title={`${entry.name} abspielen`} onClick={() => play({ uris: [entry.uri] })}>
                            <img src={entry.cover} loading="lazy" />
                            <b>{entry.name}</b>
                            <span>{entry.sub}</span>
                        </button>
                    ))}
                </div>
            </>}
            {playlists.length > 0 && <>
                <div className="vc-top"><h3>Deine Playlists</h3></div>
                <div className="vc-cards row">
                    {playlists.slice(0, 12).map(entry => (
                        <button key={entry.id} onClick={() => open({ kind: "playlist", playlist: entry })}>
                            {entry.cover ? <img src={entry.cover} loading="lazy" /> : <i><I n="music" /></i>}
                            <b>{entry.name}</b>
                            <span>{entry.sub}</span>
                        </button>
                    ))}
                </div>
            </>}
            {top.length > 0 && <>
                <div className="vc-top"><h3>Deine meistgehörten Lieder</h3></div>
                <Tracks list={top} current={current} onPlay={entry => play({ uris: [entry.uri] })} />
            </>}
        </div>
    );
}

function forgetLiked() {
    cache.delete("liked");
    del(SAVED);
}

export const LikeButton = ({ uri }: { uri: string; }) => <Heart uri={uri} onChange={forgetLiked} />;

export const isConnected = async () => !!await dbGet(LOGIN);

export async function disconnect() {
    await Promise.all([del(LOGIN), del(SAVED)]);
    cache.delete("liked");
}

// für die Schnellsuche: Seite wählen, auch wenn das Fenster noch zu ist
export function goTo(kind: "home" | "now" | "liked" | "search" | "artists" | "queue" | "rewind" | "quiz" | "settings") {
    if (lastView.kind === kind) return;
    navigate({ kind });
    if (lastView.kind !== kind) {
        past.push(lastView);
        lastView = { kind };
    }
}

export async function findSongs(term: string) {
    const body = await get(`/search?type=track&limit=8&q=${encodeURIComponent(term)}`);
    return (body?.tracks?.items ?? []).map((t: any) => ({
        label: t.name as string,
        hint: t.artists?.[0]?.name as string,
        run: () => play({ uris: [t.uri] })
    }));
}

// Seitenleiste + Inhalt des großen Fensters; "children" ist die Ansicht „Läuft gerade“
export function Library({ current, children, settingsPage, quiz }: { current?: string; children?: any; settingsPage?: any; quiz?: any; }) {
    const account = useMe();
    const face = faces(account);
    const [view, setView] = useState<View>(lastView);
    const playlists = useAll("playlists", fetchPath("/me/playlists"));
    reloadPlaylists = playlists.retry;
    const [find, setFind] = useState("");
    const visible = playlists.list.filter(p => p.name.toLowerCase().includes(find.trim().toLowerCase()));

    const open = (next: View) => {
        if (viewKey(next) === viewKey(lastView)) return;
        past.push(lastView);
        if (past.length > 30) past.shift();
        lastView = next;
        setView(next);
    };
    navigate = open;
    const back = () => {
        lastView = past.pop() ?? { kind: "home" };
        setView(lastView);
    };
    const selected = view.playlist;

    return (
        <>
            <aside>
                <Brand />
                {([["home", "home", "Start"], ["now", "music", "Läuft gerade"], ["liked", "heart", "Lieblingssongs"], ["search", "search", "Suche"], ["artists", "star", "Künstler"], ["queue", "queue", "Warteschlange"], ["rewind", "chart", "Rückblick"], ["quiz", "game", "Quiz"]] as const).map(([kind, icon, label]) => (
                    <button key={kind} className={view.kind === kind ? "vc-nav on" : "vc-nav"} onClick={() => open({ kind })}>
                        <I n={icon} />{label}
                    </button>
                ))}

                <h3>Playlists{playlists.total ? ` · ${playlists.total}` : ""}</h3>
                {playlists.list.length > 6 && <input className="vc-find" type="text" placeholder="Playlist finden" value={find} onChange={e => setFind(e.target.value)} />}
                <div className="vc-playlists">
                    {playlists.error && <p className="vc-note">{explain(playlists.error)} <button className="vc-lyrics-chip" onClick={playlists.retry}>Nochmal</button></p>}
                    {visible.map(entry => (
                        <button key={entry.id} className={selected?.id === entry.id ? "vc-playlist on" : "vc-playlist"} onClick={() => open({ kind: "playlist", playlist: entry })}>
                            {entry.cover ? <img src={entry.cover} loading="lazy" onError={e => e.currentTarget.style.visibility = "hidden"} /> : <i>♫</i>}
                            <div className="vc-lyrics-info"><b>{entry.name}</b><span>{entry.sub}</span></div>
                        </button>
                    ))}
                </div>

                <div className="vc-me">
                    <button className={view.kind === "profile" ? "vc-playlist on" : "vc-playlist"} onClick={() => open({ kind: "profile" })}>
                        <img className="round" src={face.spotify} />
                        <div className="vc-lyrics-info"><b>{account?.display_name ?? face.name}</b><span>Profil ansehen</span></div>
                    </button>
                    <button className={view.kind === "settings" ? "vc-gear on" : "vc-gear"} title="Einstellungen" onClick={() => open({ kind: "settings" })}><I n="sliders" /></button>
                </div>
            </aside>

            <main>
                <ErrorBoundary key={view.kind}>
                {view.kind === "home" && <Home current={current} playlists={playlists.list} name={account?.display_name ?? face.name} open={open} />}
                {(view.kind === "artist" || view.kind === "album") && <button className="vc-back" onClick={back}><I n="back" />Zurück</button>}
                {view.kind === "artists" && <ArtistsPage />}
                {view.kind === "queue" && <Queue current={current} />}
                {view.kind === "rewind" && <Rewind onPlay={id => play({ uris: [`spotify:track:${id}`] })} />}
                {view.kind === "quiz" && quiz}
                {view.kind === "artist" && <ArtistPage key={view.artist.id} artist={view.artist} current={current} />}
                {view.kind === "album" && <AlbumPage key={view.album.id} album={view.album} current={current} />}
                {view.kind === "now" && children}
                {view.kind === "liked" && <Liked current={current} />}
                {view.kind === "search" && <Search current={current} />}
                {view.kind === "profile" && <Profile current={current} playlists={playlists.total} />}
                {view.kind === "settings" && settingsPage}
                {selected && <CollectionView
                    key={selected.id}
                    cacheKey={`playlist:${selected.id}`}
                    fetchPage={fetchPath(`/playlists/${selected.id}/tracks`)}
                    title={selected.name}
                    kind={`Playlist · ${selected.sub}`}
                    image={selected.big}
                    current={current}
                    onPlayAll={() => play({ context_uri: selected.uri })}
                    onPlay={entry => play({ context_uri: selected.uri, offset: { uri: entry.uri } })}
                />}
                </ErrorBoundary>
            </main>
            <TrackMenu />
        </>
    );
}
