/* SPDX-License-Identifier: GPL-3.0-or-later */
// Overtime-Marke: Logo, Begrüßung beim ersten Öffnen und "Über"
import { get as dbGet, set as dbSet } from "@api/DataStore";
import { useEffect, useState } from "@webpack/common";

import { VERSION } from "./version";

export const PROJECT = "https://github.com/Overtime09991/vencord-spotify-lyrics";

// eigenes Zeichen: ein Ring wie eine Uhr ("Overtime"), darin eine Note
export function Logo({ size = 28 }: { size?: number; }) {
    return (
        <svg className="vc-logo" width={size} height={size} viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="20" fill="none" stroke="#9b5cff" strokeWidth="5" strokeDasharray="100 26" strokeLinecap="round" transform="rotate(-50 24 24)" />
            <path d="M21 33V15l12-3v17" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="17" cy="33" r="4.5" fill="#fff" />
            <circle cx="29" cy="29" r="4.5" fill="#fff" />
        </svg>
    );
}

export function Brand() {
    return (
        <div className="vc-brand">
            <Logo />
            <div><b>Overtime</b><span>Spotify</span></div>
        </div>
    );
}

export function About() {
    return (
        <section>
            <h3>Über</h3>
            <div className="vc-row">
                <Logo size={40} />
                <div><b>Overtime Spotify · Version {VERSION}</b><span>by Overtime</span></div>
                <button className="vc-primary" onClick={() => VencordNative.native.openExternal(PROJECT)}>Projektseite</button>
            </div>
        </section>
    );
}

const SEEN = "SpotifyLyrics_welcomed";

export function Welcome({ choices, choose }: { choices: string[]; choose(name: string): void; }) {
    const [show, setShow] = useState(false);
    const [picked, setPicked] = useState("");
    useEffect(() => { dbGet(SEEN).then(seen => setShow(!seen)); }, []);

    if (!show) return null;

    function done() {
        dbSet(SEEN, true);
        setShow(false);
    }

    return (
        <div className="vc-welcome">
            <div>
                <Logo size={72} />
                <h1>Willkommen bei Overtime Spotify</h1>
                <p>Such dir einen Look aus. Du kannst später alles ändern.</p>
                <div className="vc-welcome-looks">
                    {choices.map(name => (
                        <button key={name} className={picked === name ? "on" : ""} onClick={() => {
                            setPicked(name);
                            choose(name);
                        }}>{name}</button>
                    ))}
                </div>
                <p>Für Lieblingssongs und Charts: links auf <b>Lieblingssongs</b> und einmal anmelden.</p>
                <button className="vc-primary" onClick={done}>Los geht’s</button>
            </div>
        </div>
    );
}
