// Spec: docs/spec/fahrt.md
import { describe, expect, it } from 'vitest';
import { fahren, sabotagePruefen } from '../../src/engine/fahrt';
import { punktHinzufuegen, routeBeginnen, type Punkt, type Route } from '../../src/engine/route';
import type { Spiel } from '../../src/engine/zustand';
import { ausstatten, auftrag, nr, testSpiel } from './helfer';

function route(spiel: Spiel, punkte: Punkt[]): Route {
  let r = routeBeginnen(spiel).route!;
  for (const p of punkte) {
    const e = punktHinzufuegen(spiel, r, p);
    if (!e.ok) throw new Error(e.meldungen[0]!.text);
    r = e.route;
  }
  return r;
}
const S = (name: string): Punkt => ({ art: 'stadt', nr: nr(name) });
const Z = (n: number): Punkt => ({ art: 'zoll', nr: n });
const texte = (b: ReturnType<typeof fahren>) => b.meldungen.map((m) => m.text);

/** Frankfurt, Street-Master, Auftrag Köln → Hannover (Wert 15 000, Angebot 9 000). Route 128 + 248 km, Rückfahrt 239 km. */
function standard(n = 1, id: 'original' | 'heute' = 'original') {
  const t = testSpiel(n, id);
  ausstatten(t.spiel, nr('Frankfurt'), 2);
  auftrag(t.spiel, { von: nr('Köln'), nach: nr('Hannover'), lkwTyp: 2 });
  return { ...t, route: route(t.spiel, [S('Köln'), S('Hannover')]) };
}

describe('Fahrt ohne Zwischenfälle (fahrt.md)', () => {
  it('rechnet Fracht, Steuer, Rückfahrt, Tank und Zustand wie im Original', () => {
    const { spiel, rng, route: r } = standard();
    // Sabotage-Wurf ATARI, Diesel 1,13; P1: Panne, Reifen, TÜV, Ereignis; P2: Panne, Reifen, TÜV; Steuer 10 %
    rng.dazu(150, 58, 0, 99, 99, 0, 0, 99, 99, 9);
    const b = fahren(spiel, r, { versichern: false });
    expect(rng.rest).toBe(0);
    const s = spiel.spieler[0]!;
    const l = s.lkw[0]![1]!;
    expect(b.ergebnis).toMatchObject({ geladen: true, geliefert: true, ereignis: null, fracht: 9000, km: 615 });
    // 100 000 − Rückfahrt 59 + 9 000 − Steuer 900 − Tank 169, dann neuer Zug: Abgaben 1 210
    expect(b.ergebnis.kapitalAenderung).toBe(-59 + 9000 - 900 - 169);
    expect(s.kapital).toBe(100000 - 59 + 9000 - 900 - 169 - 1210);
    expect(spiel.jackpot).toBe(5000 + 900);
    expect([l.tacho, l.reifenKm, l.verschleiss]).toEqual([615, 615, 5 + 8]);
    expect(texte(b)).toContain('RÜCKFAHRT-KOSTEN : 59 DM   Für 239 Km');
    expect(texte(b)).toContain('Steuerabzug : 10 % der Frachtrate');
    expect(b.nach.spielerwechsel).toBe(true);
    expect(spiel.runde).toBe(2);
  });

  it('Versicherung kostet 5 % des Warenwertes und geht in den Jackpot', () => {
    const { spiel, rng, route: r } = standard();
    rng.dazu(150, 58, 0, 99, 99, 0, 0, 99, 99, 9);
    fahren(spiel, r, { versichern: true });
    expect(spiel.jackpot).toBe(5000 + 750 + 900);
  });

  it('Reifenpanne bei RANDOM(km) > 200: 25 + RANDOM(Typ × 25), Verschleiß +1', () => {
    const { spiel, rng, route: r } = standard();
    rng.dazu(150, 58, 0, 99, 99, 0, 201, 49, 99, 99, 9);
    const b = fahren(spiel, r, { versichern: false });
    expect(texte(b)).toContain('# REIFENPANNE #');
    expect(texte(b)).toContain('Kosten : 74 DM');
    expect(spiel.jackpot).toBe(5000 + 74 + 900);
  });

  it('Strafen für Reifen und TÜV: Typ × Stufe × 10, wenn Stufe × 10 > RANDOM(100) und über 30 bzw. 40', () => {
    const { spiel, rng, route: r } = standard();
    const l = spiel.spieler[0]!.lkw[0]![1]!;
    l.reifenKm = 13001; // Stufe 5
    l.verschleiss = 551; // Stufe 5 (bei Stufe 4 gilt 40 > 40 nicht)
    rng.dazu(150, 58, 0, 49, 39, 0, 0, 50, 50, 9);
    const b = fahren(spiel, r, { versichern: false });
    expect(texte(b).filter((t) => t.startsWith('~ Miese REIFEN'))).toEqual(['~ Miese REIFEN - Strafe : 100 DM']);
    expect(texte(b).filter((t) => t.startsWith('> LKW - Ordnungsstrafe'))).toEqual(['> LKW - Ordnungsstrafe  : 100 DM']);
  });

  it('Motorschaden ab Kilometerstufe 3: 100 + RANDOM(500) + RANDOM(15) × Stufe × 10 + 1', () => {
    const { spiel, rng, route: r } = standard();
    spiel.spieler[0]!.lkw[0]![1]!.tacho = 40001;
    rng.dazu(150, 58, 0, 99, 99, 29, 10, 2, 0, 0, 99, 99, 99, 9);
    const b = fahren(spiel, r, { versichern: false });
    expect(texte(b)).toContain('^ Motorschaden      : 171 DM');
  });
});

