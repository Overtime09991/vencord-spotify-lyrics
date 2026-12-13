/* SPDX-License-Identifier: GPL-3.0-or-later */
// Design-Baukasten: Bausteine frei mischen, jede Mischung hat eine feste Nummer
// Jeder Baustein ist eine Liste [Name, CSS]; & steht für das gestaltete Element. 0 = wie bisher.

type Option = readonly [string, string];

export const COLOR_LIST: readonly (readonly [string, string])[] = [
    ["Cover", ""], ["Spotify", "#1ed760"], ["Minze", "#4ff0c0"], ["Türkis", "#17d9d9"], ["Eis", "#8fe3ff"], ["Himmel", "#38bdf8"],
    ["Ozean", "#3b82f6"], ["Saphir", "#5b6cff"], ["Lavendel", "#a5a0ff"], ["Violett", "#9b5cff"], ["Traube", "#c054f0"], ["Magenta", "#f043c4"],
    ["Pink", "#ff5ca8"], ["Rose", "#ff8fab"], ["Kirsche", "#ff3b6b"], ["Rubin", "#ef4444"], ["Lava", "#ff5a1f"], ["Orange", "#ff922b"],
    ["Bernstein", "#ffb302"], ["Gold", "#e8c35a"], ["Zitrone", "#f5e642"], ["Limette", "#b6f03c"], ["Wald", "#2fb45a"], ["Silber", "#c9ced8"],
    ["Schnee", "#f4f6fb"]
];

const mix = (percent: number, base = "#0b0b0f") => `color-mix(in srgb, var(--vc-accent) ${percent}%, ${base})`;
const bg = (value: string) => `& { background: ${value} !important; } & > .vc-lyrics-bg { display: none; } & main { background: none !important; }`;

