/* SPDX-License-Identifier: GPL-3.0-or-later */
// Rückblick und Erfolge aus dem eigenen Verlauf
// ACHTUNG: auf Modulebene nur Daten, niemals JSX
import { showToast, useEffect, useState } from "@webpack/common";

import { get as dbGet } from "@api/DataStore";

import { getLog, Play, since, streak, summary, top } from "./log";

const RANGES = [["Heute", 1], ["7 Tage", 7], ["30 Tage", 30], ["Alles", 0]] as const;
const WEEK = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

interface Totals { log: Play[]; quiz: number; }

// [Titel, Beschreibung, Ziel, Stand]
type Goal = readonly [string, string, number, (t: Totals) => number];
const GOALS: Goal[] = [
    ["Erster Ton", "Ein Lied gehört", 1, t => t.log.length],
    ["Warmgelaufen", "50 Lieder gehört", 50, t => t.log.length],
    ["Dauerläufer", "500 Lieder gehört", 500, t => t.log.length],
    ["Maschine", "2000 Lieder gehört", 2000, t => t.log.length],
    ["Entdecker", "25 verschiedene Künstler", 25, t => summary(t.log).artists],
    ["Weltenbummler", "150 verschiedene Künstler", 150, t => summary(t.log).artists],
    ["Ohrwurm", "Ein Lied 20 Mal", 20, t => summary(t.log).bestSong],
    ["Marathon", "60 Lieder an einem Tag", 60, t => summary(t.log).bestDay],
    ["Serie", "3 Tage in Folge", 3, t => streak(t.log)],
    ["Unaufhaltsam", "14 Tage in Folge", 14, t => streak(t.log)],
    ["Nachteule", "25 Lieder zwischen 0 und 5 Uhr", 25, t => summary(t.log).hours.slice(0, 5).reduce((a, b) => a + b, 0)],
    ["Frühaufsteher", "25 Lieder zwischen 5 und 9 Uhr", 25, t => summary(t.log).hours.slice(5, 9).reduce((a, b) => a + b, 0)],
    ["Textsicher", "Im Lyrics-Quiz 8 von 10", 8, t => t.quiz]
];

export const QUIZ_KEY = "SpotifyLyrics_quizbest";

// jedes Lied 10 Punkte, jeder geschaffte Erfolg 100; jede Stufe braucht etwas mehr
export function level(points: number) {
    let lvl = 1, need = 100, rest = points;
    while (rest >= need) {
        rest -= need;
        need += 50;
        lvl++;
    }
    return { lvl, rest, need };
}

const hoursText = (minutes: number) => minutes < 120 ? `${minutes} Min` : `${(minutes / 60).toFixed(1).replace(".", ",")} Std`;

function Bars({ values, labels }: { values: number[]; labels: string[]; }) {
    const max = Math.max(1, ...values);
    return (
        <div className="vc-bars">
            {values.map((v, i) => <div key={i} title={`${labels[i]}: ${v}`}><i style={{ height: `${v / max * 100}%` }} /><span>{labels[i]}</span></div>)}
        </div>
    );
}

// Rückblick als Bild zum Einfügen in den Chat
async function copyRewind(range: string, log: Play[]) {
    const data = summary(log);
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 1000;
    const ctx = canvas.getContext("2d")!;
    const background = ctx.createLinearGradient(0, 0, 800, 1000);
    background.addColorStop(0, "#3b1578");
    background.addColorStop(1, "#08060f");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 800, 1000);

    const write = (text: string, x: number, y: number, size: number, color = "#fff", weight = 700) => {
        ctx.font = `${weight} ${size}px 'Segoe UI', sans-serif`;
        ctx.fillStyle = color;
        let out = text;
        while (ctx.measureText(out).width > 800 - x - 50 && out.length > 1) out = `${out.slice(0, -2)}…`;
        ctx.fillText(out, x, y);
    };
    write("Mein Rückblick", 60, 110, 62, "#fff", 900);
    write(range, 60, 155, 28, "#b48cff");
    write(String(data.songs), 60, 270, 80, "#fff", 900);
    write("Lieder", 60, 308, 24, "#b48cff");
    write(hoursText(data.minutes), 420, 270, 80, "#fff", 900);
    write("gehört", 420, 308, 24, "#b48cff");

    write("Top-Lieder", 60, 400, 32, "#b48cff");
    top(log, p => p.id).forEach((e, i) => write(`${i + 1}. ${e.play.name}`, 60, 450 + i * 48, 30));
    write("Top-Künstler", 60, 730, 32, "#b48cff");
    top(log, p => p.artist).forEach((e, i) => write(`${i + 1}. ${e.play.artist}`, 60, 780 + i * 40, 28));
    write("Overtime Spotify", 560, 970, 22, "rgba(255,255,255,0.5)", 600);

    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(), "image/png"));
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}

