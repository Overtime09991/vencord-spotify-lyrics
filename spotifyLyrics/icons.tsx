/* SPDX-License-Identifier: GPL-3.0-or-later */
// eigene Linien-Symbole: sehen überall gleich aus, anders als Emojis
const PATHS = {
    home: "M3 11 12 4l9 7M5 10v10h14V10",
    music: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
    heart: "M12 20s-8-5-8-11a4.3 4.3 0 0 1 8-2.5A4.3 4.3 0 0 1 20 9c0 6-8 11-8 11z",
    search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
    star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
    queue: "M4 6h16M4 12h16M4 18h9",
    sliders: "M4 7h9M18 7h2M4 17h2M11 17h9M15.5 4.5v5M8.5 14.5v5",
    full: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
    shrink: "M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5",
    close: "M6 6l12 12M18 6 6 18",
    device: "M3 5h18v11H3zM8 20h8M12 16v4",
    shuffle: "M4 7h3c5 0 5 10 10 10h3M4 17h3c5 0 5-10 10-10h3M17 4l3 3-3 3M17 14l3 3-3 3",
    reload: "M20 12a8 8 0 1 1-2.5-5.8M20 4v5h-5",
    sort: "M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3",
    send: "M4 12l16-8-5 16-3.5-6.5z",
    copy: "M9 9h11v11H9zM5 15H4V4h11v1",
    quote: "M4 5h16v11H10l-5 4v-4H4z",
    moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z",
    dice: "M5 4h14v16H5zM9 8.5h.01M15 8.5h.01M12 12h.01M9 15.5h.01M15 15.5h.01",
    palette: "M12 3a9 9 0 1 0 0 18c2.5 0 .5-3.5 3-3.5h2.5A3.5 3.5 0 0 0 21 14c0-6-4-11-9-11zM7.5 11h.01M10.5 7.5h.01M15 8h.01",
    field: "M3 8h18v8H3zM7 12h6",
    bolt: "M13 3 5 14h6l-1 7 8-11h-6z",
    keyboard: "M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M8 14h8",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c0-4 4-6 8-6s8 2 8 6",
    plus: "M12 5v14M5 12h14",
    external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
    disc: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
    back: "M15 5l-7 7 7 7",
    film: "M4 5h16v14H4zM8 5v14M16 5v14M4 12h4M16 12h4",
    chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    game: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"
};

export type IconName = keyof typeof PATHS;

export function I({ n }: { n: IconName; }) {
    return <svg className="vc-i" viewBox="0 0 24 24"><path d={PATHS[n]} /></svg>;
}
