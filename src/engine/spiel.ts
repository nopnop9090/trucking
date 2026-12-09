/** Spielstart, Zugablauf, Diesel, Zinsen, Punkte und Titel (docs/spec/ablauf.md, docs/spec/punkte.md). */
import { ANZAHL_LKW_TYPEN, ANZAHL_PLAETZE, MAX_SPIELER, TEXTE } from './daten';
import { Rng } from './rng';
import type { RegelsatzId } from './regelsatz';
import { regelsatz } from './regelsatz';
import { neueRennschwelle, rennenAustragen, rennenFaellig, type RennErgebnis } from './rennen';
import { lkwZugbeginn } from './lkw';
import type { Spiel, Spieler } from './zustand';
import { amZug, regeln } from './zustand';

export interface Teilnehmer {
  name: string;
  firma: string;
}

export interface SpielOptionen {
  spieler: Teilnehmer[];
  regelsatz?: RegelsatzId;
  /** Startwert des Zufallsgenerators */
  seed?: number;
  /** vorgegebener Generator (Tests) */
  rng?: Rng;
}

/** Name und Firma: höchstens 15 Zeichen `[0x2cde]`. */
export const MAX_NAMENSLAENGE = 15;

/** Neues Spiel `[0xd28c]`: Startkapital, gewürfelter Dispokredit je Spieler, Jackpot, Rennschwelle. */
export function neuesSpiel(opt: SpielOptionen): Spiel {
  const n = opt.spieler.length;
  if (n < 1 || n > MAX_SPIELER) throw new Error(`1 bis ${MAX_SPIELER} Unternehmer`);
  const id = opt.regelsatz ?? 'original';
  const r = regelsatz(id);
  const rng = opt.rng ?? new Rng(opt.seed ?? Date.now());
  const spieler: Spieler[] = opt.spieler.map((t) => ({
    name: t.name.slice(0, MAX_NAMENSLAENGE),
    firma: t.firma.slice(0, MAX_NAMENSLAENGE),
    kapital: r.startkapital,
    dispo: -(r.dispoBasis + rng.random(r.dispoSpanne)),
    abgaben: 0,
    zinsen: 0,
    standorte: new Array<number | null>(ANZAHL_PLAETZE).fill(null),
    lkw: Array.from({ length: ANZAHL_PLAETZE }, () => new Array(ANZAHL_LKW_TYPEN).fill(null)),
    anzahlLkw: 0,
    anzahlStandorte: 0,
    lkwPunkte: 0,
    punkte: 0,
  }));
  const spiel: Spiel = {
    version: 1,
    regelsatz: id,
    rng,
    spieler,
    aktiv: 0,
    runde: 1,
    rundenZaehler: 0,
    fahrt: 1,
    auftragZaehler: 0,
    auftraege: [],
    auftragWahl: null,
    platz: 0,
    jackpot: r.jackpotStart,
    rennenAb: 0,
    dieselCent: 0,
  };
  spiel.rennenAb = neueRennschwelle(spiel);
  dieselpreisWuerfeln(spiel);
  for (const s of spiel.spieler) punkteBerechnen(spiel, s);
  return spiel;
}

/**
 * Dieselpreis = (55 + RANDOM(120)) Pfennig je Liter `[0xe570]`. Das Original würfelt bei jedem Neuzeichnen des
 * Hauptmenüs und beim Start einer Fahrt; die Oberfläche ruft dies beim Anzeigen des Hauptmenüs auf.
 */
export function dieselpreisWuerfeln(spiel: Spiel): number {
  spiel.dieselCent = regeln(spiel).dieselCent(55 + spiel.rng.random(120));
  return spiel.dieselCent;
}