export function Rewind({ onPlay }: { onPlay(id: string): void; }) {
    const [log, setLog] = useState<Play[]>([]);
    const [quiz, setQuiz] = useState(0);
    const [range, setRange] = useState(1);
    useEffect(() => {
        getLog().then(setLog);
        dbGet(QUIZ_KEY).then(best => setQuiz(best ?? 0));
    }, []);

    const [label, days] = RANGES[range];
    const list = since(log, days);
    const data = summary(list);
    const totals = { log, quiz };
    const goals = GOALS.map(([title, text, goal, value]) => ({ title, text, goal, now: Math.min(goal, value(totals)) }));
    const done = goals.filter(g => g.now >= g.goal).length;
    const rank = level(log.length * 10 + done * 100);

    return (
        <div className="vc-page">
            <h1>Rückblick</h1>
            <div className="vc-level">
                <b>Level {rank.lvl}</b>
                <i><i style={{ width: `${rank.rest / rank.need * 100}%` }} /></i>
                <span>{rank.rest} / {rank.need}</span>
            </div>
            <div className="vc-segment">
                {RANGES.map(([name], i) => <button key={name} className={range === i ? "on" : ""} onClick={() => setRange(i)}>{name}</button>)}
            </div>

            {!list.length ? <p className="vc-note">Hier ist noch nichts. Ab jetzt wird mitgezählt: hör ein Lied länger als 30 Sekunden.</p> : <>
                <div className="vc-tiles">
                    <div><b>{data.songs}</b><span>Lieder</span></div>
                    <div><b>{hoursText(data.minutes)}</b><span>Hörzeit, etwa</span></div>
                    <div><b>{data.artists}</b><span>Künstler</span></div>
                    <div><b>{streak(log)}</b><span>Tage in Folge</span></div>
                </div>
                <button className="vc-primary" onClick={() => copyRewind(label, list).then(
                    () => showToast({ text: "Bild kopiert: mit Strg + V in den Chat" } as any),
                    () => showToast({ text: "Kopieren ging nicht" } as any)
                )}>Als Bild kopieren</button>

                <div className="vc-top">
                    <h3>Top-Lieder</h3>
                    {top(list, p => p.id).map(e => (
                        <button key={e.play.id} className="vc-toprow" onClick={() => onPlay(e.play.id)}>
                            <img src={e.play.cover} /><span><b>{e.play.name}</b>{e.play.artist}</span><em>{e.count}×</em>
                        </button>
                    ))}
                </div>
                <div className="vc-top">
                    <h3>Top-Künstler</h3>
                    {top(list, p => p.artist).map(e => (
                        <div key={e.play.artist} className="vc-toprow"><img className="round" src={e.play.cover} /><span><b>{e.play.artist}</b></span><em>{e.count}×</em></div>
                    ))}
                </div>
                <div className="vc-top"><h3>Wann du hörst</h3></div>
                <Bars values={data.hours} labels={data.hours.map((_, h) => h % 3 ? "" : `${h}`)} />
                <Bars values={data.week} labels={WEEK} />
            </>}

            <div className="vc-top"><h3>Erfolge · {done} von {goals.length}</h3></div>
            <div className="vc-goals">
                {goals.map(g => (
                    <div key={g.title} className={g.now >= g.goal ? "done" : ""}>
                        <b>{g.title}</b><span>{g.text}</span>
                        <i><i style={{ width: `${g.now / g.goal * 100}%` }} /></i>
                        <small>{g.now} / {g.goal}</small>
                    </div>
                ))}
            </div>
        </div>
    );
}
