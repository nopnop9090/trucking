/** Bestenliste „Yuppi Hall“ (docs/spec/punkte.md). Liegt außerhalb des Spielstands, je Regelsatz eine Liste. */
import type { Spieler } from './zustand';

export interface Eintrag {
  name: string;
  firma: string;
  punkte: number;
}

export const ANZAHL_EINTRAEGE = 20;

/** Grundbestand wie nach `TRU_HIGH.PRG`: ATARI / TRUCKING, 50 000 Punkte, Abstände 100, 200, 300 … */
export function grundbestand(): Eintrag[] {
  const liste: Eintrag[] = [];
  let p = 50000;
  for (let k = 0; k < ANZAHL_EINTRAEGE; k++) {
    p -= k * 100;
    liste.push({ name: 'ATARI', firma: 'TRUCKING', punkte: p });
  }
  return liste;
}

/**
 * Eintragen `[0xf89e]`: je Spieler (in Spielerreihenfolge) an der ersten Stelle, deren Punkte kleiner sind;
 * die folgenden rücken nach, der letzte fällt heraus. Gibt die neue Liste und die Plätze (1–20) der Spieler zurück.
 */
export function eintragen(liste: readonly Eintrag[], spieler: readonly Spieler[]): { liste: Eintrag[]; plaetze: (number | null)[] } {
  const neu = liste.map((e) => ({ ...e }));
  const plaetze: (number | null)[] = [];
  for (const s of spieler) {
    const i = neu.findIndex((e) => e.punkte < s.punkte);
    if (i < 0) {
      plaetze.push(null);
      continue;
    }
    neu.splice(i, 0, { name: s.name, firma: s.firma, punkte: s.punkte });
    neu.length = ANZAHL_EINTRAEGE;
    plaetze.push(i + 1);
  }
  return { liste: neu, plaetze };
}
