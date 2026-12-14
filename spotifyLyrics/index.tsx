/* SPDX-License-Identifier: GPL-3.0-or-later */
import * as DataStore from "@api/DataStore";
import { definePluginSettings } from "@api/Settings";
import { SpotifyStore } from "@plugins/spotifyControls/SpotifyStore";
import { copyWithToast, insertTextIntoChatInputBox } from "@utils/discord";
import definePlugin, { OptionType, PluginNative } from "@utils/types";
import { createRoot, ReactDOM, showToast, useEffect, useRef, useState } from "@webpack/common";

import { clearData, coverColor, deleteDesign, getDesigns, getHistory, getStats, Played, recordPlay, SavedDesign, saveDesign, Stats } from "./extras";

import { Login, LOGIN, SCOPES, signIn } from "./account";
import { loadFrame, useFrame } from "./frame";
import { fxClass, loadDesignCss, unloadDesignCss } from "./designs";
import { Builder, Gallery } from "./gallery";
import { dragMini, wasDragged } from "./mini";
import { copyCard } from "./card";
import { PARTICLES, Particles } from "./effects";
import { BARS, BUTTONS, COVER_FRAMES, DiscordDecor, Frame, FRAMES, Mascot, MASCOTS, seasonLook, SEASONS } from "./decor";
import { SeasonScene } from "./season";
import { loadStickers, StickerPicker, Stickers } from "./stickers";
import { About, Welcome } from "./brand";
import { startUpdates, stopUpdates, UpdateRow } from "./autoupdate";
import { loadImages, OwnBackground, useHasImage, useOwnImage } from "./images";
import { I } from "./icons";
import { applyTint, Cinema, Vinyl } from "./show";
import { ArtistLinks, Devices, disconnect, findSongs, goTo, Library, LikeButton } from "./library";
import { commands } from "./commands";
import { logPlay } from "./log";
import { tilt, untilt } from "./depth";
import { Command, Palette } from "./palette";
import { Quiz } from "./quiz";
import style from "./style.css?managed";

const settings = definePluginSettings({
    offset: { type: OptionType.NUMBER, description: "Lyrics-Versatz in Millisekunden (positiv = früher)", default: 200 },
    coverAccent: { type: OptionType.BOOLEAN, description: "Akzentfarbe vom Albumcover übernehmen", default: true },
    history: { type: OptionType.BOOLEAN, description: "Verlauf und Statistik lokal speichern", default: true },
    customColor: { type: OptionType.STRING, description: "Eigene Akzentfarbe (wenn Cover-Farbe aus ist)", default: "#1ed760" },
    showTabs: { type: OptionType.BOOLEAN, description: "Reiter Verlauf und Statistik zeigen", default: true },
    showTools: { type: OptionType.BOOLEAN, description: "Werkzeugleiste zeigen", default: true },
    showVolume: { type: OptionType.BOOLEAN, description: "Lautstärkeregler zeigen", default: true },
    spin: { type: OptionType.BOOLEAN, description: "Cover dreht sich", default: true },
    miniLine: { type: OptionType.BOOLEAN, description: "Aktuelle Lyrics-Zeile über dem Chatfeld", default: false },
    hotkeys: { type: OptionType.BOOLEAN, description: "Tastenkürzel (Strg+Alt+Leertaste, Pfeile, L)", default: true },
    design: { type: OptionType.STRING, description: "Design: glas, neon, schlicht, aurora oder retro", default: "glas" },
    radius: { type: OptionType.NUMBER, description: "Rundung der Ecken", default: 10 },
    blur: { type: OptionType.NUMBER, description: "Unschärfe des Hintergrunds", default: 40 },
    brightness: { type: OptionType.NUMBER, description: "Helligkeit des Hintergrunds in Prozent", default: 45 },
    align: { type: OptionType.STRING, description: "Lyrics: left oder center", default: "left" },
    pillPosition: { type: OptionType.STRING, description: "Text in der Leiste: left, center oder right", default: "center" },
    windowBg: { type: OptionType.STRING, description: "Fenster: cover, farbe oder schwarz", default: "cover" },
    depth: { type: OptionType.BOOLEAN, description: "3D-Oberfläche: Flächen mit Tiefe, Karten neigen sich zur Maus", default: true },
    eco: { type: OptionType.BOOLEAN, description: "Sparmodus: keine Animationen und kein Weichzeichnen", default: false },
    windowSize: { type: OptionType.STRING, description: "Fenstergröße: normal oder gross", default: "normal" },
    songToast: { type: OptionType.BOOLEAN, description: "Kurze Meldung bei neuem Lied", default: false },
    tint: { type: OptionType.BOOLEAN, description: "Ganz Discord in den Farben des Albumcovers", default: true },
    vinyl: { type: OptionType.BOOLEAN, description: "Cover als drehende Schallplatte", default: true },
    fxBg: { type: OptionType.NUMBER, description: "Baukasten: Hintergrund", default: 0 },
    fxPattern: { type: OptionType.NUMBER, description: "Baukasten: Muster", default: 0 },
    fxFont: { type: OptionType.NUMBER, description: "Baukasten: Schrift", default: 0 },
    fxLyric: { type: OptionType.NUMBER, description: "Baukasten: Lyrics-Effekt", default: 0 },
    fxCorner: { type: OptionType.NUMBER, description: "Baukasten: Form", default: 0 },
    fxCard: { type: OptionType.NUMBER, description: "Baukasten: Kacheln", default: 0 },
    coverShape: { type: OptionType.STRING, description: "Cover-Form: rund, eckig, weich, blatt oder sechseck", default: "rund" },
    miniFree: { type: OptionType.BOOLEAN, description: "Mini-Player frei verschieben", default: false },
    miniX: { type: OptionType.NUMBER, description: "Mini-Player: Abstand von links", default: 90 },
    miniY: { type: OptionType.NUMBER, description: "Mini-Player: Abstand von oben", default: 90 },
    miniWidth: { type: OptionType.NUMBER, description: "Mini-Player: Breite, wenn frei", default: 300 },
    miniScale: { type: OptionType.NUMBER, description: "Mini-Player: Größe in Prozent", default: 100 },
    autoUpdate: { type: OptionType.BOOLEAN, description: "Signierte Updates automatisch installieren", default: true },
    particles: { type: OptionType.STRING, description: "Partikel im Fenster", default: "aus" },
    particleCount: { type: OptionType.NUMBER, description: "Menge der Partikel", default: 40 },
    frame: { type: OptionType.STRING, description: "Rahmen ums Fenster", default: "aus" },
    season: { type: OptionType.STRING, description: "Jahreszeit", default: "aus" },
    mascot: { type: OptionType.STRING, description: "Maskottchen", default: "aus" },
    coverFrame: { type: OptionType.STRING, description: "Cover-Rahmen", default: "aus" },
    bar: { type: OptionType.STRING, description: "Fortschrittsbalken", default: "normal" },
    buttons: { type: OptionType.STRING, description: "Knöpfe", default: "normal" },
    dcParticles: { type: OptionType.STRING, description: "Partikel über Discord", default: "aus" },
    dcFrame: { type: OptionType.STRING, description: "Rahmen um Discord", default: "aus" },
    dcImage: { type: OptionType.BOOLEAN, description: "Eigenes Bild zart über ganz Discord", default: false },
    dcOpacity: { type: OptionType.NUMBER, description: "Deckkraft des Bildes über Discord", default: 10 },
    pillStyle: { type: OptionType.STRING, description: "Leiste: klein oder gross", default: "klein" },
    pillSize: { type: OptionType.NUMBER, description: "Schriftgröße in der Leiste", default: 15 },
    karaoke: { type: OptionType.BOOLEAN, description: "Aktuelle Zeile füllt sich beim Singen", default: true },
    fontSize: { type: OptionType.NUMBER, description: "Schriftgröße der Lyrics", default: 13 }
});

