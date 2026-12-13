/* SPDX-License-Identifier: GPL-3.0-or-later */
// Jahreszeiten mit eigenen Motiven
// ACHTUNG: auf Modulebene nur Text, niemals JSX

// [viewBox, Inhalt] je Motiv
const SHAPES: Record<string, readonly [string, string]> = {
    fledermaus: ["0 0 64 32", '<path fill="#151019" stroke="#b77bff" stroke-width="1.5" d="M32 12l3-6 2 7c6-6 15-9 25-7-6 3-8 8-8 13-5-4-10-3-12 2-3-3-6-2-10 4-4-6-7-7-10-4-2-5-7-6-12-2 0-5-2-10-8-13 10-2 19 1 25 7l2-7z"/>'],
    kuerbis: ["0 0 64 60", '<path fill="#3f8f3a" d="M29 14c0-6 2-10 8-12l3 5c-4 1-5 3-4 8z"/><ellipse cx="32" cy="36" rx="30" ry="22" fill="#ff7a18"/><ellipse cx="32" cy="36" rx="17" ry="22" fill="#ff8f2e"/><path fill="#2b1200" d="M16 30l8-8 4 10zM48 30l-8-8-4 10zM13 40l7 4 5-3 7 5 7-5 5 3 7-4c-4 12-12 16-19 16s-15-4-19-16z"/>'],
    spinne: ["0 0 40 40", '<g stroke="#ddd" stroke-width="2" fill="none"><path d="M14 18L4 12M14 22L2 22M15 26L5 34M26 18l10-6M26 22h12M25 26l10 8M18 15l-5-10M22 15l5-10"/></g><circle cx="20" cy="23" r="9" fill="#151019" stroke="#ddd"/><circle cx="17" cy="26" r="1.8" fill="#ff5a1f"/><circle cx="23" cy="26" r="1.8" fill="#ff5a1f"/>'],
    netz: ["0 0 100 100", '<g stroke="rgba(255,255,255,0.55)" stroke-width="1" fill="none"><path d="M0 0L100 8M0 0L86 44M0 0L62 70M0 0L34 92M0 0L6 100"/><path d="M26 2Q22 9 22 11Q17 15 16 18Q11 20 9 24Q5 23 2 26M52 4Q44 17 45 23Q33 29 32 37Q22 39 18 48Q10 46 3 52M80 6Q68 27 69 35Q51 45 50 57Q34 60 27 73Q15 70 5 79"/></g>'],
    flocke: ["0 0 32 32", '<g stroke="#e8f7ff" stroke-width="2" stroke-linecap="round" fill="none"><path d="M16 2v28M4 9l24 14M28 9L4 23M12 4l4 4 4-4M12 28l4-4 4 4M3 14l5-1-1-5M29 18l-5 1 1 5M29 14l-5-1 1-5M3 18l5 1-1 5"/></g>'],
    tanne: ["0 0 60 80", '<path fill="#1f6b46" d="M30 4l18 24h-9l15 20H43l15 20H2l15-20H6l15-20h-9z"/><path fill="#6b4a2f" d="M25 68h10v12H25z"/><path fill="#fff" d="M30 4l9 12-9-3-9 3z"/><g fill="#ffd166"><circle cx="22" cy="40" r="3"/><circle cx="38" cy="52" r="3"/><circle cx="24" cy="60" r="3"/></g><circle cx="33" cy="30" r="3" fill="#ff4d4d"/>'],
    blume: ["0 0 40 40", '<g fill="#ffb3c8"><ellipse cx="20" cy="9" rx="7" ry="9"/><ellipse cx="20" cy="9" rx="7" ry="9" transform="rotate(72 20 20)"/><ellipse cx="20" cy="9" rx="7" ry="9" transform="rotate(144 20 20)"/><ellipse cx="20" cy="9" rx="7" ry="9" transform="rotate(216 20 20)"/><ellipse cx="20" cy="9" rx="7" ry="9" transform="rotate(288 20 20)"/></g><circle cx="20" cy="20" r="6" fill="#ffd166"/>'],
    falter: ["0 0 48 36", '<path fill="#ffd166" d="M23 18C16 2 3 0 3 9s8 11 20 9z"/><path fill="#ff8fab" d="M23 18C14 18 6 24 10 31s12-1 13-13z"/><path fill="#ffd166" d="M25 18C32 2 45 0 45 9s-8 11-20 9z"/><path fill="#ff8fab" d="M25 18c9 0 17 6 13 13s-12-1-13-13z"/><path stroke="#3a2a30" stroke-width="2.5" stroke-linecap="round" d="M24 10v20"/>'],
    sonne: ["0 0 100 100", '<g stroke="#ffd166" stroke-width="5" stroke-linecap="round"><path d="M50 3v14M50 83v14M3 50h14M83 50h14M17 17l10 10M73 73l10 10M83 17L73 27M27 73L17 83"/></g><circle cx="50" cy="50" r="24" fill="#ffc93c"/>'],
    palme: ["0 0 80 100", '<path fill="none" stroke="#9c6b3f" stroke-width="7" stroke-linecap="round" d="M44 98C42 70 38 50 40 34"/><g fill="#2fb45a"><path d="M40 34C28 18 12 20 4 32c14-4 24 0 36 2z"/><path d="M40 34c10-18 26-18 36-8-16-2-24 2-36 8z"/><path d="M40 34C34 14 40 4 52 2c-8 8-8 18-12 32z"/><path d="M40 34c-18 0-26 10-28 24 8-12 18-18 28-24z"/><path d="M40 34c18 0 28 10 30 24-10-12-20-18-30-24z"/></g>']
};

