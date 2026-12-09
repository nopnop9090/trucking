/** LKW: Kauf, Verkauf, Zustand, Tanken, Info mit Reifen und Check-up (docs/spec/lkw.md, docs/spec/ablauf.md). */
import { TEXTE } from './daten';
import type { Meldung } from './meldung';
import { hinweis } from './meldung';
import { geld, type LkwTyp } from './regelsatz';
import type { Lkw, Spiel, Spieler } from './zustand';
import { amZug, leererLkw, lkwAmPlatz, regeln } from './zustand';

export function lkwTyp(spiel: Spiel, typ: number): LkwTyp {
  const t = regeln(spiel).lkw[typ - 1];
  if (!t) throw new Error(`LKW-Typ ${typ} gibt es nicht`);
  return t;
}

/** Zu Beginn jedes eigenen Zuges: +8 Verschleiß je LKW, alle wieder fahrbereit `[0xe5c2]`. */
export function lkwZugbeginn(s: Spieler): void {
  for (const platz of s.lkw) {
    for (const l of platz) {
      if (l) {
        l.verschleiss += 8;
        l.gefahren = false;
      }
    }
  }
}

export interface Zustand {
  /** 1–8 */
  reifen: number;
  /** 1–8 */
  tuev: number;
  /** 0–5 */
  kmStufe: number;
}

function stufe(wert: number, grenzen: readonly number[]): number {
  // höchste Stufe, deren Grenze überschritten ist; unterhalb der ersten Grenze (und genau auf ihr) Stufe 1
  let s = 1;
  grenzen.forEach((g, i) => {
    if (wert > g) s = i + 2;
  });
  return s;
}

/**
 * Zustand `[0xe6cc]`. Reifen aus Reifen-km, TÜV aus Verschleiß, Kilometerstufe aus Tacho.
 * Genau 5 000 Reifen-km bzw. genau 50 Verschleißpunkte lassen im Original den vorigen Wert stehen; hier Stufe 1.
 */
export function zustand(l: Lkw): Zustand {
  const reifen = stufe(l.reifenKm, [5000, 8000, 10500, 13000, 15500, 17000, 19999]);
  const tuev = stufe(l.verschleiss, [50, 100, 250, 550, 700, 850, 1000]);
  const kmStufe = stufe(l.tacho, [5000, 25000, 40000, 75000, 100000]) - 1;
  return { reifen, tuev, kmStufe };
}

export function reifenText(stufe: number): string {
  return TEXTE.reifen[stufe - 1] ?? '';
}

export function tuevText(stufe: number): string {
  return TEXTE.tuev[stufe - 1] ?? '';
}

/** LKW aus dem Besitz nehmen (Verkauf, Stilllegung, Ereignis 21). */
export function lkwEntfernen(spiel: Spiel, typ: number, mitAbgabe: boolean, platz = spiel.platz): void {
  const s = amZug(spiel);
  const reihe = s.lkw[platz]!;
  if (!reihe[typ - 1]) return;
  reihe[typ - 1] = null;
  if (mitAbgabe) s.abgaben -= lkwTyp(spiel, typ).abgabe;
  s.anzahlLkw -= 1;
  s.lkwPunkte -= typ;
}

export type Anfrage =
  | { art: 'fehler'; meldungen: Meldung[] }
  | { art: 'strafe'; meldungen: Meldung[] }
  | { art: 'frage'; frage: string; knoepfe: string; betrag: number };

/** LKW-Kauf, Prüfungen vor der Bestätigung `[0xab7a]`. Bei „strafe“ ist der Betrag schon abgezogen. */
export function kaufAnfrage(spiel: Spiel, typ: number): Anfrage {
  const r = regeln(spiel);
  const s = amZug(spiel);
  const t = lkwTyp(spiel, typ);
  if (s.standorte[spiel.platz] == null) {
    return { art: 'fehler', meldungen: [hinweis(' Kauf ohne Standort nicht möglich - Wähle ZURÜCK ')] };
  }
  if (s.kapital - t.preis < s.dispo) return { art: 'fehler', meldungen: [hinweis('NO MONEY', 'Jammer')] };
  if (lkwAmPlatz(spiel, typ)) {
    s.kapital -= r.doppelkaufStrafe;
    spiel.jackpot += r.doppelkaufStrafe;
    return {
      art: 'strafe',
      meldungen: [hinweis(`Ein LKW dieser Marke\nreicht aus. Dieser Spaß\nkostet Sie ${geld(r, r.doppelkaufStrafe)}`, 'Schreck')],
    };
  }
  return { art: 'frage', frage: `Sie haben die Absicht,den LKW\n${t.name}\nzu kaufen .`, knoepfe: 'Richtig|Falsch', betrag: t.preis };
}

/** Kauf nach „Richtig“. */
export function kaufen(spiel: Spiel, typ: number): boolean {
  const s = amZug(spiel);
  const t = lkwTyp(spiel, typ);
  if (s.standorte[spiel.platz] == null || s.kapital - t.preis < s.dispo || lkwAmPlatz(spiel, typ)) return false;
  s.kapital -= t.preis;
  s.abgaben += t.abgabe;
  s.lkw[spiel.platz]![typ - 1] = leererLkw();
  s.anzahlLkw += 1;
  s.lkwPunkte += typ;
  return true;
}

/** Verkaufsangebot = INT(Preis × 85 %) − INT(Tacho / 10) (Tacho > 100) − Verschleiß × 10 (Verschleiß > 16) `[0xb90a]`. */
export function verkaufsangebot(spiel: Spiel, typ: number, l: Lkw): number {
  const t = lkwTyp(spiel, typ);
  const r = regeln(spiel);
  let a = Math.floor((t.preis * 85) / 100);
  if (l.tacho > 100) a -= r.betrag(Math.floor(l.tacho / 10));
  if (l.verschleiss > 16) a -= r.betrag(Math.floor(l.verschleiss * 10));
  return a;
}

