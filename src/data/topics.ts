import type { Topic } from "@/lib/types";
import { energiewende, kiArbeitsplatz, mindestlohn, rentenreform } from "./topics-a";
import { demografie, elektromobilitaet, mietpreise, sozialeMedien } from "./topics-b";

/** Demo-Daten – ausdrücklich keine realen Recherchen oder Zitate. */
export const TOPICS: Topic[] = [
  rentenreform,
  kiArbeitsplatz,
  energiewende,
  mindestlohn,
  mietpreise,
  sozialeMedien,
  demografie,
  elektromobilitaet,
];