export function Shape({ name, className, style }: { name: keyof typeof SHAPES; className: string; style?: any; }) {
    const [viewBox, content] = SHAPES[name];
    return <svg className={className} style={style} viewBox={viewBox} dangerouslySetInnerHTML={{ __html: content }} />;
}

// was durch das Fenster fliegt oder fällt, und was fest an seinem Platz hängt
const SCENES: Record<string, { fly: [string, string][]; fixed: [string, string][]; }> = {
    halloween: {
        fly: [["fledermaus", "flatter"]],
        fixed: [["netz", "eck links"], ["netz", "eck rechts"], ["spinne", "haengt a"], ["spinne", "haengt b"], ["kuerbis", "boden k1"], ["kuerbis", "boden k2"]]
    },
    winter: {
        fly: [["flocke", "faellt"]],
        fixed: [["tanne", "boden t1"], ["tanne", "boden t2"]]
    },
    fruehling: {
        fly: [["blume", "faellt"], ["falter", "flatter"]],
        fixed: [["blume", "boden b1"], ["blume", "boden b2"], ["blume", "boden b3"], ["blume", "eck links"], ["blume", "eck rechts"]]
    },
    sommer: {
        fly: [["falter", "flatter"]],
        fixed: [["sonne", "sonne"], ["palme", "boden p1"]]
    }
};

const spread = (i: number, salt: number) => (i * salt * 0.618034) % 1;

export function SeasonScene({ name, count, calm }: { name: string; count: number; calm: boolean; }) {
    const scene = SCENES[name];
    if (!scene) return null;

    // fliegende Dinge sind größer als Partikel, deshalb weniger davon
    const moving = calm ? 0 : Math.round(count / (name === "winter" ? 1.5 : 4));

    return (
        <div className={`vc-season ${name}`}>
            <div className="vc-season-tint" />
            {Array.from({ length: moving }, (_, i) => {
                const [shape, motion] = scene.fly[i % scene.fly.length];
                return <Shape key={i} name={shape} className={`vc-fly ${motion}`} style={{
                    left: `${spread(i + 1, 1) * 96}%`,
                    top: `${spread(i + 1, 7) * 80}%`,
                    "--s": 0.5 + spread(i + 1, 3),
                    "--t": `${9 + spread(i + 1, 5) * 12}s`,
                    animationDelay: `-${spread(i + 1, 11) * 20}s`
                }} />;
            })}
            {scene.fixed.map(([shape, place], i) => <Shape key={`f${i}`} name={shape} className={`vc-prop ${place}`} />)}
            {(name === "winter" || name === "sommer") && <div className="vc-ground" />}
        </div>
    );
}
