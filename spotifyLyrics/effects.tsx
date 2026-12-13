/* SPDX-License-Identifier: GPL-3.0-or-later */
import { useMemo } from "@webpack/common";

export const PARTICLES = [["aus", "Aus"], ["schnee", "Schnee"], ["sterne", "Sterne"], ["funken", "Funken"], ["blasen", "Blasen"], ["regen", "Regen"], ["noten", "Noten"], ["blueten", "Blüten"], ["herzen", "Herzen"]] as const;

// feste "Zufallszahlen" je Teilchen, damit beim Neuzeichnen nichts springt
const spread = (i: number, salt: number) => (i * salt * 0.618034) % 1;

export function Particles({ kind, count }: { kind: string; count: number; }) {
    const dots = useMemo(() => Array.from({ length: count }, (_, i) => ({
        left: `${spread(i + 1, 1) * 100}%`,
        top: `${spread(i + 1, 7) * 100}%`,
        "--s": 0.4 + spread(i + 1, 3),
        "--t": `${6 + spread(i + 1, 5) * 10}s`,
        animationDelay: `-${spread(i + 1, 11) * 16}s`
    })), [count]);

    if (kind === "aus") return null;

    return (
        <div className={`vc-particles ${kind}`}>
            {dots.map((style, i) => <span key={i} style={style as any}>{kind === "noten" ? (i % 2 ? "♪" : "♫") : kind === "herzen" ? "♥" : null}</span>)}
        </div>
    );
}
