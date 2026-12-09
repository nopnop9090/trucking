// Spec: docs/spec/standorte.md, docs/spec/lkw.md, docs/spec/ablauf.md (Diesel, Kredit)
import { describe, expect, it } from 'vitest';
import { standortAufgeben, standortSetzen } from '../../src/engine/standorte';
import {
  checkUp, kaufAnfrage, kaufen, lkwInfo, reifenWechseln, tanken, verkaufAnfrage, verkaufen, verkaufsangebot, zustand,
} from '../../src/engine/lkw';
import { leererLkw } from '../../src/engine/zustand';
import { ausstatten, nr, testSpiel } from './helfer';

describe('Standorte (standorte.md)', () => {
  it('Pauschale 10 000 (nicht in den Jackpot), Abgabe der Stadt, Anzahl +1', () => {
    const { spiel } = testSpiel();
    const a = standortSetzen(spiel, 0, nr('Frankfurt'));
    const s = spiel.spieler[0]!;
    expect(a.ok).toBe(true);
    expect(a.meldungen[0]!.text).toContain('10.000 DM');
    expect(s.kapital).toBe(90000);
    expect(spiel.jackpot).toBe(5000);
    expect(s.abgaben).toBe(400);
    expect(s.anzahlStandorte).toBe(1);
  });

  it('keine Doppeltbelegung; ohne Geld „NO MONEY“', () => {
    const { spiel } = testSpiel();
    standortSetzen(spiel, 0, nr('Paris'));
    expect(standortSetzen(spiel, 1, nr('Paris')).meldungen[0]!.text).toBe('Keine Doppeltbelegung!');
    spiel.spieler[0]!.kapital = spiel.spieler[0]!.dispo + 9999;
    expect(standortSetzen(spiel, 1, nr('Wien')).meldungen[0]!.text).toBe('NO MONEY');
  });

  it('Umzug: alte Abgabe weg, neue dazu, Pauschale erneut, Anzahl bleibt', () => {
    const { spiel } = testSpiel();
    standortSetzen(spiel, 0, nr('Paris'));
    standortSetzen(spiel, 0, nr('Luxemburg'));
    const s = spiel.spieler[0]!;
    expect([s.kapital, s.abgaben, s.anzahlStandorte]).toEqual([80000, 150, 1]);
  });

  it('nur die 26 Standortstädte', () => {
    const { spiel } = testSpiel();
    expect(standortSetzen(spiel, 0, nr('Calais')).ok).toBe(false);
  });

  it('aufgeben: mit RANDOM(100) < 51 zahlt ein Interessent 7 000', () => {
    const { spiel, rng } = testSpiel();
    standortSetzen(spiel, 0, nr('Paris'));
    rng.dazu(50);
    standortAufgeben(spiel, 0);
    const s = spiel.spieler[0]!;
    expect([s.kapital, s.abgaben, s.anzahlStandorte, s.standorte[0]]).toEqual([97000, 0, 0, null]);
    standortSetzen(spiel, 0, nr('Paris'));
    rng.dazu(51);
    expect(standortAufgeben(spiel, 0).meldungen[0]!.text).toContain('keinen');
    expect(s.kapital).toBe(87000);
  });

  it('aufgeben unmöglich, solange ein LKW dort steht', () => {
    const { spiel } = testSpiel();
    ausstatten(spiel, nr('Paris'), 1);
    expect(standortAufgeben(spiel, 0).meldungen[0]!.text).toContain('LKW im Standort');
  });

  it('Heute: Pauschale 5 000 €, Erlös 3 500 €, Abgaben in Euro', () => {
    const { spiel, rng } = testSpiel(1, 'heute');
    standortSetzen(spiel, 0, nr('Frankfurt'));
    expect(spiel.spieler[0]!.kapital).toBe(45000);
    expect(spiel.spieler[0]!.abgaben).toBe(200);
    rng.dazu(0);
    standortAufgeben(spiel, 0);
    expect(spiel.spieler[0]!.kapital).toBe(48500);
  });
});

