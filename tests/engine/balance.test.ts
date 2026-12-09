// Spec: docs/PLAN.md Schritt 2 – Spielbalance des Regelsatzes „Heute“ gegen das Original sichern (DEV-001)
import { describe, expect, it } from 'vitest';
import { auftraegeErzeugen, auftragWaehlen } from '../../src/engine/auftraege';
import { fahren } from '../../src/engine/fahrt';
import { entfernung, stadt } from '../../src/engine/karte';
import { kaufen, tanken } from '../../src/engine/lkw';
import { EURO_KURS, regelsatz, type RegelsatzId } from '../../src/engine/regelsatz';
import type { Route } from '../../src/engine/route';
import { dieselpreisWuerfeln, neuesSpiel, weiter } from '../../src/engine/spiel';
import { standortSetzen } from '../../src/engine/standorte';
import { amZug, type Spiel } from '../../src/engine/zustand';

/** Route Standort → von → nach ohne Zollstationen (für den Vergleich genügt der Geldfluss). */
function direkt(spiel: Spiel, von: number, nach: number): Route {
  const k = regelsatz(spiel.regelsatz).karte;
  const st = stadt(k, amZug(spiel).standorte[spiel.platz]!);
  const a = stadt(k, von);
  const b = stadt(k, nach);
  const p1 = { art: 'stadt' as const, nr: von, x: a.x, y: a.y, km: entfernung(st, a), land: a.land };
  const p2 = { art: 'stadt' as const, nr: nach, x: b.x, y: b.y, km: entfernung(a, b), land: b.land };
  return { start: { x: st.x, y: st.y, land: st.land }, land: b.land, punkte: [p1, p2], km: p1.km + p2.km };
}

/** Einfacher Spieler: Frankfurt, Midi und Street-Master, fährt passende Aufträge, sonst WEITER. */
function simuliere(id: RegelsatzId, seed: number, runden: number): number {
  const spiel = neuesSpiel({ spieler: [{ name: 'BOT', firma: 'SIM' }], regelsatz: id, seed });
  standortSetzen(spiel, 0, 13);
  kaufen(spiel, 1);
  kaufen(spiel, 2);
  while (spiel.runde <= runden) {
    dieselpreisWuerfeln(spiel);
    const s = amZug(spiel);
    for (const typ of [1, 2]) {
      const l = s.lkw[0]![typ - 1];
      if (l && l.vorrat < 2 * regelsatz(id).lkw[typ - 1]!.tank) tanken(spiel, typ);
    }
    let gefunden = -1;
    while (gefunden < 0 && auftraegeErzeugen(spiel).ok) {
      gefunden = spiel.auftraege.findIndex((a) => {
        const l = s.lkw[0]![a.lkwTyp - 1];
        return l && !l.gefahren && a.km < 700;
      });
    }
    if (gefunden < 0) {
      weiter(spiel);
      continue;
    }
    auftragWaehlen(spiel, gefunden);
    const a = spiel.auftraege[gefunden]!;
    fahren(spiel, direkt(spiel, a.von, a.nach), { versichern: false });
  }
  return amZug(spiel).kapital;
}

describe('Balance Heute gegen Original', () => {
  it('gleiche Startwerte und gleicher Spielverlauf führen zu vergleichbarem Kapital (in DM umgerechnet)', () => {
    const n = 300;
    let original = 0;
    let heute = 0;
    for (let seed = 1; seed <= n; seed++) {
      original += simuliere('original', seed, 15);
      heute += simuliere('heute', seed, 15) * EURO_KURS;
    }
    // Mittleres Endkapital nach 15 Runden (Start 100 000 DM); Maut und gerundete Werte verschieben die Bilanz nur
    // wenig. Gemessen bei Einführung: Original 14 264 DM, Heute 13 793 DM (Mittel über 400 Spiele).
    expect(Math.abs(heute - original) / n).toBeLessThan(6000);
  });
});
