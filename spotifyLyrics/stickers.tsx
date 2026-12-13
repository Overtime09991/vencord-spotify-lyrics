/* SPDX-License-Identifier: GPL-3.0-or-later */
import { get as dbGet, set as dbSet } from "@api/DataStore";
import { useEffect, useState } from "@webpack/common";

import { toast } from "./account";

// eigene Bilder und GIFs, frei ins Fenster gezogen; bleiben nur auf diesem PC
interface Sticker { id: number; src: string; x: number; y: number; size: number; }

const KEY = "SpotifyLyrics_stickers";
const MAX = 12, MAX_GIF = 2_000_000;
let stickers: Sticker[] = [];
const listeners = new Set<() => void>();

export async function loadStickers() {
    stickers = await dbGet<Sticker[]>(KEY) ?? [];
    listeners.forEach(update => update());
}

function change(next: Sticker[]) {
    stickers = next;
    listeners.forEach(update => update());
    dbSet(KEY, stickers);
}

const patch = (id: number, values: Partial<Sticker>) => change(stickers.map(s => s.id === id ? { ...s, ...values } : s));

function useStickers() {
    const [, setVersion] = useState(0);
    useEffect(() => {
        const update = () => setVersion(v => v + 1);
        listeners.add(update);
        return () => { listeners.delete(update); };
    }, []);
    return stickers;
}

const read = (file: Blob) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
});

// GIFs bleiben unverändert, damit sie sich weiter bewegen; der Rest wird verkleinert
async function prepare(file: File) {
    if (file.type === "image/gif") {
        if (file.size > MAX_GIF) throw new Error("GIF ist größer als 2 MB");
        return read(file);
    }
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL("image/png");
}

function drag(e: any, sticker: Sticker) {
    if (e.button !== 0) return;
    e.preventDefault();
    const element: HTMLElement = e.currentTarget;
    const box = element.parentElement!.getBoundingClientRect();
    const from = { px: e.clientX, py: e.clientY };
    let { x, y } = sticker;

    const move = (m: MouseEvent) => {
        x = Math.max(0, Math.min(96, sticker.x + (m.clientX - from.px) / box.width * 100));
        y = Math.max(0, Math.min(94, sticker.y + (m.clientY - from.py) / box.height * 100));
        Object.assign(element.style, { left: `${x}%`, top: `${y}%` });
    };
    const up = () => {
        window.removeEventListener("mousemove", move);
        window.removeEventListener("mouseup", up);
        patch(sticker.id, { x, y });
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
}

export function Stickers() {
    return (
        <>
            {useStickers().map(sticker => (
                <img
                    key={sticker.id}
                    className="vc-sticker"
                    src={sticker.src}
                    style={{ left: `${sticker.x}%`, top: `${sticker.y}%`, width: sticker.size }}
                    title="Ziehen zum Verschieben, Mausrad für die Größe"
                    onMouseDown={e => drag(e, sticker)}
                    onWheel={e => patch(sticker.id, { size: Math.max(32, Math.min(320, sticker.size - Math.sign(e.deltaY) * 12)) })}
                />
            ))}
        </>
    );
}

export function StickerPicker() {
    const list = useStickers();

    async function add(e: any) {
        const input = e.target;
        const files: File[] = Array.from(input.files ?? []);
        input.value = "";

        for (const file of files.slice(0, MAX - stickers.length)) {
            try {
                const src = await prepare(file);
                change([...stickers, { id: Date.now() + stickers.length, src, x: 30 + (stickers.length * 9) % 45, y: 30, size: 110 }]);
            } catch (error: any) {
                toast(`„${file.name}“: ${error?.message ?? "kein lesbares Bild"}`);
            }
        }
    }

    return (
        <section>
            <h3>Eigene Sticker</h3>
            <p>Bilder und GIFs im großen Fenster. Dort ziehst du sie hin, das Mausrad ändert die Größe. Bis zu {MAX} Stück.</p>
            <div className="vc-images">
                {list.map(sticker => (
                    <button key={sticker.id} title="Entfernen" style={{ backgroundImage: `url("${sticker.src}")` }} onClick={() => change(stickers.filter(s => s.id !== sticker.id))}>✕</button>
                ))}
                {list.length < MAX && <label>+ Sticker<input type="file" accept="image/*" multiple onChange={add} /></label>}
            </div>
        </section>
    );
}