const DESIGNS = [["glas", "Glas"], ["neon", "Neon"], ["schlicht", "Schlicht"], ["aurora", "Aurora"], ["retro", "Retro"]] as const;
const PAGES = [
    ["Aussehen", "palette"], ["Baukasten", "plus"], ["Galerie", "dice"], ["Deko", "star"], ["Lyrics", "music"], ["Textfeld", "field"], ["Verhalten", "bolt"], ["Tasten", "keyboard"], ["Konto", "user"]
] as const;
const KEYS = [
    ["Strg + Alt + L", "Spotify-Fenster öffnen und schließen"],
    ["Strg + Alt + K", "Schnellsuche: Lieder und Befehle"],
    ["Strg + Alt + Leertaste", "Play / Pause, überall in Discord"],
    ["Strg + Alt + ← →", "Lied zurück oder weiter"],
    ["Leertaste", "Play / Pause im offenen Fenster"],
    ["← →", "10 Sekunden spulen im offenen Fenster"],
    ["F", "Lyrics-Vollbild"],
    ["C", "Kino-Lyrics"],
    ["Esc", "Vollbild oder Fenster schließen"]
];

// fertige Kombinationen, ein Klick stellt alles passend ein
const PRESETS = {
    "Overtime": { design: "glas", coverAccent: false, customColor: "#9b5cff", fxBg: 4, fxPattern: 6, radius: 18, align: "left", fontSize: 14 },
    "Chill": { design: "aurora", coverAccent: true, radius: 22, blur: 50, brightness: 45, align: "center", fontSize: 15 },
    "Gaming": { design: "neon", coverAccent: false, customColor: "#8b5cf6", radius: 6, align: "left", fontSize: 13, miniLine: true },
    "Minimal": { design: "schlicht", coverAccent: true, radius: 8, align: "left", fontSize: 12, showTabs: false, showTools: false, showVolume: false }
};
const COLORS = ["#1ed760", "#8b5cf6", "#ec4899", "#38bdf8", "#f59e0b", "#ef4444"];

const SLEEP_STEPS = [0, 15, 30, 60];
const link = (id: string) => `https://open.spotify.com/track/${id}`;

const Native = VencordNative.pluginHelpers.SpotifyLyrics as PluginNative<typeof import("./native")>;

interface Line { time: number; text: string; }
interface Lyrics { lines: Line[]; plain: string | null; status: string; }

const cache = new Map<string, Lyrics>();

function parseLrc(lrc: string): Line[] {
    return lrc.split("\n").flatMap(row => {
        const m = row.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/);
        return m ? [{ time: (Number(m[1]) * 60 + Number(m[2])) * 1000, text: m[3].trim() || "♪" }] : [];
    });
}

async function loadLyrics(track: any): Promise<Lyrics> {
    const key = track.id ?? track.name;
    const cached = cache.get(key);
    if (cached) return cached;

    const res = await Native.fetchLyrics(track.name, track.artists[0].name, track.album.name, Math.round(track.duration / 1000));
    const lines = res.synced ? parseLrc(res.synced) : [];
    const status = res.error ? "Lyrics konnten nicht geladen werden"
        : lines.length || res.plain ? "" : "Keine Lyrics gefunden";
    const lyrics = { lines, plain: res.plain, status };

    if (!res.error) cache.set(key, lyrics);
    // nur die letzten 50 Songtexte behalten
    if (cache.size > 50) cache.delete(cache.keys().next().value!);
    return lyrics;
}

const format = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

const ICONS = {
    shuffle: "M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z",
    prev: "M6 6h2v12H6zm3.5 6 8.5 6V6z",
    play: "M8 5v14l11-7z",
    pause: "M6 19h4V5H6v14zm8-14v14h4V5h-4z",
    next: "M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z",
    repeat: "M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z",
    repeatOne: "M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z",
    volume: "M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02z"
};

// Reihenfolge wie in Spotify: aus → alles → ein Song
const NEXT_REPEAT = { off: "context", context: "track", track: "off" } as const;

const Icon = ({ name }: { name: keyof typeof ICONS; }) => (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d={ICONS[name]} /></svg>
);

// der gefüllte Teil einer Zeile, fill geht von 0 bis 1
const Fill = ({ text, fill }: { text: string; fill?: number; }) => fill === undefined
    ? <>{text}</>
    : <em className="vc-lyrics-fill" style={{ "--vc-p": `${fill * 100}%` } as any}>{text}</em>;

function LyricsList({ lyrics, active, fill, className }: { lyrics: Lyrics; active: number; fill?: number; className: string; }) {
    const listRef = useRef<HTMLDivElement>(null);
    const activeRef = useRef<HTMLDivElement>(null);

    // aktive Zeile in die Mitte scrollen
    useEffect(() => {
        const list = listRef.current, line = activeRef.current;
        if (list && line) list.scrollTo({ top: line.offsetTop - list.clientHeight / 2 + line.clientHeight / 2, behavior: "smooth" });
    }, [active, lyrics]);

    return (
        <div className={className} ref={listRef}>
            {lyrics.status && <p>{lyrics.status}</p>}
            {lyrics.lines.map((line, i) => (
                <div
                    key={i}
                    ref={i === active ? activeRef : undefined}
                    className={i === active ? "vc-lyrics-line active" : "vc-lyrics-line"}
                    onClick={() => SpotifyStore.seek(line.time)}
                >
                    {i === active ? <Fill text={line.text} fill={fill} /> : line.text}
                </div>
            ))}
            {!lyrics.lines.length && lyrics.plain && <pre>{lyrics.plain}</pre>}
        </div>
    );
}

function History() {
    const [list, setList] = useState<Played[]>([]);
    useEffect(() => { getHistory().then(setList); }, []);

    return (
        <div className="vc-lyrics-list plain">
            {!list.length && <p>Noch nichts gehört. Songs zählen nach 30 Sekunden.</p>}
            {list.map(song => (
                <div key={song.id} className="vc-lyrics-row" onClick={() => SpotifyStore.openExternal(`/track/${song.id}`)}>
                    <img src={song.cover} />
                    <div className="vc-lyrics-info"><b>{song.name}</b><span>{song.artist}</span></div>
                </div>
            ))}
        </div>
    );
}