describe('Zoll (fahrt.md)', () => {
  function zollFahrt(punkte: Punkt[], von: string, nach: string) {
    const t = testSpiel();
    ausstatten(t.spiel, nr('Köln'), 2);
    auftrag(t.spiel, { von: nr(von), nach: nr(nach), lkwTyp: 2, wert: 15000 });
    return { ...t, route: route(t.spiel, punkte) };
  }

  it('1 % des Warenwertes je Zollstation, aber 0, solange die Ware nicht geladen ist', () => {
    const { spiel, rng, route: r } = zollFahrt([Z(5), S('Rotterdam'), Z(5), S('Düsseldorf')], 'Rotterdam', 'Düsseldorf');
    rng.dazu(150, 58);
    for (let i = 0; i < 3; i++) rng.dazu(0, 99, 99, 0);
    rng.dazu(0, 99, 99, 0);
    const b = fahren(spiel, r, { versichern: false });
    expect(texte(b).filter((t) => t.includes('ZOLL'))).toEqual(['1. Ziel : ZOLL DM: 0', '3. Ziel : ZOLL DM: 150']);
  });
});

describe('Ereignisse (fahrt.md)', () => {
  it('20: Haftung für die Ladung, keine Fracht, keine Rückfahrtkosten, aber Tank und km', () => {
    const { spiel, rng, route: r } = standard();
    rng.dazu(150, 58, 0, 99, 99, 20);
    const b = fahren(spiel, r, { versichern: false });
    expect(b.ergebnis.ereignis).toBe(20);
    expect(b.ergebnis.kapitalAenderung).toBe(-15000 - 169);
    expect(texte(b)).toContain('* Sie erhalten keine Frachtgebühr !');
    expect(spiel.spieler[0]!.lkw[0]![1]!.tacho).toBe(128 + 239);
  });

  it('20 mit Versicherung: „Die Ladung ist versichert“', () => {
    const { spiel, rng, route: r } = standard();
    rng.dazu(150, 58, 0, 99, 99, 20);
    const b = fahren(spiel, r, { versichern: true });
    expect(texte(b)).toContain('Die Ladung ist versichert');
    expect(b.ergebnis.kapitalAenderung).toBe(-750 - 169);
  });

  it('21: LKW futsch (Abgabe weg), Haftung, keine laufenden Kosten', () => {
    const { spiel, rng, route: r } = standard();
    rng.dazu(150, 58, 0, 99, 99, 21);
    const b = fahren(spiel, r, { versichern: false });
    const s = spiel.spieler[0]!;
    expect(s.lkw[0]![1]).toBeNull();
    expect([s.anzahlLkw, s.lkwPunkte]).toEqual([0, 0]);
    expect(b.ergebnis.kapitalAenderung).toBe(-15000);
    expect(b.nach.abgaben).toBe(400);
  });

  it('23: LKW wie neu, Fracht wird bezahlt', () => {
    const { spiel, rng, route: r } = standard();
    spiel.spieler[0]!.lkw[0]![1]!.tacho = 30000;
    rng.dazu(150, 58, 0, 99, 99, 23, 0);
    const b = fahren(spiel, r, { versichern: false });
    expect(b.ergebnis).toMatchObject({ ereignis: 23, fracht: 9000 });
    // Tacho nach dem Unfall: nur die km dieser Fahrt
    expect(spiel.spieler[0]!.lkw[0]![1]!.tacho).toBe(128 + 239);
  });

  it('22, 26–31 ändern Werte, die Fahrt geht weiter', () => {
    const { spiel, rng, route: r } = standard();
    rng.dazu(150, 58, 0, 99, 99, 30, 0, 99, 99, 9);
    const b = fahren(spiel, r, { versichern: false });
    expect(b.ergebnis.kapitalAenderung).toBe(25000 - 59 + 9000 - 900 - 169);
    expect(b.meldungen.some((m) => m.art === 'ereignis' && m.text.includes('Abfallkorb'))).toBe(true);
  });

  it('31: Ordnungsstrafe 436 DM, nicht in den Jackpot', () => {
    const { spiel, rng, route: r } = standard();
    rng.dazu(150, 58, 0, 99, 99, 31, 0, 99, 99, 9);
    fahren(spiel, r, { versichern: false });
    expect(spiel.jackpot).toBe(5000 + 900);
    expect(spiel.spieler[0]!.kapital).toBe(100000 - 436 - 59 + 9000 - 900 - 169 - 1210);
  });
});

