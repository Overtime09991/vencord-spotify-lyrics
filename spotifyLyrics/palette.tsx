/* SPDX-License-Identifier: GPL-3.0-or-later */
// Schnellsuche (Strg + Alt + K): Lieder finden und alles per Tastatur bedienen
import { useEffect, useState } from "@webpack/common";

export interface Command { label: string; hint?: string; run(): void; }

export function Palette({ commands, search, close }: { commands: Command[]; search(term: string): Promise<Command[]>; close(): void; }) {
    const [term, setTerm] = useState("");
    const [songs, setSongs] = useState<Command[]>([]);
    const [at, setAt] = useState(0);
    const query = term.trim().toLowerCase();

    // erst suchen, wenn kurz nicht getippt wird
    useEffect(() => {
        setSongs([]);
        if (query.length < 2) return;
        let stale = false;
        const timer = setTimeout(() => search(query).then(found => !stale && setSongs(found), () => { }), 350);
        return () => {
            stale = true;
            clearTimeout(timer);
        };
    }, [query]);

    const list = [...commands.filter(c => c.label.toLowerCase().includes(query)), ...songs];
    const index = Math.min(at, Math.max(0, list.length - 1));

    function choose(command?: Command) {
        if (!command) return;
        close();
        command.run();
    }

    return (
        <div className="vc-palette" onMouseDown={e => e.target === e.currentTarget && close()}>
            <div>
                <input
                    autoFocus
                    type="text"
                    placeholder="Lied suchen oder Befehl eingeben"
                    value={term}
                    onChange={e => {
                        setTerm(e.target.value);
                        setAt(0);
                    }}
                    onKeyDown={e => {
                        if (e.key === "ArrowDown") setAt(Math.min(index + 1, list.length - 1));
                        else if (e.key === "ArrowUp") setAt(Math.max(index - 1, 0));
                        else if (e.key === "Enter") choose(list[index]);
                        else if (e.key === "Escape") close();
                        else return;
                        e.preventDefault();
                        e.stopPropagation();
                    }}
                />
                <ul>
                    {list.slice(0, 12).map((c, i) => (
                        <li key={`${c.label}${i}`} className={i === index ? "on" : ""} onClick={() => choose(c)}>
                            <span>{c.label}</span>{c.hint && <em>{c.hint}</em>}
                        </li>
                    ))}
                    {!list.length && <li>Nichts gefunden</li>}
                </ul>
            </div>
        </div>
    );
}
