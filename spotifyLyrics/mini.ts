/* SPDX-License-Identifier: GPL-3.0-or-later */
// Mini-Player frei verschieben: ab ein paar Pixeln ist es ein Ziehen, sonst ein normaler Klick
let dragged = false;

export const wasDragged = () => dragged;

export function dragMini(e: any, save: (x: number, y: number) => void) {
    dragged = false;
    if (e.button !== 0) return;

    const box: HTMLElement = e.currentTarget.closest(".vc-lyrics-dock");
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const from = { x: e.clientX, y: e.clientY };
    let x = rect.left, y = rect.top;

    const move = (m: MouseEvent) => {
        const dx = m.clientX - from.x, dy = m.clientY - from.y;
        if (!dragged && Math.hypot(dx, dy) < 5) return;
        dragged = true;
        x = Math.round(Math.max(0, Math.min(window.innerWidth - rect.width, rect.left + dx)));
        y = Math.round(Math.max(0, Math.min(window.innerHeight - rect.height, rect.top + dy)));
        Object.assign(box.style, { left: `${x}px`, top: `${y}px` });
    };
    const up = () => {
        window.removeEventListener("mousemove", move);
        window.removeEventListener("mouseup", up);
        if (dragged) save(x, y);
    };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
}
