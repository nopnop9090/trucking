/** Spielzustand. Spieler, Plätze und LKW-Typen sind hier 0-basiert; Städte, Waren und Länder tragen ihre Nummer (1-basiert). */
import type { Rng } from './rng';
import type { Regelsatz, RegelsatzId } from './regelsatz';
import { regelsatz } from './regelsatz';

export interface Lkw {
  /** in diesem Zug schon gefahren (Stern in der LKW-Tabelle) */
  gefahren: boolean;
  /** Dieselvorrat in Litern */
  vorrat: number;
  /** km gesamt */
  tacho: number;
  reifenKm: number;
  verschleiss: number;
}

export interface Spieler {
  name: string;
  firma: string;
  kapital: number;
  /** Dispokredit, negativ */
  dispo: number;
  /** Abgaben pro Runde (Standorte + LKWs) */
  abgaben: number;
  /** zuletzt berechnete Kreditzinsen (≤ 0) */
  zinsen: number;
  /** Standortstadt je Platz 0–3, null = Pfeil geparkt */
  standorte: (number | null)[];
  /** LKW je Platz und Typ: lkw[platz][typ − 1] */
  lkw: (Lkw | null)[][];
  anzahlLkw: number;
  anzahlStandorte: number;
  /** Summe der Typnummern aller LKWs */
  lkwPunkte: number;
  punkte: number;
}

export interface Auftrag {
  /** Nummer der Ware (1–42) */
  ware: number;
  /** geforderter LKW-Typ 1–4 */
  lkwTyp: number;
  wert: number;
  angebot: number;
  von: number;
  nach: number;
  km: number;
}

export interface Spiel {
  version: 1;
  regelsatz: RegelsatzId;
  rng: Rng;
  spieler: Spieler[];
  /** Index des Spielers am Zug */
  aktiv: number;
  runde: number;
  /** interner Rundenzähler; bei 10 wird einmalig die Bestenliste eingetragen `[0x2eb4]` */
  rundenZaehler: number;
  /** Fahrtzähler des Spielers am Zug, beginnt bei 1 */
  fahrt: number;
  /** wie oft im laufenden Abschnitt Aufträge erzeugt wurden (höchstens 3) */
  auftragZaehler: number;
  auftraege: Auftrag[];
  /** gewählter Auftrag (Index in `auftraege`) oder null */
  auftragWahl: number | null;
  /** aktueller Standortplatz 0–3 */
  platz: number;
  jackpot: number;
  rennenAb: number;
  /** Dieselpreis in Cent je Liter */
  dieselCent: number;
}

export function regeln(spiel: Spiel): Regelsatz {
  return regelsatz(spiel.regelsatz);
}

export function amZug(spiel: Spiel): Spieler {
  const s = spiel.spieler[spiel.aktiv];
  if (!s) throw new Error('kein Spieler am Zug');
  return s;
}

export function leererLkw(): Lkw {
  return { gefahren: false, vorrat: 0, tacho: 0, reifenKm: 0, verschleiss: 0 };
}

/** LKW des Spielers am aktuellen Platz, Typ 1–4. */
export function lkwAmPlatz(spiel: Spiel, typ: number, platz = spiel.platz): Lkw | null {
  return amZug(spiel).lkw[platz]?.[typ - 1] ?? null;
}

export function gewaehlterAuftrag(spiel: Spiel): Auftrag | null {
  return spiel.auftragWahl === null ? null : (spiel.auftraege[spiel.auftragWahl] ?? null);
}
