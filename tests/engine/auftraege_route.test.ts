// Spec: docs/spec/auftraege.md, docs/spec/route.md, docs/spec/karte.md
import { describe, expect, it } from 'vitest';
import { auftraegeErzeugen, auftragWaehlen } from '../../src/engine/auftraege';
import { entfernung, karteOriginal, landNachRechteck, trefferPunkt } from '../../src/engine/karte';
import { fahrtPruefen, punktHinzufuegen, routeBeginnen, type Punkt, type Route } from '../../src/engine/route';
import { regelsatz } from '../../src/engine/regelsatz';
import type { Spiel } from '../../src/engine/zustand';
import { ausstatten, auftrag, nr, testSpiel } from './helfer';

describe('Aufträge (auftraege.md)', () => {
  it('Beispiel aus dem Emulator: Steine, Uni-Trans, Lübeck → Paris, ca. 993 km, Wert 15 000, Angebot 9 175', () => {
    const { spiel, rng } = testSpiel();
    // Schleife 1: je Auftrag Ware (+ LKW bei typ ≥ 5) und RANDOM(3000); Schleife 2: von, nach
    rng.dazu(30, 1179, 15, 0, 15, 0, 15, 0);
    rng.dazu(66, 0, 1, 2, 1, 2, 1, 2);
    expect(auftraegeErzeugen(spiel).ok).toBe(true);
    expect(spiel.auftraege[0]).toEqual({ ware: 31, lkwTyp: 4, wert: 15000, angebot: 9175, von: 67, nach: 1, km: 993 });
  });

  it('Wertfaktor nach gewürfeltem LKW: Äpfel als Midi ×2, Möbel als Street-Master ×7,5', () => {
    const { spiel, rng } = testSpiel();
    // Städte jeweils Paris → Metz (287 km, +143); Äpfel (typ 5) → RANDOM(3); Möbel (typ 8) → RANDOM(1); Autoreifen (typ 6) → RANDOM(4); Gemälde (typ 3) fest
    rng.dazu(8, 0, 0, 12, 0, 0, 33, 3, 0, 37, 0);
    rng.dazu(0, 1, 0, 1, 0, 1, 0, 1);
    auftraegeErzeugen(spiel);
    expect(spiel.auftraege.map((a) => [a.ware, a.lkwTyp, a.wert, a.angebot])).toEqual([
      [9, 1, 1800, 900 + 143],
      [13, 2, 7500, 3750 + 143],
      [34, 4, 60000, 30000 + 143],
      [38, 3, 250000, 125000 + 143],
    ]);
  });

  it('Ziel wird neu gewürfelt, solange es der Startstadt gleicht (nur das Ziel)', () => {
    const { spiel, rng } = testSpiel();
    rng.dazu(15, 0, 15, 0, 15, 0, 15, 0);
    rng.dazu(4, 4, 4, 5, 0, 1, 0, 1, 0, 1);
    auftraegeErzeugen(spiel);
    expect([spiel.auftraege[0]!.von, spiel.auftraege[0]!.nach]).toEqual([5, 6]);
  });

  it('höchstens dreimal zwischen zwei Fahrten', () => {
    const { spiel } = testSpiel();
    expect([1, 2, 3, 4, 5].map(() => auftraegeErzeugen(spiel).ok)).toEqual([true, true, true, false, false]);
    expect(spiel.auftragZaehler).toBe(3);
    expect(auftragWaehlen(spiel, 3)).toBe(true);
    expect(auftragWaehlen(spiel, 4)).toBe(false);
  });

  it('Heute: Warenwerte in Euro auf zwei Stellen gerundet', () => {
    const w = regelsatz('heute').waren;
    expect(w.find((x) => x.nr === 1)!.wert).toBe(7700);
    expect(w.find((x) => x.nr === 9)!.wert).toBe(460);
    expect(w.find((x) => x.nr === 40)!.name).toBe('Spielkonsolen');
  });
});

