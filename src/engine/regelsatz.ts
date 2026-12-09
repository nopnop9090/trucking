/**
 * Regelsätze „Original 1988“ und „Heute“ (DEV-001). Je Spiel beim Start gewählt und danach fest.
 *
 * Alle Beträge liegen in der Währung des Regelsatzes vor. Feste Beträge des Originals sind für „Heute“ einzeln auf
 * glatte Euro-Werte gesetzt (Kurs 1,95583). Zufallsbeträge werden wie im Original in DM gewürfelt und dann mit
 * `betrag()` umgerechnet; so ziehen beide Regelsätze dieselben Zufallszahlen in derselben Reihenfolge.
 */
import { LKW_ROH, TEXTE, WAREN_ROH, HEUTE, type EreignisText } from './daten';
import { karteHeute, karteOriginal, type Karte } from './karte';

export type RegelsatzId = 'original' | 'heute';

export const EURO_KURS = 1.95583;

export interface LkwTyp {
  nr: number;
  name: string;
  preis: number;
  tank: number;
  /** Liter je 100 km */
  verbrauch: number;
  abgabe: number;
  kmh: number;
  radius: number;
}

export interface Ware {
  nr: number;
  name: string;
  /** 1–4 fester LKW-Typ, 5–8 zufälliger Typ mit Wertfaktor (docs/spec/auftraege.md) */
  typ: number;
  wert: number;
}

export interface Regelsatz {
  id: RegelsatzId;
  name: string;
  waehrung: 'DM' | '€';
  /** Zufalls- und Formelbeträge des Originals (DM) in die Währung des Regelsatzes. */
  betrag(dm: number): number;
  /** Dieselpreis in Cent der Währung aus dem DM-Pfennig-Wert des Originals. */
  dieselCent(pfennig: number): number;

  startkapital: number;
  dispoBasis: number;
  dispoSpanne: number;
  jackpotStart: number;
  rennenProSpieler: number;
  rennenBasis: number;
  rennenSpanne: number;
  weiterKosten: number;
  weiterJackpot: number;
  standortPauschale: number;
  standortErloes: number;
  doppelkaufStrafe: number;
  verkaufOhneLkwStrafe: number;
  sabotageKosten: number;
  sabotageJackpot: number;
  /** Saboteur braucht Kapital − Reserve ≥ Dispokredit `[0x6e3c]` */
  sabotageReserve: number;
  abschleppKosten: number;
  ersatzfahrer: number;
  fundAnteil: number;
  walzerStrafe: number;
  /** Punkte = … + INT(Kapital / Teiler); Heute 5, damit Euro-Kapital so viel zählt wie DM im Original. */
  punkteKapitalTeiler: number;
  /** Maut in Cent je km und LKW-Typ (Index 0 = Typ 1); null = keine Maut */
  mautCentProKm: readonly number[] | null;
  /** Heute: Stilllegung in der LKW-Info zieht auch die Abgabe ab (im Original vergessen, siehe lkw.md). */
  stilllegungMitAbgabe: boolean;

  lkw: readonly LkwTyp[];
  waren: readonly Ware[];
  karte: Karte;
  ereignisTexte: readonly EreignisText[];
}

/** Rundet auf zwei geltende Stellen (Warenwerte). */
export function rundeGeltend(x: number, stellen = 2): number {
  if (x === 0) return 0;
  const p = 10 ** (Math.floor(Math.log10(Math.abs(x))) - stellen + 1);
  return Math.round(x / p) * p;
}

function rundeAuf(x: number, schritt: number): number {
  return Math.round(x / schritt) * schritt;
}

function lkwTypen(umrechnen: (preis: number) => number, abgabe: (a: number) => number): LkwTyp[] {
  return LKW_ROH.map((l) => ({
    nr: l.nr,
    name: l.name,
    preis: umrechnen(l.preis),
    tank: l.tank_l,
    verbrauch: l.verbrauch_l_100km,
    abgabe: abgabe(l.abgabe_pro_runde),
    kmh: l.kmh,
    radius: l.radius_km,
  }));
}

let original: Regelsatz | undefined;
let heute: Regelsatz | undefined;