/** LKW-Verkauf, Prüfungen und Angebot `[0xb386]`. Bei „strafe“ ist der Betrag schon abgezogen. */
export function verkaufAnfrage(spiel: Spiel, typ: number): Anfrage {
  const r = regeln(spiel);
  const s = amZug(spiel);
  const t = lkwTyp(spiel, typ);
  if (s.standorte[spiel.platz] == null) {
    return { art: 'fehler', meldungen: [hinweis(' Verkauf ohne Standort nicht möglich - Wähle ZURÜCK ')] };
  }
  const l = lkwAmPlatz(spiel, typ);
  if (!l) {
    s.kapital -= r.verkaufOhneLkwStrafe;
    spiel.jackpot += r.verkaufOhneLkwStrafe;
    return {
      art: 'strafe',
      meldungen: [hinweis(`Verkauf ohne LKW\nDieser Spaß kostet\n${geld(r, r.verkaufOhneLkwStrafe)}`, 'Schreck')],
    };
  }
  const angebot = verkaufsangebot(spiel, typ, l);
  return {
    art: 'frage',
    frage: ` Angebot für ${t.name} :  ${geld(r, angebot)}\nNehmen Sie das Angebot an ?`,
    knoepfe: ' Ja | Nixda ',
    betrag: angebot,
  };
}

/** Verkauf nach „Ja“. */
export function verkaufen(spiel: Spiel, typ: number): boolean {
  const s = amZug(spiel);
  const l = lkwAmPlatz(spiel, typ);
  if (s.standorte[spiel.platz] == null || !l) return false;
  s.kapital += verkaufsangebot(spiel, typ, l);
  lkwEntfernen(spiel, typ, true);
  return true;
}

/**
 * Tanken: eine Tankfüllung als Vorrat zum aktuellen Preis `[0x4612]`. Ab mehr als 9 Füllungen Vorrat kommt der
 * Ölfirma-Hinweis. Keine Kreditprüfung.
 */
export function tanken(spiel: Spiel, typ: number): { ok: boolean; meldungen: Meldung[] } {
  const l = lkwAmPlatz(spiel, typ);
  if (!l) return { ok: false, meldungen: [] };
  const t = lkwTyp(spiel, typ);
  if (t.tank * 9 < l.vorrat) {
    return { ok: false, meldungen: [hinweis('Wenn Sie mehr Diesel\nbenötigen,sollten Sie\neine Ölfirma kaufen.', 'No Ewing')] };
  }
  l.vorrat += t.tank;
  amZug(spiel).kapital -= Math.floor((t.tank * spiel.dieselCent) / 100);
  return { ok: true, meldungen: [] };
}

export interface LkwInfo {
  typ: LkwTyp;
  lkw: Lkw;
  zustand: Zustand;
  /** „für KM“ = INT(Vorrat / Verbrauch × 100) */
  fuerKm: number;
  reifenPreis: number;
  checkupPreis: number;
  /** Kilometerstufe 4: Warnung; Stufe 5: beim Ansehen stillgelegt */
  warnung: string | null;
  stillgelegt: boolean;
}

/** LKW-Info `[0x47f0]`. Würfelt den Reifenpreis neu; bei Kilometerstufe 5 wird der LKW sofort stillgelegt. */
export function lkwInfo(spiel: Spiel, typ: number): LkwInfo | null {
  const l = lkwAmPlatz(spiel, typ);
  if (!l) return null;
  const r = regeln(spiel);
  const t = lkwTyp(spiel, typ);
  const z = zustand(l);
  const reifenPreis = r.betrag(spiel.rng.random(typ * 300) + typ * 300);
  const checkupPreis = r.betrag(l.verschleiss) + Math.floor(t.preis / 100);
  const info: LkwInfo = {
    typ: t,
    lkw: { ...l },
    zustand: z,
    fuerKm: Math.floor((l.vorrat * 100) / t.verbrauch),
    reifenPreis,
    checkupPreis,
    warnung: null,
    stillgelegt: false,
  };
  if (z.kmStufe === 4) info.warnung = 'LKW wird bald Stillgelegt !\nSehr hohe Kilometerleistung !';
  if (z.kmStufe === 5) {
    info.warnung = 'LKW wird mit sofortiger\nWirkung Stillgelegt !';
    info.stillgelegt = true;
    // Das Original zieht hier die Abgabe des LKWs nicht ab `[0x4f16]`–`[0x5044]`.
    lkwEntfernen(spiel, typ, r.stilllegungMitAbgabe);
  }
  return info;
}

/** REIFEN: Kapital −= Preis, Jackpot += Preis, Reifen-km = 0 `[0x5118]`. */
export function reifenWechseln(spiel: Spiel, typ: number, preis: number): boolean {
  const l = lkwAmPlatz(spiel, typ);
  if (!l) return false;
  amZug(spiel).kapital -= preis;
  spiel.jackpot += preis;
  l.reifenKm = 0;
  return true;
}

/** CHECK-UP: Kapital −= Preis, Jackpot += Preis, Verschleiß = 0 `[0x521c]`. */
export function checkUp(spiel: Spiel, typ: number, preis: number): boolean {
  const l = lkwAmPlatz(spiel, typ);
  if (!l) return false;
  amZug(spiel).kapital -= preis;
  spiel.jackpot += preis;
  l.verschleiss = 0;
  return true;
}
