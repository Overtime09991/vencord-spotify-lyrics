/* SPDX-License-Identifier: GPL-3.0-or-later */
// Chat-Befehle: nur was man selbst abschickt, landet im Chat
import { ApplicationCommandInputType, sendBotMessage } from "@api/Commands";
import { SpotifyStore } from "@plugins/spotifyControls/SpotifyStore";

import { getLog, since, summary, top } from "./log";

export const commands = [
    {
        name: "overtime-song",
        description: "Schickt das Lied, das du gerade hörst",
        inputType: ApplicationCommandInputType.BUILT_IN,
        execute: (_: unknown, ctx: any) => {
            const track: any = SpotifyStore.track;
            if (!track?.id) {
                sendBotMessage(ctx.channel.id, { content: "Gerade läuft nichts." });
                return;
            }
            return { content: `Ich höre gerade https://open.spotify.com/track/${track.id}` };
        }
    },
    {
        name: "overtime-rueckblick",
        description: "Schickt deine Top-Lieder der letzten 7 Tage",
        inputType: ApplicationCommandInputType.BUILT_IN,
        execute: async (_: unknown, ctx: any) => {
            const list = since(await getLog(), 7);
            if (!list.length) {
                sendBotMessage(ctx.channel.id, { content: "Noch nichts gezählt. Hör erst ein paar Lieder." });
                return;
            }
            const songs = top(list, p => p.id).map((e, i) => `${i + 1}. ${e.play.name} – ${e.play.artist} (${e.count}×)`);
            return { content: `**Meine Woche:** ${summary(list).songs} Lieder\n${songs.join("\n")}` };
        }
    }
];