function Statistics() {
    const [stats, setStats] = useState<Stats>({ songs: {}, artists: {} });
    useEffect(() => { getStats().then(setStats); }, []);

    const songs = Object.values(stats.songs).sort((a, b) => b.count - a.count).slice(0, 5);
    const artists = Object.entries(stats.artists).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const row = (label: string, count: number) => (
        <div key={label} className="vc-lyrics-stat"><span>{label}</span><b>{count}×</b></div>
    );

    return (
        <div className="vc-lyrics-list plain">
            <p>Top-Songs</p>
            {songs.map(s => row(s.label, s.count))}
            <p>Top-Künstler</p>
            {artists.map(([name, count]) => row(name, count))}
            <button className="vc-lyrics-chip" onClick={() => clearData().then(() => setStats({ songs: {}, artists: {} }))}>Alles löschen</button>
        </div>
    );
}

interface Look { cover: string; accent: string; title: string; artist: string; }

const lookVars = (config: any, accent: string) => ({
    "--vc-accent": accent,
    "--vc-font": `${config.fontSize}px`,
    "--vc-radius": `${config.radius}px`,
    "--vc-blur": `${config.blur}px`,
    "--vc-bright": config.brightness / 100,
    "--vc-align": config.align,
    "--vc-pill": `${config.pillSize}px`
} as any);

interface StripProps { text: string; next?: string; fill?: number; cover: string; progress: number; }

function Strip({ text, next, fill, cover, progress }: StripProps) {
    return (
        <>
            <img src={cover} />
            <div className="vc-lyrics-strip-text">
                {/* neuer key = die Einblend-Animation läuft bei jeder Zeile neu */}
                <b key={text}><Fill text={text} fill={fill} /></b>
                {next && <span>{next}</span>}
            </div>
            <i style={{ transform: `scaleX(${progress})` }} />
        </>
    );
}

const stripClass = (config: any) => `vc-lyrics-strip ${config.pillStyle} design-${config.design} at-${config.pillPosition} shape-${config.coverShape} ${fxClass(config)}`;

// schwebt über dem Textfeld, ohne in Discords Aufbau einzugreifen
function ChatStrip({ accent, ...props }: StripProps & { accent: string; }) {
    const config = settings.use();
    const [place, setPlace] = useState("");

    // Kanalwechsel, Fenstergröße, Antwort-Leiste: Position regelmäßig nachmessen
    useEffect(() => {
        const measure = () => {
            const box = document.querySelector('form [class*="channelTextArea"]')?.getBoundingClientRect();
            setPlace(box?.width ? [box.left, box.width, window.innerHeight - box.top].map(Math.round).join() : "");
        };
        measure();
        const timer = setInterval(measure, 400);
        return () => clearInterval(timer);
    }, []);

    if (!place) return null;
    const [left, width, bottom] = place.split(",").map(Number);

    return ReactDOM.createPortal(
        <div className="vc-lyrics-host" style={{ left, width, bottom: bottom + 4 }}>
            <div className={stripClass(config)} style={lookVars(config, accent)}>
                <Strip {...props} />
                <button title="Leiste ausblenden (in den Einstellungen wieder einschalten)" onClick={() => settings.store.miniLine = false}>✕</button>
            </div>
        </div>,
        document.body
    );
}

// Vorschau zeigt sofort, wie die Einstellungen aussehen
function Preview({ cover, accent, title, artist }: Look) {
    const config = settings.use();
    const fill = config.karaoke ? 0.55 : undefined;

    return (
        <div className={`vc-preview ${fxClass({ fxFont: config.fxFont, fxLyric: config.fxLyric })}`} style={lookVars(config, accent)}>
            <h4>Vorschau</h4>

            <small>Unten links</small>
            <div className={`vc-lyrics mini design-${config.design} shape-${config.coverShape} ${fxClass(config)}`} style={{ ...lookVars(config, accent), zoom: config.miniScale / 100 }}>
                <div className="vc-lyrics-bg" style={{ backgroundImage: `url(${cover})` }} />
                <div className="vc-lyrics-head">
                    <img className={config.spin ? "vc-lyrics-disc spin" : "vc-lyrics-disc"} src={cover} />
                    <div className="vc-lyrics-info"><b>{title}</b><span>{artist}</span></div>
                </div>
                <div className="vc-lyrics-line-progress" style={{ transform: "scaleX(0.4)" }} />
            </div>

            <small>Lyrics im Fenster</small>
            <div className="vc-preview-lyrics" style={{ textAlign: config.align as any }}>
                <div>So klingt die Zeile davor</div>
                <div className="on"><Fill text="Das ist die aktuelle Zeile" fill={fill} /></div>
                <div>Und so die nächste</div>
            </div>

            <small>Über dem Textfeld{config.miniLine ? "" : " (aus)"}</small>
            <div className={config.miniLine ? "" : "vc-off"}>
                <div className={stripClass(config)} style={lookVars(config, accent)}>
                    <Strip text="Das ist die aktuelle Zeile" next="Und so die nächste" fill={fill} cover={cover} progress={0.4} />
                </div>
            </div>
        </div>
    );
}

// alles, was zum Aussehen gehört (Verlauf, Timing und Tastenkürzel nicht)
const LOOK_KEYS = [
    "design", "coverAccent", "customColor", "radius", "blur", "brightness", "align", "fontSize",
    "fxBg", "fxPattern", "fxFont", "fxLyric", "fxCorner", "fxCard", "particles", "particleCount", "frame", "season", "mascot", "coverFrame", "bar", "buttons", "dcParticles", "dcFrame", "dcImage", "dcOpacity", "coverShape", "miniFree", "miniWidth", "miniScale", "windowBg", "windowSize", "depth", "eco", "tint", "vinyl", "pillPosition", "pillStyle", "pillSize", "karaoke", "miniLine", "spin", "showTabs", "showTools", "showVolume"
] as const;