/** Punkte = LKW-Punkte × 1 500 + INT(Kapital / 10), falls > 0, + Standorte × 2 000 `[0xfad6]`. */
export function punkteBerechnen(spiel: Spiel, s: Spieler = amZug(spiel)): number {
  const teiler = regeln(spiel).punkteKapitalTeiler;
  s.punkte = s.lkwPunkte * 1500 + (s.kapital > 0 ? Math.floor(s.kapital / teiler) : 0) + s.anzahlStandorte * 2000;
  return s.punkte;
}

/** Titel nach LKW-Punkten `[0x36b8]`: Schwellen 1, 11, 21, 31; genau 40 = Super Trucker. */
export function titel(lkwPunkte: number): string {
  const t = TEXTE.titel;
  if (lkwPunkte === 40) return t[5]!;
  if (lkwPunkte <= 1) return t[0]!;
  if (lkwPunkte <= 11) return t[1]!;
  if (lkwPunkte <= 21) return t[2]!;
  if (lkwPunkte <= 31) return t[3]!;
  return t[4]!;
}

export interface NachAktion {
  rennen: RennErgebnis | null;
  spielerwechsel: boolean;
  /** neue Runde begonnen */
  neueRunde: boolean;
  /** jetzt die Bestenliste eintragen (einmalig nach der 10. Runde) */
  bestenliste: boolean;
  /** beim neuen Spieler abgezogene Zinsen (≤ 0) und Abgaben */
  zinsen: number;
  abgaben: number;
}

/**
 * Ablauf nach jeder Fahrt und nach WEITER `[0x2dfa]`: Punkte, ggf. Rennen, ggf. Spielerwechsel mit Zinsen und
 * Abgaben; danach gelten keine Aufträge mehr `[0x2fca]`.
 */
export function nachAktion(spiel: Spiel): NachAktion {
  punkteBerechnen(spiel);
  const rennen = rennenFaellig(spiel) ? rennenAustragen(spiel) : null;
  const ergebnis: NachAktion = { rennen, spielerwechsel: false, neueRunde: false, bestenliste: false, zinsen: 0, abgaben: 0 };
  if (amZug(spiel).anzahlLkw < spiel.fahrt) {
    ergebnis.spielerwechsel = true;
    spiel.aktiv += 1;
    if (spiel.aktiv >= spiel.spieler.length) {
      spiel.aktiv = 0;
      spiel.runde += 1;
      spiel.rundenZaehler += 1;
      ergebnis.neueRunde = true;
      if (spiel.rundenZaehler === 10) ergebnis.bestenliste = true;
    }
    spiel.fahrt = 1;
    const s = amZug(spiel);
    if (s.anzahlLkw > 0) lkwZugbeginn(s);
    s.zinsen = s.kapital < 0 ? Math.floor((s.kapital * 2) / 100) : 0;
    s.kapital += s.zinsen;
    s.kapital -= s.abgaben;
    ergebnis.zinsen = s.zinsen;
    ergebnis.abgaben = s.abgaben;
    spiel.platz = 0;
  }
  spiel.auftragZaehler = 0;
  spiel.auftragWahl = null;
  spiel.auftraege = [];
  // Rückkehr ins Hauptmenü `[0x2fd8]`: Punkte des (neuen) Spielers am Zug
  punkteBerechnen(spiel);
  return ergebnis;
}

/** WEITER `[0x3e2c]`: Zug beenden, kostet 10 000, davon 5 000 in den Jackpot. */
export function weiter(spiel: Spiel): NachAktion {
  const r = regeln(spiel);
  spiel.fahrt = 20;
  amZug(spiel).kapital -= r.weiterKosten;
  spiel.jackpot += r.weiterJackpot;
  return nachAktion(spiel);
}

/** Aktuellen Standortplatz wählen (Klick in die Standortliste) `[0x531e]`; auch ein freier Platz ist wählbar. */
export function platzWaehlen(spiel: Spiel, platz: number): boolean {
  if (platz < 0 || platz >= ANZAHL_PLAETZE) return false;
  spiel.platz = platz;
  return true;
}