const BACKGROUNDS: Option[] = [
    ["Standard", ""],
    ["Nacht", bg("#07070a")],
    ["Verlauf", bg(`linear-gradient(160deg, ${mix(45)}, #0b0b0f 60%)`)],
    ["Abendrot", bg(`linear-gradient(0deg, ${mix(50)}, #2a1030 45%, #0b0b14)`)],
    ["Nordlicht", bg(`radial-gradient(120% 80% at 20% 0%, ${mix(55)}, transparent 60%), radial-gradient(90% 90% at 100% 100%, #16407a, transparent 60%), #07101a`)],
    ["Nebel", bg(`radial-gradient(60% 70% at 80% 20%, ${mix(40)}, transparent), radial-gradient(70% 60% at 10% 90%, #3b1d6e, transparent), #0a0812`)],
    ["Spot", bg(`radial-gradient(circle at 50% -10%, ${mix(65)}, #0b0b0f 55%)`)],
    ["Zwei Seiten", bg(`linear-gradient(105deg, ${mix(35)} 0 32%, #0d0d11 32%)`)],
    ["Diagonale", bg(`linear-gradient(135deg, #0b0b0f 45%, ${mix(30)} 45% 60%, #0b0b0f 60%)`)],
    ["Horizont", bg(`linear-gradient(180deg, #050509 55%, ${mix(45)} 55.3%, #120c1c)`)],
    ["Tiefsee", bg(`linear-gradient(200deg, #04202e, #020a12 70%, ${mix(25, "#020a12")})`)],
    ["Glut", bg(`radial-gradient(90% 60% at 50% 115%, #ff5a1f66, transparent), ${mix(8)}`)],
    ["Kohle", bg("linear-gradient(145deg, #1c1c21, #0c0c0e)")],
    ["Farbton", bg(mix(24))],
    ["Regenbogen", bg("linear-gradient(125deg, #3a0f2b, #111a40, #06312c, #33270a)")],
    ["Fließend", `${bg(`linear-gradient(120deg, ${mix(40)}, #0b0b0f, ${mix(20, "#25104a")}, #0b0b0f)`)} & { background-size: 300% 300% !important; animation: vc-flow 18s ease-in-out infinite alternate; }`],
    ["Glasklar", bg("rgb(12 12 16 / 72%)") + " & { backdrop-filter: blur(24px); }"]
];

const overlay = (image: string, size = "auto") => `& { position: relative; } &::after { content: ""; position: absolute; inset: 0; z-index: 30; pointer-events: none; border-radius: inherit; background-image: ${image}; background-size: ${size}; }`;

const PATTERNS: Option[] = [
    ["Keins", ""],
    ["Punkte", overlay("radial-gradient(rgb(255 255 255 / 9%) 1px, transparent 1.5px)", "14px 14px")],
    ["Raster", overlay("linear-gradient(rgb(255 255 255 / 5%) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 5%) 1px, transparent 1px)", "32px 32px")],
    ["Streifen", overlay("repeating-linear-gradient(45deg, rgb(255 255 255 / 3.5%) 0 2px, transparent 2px 10px)")],
    ["Scanlines", overlay("repeating-linear-gradient(0deg, rgb(0 0 0 / 22%) 0 1px, transparent 1px 3px)")],
    ["Waben", overlay("radial-gradient(circle at 50% 50%, transparent 8px, rgb(255 255 255 / 5%) 9px, transparent 10px)", "26px 22px")],
    ["Sterne", overlay("radial-gradient(1px 1px at 20% 30%, #fff9, transparent), radial-gradient(1px 1px at 70% 65%, #fff7, transparent), radial-gradient(1.5px 1.5px at 45% 85%, #fff6, transparent), radial-gradient(1px 1px at 85% 15%, #fff8, transparent)", "170px 150px")],
    ["Ringe", overlay("repeating-radial-gradient(circle at 100% 0%, transparent 0 38px, rgb(255 255 255 / 4%) 39px 40px)")],
    ["Vignette", overlay("radial-gradient(120% 100% at 50% 45%, transparent 55%, rgb(0 0 0 / 55%))")],
    ["Lichtkante", `& { box-shadow: inset 0 1px 0 ${mix(90, "#fff")}, 0 0 0 1px ${mix(45, "transparent")}, 0 30px 90px ${mix(30, "transparent")} !important; }`]
];

const font = (family: string, extra = "") => `&, & button, & input { font-family: ${family} !important; ${extra} }`;
const FONTS: Option[] = [
    ["Standard", ""],
    ["Modern", font("'Segoe UI Variable Display', 'Segoe UI', sans-serif")],
    ["Rund", font("'Trebuchet MS', 'Segoe UI', sans-serif")],
    ["Edel", font("Georgia, 'Times New Roman', serif")],
    ["Terminal", font("Consolas, 'Cascadia Mono', monospace")],
    ["Schmal", font("'Bahnschrift Condensed', 'Arial Narrow', sans-serif", "letter-spacing: 0.02em;")],
    ["Technik", font("Bahnschrift, 'Segoe UI', sans-serif")],
    ["Comic", font("'Comic Sans MS', 'Segoe Print', cursive")]
];

// die aktuelle Zeile, im Fenster, in der Leiste und im Kino
const line = (css: string) => `& .vc-lyrics-line.active, & .vc-lyrics-strip-text b, & .vc-cinema-lines h1, & .vc-preview-lyrics .on, &.vc-tile b { ${css} }`;
const LYRICS: Option[] = [
    ["Standard", ""],
    ["Leuchten", line("text-shadow: 0 0 10px var(--vc-accent), 0 0 26px var(--vc-accent);")],
    ["Groß", line("zoom: 1.18;")],
    ["GROSSBUCHSTABEN", line("text-transform: uppercase; letter-spacing: 0.04em;")],
    ["Kursiv", line("font-style: italic;")],
    ["Markiert", line(`background: ${mix(28, "transparent")}; border-radius: 8px; box-shadow: 0 0 0 6px ${mix(28, "transparent")};`)],
    ["Unterstrichen", line("text-decoration: underline; text-decoration-color: var(--vc-accent); text-decoration-thickness: 3px; text-underline-offset: 6px;")],
    ["3D", line(`text-shadow: 1px 1px 0 ${mix(70, "#000")}, 2px 2px 0 ${mix(55, "#000")}, 3px 3px 0 ${mix(40, "#000")}, 4px 4px 8px #000a;`)],
    ["Kontur", line("text-shadow: -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000, 0 3px 10px #000;")],
    ["Puls", line("animation: vc-pulse 1.6s ease-in-out infinite;")]
];

const shape = (outer: number, inner: number) => `& { border-radius: ${outer}px !important; } & img, & button, & input, & section, & .vc-menu { border-radius: ${inner}px !important; }`;
const CORNERS: Option[] = [
    ["Standard", ""],
    ["Eckig", shape(0, 0)],
    ["Leicht", shape(8, 4)],
    ["Weich", shape(18, 10)],
    ["Rund", shape(28, 16)],
    ["Blatt", "& { border-radius: 40px 6px !important; } & img, & section, & .vc-menu, & aside button { border-radius: 16px 3px !important; }"]
];

const surfaces = (css: string) => `& section, & aside, & .vc-shortcuts button, & .vc-cards > button, & .vc-live, &.vc-tile i { ${css} }`;
const CARDS: Option[] = [
    ["Standard", ""],
    ["Rahmen", surfaces(`box-shadow: inset 0 0 0 1px ${mix(55, "transparent")};`)],
    ["Milchglas", surfaces("background-color: rgb(255 255 255 / 9%) !important; box-shadow: inset 0 1px 0 rgb(255 255 255 / 14%);")],
    ["Schwebend", surfaces("box-shadow: 0 10px 24px rgb(0 0 0 / 45%);")],
    ["Farbig", surfaces(`background-color: ${mix(16, "transparent")} !important;`)],
    ["Leuchtrand", surfaces(`box-shadow: 0 0 12px ${mix(45, "transparent")}, inset 0 0 0 1px var(--vc-accent);`)],
    ["Flach", surfaces("background-color: transparent !important; box-shadow: none !important;")]
];

export const PARTS = [
    { key: "fxBg", title: "Hintergrund", prefix: "fxb", options: BACKGROUNDS },
    { key: "fxPattern", title: "Muster", prefix: "fxp", options: PATTERNS },
    { key: "fxFont", title: "Schrift", prefix: "fxf", options: FONTS },
    { key: "fxLyric", title: "Lyrics-Effekt", prefix: "fxl", options: LYRICS },
    { key: "fxCorner", title: "Form", prefix: "fxc", options: CORNERS },
    { key: "fxCard", title: "Kacheln", prefix: "fxk", options: CARDS }
] as const;

export type PartKey = typeof PARTS[number]["key"];

export const fxClass = (config: any) => PARTS.map(part => config[part.key] ? `${part.prefix}-${config[part.key]}` : "").filter(Boolean).join(" ");

const css = () => PARTS.flatMap(part => part.options.map(([, rules], i) =>
    // doppelte Klasse, damit die Bausteine die normalen Stile sicher überschreiben
    rules.replace(/&/g, `.${part.prefix}-${i}.${part.prefix}-${i}`))).join("\n")
    + "\n@keyframes vc-flow { to { background-position: 100% 100%; } }\n@keyframes vc-pulse { 50% { opacity: 0.65; } }";

const STYLE_ID = "vc-lyrics-designs";

export function loadDesignCss() {
    if (document.getElementById(STYLE_ID)) return;
    document.head.appendChild(Object.assign(document.createElement("style"), { id: STYLE_ID, textContent: css() }));
}

export const unloadDesignCss = () => document.getElementById(STYLE_ID)?.remove();

// Nummer <-> Mischung. STEP ist teilerfremd zu TOTAL, so sehen Nachbarnummern ganz verschieden aus.
const SIZES = [COLOR_LIST.length, ...PARTS.map(part => part.options.length)];
export const TOTAL = SIZES.reduce((a, b) => a * b, 1);
const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a;
let STEP = 7_654_321 % TOTAL;
while (gcd(STEP, TOTAL) !== 1) STEP++;

export function fromNumber(number: number) {
    let rest = Number(BigInt(number - 1) * BigInt(STEP) % BigInt(TOTAL));
    const [color, ...picks] = SIZES.map(size => {
        const pick = rest % size;
        rest = Math.floor(rest / size);
        return pick;
    });
    return { color, parts: Object.fromEntries(PARTS.map((part, i) => [part.key, picks[i]])) as Record<PartKey, number> };
}

// Einstellungen, die ein Design setzt
export function settingsFor(number: number) {
    const { color, parts } = fromNumber(number);
    return { ...parts, coverAccent: color === 0, ...(color && { customColor: COLOR_LIST[color][1] }) };
}

export function numberOf(config: any): number | null {
    const color = config.coverAccent ? 0 : COLOR_LIST.findIndex(([, hex]) => hex === config.customColor);
    if (color < 0) return null;

    let index = 0, factor = 1;
    [color, ...PARTS.map(part => config[part.key] as number)].forEach((pick, i) => {
        index += pick * factor;
        factor *= SIZES[i];
    });

    // STEP rückgängig machen (erweiterter Euklid)
    let [a, b, x, y] = [STEP, TOTAL, 1, 0];
    while (b) {
        const q = Math.floor(a / b);
        [a, b, x, y] = [b, a - q * b, y, x - q * y];
    }
    const inverse = BigInt((x % TOTAL + TOTAL) % TOTAL);
    return Number(BigInt(index) * inverse % BigInt(TOTAL)) + 1;
}

export function nameOf(number: number) {
    const { color, parts } = fromNumber(number);
    return `${COLOR_LIST[color][0]} · ${BACKGROUNDS[parts.fxBg][0]}`;
}