function MyDesigns() {
    const [list, setList] = useState<SavedDesign[]>([]);
    const [name, setName] = useState("");
    useEffect(() => { getDesigns().then(setList); }, []);

    function save() {
        const values = Object.fromEntries(LOOK_KEYS.map(key => [key, settings.store[key]]));
        saveDesign({ name: name.trim() || `Design ${list.length + 1}`, values }).then(setList);
        setName("");
    }

    return (
        <section>
            <h3>Meine Designs</h3>
            <p>Speichert dein jetziges Aussehen, damit du später mit einem Klick zurückkommst.</p>
            <div className="vc-save">
                <input
                    type="text"
                    placeholder="Name für dein Design"
                    maxLength={24}
                    value={name}
                    onChange={e => setName(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && save()}
                />
                <button className="vc-primary" onClick={save}>Speichern</button>
            </div>
            <div className="vc-saved">
                {list.map(design => (
                    <span key={design.name}>
                        <button title="Laden" onClick={() => Object.assign(settings.store, design.values)}>{design.name}</button>
                        <button title="Löschen" onClick={() => deleteDesign(design.name).then(setList)}>✕</button>
                    </span>
                ))}
            </div>
        </section>
    );
}

function Account() {
    const [login, setLogin] = useState<Login | null | undefined>(undefined);
    const [status, setStatus] = useState("");
    const load = () => DataStore.get<Login>(LOGIN).then(saved => setLogin(saved ?? null));
    useEffect(() => { load(); }, []);

    const old = !!login && login.scopes !== SCOPES;

    async function upgrade() {
        setStatus("Im Browser bestätigen …");
        const failed = await signIn(login!.clientId);
        setStatus(failed ?? "Fertig! Herz, Playlists und Charts sind jetzt freigeschaltet.");
        load();
    }

    return (
        <section>
            <h3>Spotify-Anmeldung</h3>
            <p>Für Lieblingssongs, Herz-Knopf, eigene Playlists und deine Charts. Liegt nur auf diesem PC.</p>
            <div className="vc-row">
                <div>
                    <b>{login === undefined ? "Prüfe …" : login ? "Angemeldet" : "Nicht angemeldet"}</b>
                    <span>{old ? "Alte Anmeldung: darf bisher nur lesen" : login ? "Alles freigeschaltet" : "Anmelden kannst du dich unter „Lieblingssongs“"}</span>
                </div>
                {old && <button className="vc-primary" onClick={upgrade}>Erweitern</button>}
                {login && <button className="vc-danger" onClick={() => disconnect().then(load)}>Abmelden</button>}
            </div>
            {status && <p>{status}</p>}
        </section>
    );
}

type Flag = "dcImage" | "autoUpdate" | "miniFree" | "tint" | "vinyl" | "spin" | "miniLine" | "showTabs" | "showTools" | "showVolume" | "history" | "songToast" | "hotkeys" | "depth" | "eco" | "karaoke" | "coverAccent";
type Range = "dcOpacity" | "particleCount" | "miniWidth" | "miniScale" | "fontSize" | "offset" | "radius" | "blur" | "brightness" | "pillSize";
type Choice = "frame" | "season" | "mascot" | "coverFrame" | "bar" | "buttons" | "dcParticles" | "dcFrame" | "particles" | "coverShape" | "design" | "align" | "pillPosition" | "pillStyle" | "windowBg" | "windowSize";

function SettingsPage(look: Look) {
    const config = settings.use();
    const [page, setPage] = useState<typeof PAGES[number][0]>("Aussehen");

    const toggle = (key: Flag, title: string, hint: string) => (
        <label className="vc-row">
            <div><b>{title}</b><span>{hint}</span></div>
            <input className="vc-switch" type="checkbox" checked={config[key]} onChange={e => settings.store[key] = e.target.checked} />
        </label>
    );
    const slider = (key: Range, title: string, hint: string, min: number, max: number, step: number, unit = "") => (
        <label className="vc-row column">
            <div><b>{title}</b><span>{hint}</span><em>{config[key]}{unit}</em></div>
            <input type="range" min={min} max={max} step={step} value={config[key]} onChange={e => settings.store[key] = Number(e.target.value)} />
        </label>
    );
    const choices = (key: Choice, title: string, hint: string, options: readonly (readonly [string, string])[]) => (
        <div className="vc-row column">
            <div><b>{title}</b><span>{hint}</span></div>
            <div className="vc-segment">
                {options.map(([id, label]) => (
                    <button key={id} className={config[key] === id ? "on" : ""} onClick={() => settings.store[key] = id}>{label}</button>
                ))}
            </div>
        </div>
    );
    const pickColor = (color: string) => {
        settings.store.coverAccent = false;
        settings.store.customColor = color;
    };
    const reset = () => Object.entries(settings.def).forEach(([key, option]: [string, any]) => (settings.store as any)[key] = option.default);

    return (
        <div className="vc-settings">
            <nav>
                <h2>Einstellungen</h2>
                {PAGES.map(([name, icon]) => (
                    <button key={name} className={page === name ? "on" : ""} onClick={() => setPage(name)}><I n={icon} />{name}</button>
                ))}
            </nav>

            <div className="vc-options">
                {page === "Aussehen" && <>
                    <section>
                        <h3>Vorlagen</h3>
                        <p>Ein Klick stellt alles passend ein.</p>
                        <div className="vc-tiles-row">
                            {Object.entries(PRESETS).map(([name, preset]) => (
                                <button key={name} className={`vc-sample design-${preset.design}`} onClick={() => Object.assign(settings.store, { fxBg: 0, fxPattern: 0, fxFont: 0, fxLyric: 0, fxCorner: 0, fxCard: 0 }, preset)}>{name}</button>
                            ))}
                        </div>
                    </section>
                    <section>
                        <h3>Stil</h3>
                        <div className="vc-tiles-row">
                            {DESIGNS.map(([id, label]) => (
                                <button key={id} className={`vc-sample design-${id}${config.design === id ? " on" : ""}`} onClick={() => settings.store.design = id}>{label}</button>
                            ))}
                        </div>
                    </section>
                    <section>
                        <h3>Akzentfarbe</h3>
                        {toggle("coverAccent", "Farbe vom Albumcover", "Passt sich jedem Lied an")}
                        <div className="vc-colors">
                            {COLORS.map(color => (
                                <button key={color} title={color} className={!config.coverAccent && config.customColor === color ? "on" : ""} style={{ background: color }} onClick={() => pickColor(color)} />
                            ))}
                            <input type="color" title="Eigene Farbe" value={config.customColor} onChange={e => pickColor(e.target.value)} />
                        </div>
                    </section>
                    <section>
                        <h3>Show</h3>
                        {toggle("tint", "Discord in Cover-Farben", "Seitenleisten, Chat und Knöpfe wechseln mit jedem Lied")}
                        {toggle("vinyl", "Plattenspieler", "Das Cover dreht sich als Schallplatte")}
                        {choices("particles", "Partikel", "Fliegen durch das große Fenster, im Sparmodus aus", PARTICLES)}
                        {config.particles !== "aus" && slider("particleCount", "Menge", "Wie viele Partikel", 10, 90, 5)}
                    </section>
                    <section>
                        <h3>Fenster</h3>
                        {choices("windowBg", "Hintergrund", "Was hinter dem großen Fenster liegt", [["cover", "Cover"], ["farbe", "Farbverlauf"], ["schwarz", "Schwarz"]])}
                        {toggle("depth", "3D-Oberfläche", "Schwebende Flächen, Karten neigen sich zur Maus")}
                        {choices("windowSize", "Größe", "Normal oder fast bildschirmfüllend", [["normal", "Normal"], ["gross", "Groß"]])}
                    </section>
                    <section>
                        <h3>Mini-Player unten links</h3>
                        {toggle("miniFree", "Frei verschieben", "Am Cover oder Titel dorthin ziehen, wo du ihn willst")}
                        {config.miniFree && slider("miniWidth", "Breite", "Wie breit der freie Mini-Player ist", 220, 460, 10, " px")}
                        {slider("miniScale", "Größe", "Alles im Mini-Player größer oder kleiner", 80, 140, 5, " %")}
                        {choices("coverShape", "Cover-Form", "Im Mini-Player, in der Leiste und im Fenster", [["rund", "Rund"], ["eckig", "Eckig"], ["weich", "Weich"], ["blatt", "Blatt"], ["sechseck", "Sechseck"]])}
                        {toggle("spin", "Cover dreht sich", "Solange Musik läuft")}
                        {slider("radius", "Rundung", "Ecken von Mini-Player und Zeile", 0, 30, 1)}
                        {slider("blur", "Unschärfe", "Weichzeichnen des Cover-Hintergrunds", 0, 80, 5)}
                        {slider("brightness", "Helligkeit", "Wie hell der Cover-Hintergrund ist", 15, 80, 5, " %")}
                    </section>
                    <MyDesigns />
                    <section>
                        <h3>Zurücksetzen</h3>
                        <div className="vc-row">
                            <div><b>Alles auf Standard</b><span>Gespeicherte Designs und Anmeldung bleiben</span></div>
                            <button className="vc-danger" onClick={reset}>Zurücksetzen</button>
                        </div>
                    </section>
                </>}

                {page === "Baukasten" && <Builder config={config} accent={look.accent} apply={values => Object.assign(settings.store, values)} />}
                {page === "Galerie" && <Gallery config={config} accent={look.accent} apply={values => Object.assign(settings.store, values)} />}

                {page === "Konto" && <About />}

                {page === "Verhalten" && <section>
                    <h3>Updates</h3>
                    {toggle("autoUpdate", "Automatisch aktualisieren", "Lädt neue Versionen von GitHub, nur mit gültiger Unterschrift des Autors")}
                    <UpdateRow />
                </section>}

                {page === "Deko" && <>
                    <section>
                        <h3>Jahreszeit</h3>
                        {choices("season", "Alles passend", "Setzt Partikel, Rahmen und Farbe, solange sie an ist", SEASONS)}
                    </section>
                    <section>
                        <h3>Fenster</h3>
                        {seasonLook(config.season) ? <div className="vc-row">
                            <div><b>Rahmen und Partikel</b><span>Bestimmt gerade die Jahreszeit</span></div>
                            <button className="vc-primary" onClick={() => settings.store.season = "aus"}>Selbst wählen</button>
                        </div> : <>
                            {choices("frame", "Rahmen", "Rund ums große Fenster", FRAMES)}
                            {choices("particles", "Partikel", "Im Sparmodus aus", PARTICLES)}
                        </>}
                        {(seasonLook(config.season) || config.particles !== "aus") && slider("particleCount", "Menge", "Wie viele Partikel", 10, 90, 5)}
                        {choices("mascot", "Maskottchen", "Sitzt unten im Fenster und wippt zur Musik", MASCOTS)}
                        {choices("coverFrame", "Cover-Rahmen", "Unter „Läuft gerade“, ersetzt den Plattenspieler", COVER_FRAMES)}
                        {choices("bar", "Fortschrittsbalken", "Unten im Fenster", BARS)}
                        {choices("buttons", "Knöpfe", "Play, Zurück und Weiter", BUTTONS)}
                    </section>
                    <section>
                        <h3>Ganz Discord</h3>
                        {choices("dcParticles", "Partikel", "Fliegen über alles, Klicks gehen durch", PARTICLES)}
                        {choices("dcFrame", "Rahmen", "Rund um das Discord-Fenster", FRAMES)}
                        {toggle("dcImage", "Eigenes Bild drüber", "Nimmt das Bild aus dem Baukasten, ganz zart")}
                        {config.dcImage && slider("dcOpacity", "Deckkraft", "Höher ist deutlicher, aber schwerer zu lesen", 3, 30, 1, " %")}
                    </section>
                    <StickerPicker />
                </>}

                {page === "Lyrics" && <section>
                    <h3>Lyrics</h3>
                    {toggle("karaoke", "Karaoke-Füllung", "Die aktuelle Zeile färbt sich beim Singen")}
                    {choices("align", "Ausrichtung", "Wo die Zeilen stehen", [["left", "Links"], ["center", "Mitte"]])}
                    {slider("fontSize", "Schriftgröße", "Größe der Zeilen im Fenster", 11, 24, 1)}
                    {slider("offset", "Timing", "Plus = Zeilen kommen früher", -3000, 3000, 100, " ms")}
                </section>}

                {page === "Textfeld" && <section>
                    <h3>Zeile über dem Textfeld</h3>
                    {toggle("miniLine", "Anzeigen", "Aktuelle Lyrics-Zeile direkt über dem Chatfeld")}
                    {choices("pillStyle", "Art", "Schmal oder mit nächster Zeile", [["klein", "Klein"], ["gross", "Groß"]])}
                    {choices("pillPosition", "Ausrichtung", "Position über dem Textfeld", [["left", "Links"], ["center", "Mitte"], ["right", "Rechts"]])}
                    {slider("pillSize", "Schriftgröße", "Größe der Zeile", 12, 22, 1)}
                </section>}

                {page === "Verhalten" && <>
                    <section>
                        <h3>Leistung</h3>
                        {toggle("eco", "Sparmodus", "Keine Animationen und kein Weichzeichnen, gut beim Zocken")}
                    </section>
                    <section>
                        <h3>Im Fenster zeigen</h3>
                        {toggle("showTabs", "Verlauf und Statistik", "Reiter über den Lyrics")}
                        {toggle("showTools", "Werkzeuge", "Knöpfe unter dem Cover")}
                        {toggle("showVolume", "Lautstärke", "Regler unten rechts")}
                    </section>
                    <section>
                        <h3>Sonstiges</h3>
                        {toggle("songToast", "Meldung bei neuem Lied", "Kurzer Hinweis beim Songwechsel")}
                        {toggle("history", "Verlauf speichern", "Für Statistik und „Zuletzt gehört“, bleibt auf diesem PC")}
                    </section>
                </>}

                {page === "Tasten" && <section>
                    <h3>Tastenkürzel</h3>
                    {toggle("hotkeys", "Strg + Alt Kürzel", "Funktionieren überall in Discord")}
                    {KEYS.map(([key, text]) => <div key={key} className="vc-row"><span>{text}</span><kbd>{key}</kbd></div>)}
                </section>}

                {page === "Konto" && <Account />}
            </div>

            <Preview {...look} />
        </div>
    );
}

function Player() {
    const config = settings.use();
    const { offset, coverAccent, history, customColor } = config;
    const [tab, setTab] = useState<"lyrics" | "history" | "stats">("lyrics");
    const [accent, setAccent] = useState("#1ed760");
    const [sleep, setSleep] = useState(0);
    const recorded = useRef("");
    const beforeMute = useRef(50);
    const [, setSnapshot] = useState("");
    const [open, setOpen] = useState(false);
    const [focus, setFocus] = useState(false);
    const frame = useFrame();
    const hasImage = useHasImage();
    const ownImage = useOwnImage();
    const season = seasonLook(config.season);
    const [cinema, setCinema] = useState(false);
    const [lyrics, setLyrics] = useState<Lyrics>({ lines: [], plain: null, status: "Lade Lyrics …" });
    const [dragVolume, setDragVolume] = useState<number | null>(null);

    const track: any = SpotifyStore.track;
    const trackKey = track?.id ?? track?.name;
    const position: number = SpotifyStore.position;
    const playing: boolean = SpotifyStore.isPlaying;
    const active = lyrics.lines.reduce((found, line, i) => line.time <= position + offset ? i : found, -1);

    const speed = config.eco ? 500 : open || config.miniLine ? 250 : 1000;

    useEffect(() => dock(), [config.miniFree, config.miniWidth, config.miniX, config.miniY]);

    useEffect(() => {
        document.body.classList.toggle("vc-lyrics-eco", config.eco);
        return () => document.body.classList.remove("vc-lyrics-eco");
    }, [config.eco]);

    useEffect(() => {
        const timer = setInterval(() => {
            if (document.hidden) return;
            const s = SpotifyStore;
            setSnapshot([s.track?.id ?? s.track?.name, Math.floor(s.position / speed), s.isPlaying, s.shuffle, s.repeat, s.volume].join());
        }, speed);
        return () => clearInterval(timer);
    }, [speed]);

    useEffect(() => {
        if (!track) return;
        let stale = false;
        setLyrics({ lines: [], plain: null, status: "Lade Lyrics …" });
        loadLyrics(track).then(l => !stale && setLyrics(l));
        return () => { stale = true; };
    }, [trackKey]);

    useEffect(() => {
        const url = track?.album.image?.url;
        if (url && coverAccent) coverColor(url).then(setAccent);
        else setAccent(customColor);
    }, [trackKey, coverAccent, customColor]);

    useEffect(() => {
        if (!config.hotkeys) return;
        const onKey = (e: KeyboardEvent) => {
            if (!e.ctrlKey || !e.altKey) return;
            if (e.code === "Space") SpotifyStore.setPlaying(!SpotifyStore.isPlaying);
            else if (e.code === "ArrowRight") SpotifyStore.next();
            else if (e.code === "ArrowLeft") SpotifyStore.prev();
            else if (e.code === "KeyL") setOpen(o => !o);
            else return;
            e.preventDefault();
            e.stopPropagation();
        };
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, [config.hotkeys]);

    // beim ersten Lied nach dem Start noch nichts melden
    const announced = useRef("");
    useEffect(() => {
        if (!trackKey) return;
        if (config.songToast && announced.current && announced.current !== trackKey)
            showToast({ text: `♫ ${track.name} · ${track.artists[0]?.name}` } as any);
        announced.current = trackKey;
    }, [trackKey]);

    // erst nach 30 Sekunden zählt ein Song als gehört
    useEffect(() => {
        if (!history || !track?.id || !playing || position < 30000 || recorded.current === track.id) return;
        recorded.current = track.id;
        const played = { id: track.id, name: track.name, artist: track.artists[0].name, cover: track.album.image?.url };
        recordPlay(played);
        logPlay({ ...played, t: Date.now(), ms: track.duration });
    });

    useEffect(() => {
        if (!sleep) return;
        const timer = setTimeout(() => {
            SpotifyStore.setPlaying(false);
            setSleep(0);
        }, sleep * 60_000);
        return () => clearTimeout(timer);
    }, [sleep]);

    const [palette, setPalette] = useState(false);
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!config.hotkeys || !e.ctrlKey || !e.altKey || e.code !== "KeyK") return;
            e.preventDefault();
            e.stopPropagation();
            setPalette(p => !p);
        };
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    }, [config.hotkeys]);

    function paletteCommands(): Command[] {
        const show = (label: string, kind: Parameters<typeof goTo>[0]) => ({ label, hint: "Seite", run: () => { goTo(kind); setOpen(true); } });
        return [
            { label: SpotifyStore.isPlaying ? "Pause" : "Abspielen", run: () => SpotifyStore.setPlaying(!SpotifyStore.isPlaying) },
            { label: "Nächstes Lied", run: () => SpotifyStore.next() },
            { label: "Voriges Lied", run: () => SpotifyStore.prev() },
            show("Rückblick", "rewind"), show("Lyrics-Quiz", "quiz"), show("Lieblingssongs", "liked"),
            show("Läuft gerade", "now"), show("Einstellungen", "settings"),
            ...Object.keys(PRESETS).map(name => ({ label: `Look: ${name}`, hint: "Design", run: () => { Object.assign(settings.store, PRESETS[name as keyof typeof PRESETS]); } }))
        ];
    }

    // Esc schließt das Fenster
    useEffect(() => {
        if (!open) return;
        const close = (e: KeyboardEvent) => {
            const typing = (e.target as HTMLElement).closest?.("input, textarea, [contenteditable=true]");
            // die Schnellsuche liegt darüber und hat ihre eigenen Tasten
            if ((e.target as HTMLElement).closest?.(".vc-palette")) return;
            if (e.key === "Escape") cinema ? setCinema(false) : focus ? setFocus(false) : setOpen(false);
            else if (typing || e.ctrlKey || e.altKey || e.metaKey) return;
            else if (e.code === "KeyF") setFocus(f => !f);
            else if (e.code === "KeyC") setCinema(c => !c);
            else if (e.code === "Space") SpotifyStore.setPlaying(!SpotifyStore.isPlaying);
            else if (e.code === "ArrowRight") SpotifyStore.seek(SpotifyStore.position + 10_000);
            else if (e.code === "ArrowLeft") SpotifyStore.seek(Math.max(0, SpotifyStore.position - 10_000));
            else return;
            e.preventDefault();
            e.stopPropagation();
        };
        window.addEventListener("keydown", close, true);
        return () => window.removeEventListener("keydown", close, true);
    }, [open, focus, cinema]);

    // sonst tippt man beim offenen Fenster ins Chatfeld dahinter; beim Schließen wieder normal anfangen
    useEffect(() => {
        if (open) (document.activeElement as HTMLElement | null)?.blur?.();
        else {
            setFocus(false);
            setCinema(false);
        }
    }, [open]);

    const tinted = config.tint && !!track;
    useEffect(() => applyTint(tinted ? accent : null) as void, [accent, tinted]);

    if (!track) return null;
    const cover = track.album.image?.url;

    const artists = track.artists.map((a: any) => a.name).join(", ");
    const currentLine = lyrics.lines[active]?.text;

    // Fortschritt der Zeile; bei langen Pausen nicht endlos langsam füllen
    let fill: number | undefined;
    const line = lyrics.lines[active];
    if (config.karaoke && !config.eco && line) {
        const next = lyrics.lines[active + 1]?.time ?? track.duration;
        const length = Math.max(400, Math.min(next - line.time, Math.max(1500, line.text.length * 100)));
        fill = Math.max(0, Math.min(1, (position + offset - line.time) / length));
    }
    const { shuffle, repeat } = SpotifyStore;
    const volume = dragVolume ?? SpotifyStore.volume;

    // erst beim Loslassen senden, sonst zu viele Anfragen an Spotify
    function applyVolume() {
        if (dragVolume === null) return;
        SpotifyStore.setVolume(dragVolume);
        setTimeout(() => setDragVolume(null), 1000);
    }

    const toggleMusic = () => SpotifyStore.setPlaying(!playing);
    const views: readonly (readonly ["lyrics" | "history" | "stats", string])[] = config.showTabs
        ? [["lyrics", "Lyrics"], ["history", "Verlauf"], ["stats", "Statistik"]]
        : [["lyrics", "Lyrics"]];
    const view = config.showTabs ? tab : "lyrics";

    return (
        <div className={`vc-lyrics mini design-${config.design} ${fxClass(config)}`} style={lookVars(config, accent)}>
            <div className="vc-lyrics-bg" style={{ backgroundImage: `url(${cover})` }} />

            <div
                className="vc-lyrics-head"
                title={config.miniFree ? "Klick: Spotify öffnen · Ziehen: verschieben" : "Spotify öffnen"}
                onClick={() => !wasDragged() && setOpen(true)}
                onMouseDown={e => config.miniFree && dragMini(e, (x, y) => Object.assign(settings.store, { miniX: x, miniY: y }))}
            >
                <img className={playing && config.spin ? "vc-lyrics-disc spin" : "vc-lyrics-disc"} src={cover} draggable={false} />
                <div className="vc-lyrics-info"><b>{track.name}</b><span>{artists}</span></div>
                <div className="vc-lyrics-slim" onClick={e => e.stopPropagation()}>
                    <button title="Zurück" onClick={() => SpotifyStore.prev()}><Icon name="prev" /></button>
                    <button title={playing ? "Pause" : "Play"} onClick={toggleMusic}><Icon name={playing ? "pause" : "play"} /></button>
                    <button title="Weiter" onClick={() => SpotifyStore.next()}><Icon name="next" /></button>
                </div>
            </div>
            <div className="vc-lyrics-line-progress" style={{ transform: `scaleX(${Math.min(1, position / track.duration)})` }} />
            {config.miniLine && lyrics.lines.length > 0 && !open && (
                <ChatStrip
                    text={currentLine ?? "♪"}
                    next={lyrics.lines[active + 1]?.text}
                    fill={fill}
                    cover={cover}
                    accent={accent}
                    progress={Math.min(1, position / track.duration)}
                />
            )}

            <DiscordDecor
                particles={config.eco ? "aus" : config.dcParticles}
                count={config.particleCount}
                frame={config.dcFrame}
                image={config.dcImage ? ownImage : null}
                opacity={config.dcOpacity}
                accent={season?.accent ?? accent}
            />

            {palette && ReactDOM.createPortal(<Palette commands={paletteCommands()} search={findSongs} close={() => setPalette(false)} />, document.body)}
            {open && ReactDOM.createPortal(
                <div className="vc-lyrics-backdrop" onMouseDown={e => e.target === e.currentTarget && setOpen(false)}>
                    <div className={`vc-lyrics-window design-${config.design} bg-${config.windowBg} size-${config.windowSize} shape-${config.coverShape} bar-${config.bar} btn-${config.buttons} ${fxClass(config)}${hasImage ? " has-image" : ""}${focus ? " focus" : ""}${config.depth ? " d3" : ""}`} style={{ ...lookVars(config, season?.accent ?? accent), ...(!focus && frame.style) }} onMouseMove={config.depth && !config.eco ? tilt : undefined} onMouseLeave={untilt}>
                        <div className="vc-lyrics-bg" style={{ backgroundImage: `url(${cover})` }} />

                        <Welcome choices={Object.keys(PRESETS)} choose={name => Object.assign(settings.store, { fxBg: 0, fxPattern: 0, fxFont: 0, fxLyric: 0, fxCorner: 0, fxCard: 0 }, PRESETS[name as keyof typeof PRESETS])} />
                        <OwnBackground />
                        {season
                            ? <SeasonScene name={season.name} count={config.particleCount} calm={config.eco} />
                            : !config.eco && <Particles kind={config.particles} count={config.particleCount} />}
                        <Frame kind={season?.frame ?? config.frame} />
                        <Stickers />
                        <Mascot kind={config.mascot} playing={playing} season={season?.name} />

                        {!focus && frame.handles}
                        <div className="vc-corner">
                            <button title={cinema ? "Kino beenden (C)" : "Kino-Lyrics (C)"} className={cinema ? "on" : ""} onClick={() => setCinema(!cinema)}><I n="film" /></button>
                            <button title={focus ? "Vollbild beenden (F)" : "Lyrics-Vollbild (F)"} onClick={() => setFocus(!focus)}><I n={focus ? "shrink" : "full"} /></button>
                            <button title="Schließen (Esc)" onClick={() => setOpen(false)}><I n="close" /></button>
                        </div>

                        {cinema && <Cinema lines={lyrics.lines} active={active} fill={fill} status={lyrics.status} cover={cover} title={track.name} artist={artists} />}

                        <Library current={track.id} quiz={<Quiz song={track.id ?? track.name} lines={lyrics.lines.length ? lyrics.lines.map(l => l.text) : (lyrics.plain ?? "").split("\n")} />} settingsPage={<SettingsPage cover={cover} accent={season?.accent ?? accent} title={track.name} artist={artists} />}>
                            <div className="vc-now">
                                <div className="vc-now-cover">
                                    {config.coverFrame !== "aus"
                                        ? <div className={`vc-cover-frame ${config.coverFrame}${playing ? " playing" : ""}`}><img src={cover} /></div>
                                        : config.vinyl
                                            ? <Vinyl cover={cover} playing={playing} progress={Math.min(1, position / track.duration)} />
                                            : <img src={cover} />}
                                    <h1>{track.name}</h1>
                                    <h2><ArtistLinks artists={track.artists} /></h2>
                                    {config.showTools && <div className="vc-lyrics-tools">
                                        <button className="vc-lyrics-chip" title="Fügt den Link ins Chatfeld ein, sendet nichts" onClick={() => insertTextIntoChatInputBox(link(track.id) + " ")}><I n="send" />In Chat</button>
                                        <button className="vc-lyrics-chip" onClick={() => copyWithToast(link(track.id), "Link kopiert")}><I n="copy" />Link</button>
                                        <button className="vc-lyrics-chip" title="Kopiert ein Bild vom Song, im Chat mit Strg+V einfügen" onClick={() => copyCard({ cover, title: track.name, artist: artists, line: currentLine ?? null, accent, progress: position / track.duration })
                                            .then(() => showToast({ text: "Karte kopiert: im Chat Strg+V drücken" } as any), () => showToast({ text: "Karte ging nicht" } as any))}><I n="copy" />Karte</button>
                                        {currentLine && <button className="vc-lyrics-chip" title="Fügt die aktuelle Zeile ins Chatfeld ein, sendet nichts" onClick={() => insertTextIntoChatInputBox(`♪ ${currentLine} `)}><I n="quote" />Zeile</button>}
                                        <button className="vc-lyrics-chip" title="Sleeptimer" onClick={() => setSleep(SLEEP_STEPS[(SLEEP_STEPS.indexOf(sleep) + 1) % SLEEP_STEPS.length])}>
                                            <I n="moon" />{sleep ? `${sleep} min` : "Timer"}
                                        </button>
                                        <span className="vc-timing">
                                            Textgröße
                                            <button className="vc-lyrics-chip" title="Kleiner" onClick={() => settings.store.fontSize = Math.max(11, config.fontSize - 1)}>A−</button>
                                            <button className="vc-lyrics-chip" title="Größer" onClick={() => settings.store.fontSize = Math.min(24, config.fontSize + 1)}>A+</button>
                                        </span>
                                        <span className="vc-timing">
                                            Lyrics-Timing
                                            <button className="vc-lyrics-chip" title="Lyrics später" onClick={() => settings.store.offset = offset - 250}>−</button>
                                            <button className="vc-lyrics-chip" title="Lyrics früher" onClick={() => settings.store.offset = offset + 250}>+</button>
                                        </span>
                                    </div>}
                                </div>
                                <div className="vc-now-text">
                                    {views.length > 1 && <div className="vc-lyrics-tabs">
                                        {views.map(([id, label]) => (
                                            <button key={id} className={view === id ? "on" : ""} onClick={() => setTab(id)}>{label}</button>
                                        ))}
                                    </div>}
                                    {view === "lyrics" && <LyricsList lyrics={lyrics} active={active} fill={fill} className="vc-lyrics-big-list" />}
                                    {view === "history" && <History />}
                                    {view === "stats" && <Statistics />}
                                </div>
                            </div>
                        </Library>

                        <footer>
                            <div className="vc-foot-song">
                                <img src={cover} />
                                <div className="vc-lyrics-info"><b>{track.name}</b><span><ArtistLinks artists={track.artists} /></span></div>
                                {track.id && <LikeButton uri={`spotify:track:${track.id}`} />}
                            </div>
                            <div className="vc-foot-center">
                                <div className="vc-lyrics-controls">
                                    <button className={shuffle ? "on" : ""} title="Mix" onClick={() => SpotifyStore.setShuffle(!shuffle)}><Icon name="shuffle" /></button>
                                    <button title="Zurück" onClick={() => SpotifyStore.prev()}><Icon name="prev" /></button>
                                    <button title={playing ? "Pause" : "Play"} onClick={toggleMusic}><Icon name={playing ? "pause" : "play"} /></button>
                                    <button title="Weiter" onClick={() => SpotifyStore.next()}><Icon name="next" /></button>
                                    <button className={repeat !== "off" ? "on" : ""} title="Loop" onClick={() => SpotifyStore.setRepeat(NEXT_REPEAT[repeat])}>
                                        <Icon name={repeat === "track" ? "repeatOne" : "repeat"} />
                                    </button>
                                </div>
                                <div className="vc-foot-time">
                                    <span>{format(position)}</span>
                                    <div
                                        className="vc-lyrics-bar"
                                        onMouseMove={e => {
                                            const rect = e.currentTarget.getBoundingClientRect();
                                            e.currentTarget.title = format(Math.max(0, (e.clientX - rect.left) / rect.width * track.duration));
                                        }}
                                        onClick={e => {
                                            const rect = e.currentTarget.getBoundingClientRect();
                                            SpotifyStore.seek(Math.floor((e.clientX - rect.left) / rect.width * track.duration));
                                        }}
                                    >
                                        <div style={{ width: `${Math.min(100, position / track.duration * 100)}%` }} />
                                    </div>
                                    <span>{format(track.duration)}</span>
                                </div>
                            </div>
                            <div className="vc-foot-volume">
                                <Devices />
                                {config.showVolume && <div className="vc-lyrics-volume">
                                    <button title={volume ? "Stumm" : "Ton an"} className={volume ? "" : "muted"} onClick={() => {
                                        if (volume) beforeMute.current = volume;
                                        SpotifyStore.setVolume(volume ? 0 : beforeMute.current);
                                    }}><Icon name="volume" /></button>
                                    <input type="range" min={0} max={100} value={volume} onChange={e => setDragVolume(Number(e.target.value))} onMouseUp={applyVolume} onKeyUp={applyVolume} />
                                </div>}
                            </div>
                        </footer>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

let container: HTMLDivElement | null = null;
let root: ReturnType<typeof createRoot> | null = null;
let dockTimer: ReturnType<typeof setInterval>;

// hängt den Player in Discords Leiste unten links, direkt über dein Profil
function dock() {
    if (!container) return;
    const { miniFree, miniX, miniY, miniWidth } = settings.store;
    const panels = miniFree ? null : document.querySelector('section[class*="panels"]');
    const target = panels ?? document.body;
    // Discord baut die Leiste manchmal neu auf, dann hängen wir uns wieder rein
    if (container.parentElement !== target) target.prepend(container);
    container.className = panels ? "vc-lyrics-dock" : miniFree ? "vc-lyrics-dock floating free" : "vc-lyrics-dock floating";
    // nie außerhalb des Fensters, auch wenn Discord kleiner gemacht wurde
    Object.assign(container.style, miniFree
        ? { left: `${Math.max(0, Math.min(miniX, window.innerWidth - miniWidth))}px`, top: `${Math.max(0, Math.min(miniY, window.innerHeight - 70))}px`, width: `${miniWidth}px` }
        : { left: "", top: "", width: "" });
}

export default definePlugin({
    name: "SpotifyLyrics",
    description: "Overtime Spotify: Player, Lyrics, Playlists und Designs in Discord",
    authors: [{ name: "Overtime", id: 0n }],
    // die Steuerknöpfe brauchen die Patches von SpotifyControls
    dependencies: ["SpotifyControls"],
    managedStyle: style,
    settings,
    commands,

    start() {
        loadFrame();
        loadDesignCss();
        loadImages();
        loadStickers();
        startUpdates(() => settings.store.autoUpdate);
        container = document.createElement("div");
        dock();
        dockTimer = setInterval(dock, 1000);
        root = createRoot(container);
        root.render(<Player />);
    },

    stop() {
        applyTint(null);
        unloadDesignCss();
        stopUpdates();
        clearInterval(dockTimer);
        root?.unmount();
        container?.remove();
        root = container = null;
    }
});