describe('Karte (karte.md)', () => {
  it('km = INT((|Δx| + |Δy|) × 2,3)', () => {
    expect(entfernung({ x: 0, y: 0 }, { x: 10, y: 0 })).toBe(23);
    expect(entfernung({ x: 221, y: 188 }, { x: 191, y: 162 })).toBe(128);
  });

  it('Land nach dem ersten Rechteck: Brüssel und Genf liegen im Rechteck Frankreichs', () => {
    const k = karteOriginal();
    expect(k.staedte[nr('Brüssel') - 1]!.land).toBe(1);
    expect(k.staedte[nr('Genf') - 1]!.land).toBe(1);
    expect(k.staedte[nr('Antwerpen') - 1]!.land).toBe(3);
    expect(k.staedte.every((s) => s.land > 0)).toBe(true);
    expect(landNachRechteck(20, 300)).toBe(1);
  });

  it('Klick: Zollstationen ±5 px vor Städten ±7 px', () => {
    const k = karteOriginal();
    expect(trefferPunkt(k, 221 + 6, 188)).toEqual({ art: 'stadt', nr: 13 });
    expect(trefferPunkt(k, 221 + 7, 188)).toBeNull();
    expect(trefferPunkt(k, 104, 187)).toEqual({ art: 'zoll', nr: 1 });
  });
});

function planen(spiel: Spiel, punkte: Punkt[]): { route: Route; fehler: string | null; verworfen: boolean } {
  let route = routeBeginnen(spiel).route!;
  for (const p of punkte) {
    const e = punktHinzufuegen(spiel, route, p);
    if (!e.ok) return { route: e.route, fehler: e.meldungen[0]!.text, verworfen: e.verworfen };
    route = e.route;
  }
  return { route, fehler: null, verworfen: false };
}
const S = (name: string): Punkt => ({ art: 'stadt', nr: nr(name) });
const Z = (n: number): Punkt => ({ art: 'zoll', nr: n });

describe('Route im Original (route.md)', () => {
  function bereit(stadt = 'Frankfurt') {
    const t = testSpiel();
    ausstatten(t.spiel, nr(stadt), 2);
    auftrag(t.spiel, { von: nr('Köln'), nach: nr('Hannover'), lkwTyp: 2 });
    return t;
  }

  it('ohne Auftrag keine Route', () => {
    const { spiel } = testSpiel();
    expect(routeBeginnen(spiel).meldungen[0]!.text).toContain('ohne Auftrag');
  });

  it('Frankfurt → Köln: 128 km (Emulator)', () => {
    const { spiel } = bereit();
    const { route, fehler } = planen(spiel, [S('Köln')]);
    expect(fehler).toBeNull();
    expect(route.km).toBe(128);
    expect(route.punkte[0]).toMatchObject({ art: 'stadt', km: 128, land: 5 });
  });

  it('Landwechsel ohne Zoll: „Sie haben den Zoll vergessen!“, Route verworfen', () => {
    const { spiel } = bereit();
    const r = planen(spiel, [S('Köln'), S('Rotterdam')]);
    expect(r.fehler).toBe('Ihr Ziel: Holland\nSie haben den Zoll vergessen !');
    expect(r.verworfen).toBe(true);
  });

  it('Stadt → Zoll → Stadt im Nachbarland geht; Zollstationen haben kein Land', () => {
    const { spiel } = bereit();
    const r = planen(spiel, [S('Köln'), Z(5), S('Rotterdam')]);
    expect(r.fehler).toBeNull();
    expect(r.route.punkte[1]!.land).toBe(0);
    expect(r.route.land).toBe(4);
  });

  it('zwei Zollstationen hintereinander: Höflichkeit', () => {
    const { spiel } = bereit();
    expect(planen(spiel, [Z(5), Z(4)]).fehler).toContain('Höflichkeit');
  });

  it('Zoll in ein Land, das kein Nachbar ist: Länderhüpfen', () => {
    const { spiel } = bereit();
    expect(planen(spiel, [S('Köln'), Z(5), S('Budapest')]).fehler).toContain('Länderhüpfen');
  });

  it('Rechteck-Eigenheit: Paris → Brüssel ohne Zoll, Brüssel → Antwerpen braucht Zoll', () => {
    const { spiel } = bereit('Paris');
    expect(planen(spiel, [S('Brüssel')]).fehler).toBeNull();
    expect(planen(spiel, [S('Brüssel'), S('Antwerpen')]).fehler).toContain('Belgien');
  });

  it('höchstens 11 Punkte; der zwölfte wird abgewiesen, die Route bleibt', () => {
    const { spiel } = bereit();
    const elf = new Array(11).fill(0).map((_, i) => S(i % 2 ? 'Köln' : 'Mainz'));
    const r = planen(spiel, [...elf, S('Koblenz')]);
    expect(r.fehler).toContain('Neckermann');
    expect(r.verworfen).toBe(false);
    expect(r.route.punkte).toHaveLength(11);
  });

  it('GO-Prüfungen: Standort, passender LKW, schon gefahren', () => {
    const { spiel } = bereit();
    expect(fahrtPruefen(spiel)).toBeNull();
    spiel.auftraege[0]!.lkwTyp = 3;
    expect(fahrtPruefen(spiel)!.text).toContain('Schubkarre');
    spiel.auftraege[0]!.lkwTyp = 2;
    spiel.spieler[0]!.lkw[0]![1]!.gefahren = true;
    expect(fahrtPruefen(spiel)!.text).toContain('bereits gefahren');
    spiel.platz = 1;
    expect(fahrtPruefen(spiel)!.text).toContain('Hawaii');
  });
});

