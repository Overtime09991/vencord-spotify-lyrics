/* SPDX-License-Identifier: GPL-3.0-or-later */
// 3D: Karten und Cover neigen sich zur Maus
const TILT = ".vc-cards > button, .vc-tiles > div, .vc-live, .vc-goals > div, .vc-hero, .vc-now-cover";

let last: HTMLElement | null = null;

const flat = (el: HTMLElement) => ["--rx", "--ry", "--mx", "--my"].forEach(name => el.style.removeProperty(name));

export function tilt(e: { target: any; clientX: number; clientY: number; }) {
    const card: HTMLElement | null = e.target?.closest?.(TILT) ?? null;
    if (last && last !== card) flat(last);
    last = card;
    if (!card) return;

    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // -0,5 … 0,5 von der Mitte aus
    const x = (e.clientX - rect.left) / rect.width - 0.5, y = (e.clientY - rect.top) / rect.height - 0.5;
    // große Flächen weniger neigen, sonst wirkt es wackelig
    const strength = rect.width > 420 ? 6 : 16;
    card.style.setProperty("--ry", `${x * strength}deg`);
    card.style.setProperty("--rx", `${-y * strength}deg`);
    card.style.setProperty("--mx", `${(x + 0.5) * 100}%`);
    card.style.setProperty("--my", `${(y + 0.5) * 100}%`);
}

export function untilt() {
    if (last) flat(last);
    last = null;
}