describe('Abrechnung nach Merkern (fahrt.md)', () => {
  it('geliefert ohne geladen: 10 % Strafe', () => {
    const { spiel, rng } = standard();
    const r = route(spiel, [S('Hannover')]);
    rng.dazu(150, 58, 0, 99, 99);
    const b = fahren(spiel, r, { versichern: false });
    expect(texte(b)).toContain('* Sie sind ohne Fracht gefahren !');
    expect(spiel.jackpot).toBe(6500);
  });

  it('geladen, nicht geliefert: Haftung in Höhe des Warenwertes', () => {
    const { spiel, rng } = standard();
    const r = route(spiel, [S('Köln')]);
    rng.dazu(150, 58, 0, 99, 99);
    const b = fahren(spiel, r, { versichern: true });
    expect(texte(b)).toContain('* Sie haben an die falsche Adresse');
    expect(b.ergebnis.kapitalAenderung).toBe(-750 - 15000 - Math.floor((22 * 128 * 113) / 10000) - 169);
  });

  it('weder noch: 15 % Strafe', () => {
    const { spiel, rng } = standard();
    const r = route(spiel, [S('Mainz')]);
    rng.dazu(150, 58, 0, 99, 99);
    const b = fahren(spiel, r, { versichern: false });
    expect(texte(b)).toContain('* Rundreise - so ganz ohne Ladung.');
    expect(spiel.jackpot).toBe(5000 + 2250);
  });

  it('Reihenfolge egal: erst zum Ziel, dann zur Startstadt zählt als geliefert', () => {
    const { spiel, rng } = standard();
    const r = route(spiel, [S('Hannover'), S('Köln')]);
    rng.dazu(150, 58, 0, 99, 99, 0, 0, 99, 99, 0);
    expect(fahren(spiel, r, { versichern: false }).ergebnis.fracht).toBe(9000);
  });
});

describe('Diesel unterwegs (fahrt.md)', () => {
  it('leerer Tank: Vorrat füllt nach; reicht er nicht, Abschleppen 1 000 und Abbruch', () => {
    const { spiel, rng } = standard();
    const l = spiel.spieler[0]!.lkw[0]![1]!;
    l.vorrat = 100;
    // Street-Master: 150 l Tank, 22 l/100 km. Hin und her Köln–Hannover (je 248 km = 54 l)
    const r = route(spiel, [S('Köln'), S('Hannover'), S('Köln'), S('Hannover')]);
    rng.dazu(150, 58);
    rng.dazu(0, 99, 99, 0); // Köln (28 l, Tank 122)
    rng.dazu(0, 99, 99, 0); // Hannover (54 l, Tank 68)
    rng.dazu(0, 99, 99, 0); // Köln (54 l, Tank 14)
    rng.dazu(0); // Hannover (54 l, Tank −40): Vorrat 100 < 136 verbraucht → abschleppen
    const b = fahren(spiel, r, { versichern: false });
    expect(b.ergebnis.abgeschleppt).toBe(true);
    expect(texte(b)).toContain('* DIESELVERBRAUCH * 190 l');
    expect(texte(b)).toContain('* Abschleppkosten : 1.000 DM');
    expect(l.vorrat).toBe(0);
  });

  it('Vorrat reicht: Tank wieder voll, Vorrat − verbrauchte Menge', () => {
    const { spiel, rng } = standard();
    const l = spiel.spieler[0]!.lkw[0]![1]!;
    l.vorrat = 1000;
    const r = route(spiel, [S('Köln'), S('Hannover'), S('Köln'), S('Hannover')]);
    rng.dazu(150, 58);
    for (let i = 0; i < 3; i++) rng.dazu(0, 99, 99, 0);
    rng.dazu(0, 99, 99, 9);
    const b = fahren(spiel, r, { versichern: false });
    expect(b.ergebnis.abgeschleppt).toBe(false);
    expect(l.vorrat).toBe(1000 - 190);
  });
});

