/**
 * Karte: Städte, Länder, Zollstationen und Entfernungen (docs/spec/karte.md, docs/spec/route.md).
 *
 * Beide Regelsätze verwenden die Pixelkoordinaten der Originalkarte (640 × 400) und dieselbe Entfernungsformel.
 * Sie unterscheiden sich in Namen, Ländern und Zollregeln:
 * - Original: Land einer Stadt = erstes Länderrechteck, das sie echt enthält `[0xa7d2]`; Zoll an jeder Grenze.
 * - Heute: Land je Stadt fest vorgegeben (`data/heute.json`); Zoll nur, wenn ein Land außerhalb der EU-Zollunion liegt.
 */
import { HEUTE, LAENDER_ROH, STAEDTE_ROH, ZOLL_ROH } from './daten';

export interface Stadt {
  nr: number;
  name: string;
  x: number;
  y: number;
  /** eine der 26 möglichen Standortstädte */
  standort: boolean;
  /** Abgabe pro Runde als Standort (nur Standortstädte, sonst 0) */
  abgabe: number;
  land: number;
}

export interface Zollstation {
  nr: number;
  x: number;
  y: number;
  /** Nur Regelsatz Heute: die beiden Länder, zwischen denen die Station liegt. */
  grenze?: readonly [number, number];
  /** Nur Regelsatz Heute: Name des Grenzübergangs. */
  ort?: string;
}

export interface Land {
  nr: number;
  name: string;
  nachbarn: readonly number[];
  /** Heute: Mitglied der EU-Zollunion (kein Zoll untereinander). Original: immer false. */
  zollunion: boolean;
}

export interface Karte {
  staedte: readonly Stadt[];
  zoll: readonly Zollstation[];
  laender: readonly Land[];
  /** Muss zwischen den beiden Ländern eine Zollstation liegen? */
  brauchtZoll(a: number, b: number): boolean;
}

/** km = INT((|Δx| + |Δy|) × 2,3) `[0x625e] [0xf2f2]`. Ganzzahlig gerechnet: ×23 / 10. */
export function entfernung(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.floor(((Math.abs(a.x - b.x) + Math.abs(a.y - b.y)) * 23) / 10);
}

/** Land nach den Rechtecken des Originals: erstes Rechteck, das den Punkt echt enthält; 0 = keins `[0xa7d2]`. */
export function landNachRechteck(x: number, y: number): number {
  for (const l of LAENDER_ROH) {
    if (l.x1 < x && l.x2 > x && l.y1 < y && l.y2 > y) return l.nr;
  }
  return 0;
}

export function stadt(karte: Karte, nr: number): Stadt {
  const s = karte.staedte[nr - 1];
  if (!s) throw new Error(`Stadt ${nr} gibt es nicht`);
  return s;
}

export function landName(karte: Karte, nr: number): string {
  return karte.laender[nr - 1]?.name ?? '';
}

export function sindNachbarn(karte: Karte, alt: number, neu: number): boolean {
  return karte.laender[neu - 1]?.nachbarn.includes(alt) ?? false;
}

/** Klick auf die Karte wie im Original: erst Zollstationen (±5 px), dann Städte (±7 px) `[0x5f0a] [0x6312]`. */
export function trefferPunkt(
  karte: Karte,
  x: number,
  y: number,
): { art: 'zoll'; nr: number } | { art: 'stadt'; nr: number } | null {
  for (const z of karte.zoll) {
    if (z.x - 5 < x && z.x + 5 > x && z.y - 5 < y && z.y + 5 > y) return { art: 'zoll', nr: z.nr };
  }
  for (const s of karte.staedte) {
    if (s.x - 7 < x && s.x + 7 > x && s.y - 7 < y && s.y + 7 > y) return { art: 'stadt', nr: s.nr };
  }
  return null;
}

/** Standortkarte: Stadt unter dem Klick (±10 px), nur die 26 Standortstädte `[0xbc56]`. */
export function trefferStandortstadt(karte: Karte, x: number, y: number): number | null {
  for (const s of karte.staedte) {
    if (s.standort && s.x - 10 < x && s.x + 10 > x && s.y - 10 < y && s.y + 10 > y) return s.nr;
  }
  return null;
}

export function karteOriginal(): Karte {
  return {
    staedte: STAEDTE_ROH.map((s) => ({
      nr: s.nr,
      name: s.name,
      x: s.x,
      y: s.y,
      standort: s.standort,
      abgabe: s.abgabe_pro_runde ?? 0,
      land: landNachRechteck(s.x, s.y),
    })),
    zoll: ZOLL_ROH.map((z) => ({ nr: z.nr, x: z.x, y: z.y })),
    laender: LAENDER_ROH.map((l) => ({ nr: l.nr, name: l.name, nachbarn: l.nachbarn, zollunion: false })),
    brauchtZoll: () => true,
  };
}

/** Regelsatz Heute; `abgabe` rechnet die Standortabgabe in Euro um. */
export function karteHeute(abgabe: (dm: number) => number): Karte {
  const laender: Land[] = HEUTE.laender.map((l) => ({ ...l }));
  return {
    staedte: STAEDTE_ROH.map((s, i) => {
      const h = HEUTE.staedte[i]!;
      return {
        nr: s.nr,
        name: h.name,
        x: s.x,
        y: s.y,
        standort: s.standort,
        abgabe: s.abgabe_pro_runde ? abgabe(s.abgabe_pro_runde) : 0,
        land: h.land,
      };
    }),
    zoll: HEUTE.zoll.map((z) => ({ nr: z.nr, x: z.x, y: z.y, grenze: [z.grenze[0]!, z.grenze[1]!] as const, ort: z.ort })),
    laender,
    brauchtZoll: (a, b) => !(laender[a - 1]?.zollunion && laender[b - 1]?.zollunion),
  };
}