describe('Route im Regelsatz Heute (DEV-001)', () => {
  function bereit(stadt: string) {
    const t = testSpiel(1, 'heute');
    ausstatten(t.spiel, nr(stadt), 2);
    auftrag(t.spiel, { von: nr('Köln'), nach: nr('Hannover'), lkwTyp: 2 });
    return t;
  }

  it('heutige Namen', () => {
    const k = regelsatz('heute').karte;
    expect([nr('Danzig'), nr('Königsberg'), nr('Berlin/W.'), nr('Erfurth')].map((n) => k.staedte[n - 1]!.name)).toEqual([
      'Gdańsk', 'Kaliningrad', 'Berlin', 'Erfurt',
    ]);
  });

  it('innerhalb der EU-Zollunion kein Zoll: Paris → Brüssel → Antwerpen → Rotterdam → Köln', () => {
    const { spiel } = bereit('Paris');
    expect(planen(spiel, [S('Brüssel'), S('Antwerpen'), S('Rotterdam'), S('Köln')]).fehler).toBeNull();
  });

  it('Nachbarschaft gilt weiter: Paris → Prag ist Länderhüpfen', () => {
    const { spiel } = bereit('Paris');
    expect(planen(spiel, [S('Prag')]).fehler).toContain('Länderhüpfen');
  });

  it('Schweiz nur über eine Zollstation an der richtigen Grenze', () => {
    const { spiel } = bereit('Stuttgart');
    expect(planen(spiel, [S('Zürich')]).fehler).toBe('Ihr Ziel: Schweiz\nSie haben den Zoll vergessen !');
    expect(planen(spiel, [Z(1), S('Zürich')]).fehler).toContain('Zoll vergessen');
    expect(planen(spiel, [Z(2), S('Zürich')]).fehler).toBeNull();
  });

  it('Kaliningrad und Serbien haben eigene Zollstationen', () => {
    const { spiel } = bereit('Danzig');
    expect(planen(spiel, [Z(8), S('Königsberg')]).fehler).toBeNull();
    const b = bereit('Budapest');
    expect(planen(b.spiel, [S('Szegedin'), Z(6), S('Belgrad'), Z(7), S('Zagreb')]).fehler).toBeNull();
  });

  it('über Slowenien und die Slowakei ohne Stadt dort: Triest → Rijeka, Brünn → Budapest', () => {
    const { spiel } = bereit('Bozen');
    expect(planen(spiel, [S('Triest'), S('Rijeka')]).fehler).toBeNull();
    const b = bereit('Brünn');
    expect(planen(b.spiel, [S('Budapest')]).fehler).toBeNull();
  });
});
