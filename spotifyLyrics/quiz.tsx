/* SPDX-License-Identifier: GPL-3.0-or-later */
// Lyrics-Quiz: welche Zeile kommt als Nächstes?
import { get as dbGet, set as dbSet } from "@api/DataStore";
import { useEffect, useState } from "@webpack/common";

import { QUIZ_KEY } from "./rewind";

export interface Question { ask: string; answer: string; choices: string[]; }

const shuffle = <T,>(list: T[]) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
};

export function questions(lines: string[], amount = 10): Question[] {
    const clean = lines.map(l => l.trim()).filter(l => l && l !== "♪");
    const different = [...new Set(clean)];
    if (different.length < 6) return [];

    const pairs = new Map<string, string>();
    clean.forEach((line, i) => {
        const next = clean[i + 1];
        if (next && next !== line && !pairs.has(line)) pairs.set(line, next);
    });
    return shuffle([...pairs]).slice(0, amount).map(([ask, answer]) => ({
        ask,
        answer,
        choices: shuffle([answer, ...shuffle(different.filter(l => l !== answer && l !== ask)).slice(0, 3)])
    }));
}

export function Quiz({ song, lines }: { song: string; lines: string[]; }) {
    const [round, setRound] = useState<Question[]>([]);
    const [at, setAt] = useState(0);
    const [score, setScore] = useState(0);
    const [picked, setPicked] = useState<string | null>(null);
    const [best, setBest] = useState(0);
    useEffect(() => { dbGet(QUIZ_KEY).then(value => setBest(value ?? 0)); }, []);
    // neues Lied, neues Spiel
    useEffect(() => setRound([]), [song]);

    const usable = questions(lines).length > 0;
    const question = round[at];

    function start() {
        setRound(questions(lines));
        setAt(0);
        setScore(0);
        setPicked(null);
    }

    function pick(choice: string) {
        if (picked !== null) return;
        setPicked(choice);
        if (choice !== question.answer) return;
        setScore(score + 1);
        if (score + 1 > best) {
            setBest(score + 1);
            dbSet(QUIZ_KEY, score + 1);
        }
    }

    return (
        <div className="vc-page vc-quiz">
            <h1>Lyrics-Quiz</h1>
            <p className="vc-note">Welche Zeile kommt als Nächstes? Gefragt wird aus dem Lied, das gerade läuft. Bestwert: {best}</p>

            {!usable ? <p className="vc-note">Zu diesem Lied gibt es nicht genug Lyrics. Spiel ein anderes.</p>
                : !round.length ? <button className="vc-primary" onClick={start}>Spiel starten</button>
                    : !question ? <>
                        <h2>{score} von {round.length} richtig</h2>
                        <button className="vc-primary" onClick={start}>Nochmal</button>
                    </> : <>
                        <small>Frage {at + 1} von {round.length} · {score} richtig</small>
                        <blockquote>{question.ask}</blockquote>
                        <div className="vc-choices">
                            {question.choices.map(choice => (
                                <button key={choice} className={picked === null ? "" : choice === question.answer ? "right" : choice === picked ? "wrong" : ""} onClick={() => pick(choice)}>{choice}</button>
                            ))}
                        </div>
                        {picked !== null && <button className="vc-primary" onClick={() => {
                            setAt(at + 1);
                            setPicked(null);
                        }}>Weiter</button>}
                    </>}
        </div>
    );
}
