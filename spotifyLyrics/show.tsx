/* SPDX-License-Identifier: GPL-3.0-or-later */
// die "Show": Discord in Cover-Farben, Plattenspieler und Kino-Lyrics

const TINT_ID = "vc-lyrics-tint";

// Discords eigene Farbvariablen mit der Cover-Farbe mischen (nur in dunklen Designs)
const tintCss = (accent: string) => {
    const mix = (percent: number, base: string) => `color-mix(in srgb, var(--vc-tint) ${percent}%, ${base}) !important`;
    return `
@property --vc-tint { syntax: "<color>"; inherits: true; initial-value: #000; }
:root { --vc-tint: ${accent}; transition: --vc-tint 1.2s; }
.vc-lyrics-eco { transition: none; }
.theme-dark, .theme-darker, .theme-midnight {
    --background-base-lowest: ${mix(16, "#08080b")};
    --background-base-lower: ${mix(12, "#0c0c10")};
    --background-base-low: ${mix(10, "#111116")};
    --background-surface-high: ${mix(16, "#17171d")};
    --background-surface-higher: ${mix(18, "#1d1d24")};
    --background-surface-highest: ${mix(20, "#23232b")};
    --background-primary: ${mix(10, "#111116")};
    --background-secondary: ${mix(12, "#0c0c10")};
    --background-secondary-alt: ${mix(14, "#0b0b0f")};
    --background-tertiary: ${mix(16, "#08080b")};
    --channeltextarea-background: ${mix(20, "#17171d")};
    --chat-background-default: ${mix(10, "#111116")};
    --brand-500: ${mix(85, "#222")};
    --brand-560: ${mix(70, "#000")};
    --control-brand-foreground: ${mix(80, "#fff")};
}`;
};

export function applyTint(accent: string | null) {
    const old = document.getElementById(TINT_ID);
    if (!accent) return old?.remove();

    const style = old ?? document.head.appendChild(Object.assign(document.createElement("style"), { id: TINT_ID }));
    style.textContent = tintCss(accent);
}

export function Vinyl({ cover, playing, progress }: { cover: string; playing: boolean; progress: number; }) {
    return (
        <div className={playing ? "vc-vinyl playing" : "vc-vinyl"}>
            <div className="vc-record"><img src={cover} /></div>
            {/* der Tonarm wandert mit dem Lied nach innen */}
            <div className="vc-arm" style={{ transform: `rotate(${playing ? 14 + progress * 22 : -8}deg)` }} />
        </div>
    );
}

interface CinemaProps { lines: { text: string; }[]; active: number; fill?: number; cover: string; title: string; artist: string; status: string; }

export function Cinema({ lines, active, fill, cover, title, artist, status }: CinemaProps) {
    const line = lines[active]?.text ?? (lines.length ? "♪" : status);

    return (
        <div className="vc-cinema">
            <div className="vc-blob a" />
            <div className="vc-blob b" />

            <div className="vc-cinema-lines">
                <p>{lines[active - 1]?.text}</p>
                {/* neuer key = die Zeile fliegt neu herein */}
                <h1 key={active}>
                    {fill === undefined ? line : <em className="vc-lyrics-fill" style={{ "--vc-p": `${fill * 100}%` } as any}>{line}</em>}
                </h1>
                <p>{lines[active + 1]?.text}</p>
            </div>

            <div className="vc-cinema-song">
                <img src={cover} />
                <div className="vc-lyrics-info"><b>{title}</b><span>{artist}</span></div>
            </div>
        </div>
    );
}
