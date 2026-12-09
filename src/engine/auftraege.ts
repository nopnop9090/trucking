/** Aufträge erzeugen und wählen (docs/spec/auftraege.md). */
import { ANZAHL_STAEDTE, ANZAHL_WAREN } from './daten';
import { entfernung, stadt } from './karte';
import type { Meldung } from './meldung';
import { hinweis } from './meldung';
import type { Ware } from './regelsatz';
import type { Auftrag, Spiel } from './zustand';
import { regeln } from './zustand';

export const AUFTRAEGE_JE_AUFRUF = 4;
/** Höchstens dreimal Aufträge zwischen zwei Fahrten: beim vierten Klick kommt die Meldung `[0x40bc]`. */
export const MAX_AUFRUFE = 3;

/** Wertfaktor nach gewürfeltem LKW für Waren mit typ 5–8 `[0xee9a]`. */
export const WERTFAKTOR = [2, 7.5, 25, 40] as const;

export function ware(spiel: Spiel, nr: number): Ware {
  const w = regeln(spiel).waren[nr - 1];
  if (!w) throw new Error(`Ware ${nr} gibt es nicht`);
  return w;
}

/**
 * Vier neue Aufträge `[0xeb4e]`. Erst je Auftrag Ware, LKW, Wert und Grundangebot, danach in einer zweiten Schleife
 * je Auftrag die Städte (Ziel neu gewürfelt, solange es der Startstadt gleicht), Entfernung und Frachtangebot.
 */
export function auftraegeErzeugen(spiel: Spiel): { ok: boolean; meldungen: Meldung[] } {
  spiel.auftragZaehler += 1;
  if (spiel.auftragZaehler > MAX_AUFRUFE) {
    spiel.auftragZaehler = MAX_AUFRUFE;
    return { ok: false, meldungen: [hinweis('- Keine weiteren -\n-    Aufträge    -\n-  Wähle WEITER  -')] };
  }
  const rng = spiel.rng;
  const r = regeln(spiel);
  const karte = r.karte;
  const neu: Auftrag[] = [];
  for (let i = 0; i < AUFTRAEGE_JE_AUFRUF; i++) {
    const nr = 1 + rng.random(ANZAHL_WAREN);
    const w = ware(spiel, nr);
    let lkwTyp = w.typ;
    let wert = w.wert;
    if (w.typ >= 5) {
      if (w.typ === 5) lkwTyp = 1 + rng.random(3);
      else if (w.typ === 6) lkwTyp = 1 + rng.random(4);
      else if (w.typ === 7) lkwTyp = 2 + rng.random(2);
      else lkwTyp = 2 + rng.random(1);
      wert = w.wert * WERTFAKTOR[lkwTyp - 1]!;
    }
    const angebot = Math.floor((wert * 50) / 100) + r.betrag(rng.random(3000));
    neu.push({ ware: nr, lkwTyp, wert, angebot, von: 0, nach: 0, km: 0 });
  }
  for (const a of neu) {
    a.von = 1 + rng.random(ANZAHL_STAEDTE);
    do a.nach = 1 + rng.random(ANZAHL_STAEDTE);
    while (a.nach === a.von);
    a.km = entfernung(stadt(karte, a.von), stadt(karte, a.nach));
    a.angebot += r.betrag(Math.floor(a.km / 2));
  }
  spiel.auftraege = neu;
  return { ok: true, meldungen: [] };
}

/** Auftrag 0–3 wählen (Klick ins Auftragsfeld) `[0x5542]`. */
export function auftragWaehlen(spiel: Spiel, i: number): boolean {
  if (!spiel.auftraege[i]) return false;
  spiel.auftragWahl = i;
  return true;
}