export function regelsatz(id: RegelsatzId): Regelsatz {
  if (id === 'original') return (original ??= baueOriginal());
  return (heute ??= baueHeute());
}

function baueOriginal(): Regelsatz {
  return {
    id: 'original',
    name: 'Original 1988',
    waehrung: 'DM',
    betrag: (dm) => dm,
    dieselCent: (pf) => pf,
    startkapital: 100000,
    dispoBasis: 90000,
    dispoSpanne: 50000,
    jackpotStart: 5000,
    rennenProSpieler: 20000,
    rennenBasis: 30000,
    rennenSpanne: 10000,
    weiterKosten: 10000,
    weiterJackpot: 5000,
    standortPauschale: 10000,
    standortErloes: 7000,
    doppelkaufStrafe: 5000,
    verkaufOhneLkwStrafe: 10000,
    sabotageKosten: 10000,
    sabotageJackpot: 5000,
    sabotageReserve: 15000,
    abschleppKosten: 1000,
    ersatzfahrer: 1000,
    fundAnteil: 25000,
    walzerStrafe: 436,
    punkteKapitalTeiler: 10,
    mautCentProKm: null,
    stilllegungMitAbgabe: false,
    lkw: lkwTypen((p) => p, (a) => a),
    waren: WAREN_ROH.map((w) => ({ ...w })),
    karte: karteOriginal(),
    ereignisTexte: TEXTE.ereignisse,
  };
}

/** Euro-Beträge in den Ereignistexten. */
const EREIGNIS_EURO: [string, string][] = [
  ['100.000 DM', '50.000 €'],
  ['Ersatzfahrer:1000 DM', 'Ersatzfahrer: 500 €'],
  ['50.000 DM', '25.000 €'],
  ['436 DM', '223 €'],
];

function baueHeute(): Regelsatz {
  const betrag = (dm: number) => Math.round(dm / EURO_KURS);
  return {
    id: 'heute',
    name: 'Heute',
    waehrung: '€',
    betrag,
    dieselCent: (pf) => Math.round(pf / EURO_KURS),
    startkapital: 50000,
    dispoBasis: 45000,
    dispoSpanne: 25000,
    jackpotStart: 2500,
    rennenProSpieler: 10000,
    rennenBasis: 15000,
    rennenSpanne: 5000,
    weiterKosten: 5000,
    weiterJackpot: 2500,
    standortPauschale: 5000,
    standortErloes: 3500,
    doppelkaufStrafe: 2500,
    verkaufOhneLkwStrafe: 5000,
    sabotageKosten: 5000,
    sabotageJackpot: 2500,
    sabotageReserve: 7500,
    abschleppKosten: 500,
    ersatzfahrer: 500,
    fundAnteil: 12500,
    walzerStrafe: 223,
    punkteKapitalTeiler: 5,
    // Orientierung an der deutschen LKW-Maut (Gewichtsklassen 7,5–12 t … über 18 t, 5 Achsen)
    mautCentProKm: [16, 22, 31, 35],
    stilllegungMitAbgabe: true,
    lkw: lkwTypen(
      (p) => rundeAuf(p / EURO_KURS, 100),
      (a) => rundeAuf(a / EURO_KURS, 10),
    ),
    waren: WAREN_ROH.map((w) => ({
      ...w,
      name: HEUTE.waren_umbenannt[w.name] ?? w.name,
      wert: rundeGeltend(w.wert / EURO_KURS),
    })),
    karte: karteHeute((a) => rundeAuf(a / EURO_KURS, 10)),
    ereignisTexte: TEXTE.ereignisse.map((e) => ({
      id: e.id,
      zeilen: e.zeilen.map((z) => EREIGNIS_EURO.reduce((t, [alt, neu]) => t.replace(alt, neu), z)),
    })),
  };
}

/** Betrag mit Tausenderpunkten und Währung, z. B. „10.000 DM“. */
export function geld(r: Regelsatz, n: number): string {
  return `${n.toLocaleString('de-DE')} ${r.waehrung}`;
}

/** Dieselpreis je Liter, z. B. „1,13 DM“. */
export function dieselText(r: Regelsatz, cent: number): string {
  return `${(cent / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${r.waehrung}`;
}
