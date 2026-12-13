/* SPDX-License-Identifier: GPL-3.0-or-later */
import { showNotification } from "@api/Notifications";
import { PluginNative } from "@utils/types";
import { useState } from "@webpack/common";

import { VERSION } from "./version";

const Native = VencordNative.pluginHelpers.SpotifyLyrics as PluginNative<typeof import("./native")>;

let announced = 0;
let first: ReturnType<typeof setTimeout>;
let again: ReturnType<typeof setInterval>;

async function check() {
    const result = await Native.spotifyUpdate?.();
    // bis zum Neustart meldet der Hauptprozess "installiert": nur einmal Bescheid sagen,
    // und gar nicht, wenn diese Oberfläche schon der neue Stand ist
    if (result?.state === "installed" && result.version > VERSION && announced !== result.version) showNotification({
        title: "SpotifyLyrics aktualisiert",
        body: `Version ${result.version} ist installiert. Sie läuft nach dem nächsten Neustart von Discord.`
    });
    if (result?.state === "installed") announced = result.version;
    return result;
}

export function startUpdates(enabled: () => boolean) {
    const run = () => { if (enabled()) check().catch(() => { }); };
    // nicht sofort, damit Discord in Ruhe starten kann
    first = setTimeout(run, 60_000);
    again = setInterval(run, 6 * 60 * 60_000);
}

export function stopUpdates() {
    clearTimeout(first);
    clearInterval(again);
}

export function UpdateRow() {
    const [status, setStatus] = useState("");

    async function now() {
        setStatus("Suche …");
        const result = await check();
        setStatus(!result ? "Bitte Discord einmal neu starten."
            : result.state === "installed" ? `Version ${result.version} installiert, bitte Discord neu starten.`
                : result.state === "error" ? result.reason
                    : "Du hast die neueste Version.");
    }

    return (
        <div className="vc-row">
            <div><b>Version {VERSION}</b><span>{status}</span></div>
            <button className="vc-primary" onClick={now}>Jetzt suchen</button>
        </div>
    );
}
