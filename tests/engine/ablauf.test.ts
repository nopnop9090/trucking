// Spec: docs/spec/ablauf.md, docs/spec/punkte.md, docs/spec/rennen.md
import { describe, expect, it } from 'vitest';
import { Rng, Skript } from '../../src/engine/rng';
import { dieselpreisWuerfeln, nachAktion, neuesSpiel, platzWaehlen, punkteBerechnen, titel, weiter } from '../../src/engine/spiel';
import { rennenAustragen } from '../../src/engine/rennen';
import { eintragen, grundbestand } from '../../src/engine/bestenliste';
import { spielstandLaden, spielstandSpeichern } from '../../src/engine/speicher';
import { ausstatten, testSpiel } from './helfer';

describe('Spielstart (ablauf.md)', () => {
  it('setzt die Startwerte des Originals', () => {
    const rng = new Skript([123, 49999, 887, 0]);
    const spiel = neuesSpiel({ spieler: [{ name: 'ANNA', firma: 'A' }, { name: 'BERND', firma: 'B' }], rng });
    expect(spiel.spieler.map((s) => s.kapital)).toEqual([100000, 100000]);
    expect(spiel.spieler.map((s) => s.dispo)).toEqual([-90123, -139999]);
    expect(spiel.jackpot).toBe(5000);
    // 2 Spieler: 2 × 20 000 + 30 000 + RANDOM(10 000); Emulator: 70 887
    expect(spiel.rennenAb).toBe(70887);
    expect(spiel.dieselCent).toBe(55);
    expect([spiel.runde, spiel.fahrt, spiel.aktiv, spiel.platz]).toEqual([1, 1, 0, 0]);
  });

  it('begrenzt Spielerzahl und Namenslänge', () => {
    expect(() => neuesSpiel({ spieler: [], rng: new Rng(1) })).toThrow();
    const sechs = new Array(6).fill({ name: 'X', firma: 'Y' });
    expect(() => neuesSpiel({ spieler: sechs, rng: new Rng(1) })).toThrow();
    const s = neuesSpiel({ spieler: [{ name: 'ABCDEFGHIJKLMNOPQ', firma: 'F' }], rng: new Rng(1) });
    expect(s.spieler[0]!.name).toBe('ABCDEFGHIJKLMNO');
  });

  it('Regelsatz Heute: glatte Euro-Startwerte', () => {
    const rng = new Skript([0, 0, 0]);
    const spiel = neuesSpiel({ spieler: [{ name: 'A', firma: 'B' }], regelsatz: 'heute', rng });
    expect(spiel.spieler[0]!.kapital).toBe(50000);
    expect(spiel.spieler[0]!.dispo).toBe(-45000);
    expect(spiel.jackpot).toBe(2500);
    expect(spiel.rennenAb).toBe(25000);
    expect(spiel.dieselCent).toBe(28);
  });
});

describe('Diesel (ablauf.md)', () => {
  it('Preis = (55 + RANDOM(120)) Pfennig', () => {
    const { spiel, rng } = testSpiel();
    rng.dazu(119, 58);
    expect(dieselpreisWuerfeln(spiel)).toBe(174);
    expect(dieselpreisWuerfeln(spiel)).toBe(113);
  });
});

describe('Zugablauf (ablauf.md)', () => {
  it('WEITER kostet 10 000, davon 5 000 in den Jackpot, und beendet den Zug', () => {
    const { spiel } = testSpiel(2);
    const n = weiter(spiel);
    expect(spiel.spieler[0]!.kapital).toBe(90000);
    expect(spiel.jackpot).toBe(10000);
    expect(n.spielerwechsel).toBe(true);
    expect(spiel.aktiv).toBe(1);
    expect(spiel.runde).toBe(1);
    weiter(spiel);
    expect(spiel.aktiv).toBe(0);
    expect(spiel.runde).toBe(2);
  });

  it('pro LKW eine Fahrt: Wechsel erst, wenn der Fahrtzähler die LKW-Zahl übersteigt', () => {
    const { spiel } = testSpiel(2);
    ausstatten(spiel, 13, 1);
    ausstatten(spiel, 13, 2);
    spiel.fahrt = 2;
    expect(nachAktion(spiel).spielerwechsel).toBe(false);
    spiel.fahrt = 3;
    expect(nachAktion(spiel).spielerwechsel).toBe(true);
  });

  it('ein Spieler ohne LKW wechselt nach der ersten Aktion', () => {
    const { spiel } = testSpiel(2);
    expect(nachAktion(spiel).spielerwechsel).toBe(true);
  });

  it('beim neuen Spieler: Verschleiß +8, LKWs fahrbereit, 2 % Zinsen auf negatives Kapital, Abgaben', () => {
    const { spiel } = testSpiel(2);
    ausstatten(spiel, 13, 2, 0, 1);
    const b = spiel.spieler[1]!;
    b.lkw[0]![1]!.gefahren = true;
    b.kapital = -10050;
    const abgaben = b.abgaben;
    const n = nachAktion(spiel);
    expect(n.zinsen).toBe(-201);
    expect(b.kapital).toBe(-10050 - 201 - abgaben);
    expect(b.lkw[0]![1]).toMatchObject({ verschleiss: 8, gefahren: false });
    expect(spiel.platz).toBe(0);
  });

  it('keine Zinsen bei positivem Kapital', () => {
    const { spiel } = testSpiel(2);
    expect(nachAktion(spiel).zinsen).toBe(0);
    expect(spiel.spieler[1]!.kapital).toBe(100000);
  });

  it('Aufträge gelten nur bis zur nächsten Aktion', () => {
    const { spiel } = testSpiel(1);
    spiel.auftragZaehler = 2;
    spiel.auftraege = [{ ware: 1, lkwTyp: 3, wert: 1, angebot: 1, von: 1, nach: 2, km: 1 }];
    spiel.auftragWahl = 0;
    nachAktion(spiel);
    expect([spiel.auftragZaehler, spiel.auftragWahl, spiel.auftraege.length]).toEqual([0, null, 0]);
  });

  it('Bestenliste einmalig nach der 10. Runde', () => {
    const { spiel } = testSpiel(1);
    const faellig: number[] = [];
    for (let i = 0; i < 25; i++) if (weiter(spiel).bestenliste) faellig.push(spiel.runde);
    expect(faellig).toEqual([11]);
  });

  it('jeder Platz ist wählbar, auch ein freier', () => {
    const { spiel } = testSpiel(1);
    expect(platzWaehlen(spiel, 3)).toBe(true);
    expect(spiel.platz).toBe(3);
    expect(platzWaehlen(spiel, 4)).toBe(false);
  });
});

