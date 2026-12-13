/* SPDX-License-Identifier: GPL-3.0-or-later */
import { get as dbGet, set as dbSet } from "@api/DataStore";
import { useState } from "@webpack/common";

// Fenster verschieben und in der Größe ziehen; wird gemerkt
interface Frame { x: number; y: number; w?: number; h?: number; }

const KEY = "SpotifyLyrics_frame";
let saved: Frame = { x: 0, y: 0 };
export const loadFrame = () => dbGet<Frame>(KEY).then(frame => { if (frame) saved = frame; });

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

// nie so weit hinaus, dass man das Fenster nicht mehr zurückholen kann
function fit({ x, y, w, h }: Frame, width: number, height: number): Frame {
    const roomX = Math.max(0, (window.innerWidth - width) / 2), roomY = Math.max(0, (window.innerHeight - height) / 2);
    return { x: clamp(x, -roomX, roomX), y: clamp(y, -roomY, roomY), w, h };
}

const toStyle = ({ x, y, w, h }: Frame) => ({
    translate: `${x}px ${y}px`,
    ...(w && h && { width: `min(${w}px, 98vw)`, height: `min(${h}px, 96vh)` })
});

export function useFrame() {
    const [frame, setFrame] = useState<Frame>(() => saved);

    const keep = (next: Frame) => {
        saved = next;
        setFrame(next);
        dbSet(KEY, next);
    };

    function start(e: any, resize: boolean) {
        if (e.button !== 0) return;
        e.preventDefault();
        const box: HTMLElement = e.currentTarget.parentElement;
        const from = { px: e.clientX, py: e.clientY, w: box.offsetWidth, h: box.offsetHeight };
        const base = fit(frame, from.w, from.h);
        let next = base;

        // während des Ziehens direkt am Element, damit nichts ruckelt
        const move = (m: MouseEvent) => {
            const dx = m.clientX - from.px, dy = m.clientY - from.py;
            if (resize) {
                const w = clamp(from.w + dx, 700, window.innerWidth * 0.98), h = clamp(from.h + dy, 460, window.innerHeight * 0.96);
                // das Fenster ist zentriert: halb mitschieben, dann bleibt die linke obere Ecke stehen
                next = { x: base.x + (w - from.w) / 2, y: base.y + (h - from.h) / 2, w, h };
            } else next = fit({ ...base, x: base.x + dx, y: base.y + dy }, from.w, from.h);
            Object.assign(box.style, toStyle(next));
        };
        const up = () => {
            window.removeEventListener("mousemove", move);
            window.removeEventListener("mouseup", up);
            keep(next);
        };
        window.addEventListener("mousemove", move);
        window.addEventListener("mouseup", up);
    }

    return {
        style: toStyle(frame),
        handles: <>
            <div className="vc-drag" title="Ziehen zum Verschieben, Doppelklick setzt zurück" onMouseDown={e => start(e, false)} onDoubleClick={e => {
                // das Element behält sonst die beim Ziehen gesetzten Werte
                Object.assign((e.currentTarget as HTMLElement).parentElement!.style, { translate: "", width: "", height: "" });
                keep({ x: 0, y: 0 });
            }} />
            <div className="vc-grip" title="Größe ziehen" onMouseDown={e => start(e, true)} />
        </>
    };
}