describe('Stilllegung (fahrt.md)', () => {
  it('TÜV 8 beim Start: stillgelegt, weiter wie Ereignis 21', () => {
    const { spiel, rng, route: r } = standard();
    spiel.spieler[0]!.lkw[0]![1]!.verschleiss = 1001;
    rng.dazu(150, 58);
    const b = fahren(spiel, r, { versichern: false });
    expect(b.ergebnis).toMatchObject({ stillgelegt: true, ereignis: 21 });
    expect(spiel.spieler[0]!.anzahlLkw).toBe(0);
  });
});

describe('Sabotage (fahrt.md)', () => {
  it('Mehrspieler, Erfolg (RANDOM(20) > 10): Saboteur ½ Rate, Jackpot ¼, Spieler nichts', () => {
    const { spiel, rng, route: r } = standard(2);
    rng.dazu(11, 58, 0, 99, 99, 0, 0, 99, 99);
    const b = fahren(spiel, r, { versichern: false, saboteur: 1 });
    expect(b.ergebnis).toMatchObject({ sabotage: 1, fracht: 0 });
    expect(spiel.spieler[1]!.kapital).toBe(100000 - 10000 + 4500);
    expect(spiel.jackpot).toBe(5000 + 5000 + 2250);
    expect(b.ergebnis.kapitalAenderung).toBe(-59 - 169);
  });

  it('Mehrspieler, Fehlschlag: Saboteur zahlt trotzdem, Fracht normal', () => {
    const { spiel, rng, route: r } = standard(2);
    rng.dazu(10, 58, 0, 99, 99, 0, 0, 99, 99, 9);
    const b = fahren(spiel, r, { versichern: false, saboteur: 1 });
    expect(b.ergebnis.fracht).toBe(9000);
    expect(b.meldungen.some((m) => m.text.includes('nicht geglückt'))).toBe(true);
    expect(spiel.spieler[1]!.kapital).toBe(90000);
  });

  it('fehlgeschlagene Sabotage bei bestrafter Fahrt: „nicht durchgeführt“', () => {
    const { spiel, rng } = standard(2);
    const r = route(spiel, [S('Mainz')]);
    rng.dazu(10, 58, 0, 99, 99);
    const b = fahren(spiel, r, { versichern: false, saboteur: 1 });
    expect(b.meldungen.some((m) => m.text.includes('nicht durchge-'))).toBe(true);
  });

  it('erfolgreiche Sabotage, aber falsch geliefert: keine Auszahlung an den Saboteur', () => {
    const { spiel, rng } = standard(2);
    const r = route(spiel, [S('Köln')]);
    rng.dazu(11, 58, 0, 99, 99);
    fahren(spiel, r, { versichern: false, saboteur: 1 });
    expect(spiel.spieler[1]!.kapital).toBe(90000);
  });

  it('ohne Geld keine Sabotage', () => {
    const { spiel } = standard(2);
    spiel.spieler[1]!.kapital = spiel.spieler[1]!.dispo + 14999;
    expect(sabotagePruefen(spiel, 1)!.text).toContain('Ohne Geld keine Sabotage');
    expect(sabotagePruefen(spiel, 0)).not.toBeNull();
  });

  it('Einzelspiel: ATARI sabotiert mit 50 %, Jackpot +5 000, Erfolg mit weiteren 50 %', () => {
    const { spiel, rng, route: r } = standard();
    rng.dazu(99, 99, 58, 0, 99, 99, 0, 0, 99, 99);
    const b = fahren(spiel, r, { versichern: false });
    expect(b.ergebnis).toMatchObject({ sabotage: 1, fracht: 0 });
    expect(spiel.jackpot).toBe(10000);
  });
});

describe('Regelsatz Heute: Maut statt Zoll (DEV-001)', () => {
  it('Maut je km nach LKW-Typ auf Route und Rückfahrt, in den Jackpot', () => {
    const { spiel, rng, route: r } = standard(1, 'heute');
    rng.dazu(150, 58, 0, 99, 99, 0, 0, 99, 99, 9);
    const b = fahren(spiel, r, { versichern: false });
    // Street-Master 22 ct/km: 128 km → 28 €, 248 km → 54 €, Rückfahrt 239 km → 52 €
    expect(texte(b).filter((t) => t.includes('Maut'))).toEqual(['  Maut : 28 €', '  Maut : 54 €', '  Maut : 52 €']);
    expect(spiel.dieselCent).toBe(58);
  });
});