describe('Punkte und Titel (punkte.md)', () => {
  it('Punkte = LKW-Punkte × 1 500 + Kapital / 10 + Standorte × 2 000', () => {
    const { spiel } = testSpiel(1);
    ausstatten(spiel, 13, 4);
    spiel.spieler[0]!.kapital = 12345;
    expect(punkteBerechnen(spiel)).toBe(4 * 1500 + 1234 + 2000);
    spiel.spieler[0]!.kapital = -5;
    expect(punkteBerechnen(spiel)).toBe(6000 + 2000);
  });

  it('Heute zählt Euro-Kapital doppelt, damit die Punkte vergleichbar bleiben', () => {
    const { spiel } = testSpiel(1, 'heute');
    expect(punkteBerechnen(spiel)).toBe(10000);
  });

  it('Titel nach LKW-Punkten', () => {
    expect([0, 1, 2, 11, 12, 21, 22, 31, 32, 39, 40].map(titel)).toEqual([
      'Fußgänger', 'Fußgänger', 'Driver', 'Driver', 'Big Trucker', 'Big Trucker',
      'Street Champ', 'Street Champ', 'Highway Master', 'Highway Master', 'Super Trucker',
    ]);
  });
});

describe('LKW-Rennen (rennen.md)', () => {
  it('findet statt, wenn die Schwelle kleiner als der Jackpot ist; Sieger bekommt den Jackpot', () => {
    const { spiel, rng } = testSpiel(1);
    spiel.rennenAb = 40000;
    spiel.jackpot = 40001;
    // Einzelspiel: je Schritt RANDOM(2) für ANNA und ATARI; ANNA immer 1, ATARI immer 0
    const zuege: number[] = [];
    for (let i = 0; i < 2 * 631; i++) zuege.push(1, 0);
    rng.dazu(...zuege.slice(0, -1), 1234);
    const n = nachAktion(spiel);
    expect(n.rennen?.sieger).toBe(0);
    expect(n.rennen?.gewinn).toBe(40001);
    expect(n.rennen?.schritte.length).toBe(1262);
    expect(spiel.spieler[0]!.kapital).toBe(140001);
    expect(spiel.jackpot).toBe(5000);
    expect(spiel.rennenAb).toBe(20000 + 30000 + 1234);
  });

  it('gewinnt der ATARI, verfällt der Jackpot', () => {
    const { spiel } = testSpiel(2);
    spiel.rng = new Skript([], 7);
    spiel.jackpot = 99999;
    // mit festem Startwert reproduzierbar; Sieger prüfen und Auszahlung nur an Spieler
    const r = rennenAustragen(spiel);
    const summe = spiel.spieler.reduce((s, p) => s + p.kapital, 0);
    expect(summe).toBe(r.sieger < 2 ? 299999 : 200000);
    expect(r.teilnehmer).toEqual(['ANNA', 'BERND', 'ATARI']);
  });
});

describe('Bestenliste (punkte.md)', () => {
  it('Grundbestand 50 000 … 31 000 Punkte', () => {
    const g = grundbestand();
    expect(g).toHaveLength(20);
    expect(g.slice(0, 4).map((e) => e.punkte)).toEqual([50000, 49900, 49700, 49400]);
    expect(g[19]!.punkte).toBe(31000);
  });

  it('trägt an der ersten Stelle mit weniger Punkten ein, der letzte fällt heraus', () => {
    const { spiel } = testSpiel(2);
    spiel.spieler[0]!.punkte = 49800;
    spiel.spieler[1]!.punkte = 100;
    const { liste, plaetze } = eintragen(grundbestand(), spiel.spieler);
    expect(plaetze).toEqual([3, null]);
    expect(liste[2]).toEqual({ name: 'ANNA', firma: 'ANNA GmbH', punkte: 49800 });
    expect(liste).toHaveLength(20);
    expect(liste[19]!.punkte).toBe(32900);
  });
});

describe('Spielstand (DEV-002)', () => {
  it('speichert und lädt samt Zufallszustand', () => {
    const { spiel } = testSpiel(2);
    spiel.rng = new Rng(42);
    spiel.rng.rnd();
    const json = spielstandSpeichern(spiel);
    const geladen = spielstandLaden(json);
    expect(geladen.spieler).toEqual(spiel.spieler);
    expect(geladen.rng.random(1000000)).toBe(spiel.rng.random(1000000));
  });
});
