/* SPDX-License-Identifier: GPL-3.0-or-later */
// Deko: Rahmen, Jahreszeiten, Maskottchen
import { ReactDOM } from "@webpack/common";

import { Particles } from "./effects";

export const FRAMES = [["aus", "Aus"], ["lauf", "Lauflicht"], ["neon", "Neon"], ["regenbogen", "Regenbogen"], ["lichter", "Lichterkette"], ["girlande", "Girlande"]] as const;
export const SEASONS = [["aus", "Aus"], ["auto", "Nach Datum"], ["fruehling", "Frühling"], ["sommer", "Sommer"], ["halloween", "Halloween"], ["winter", "Winter"]] as const;
export const MASCOTS = [["aus", "Aus"], ["blob", "Blobby"], ["katze", "Katze"], ["robo", "Robo"], ["geist", "Geist"]] as const;
export const COVER_FRAMES = [["aus", "Aus"], ["gold", "Goldrahmen"], ["polaroid", "Polaroid"], ["kassette", "Kassette"], ["cd", "CD"]] as const;
export const BARS = [["normal", "Normal"], ["welle", "Welle"], ["regenbogen", "Regenbogen"], ["note", "Note läuft mit"], ["leucht", "Leuchtend"]] as const;
export const BUTTONS = [["normal", "Normal"], ["rund", "Rund"], ["eckig", "Eckig"], ["leucht", "Leuchtend"], ["glas", "Glas"]] as const;

const LOOKS: Record<string, { particles: string; frame: string; accent: string; }> = {
    fruehling: { particles: "blueten", frame: "girlande", accent: "#ff8fab" },
    sommer: { particles: "blasen", frame: "lauf", accent: "#ffb302" },
    halloween: { particles: "funken", frame: "girlande", accent: "#ff7a18" },
    winter: { particles: "schnee", frame: "lichter", accent: "#8fe3ff" }
};

// eine Jahreszeit überschreibt Partikel, Rahmen und Farbe; die eigenen Einstellungen bleiben gespeichert
export function seasonLook(season: string, date = new Date()) {
    if (season !== "auto") return LOOKS[season] ?? null;
    const month = date.getMonth() + 1;
    return LOOKS[month === 12 || month <= 2 ? "winter" : month <= 5 ? "fruehling" : month === 10 ? "halloween" : month <= 9 ? "sommer" : ""] ?? null;
}

export function Frame({ kind }: { kind: string; }) {
    if (kind === "aus") return null;
    const hanging = kind === "lichter" || kind === "girlande";

    return (
        <div className={`vc-frame ${kind}`}>
            {hanging && Array.from({ length: 24 }, (_, i) => <span key={i} style={{ left: `${(i + 0.5) / 24 * 100}%`, "--i": i } as any} />)}
        </div>
    );
}

// eigene kleine Figuren
const FIGURES: Record<string, any> = {
    blob: <path d="M12 58C12 30 24 18 40 18s28 12 28 40c0 10-12 12-28 12S12 68 12 58Z" />,
    katze: <path d="M16 58V14l14 12h20l14-12v44c0 10-12 14-24 14S16 68 16 58Z" />,
    robo: <path d="M16 24h20v-8h-3a5 5 0 1 1 14 0h-3v8h20v46H16Z" />,
    geist: <path d="M14 72V42c0-16 11-26 26-26s26 10 26 26v30l-9-7-8 7-9-7-9 7-8-7Z" />
};

export function Mascot({ kind, playing }: { kind: string; playing: boolean; }) {
    if (!FIGURES[kind]) return null;

    return (
        <svg className={playing ? "vc-mascot dance" : "vc-mascot"} viewBox="0 0 80 80">
            <g fill="var(--vc-accent)">{FIGURES[kind]}</g>
            {/* Kopfhörer */}
            <path d="M14 46C12 20 26 9 40 9s28 11 26 37" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            <rect x="7" y="40" width="12" height="20" rx="6" fill="#fff" />
            <rect x="61" y="40" width="12" height="20" rx="6" fill="#fff" />
            <g fill="#14141a">
                <circle cx="31" cy="45" r="4" />
                <circle cx="49" cy="45" r="4" />
            </g>
            <path d={playing ? "M32 55q8 8 16 0" : "M34 57h12"} fill="none" stroke="#14141a" strokeWidth="3" strokeLinecap="round" />
        </svg>
    );
}

// liegt über ganz Discord und lässt alle Klicks durch; dadurch unabhängig von Discords Aufbau
export function DiscordDecor({ particles, count, frame, image, opacity, accent }: { particles: string; count: number; frame: string; image: string | null; opacity: number; accent: string; }) {
    if (particles === "aus" && frame === "aus" && !image) return null;

    return ReactDOM.createPortal(
        <div className="vc-discord-decor" style={{ "--vc-accent": accent } as any}>
            {image && <div className="vc-discord-image" style={{ backgroundImage: `url("${image}")`, opacity: opacity / 100 }} />}
            <Particles kind={particles} count={count} />
            <Frame kind={frame} />
        </div>,
        document.body
    ) as any;
}
