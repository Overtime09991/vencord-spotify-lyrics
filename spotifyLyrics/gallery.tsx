/* SPDX-License-Identifier: GPL-3.0-or-later */
import { useState } from "@webpack/common";

import { COLOR_LIST, fromNumber, fxClass, nameOf, numberOf, PartKey, PARTS, settingsFor, TOTAL } from "./designs";
import { I } from "./icons";
import { ImagePicker } from "./images";

interface Props { config: any; accent: string; apply(values: Record<string, any>): void; }

const PER_PAGE = 12;
const random = () => Math.floor(Math.random() * TOTAL) + 1;
const format = (n: number) => n.toLocaleString("de-DE");

export function Gallery({ config, accent, apply }: Props) {
    const [start, setStart] = useState(1);
    const [typed, setTyped] = useState("");
    const current = numberOf(config);

    function load(number: number) {
        if (number >= 1 && number <= TOTAL) apply(settingsFor(number));
    }
    const typedNumber = () => Number(typed.replace(/\D/g, ""));

    return (
        <>
            <section>
                <h3>{format(TOTAL)} Designs</h3>
                <p>Jedes hat eine Nummer. Schick sie einem Freund, dann sieht es bei ihm genauso aus.</p>
                <div className="vc-row">
                    <div><b>{current ? `Deins: Nr. ${format(current)}` : "Deins: eigene Farbe"}</b><span>{current ? nameOf(current) : "Ohne Nummer, speicherbar unter „Meine Designs“"}</span></div>
                    <button className="vc-primary" onClick={() => load(random())}><I n="dice" /> Überrasch mich</button>
                </div>
                <div className="vc-save">
                    <input type="text" placeholder="Nummer eingeben" maxLength={14} value={typed} onChange={e => setTyped(e.target.value)} onKeyDown={e => e.key === "Enter" && load(typedNumber())} />
                    <button className="vc-primary" onClick={() => load(typedNumber())}>Laden</button>
                </div>
            </section>
            <section>
                <h3>Galerie</h3>
                <div className="vc-gallery">
                    {Array.from({ length: PER_PAGE }, (_, i) => start + i).map(number => {
                        const { color, parts } = fromNumber(number);
                        return (
                            <button
                                key={number}
                                className={`vc-tile ${fxClass(parts)}${current === number ? " on" : ""}`}
                                style={{ "--vc-accent": color ? COLOR_LIST[color][1] : accent } as any}
                                onClick={() => load(number)}
                            >
                                <b>Lyrics</b>
                                <i />
                                <span>Nr. {format(number)}</span>
                            </button>
                        );
                    })}
                </div>
                <div className="vc-pager">
                    <button className="vc-lyrics-chip" onClick={() => setStart(Math.max(1, start - PER_PAGE))}>← Zurück</button>
                    <button className="vc-lyrics-chip" onClick={() => setStart(Math.min(random(), TOTAL - PER_PAGE))}>Weit springen</button>
                    <button className="vc-lyrics-chip" onClick={() => setStart(Math.min(start + PER_PAGE, TOTAL - PER_PAGE))}>Weiter →</button>
                </div>
            </section>
        </>
    );
}

export function Builder({ config, apply }: Props) {
    const color = config.coverAccent ? 0 : COLOR_LIST.findIndex(([, hex]) => hex === config.customColor);

    return (
        <>
            <ImagePicker />
            <section>
                <h3>Farbe</h3>
                <div className="vc-picks">
                    {COLOR_LIST.map(([name, hex], i) => (
                        <button key={name} className={color === i ? "on" : ""} onClick={() => apply(i ? { coverAccent: false, customColor: hex } : { coverAccent: true })}>
                            {hex && <i style={{ background: hex }} />}{name}
                        </button>
                    ))}
                </div>
            </section>
            {PARTS.map(part => (
                <section key={part.key}>
                    <h3>{part.title}</h3>
                    <div className="vc-picks">
                        {part.options.map(([name], i) => (
                            <button key={name} className={config[part.key as PartKey] === i ? "on" : ""} onClick={() => apply({ [part.key]: i })}>{name}</button>
                        ))}
                    </div>
                </section>
            ))}
        </>
    );
}
