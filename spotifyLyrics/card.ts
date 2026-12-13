/* SPDX-License-Identifier: GPL-3.0-or-later */
// Song-Karte: Cover, Titel und die aktuelle Zeile als Bild
export interface CardInfo { cover: string; title: string; artist: string; line: string | null; accent: string; progress: number; }

const W = 1000, H = 420;

const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
});

// Text in höchstens so viele Zeilen umbrechen, der Rest wird mit … gekürzt
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, max: number) {
    const lines: string[] = [];
    let line = "";
    for (const word of text.split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width <= width || !line) line = next;
        else {
            lines.push(line);
            line = word;
        }
    }
    lines.push(line);

    const cut = lines.length > max;
    return lines.slice(0, max).map((value, i) => {
        let out = cut && i === max - 1 ? `${value}…` : value;
        while (ctx.measureText(out).width > width && out.length > 1) out = `${out.slice(0, -2)}…`;
        return out;
    });
}

export async function drawCard({ cover, title, artist, line, accent, progress }: CardInfo) {
    const img = await loadImage(cover);
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;

    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, 32);
    ctx.clip();

    ctx.filter = "blur(50px) brightness(0.4) saturate(1.5)";
    ctx.drawImage(img, -100, -390, W + 200, W + 200);
    ctx.filter = "none";

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(40, 40, 340, 340, 22);
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 40;
    ctx.fill();
    ctx.clip();
    ctx.drawImage(img, 40, 40, 340, 340);
    ctx.restore();

    const x = 420, width = W - x - 40;
    const font = (size: number, weight = 700) => ctx.font = `${weight} ${size}px 'Segoe UI', sans-serif`;
    ctx.textBaseline = "top";

    ctx.fillStyle = "#fff";
    font(46, 800);
    const titles = wrap(ctx, title, width, 2);
    titles.forEach((text, i) => ctx.fillText(text, x, 46 + i * 54));
    let y = 46 + titles.length * 54 + 6;

    ctx.fillStyle = "rgba(255,255,255,0.7)";
    font(26, 600);
    ctx.fillText(wrap(ctx, artist, width, 1)[0], x, y);
    y += 62;

    if (line) {
        ctx.fillStyle = accent;
        font(34);
        wrap(ctx, line, width, titles.length > 1 ? 2 : 3).forEach((text, i) => ctx.fillText(text, x, y + i * 44));
    }

    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(x, 366, width, 8);
    ctx.fillStyle = accent;
    ctx.fillRect(x, 366, width * Math.max(0, Math.min(1, progress)), 8);

    ctx.fillStyle = "rgba(255,255,255,0.5)";
    font(20, 600);
    ctx.textAlign = "right";
    ctx.fillText("Overtime Spotify", W - 40, 388);

    return canvas;
}

export async function copyCard(info: CardInfo) {
    const canvas = await drawCard(info);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(), "image/png"));
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}
