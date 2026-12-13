/* SPDX-License-Identifier: GPL-3.0-or-later */
// Auto-Update (läuft im Hauptprozess).
// Installiert wird nur, was mit dem geheimen Schlüssel des Autors signiert ist:
// Wer nur das GitHub-Konto übernimmt, kann damit nichts unterschieben.
import { RendererSettings } from "@main/settings";
import { spawn } from "child_process";
import { createHash, verify } from "crypto";
import { IpcMainInvokeEvent } from "electron";
import { existsSync } from "fs";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "fs/promises";
import { join } from "path";

import { VERSION } from "./version";

const SOURCE = "https://raw.githubusercontent.com/Overtime09991/vencord-spotify-lyrics/main/";
const PUBLIC_KEY = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEASwhqROqN4AafeRG1YCCi3PiYpSSsz01q9RwethT+l8s=
-----END PUBLIC KEY-----
`;
// nur flache Quelldateien, nie Pfade
const FILE = /^[a-zA-Z0-9]+\.(ts|tsx|css)$/;
const MAX_BYTES = 2_000_000;

export type UpdateResult =
    | { state: "current" | "installed"; version: number; }
    | { state: "error"; reason: string; };

export interface Options {
    root: string;
    version: number;
    publicKey: string;
    download(path: string): Promise<Buffer>;
    build(root: string): Promise<boolean>;
}

const hash = (data: Buffer) => createHash("sha256").update(data).digest("hex");

export async function update({ root, version, publicKey, download, build }: Options): Promise<UpdateResult> {
    const fail = (reason: string): UpdateResult => ({ state: "error", reason });
    const target = join(root, "src", "userplugins", "spotifyLyrics");
    if (!existsSync(join(target, "index.tsx"))) return fail("Plugin-Ordner nicht gefunden");

    const manifestData = await download("update.json");
    const signature = await download("update.sig");
    if (!verify(null, manifestData, publicKey, Buffer.from(signature.toString().trim(), "base64")))
        return fail("Unterschrift ungültig");

    const manifest = JSON.parse(manifestData.toString()) as { version: number; files: Record<string, string>; };
    // nie zurück auf eine alte Version
    if (!Number.isInteger(manifest.version) || manifest.version <= version) return { state: "current", version };

    const names = Object.keys(manifest.files);
    if (!names.includes("index.tsx") || !names.every(name => FILE.test(name))) return fail("Unerlaubte Dateiliste");

    // erst alles laden und prüfen, dann anfassen
    const files = new Map<string, Buffer>();
    for (const name of names) {
        const data = await download(`spotifyLyrics/${name}`);
        if (data.length > MAX_BYTES || hash(data) !== manifest.files[name]) return fail(`Datei passt nicht: ${name}`);
        files.set(name, data);
    }

    // die Sicherung liegt außerhalb von src, sonst baut Vencord sie als zweites Plugin mit
    const backup = join(root, ".spotifylyrics-backup");
    await rm(backup, { recursive: true, force: true });
    await cp(target, backup, { recursive: true });

    async function restore() {
        await rm(target, { recursive: true, force: true });
        await cp(backup, target, { recursive: true });
    }

    try {
        await mkdir(target, { recursive: true });
        for (const old of await readdir(target)) if (FILE.test(old) && !files.has(old)) await rm(join(target, old));
        for (const [name, data] of files) await writeFile(join(target, name), data);

        if (await build(root)) return { state: "installed", version: manifest.version };
    } catch {
        await restore();
        await build(root);
        return fail("Installieren ging nicht, alte Version wiederhergestellt");
    }

    await restore();
    await build(root);
    return fail("Neue Version ließ sich nicht bauen, alte wiederhergestellt");
}

async function download(path: string) {
    const res = await fetch(SOURCE + path, { cache: "no-store" });
    if (!res.ok) throw new Error(`Download fehlgeschlagen (${res.status})`);
    return Buffer.from(await res.arrayBuffer());
}

const build = (root: string) => new Promise<boolean>(resolve => {
    const child = spawn("node", ["scripts/build/build.mjs"], { cwd: root, windowsHide: true, stdio: "ignore", timeout: 180_000 });
    child.on("error", () => resolve(false));
    child.on("exit", code => resolve(code === 0));
});

let running: Promise<UpdateResult> | null = null;

export function spotifyUpdate(_: IpcMainInvokeEvent): Promise<UpdateResult> {
    // __dirname ist Vencord/dist
    return running ??= update({ root: join(__dirname, ".."), version: VERSION, publicKey: PUBLIC_KEY, download, build })
        .catch((error): UpdateResult => ({ state: "error", reason: String(error?.message ?? error) }))
        // nach einer Installation bis zum Neustart nicht noch einmal
        .then(result => {
            if (result.state !== "installed") running = null;
            return result;
        });
}

// Rettungsnetz: sucht auch ohne die Oberfläche. So kommt eine Reparatur an,
// selbst wenn eine fehlerhafte Version Vencord am Laden hindert.
function selfCheck() {
    const own = RendererSettings.store.plugins?.SpotifyLyrics;
    if (own?.enabled && own.autoUpdate !== false) spotifyUpdate(null as any);
}
setTimeout(selfCheck, 90_000).unref();
setInterval(selfCheck, 6 * 60 * 60_000).unref();