describe('LKW-Kauf und -Verkauf (lkw.md)', () => {
  it('Kauf: Preis, Abgabe, LKW-Punkte', () => {
    const { spiel } = testSpiel();
    standortSetzen(spiel, 0, nr('Frankfurt'));
    expect(kaufAnfrage(spiel, 2).art).toBe('frage');
    expect(kaufen(spiel, 2)).toBe(true);
    const s = spiel.spieler[0]!;
    expect([s.kapital, s.abgaben, s.anzahlLkw, s.lkwPunkte]).toEqual([90000 - 85000, 400 + 810, 1, 2]);
  });

  it('ohne Standort, ohne Geld, doppelt (5 000 Strafe in den Jackpot)', () => {
    const { spiel } = testSpiel();
    expect(kaufAnfrage(spiel, 1)).toMatchObject({ art: 'fehler', meldungen: [{ text: expect.stringContaining('Kauf ohne Standort') }] });
    standortSetzen(spiel, 0, nr('Frankfurt'));
    // 90 000 − 235 500 liegt unter dem Dispokredit von −90 000
    expect(kaufAnfrage(spiel, 4)).toMatchObject({ art: 'fehler', meldungen: [{ text: 'NO MONEY' }] });
    expect(kaufAnfrage(spiel, 2)).toMatchObject({ art: 'frage', betrag: 85000 });
    spiel.spieler[0]!.kapital = 90000;
    kaufen(spiel, 1);
    expect(kaufAnfrage(spiel, 1).art).toBe('strafe');
    expect(spiel.spieler[0]!.kapital).toBe(90000 - 36500 - 5000);
    expect(spiel.jackpot).toBe(10000);
    expect(kaufen(spiel, 1)).toBe(false);
  });

  it('Verkaufsangebot = 85 % − Tacho/10 (über 100) − Verschleiß × 10 (über 16)', () => {
    const { spiel } = testSpiel();
    const l = leererLkw();
    expect(verkaufsangebot(spiel, 1, l)).toBe(31025);
    l.tacho = 100;
    l.verschleiss = 16;
    expect(verkaufsangebot(spiel, 1, l)).toBe(31025);
    l.tacho = 12345;
    l.verschleiss = 40;
    expect(verkaufsangebot(spiel, 3, l)).toBe(Math.floor(196734 * 0.85) - 1234 - 400);
  });

  it('Verkauf: Angebot, Abgabe weg, LKW-Punkte weg; ohne LKW 10 000 Strafe', () => {
    const { spiel } = testSpiel();
    ausstatten(spiel, nr('Köln'), 3);
    const vorher = spiel.spieler[0]!.abgaben;
    expect(verkaufAnfrage(spiel, 3)).toMatchObject({ art: 'frage', betrag: 167223 });
    expect(verkaufen(spiel, 3)).toBe(true);
    const s = spiel.spieler[0]!;
    expect([s.kapital, s.abgaben, s.anzahlLkw, s.lkwPunkte]).toEqual([100000 + 167223, vorher - 3850, 0, 0]);
    expect(verkaufAnfrage(spiel, 3).art).toBe('strafe');
    expect([s.kapital, spiel.jackpot]).toEqual([257223, 15000]);
  });

  it('Heute: Preise in Euro', () => {
    const { spiel } = testSpiel(1, 'heute');
    standortSetzen(spiel, 0, nr('Frankfurt'));
    kaufen(spiel, 1);
    expect(spiel.spieler[0]!.kapital).toBe(45000 - 18700);
    expect(spiel.spieler[0]!.abgaben).toBe(200 + 120);
  });
});

describe('Zustand (lkw.md)', () => {
  const l = (reifenKm: number, verschleiss: number, tacho: number) => ({ ...leererLkw(), reifenKm, verschleiss, tacho });
  it('Reifenstufen', () => {
    expect([0, 4999, 5001, 8001, 10501, 13001, 15501, 17001, 19999, 20000].map((k) => zustand(l(k, 0, 0)).reifen)).toEqual([
      1, 1, 2, 3, 4, 5, 6, 7, 7, 8,
    ]);
  });
  it('TÜV-Stufen', () => {
    expect([0, 51, 101, 251, 551, 701, 851, 1001].map((v) => zustand(l(0, v, 0)).tuev)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
  it('Kilometerstufen', () => {
    expect([5000, 5001, 25001, 40001, 75001, 100001].map((t) => zustand(l(0, 0, t)).kmStufe)).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

describe('Tanken, Info, Reifen, Check-up (ablauf.md, lkw.md)', () => {
  it('Tanken kauft eine Tankfüllung Vorrat; über 9 Füllungen nicht mehr', () => {
    const { spiel } = testSpiel();
    ausstatten(spiel, nr('Köln'), 2);
    spiel.dieselCent = 113;
    tanken(spiel, 2);
    expect(spiel.spieler[0]!.lkw[0]![1]!.vorrat).toBe(150);
    expect(spiel.spieler[0]!.kapital).toBe(100000 - 169);
    spiel.spieler[0]!.lkw[0]![1]!.vorrat = 1350;
    expect(tanken(spiel, 2).ok).toBe(true);
    expect(tanken(spiel, 2).meldungen[0]!.text).toContain('Ölfirma');
    expect(tanken(spiel, 1).ok).toBe(false);
  });

  it('Info: Reifenpreis Typ × 300 + RANDOM(Typ × 300), Check-up Verschleiß + Preis/100', () => {
    const { spiel, rng } = testSpiel();
    ausstatten(spiel, nr('Köln'), 2);
    const lkw = spiel.spieler[0]!.lkw[0]![1]!;
    lkw.verschleiss = 77;
    lkw.vorrat = 44;
    rng.dazu(123);
    const info = lkwInfo(spiel, 2)!;
    expect(info.reifenPreis).toBe(723);
    expect(info.checkupPreis).toBe(77 + 850);
    expect(info.fuerKm).toBe(200);
    reifenWechseln(spiel, 2, info.reifenPreis);
    checkUp(spiel, 2, info.checkupPreis);
    expect([lkw.reifenKm, lkw.verschleiss, spiel.jackpot]).toEqual([0, 0, 5000 + 723 + 927]);
  });

  it('Kilometerstufe 5: beim Ansehen stillgelegt; das Original vergisst die Abgabe, Heute nicht', () => {
    for (const id of ['original', 'heute'] as const) {
      const { spiel } = testSpiel(1, id);
      ausstatten(spiel, nr('Köln'), 1);
      const vorher = spiel.spieler[0]!.abgaben;
      spiel.spieler[0]!.lkw[0]![0]!.tacho = 100001;
      const info = lkwInfo(spiel, 1)!;
      expect(info.stillgelegt).toBe(true);
      expect(spiel.spieler[0]!.anzahlLkw).toBe(0);
      expect(spiel.spieler[0]!.abgaben).toBe(id === 'original' ? vorher : vorher - 120);
    }
  });
});
