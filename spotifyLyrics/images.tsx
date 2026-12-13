/* SPDX-License-Identifier: GPL-3.0-or-later */
import { get as dbGet, set as dbSet } from "@api/DataStore";
import { useEffect, useState } from "@webpack/common";

import { toast } from "./account";

// eigene Hintergrundbilder fürs große Fenster; bleiben nur auf diesem PC
interface Images { list: string[]; active: number; dim: number; blur: number; }

const KEY = "SpotifyLyrics_images";
const MAX = 12;
let images: Images = { list: [], active: -1, dim: 55, blur: 0 };
const listeners = new Set<() => void>();

export async function loadImages() {
    const stored = await dbGet<Images>(KEY);
    if (stored) images = stored;
    listeners.forEach(update => update());
}

function change(next: Partial<Images>) {
    images = { ...images, ...next };
    listeners.forEach(update => update());
    dbSet(KEY, images);
}

function useImages() {
    const [, setVersion] = useState(0);
    useEffect(() => {
        const update = () => setVersion(v => v + 1);
        listeners.add(update);
        return () => { listeners.delete(update); };
    }, []);
    return images;
}

export const useOwnImage = () => {
    const { list, active } = useImages();
    return list[active] ?? null;
};

export const useHasImage = () => {
    const { list, active } = useImages();
    return !!list[active];
};

export function OwnBackground() {
    const { list, active, dim, blur } = useImages();
    if (!list[active]) return null;

    // bei Unschärfe etwas größer, sonst franst der Rand aus
    return <div className="vc-own-bg" style={{ backgroundImage: `linear-gradient(rgb(0 0 0 / ${dim}%), rgb(0 0 0 / ${dim}%)), url("${list[active]}")`, filter: blur ? `blur(${blur}px)` : "none", inset: -blur * 2 }} />;
}

// große Fotos verkleinern, damit Discord flüssig bleibt
async function shrink(file: File) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL("image/jpeg", 0.85);
}

export function ImagePicker() {
    const { list, active, dim, blur } = useImages();

    async function add(e: any) {
        const input = e.target;
        const files: File[] = Array.from(input.files ?? []);
        input.value = "";
        if (!files.length) return;

        const added: string[] = [];
        for (const file of files.slice(0, MAX - images.list.length)) {
            try {
                added.push(await shrink(file));
            } catch {
                toast(`„${file.name}“ ist kein lesbares Bild`);
            }
        }
        if (added.length) change({ list: [...images.list, ...added], active: images.list.length });
    }

    const remove = () => change({ list: list.filter((_, i) => i !== active), active: -1 });

    return (
        <section>
            <h3>Eigene Bilder</h3>
            <p>Liegen hinter dem großen Fenster. Bis zu {MAX} Stück, sie bleiben auf deinem PC.</p>
            <div className="vc-images">
                <button className={list[active] ? "" : "on"} onClick={() => change({ active: -1 })}>Keins</button>
                {list.map((url, i) => (
                    <button key={i} className={active === i ? "on" : ""} style={{ backgroundImage: `url("${url}")` }} onClick={() => change({ active: i })} />
                ))}
                {list.length < MAX && <label>+ Bild<input type="file" accept="image/*" multiple onChange={add} /></label>}
            </div>
            {list[active] && <>
                <label className="vc-row column">
                    <div><b>Abdunkeln</b><span>Damit man die Schrift lesen kann</span><em>{dim} %</em></div>
                    <input type="range" min={0} max={90} step={5} value={dim} onChange={e => change({ dim: Number(e.target.value) })} />
                </label>
                <label className="vc-row column">
                    <div><b>Weichzeichnen</b><span>0 zeigt das Bild scharf</span><em>{blur}</em></div>
                    <input type="range" min={0} max={30} step={2} value={blur} onChange={e => change({ blur: Number(e.target.value) })} />
                </label>
                <button className="vc-danger" onClick={remove}>Dieses Bild entfernen</button>
            </>}
        </section>
    );
}
