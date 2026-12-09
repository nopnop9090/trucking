/**
 * Spieldaten aus dem Datensegment des Originals (`data/*.json`, erzeugt von tools/extract/make_data_json.py)
 * und die Zusatzdaten des Regelsatzes „Heute“ (`data/heute.json`, DEV-001).
 */
import staedteJson from '../../data/staedte.json';
import warenJson from '../../data/waren.json';
import lkwJson from '../../data/lkw.json';
import zollJson from '../../data/zoll.json';
import laenderJson from '../../data/laender.json';
import texteJson from '../../data/texte.json';
import heuteJson from '../../data/heute.json';

export interface StadtRoh {
  nr: number;
  name: string;
  x: number;
  y: number;
  standort: boolean;
  abgabe_pro_runde: number | null;
}
export interface WareRoh {
  nr: number;
  name: string;
  typ: number;
  wert: number;
}
export interface LkwRoh {
  nr: number;
  name: string;
  preis: number;
  tank_l: number;
  verbrauch_l_100km: number;
  abgabe_pro_runde: number;
  kmh: number;
  radius_km: number;
}
export interface ZollRoh {
  nr: number;
  x: number;
  y: number;
}
export interface LandRoh {
  nr: number;
  name: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  nachbarn: number[];
}
export interface EreignisText {
  id: number | string;
  zeilen: string[];
}

export const STAEDTE_ROH: readonly StadtRoh[] = staedteJson.daten;
export const WAREN_ROH: readonly WareRoh[] = warenJson.daten;
export const LKW_ROH: readonly LkwRoh[] = lkwJson.daten;
export const ZOLL_ROH: readonly ZollRoh[] = zollJson.daten;
export const LAENDER_ROH: readonly LandRoh[] = laenderJson.daten;

export const TEXTE = texteJson.daten as {
  tuev: string[];
  reifen: string[];
  titel: string[];
  bilder: string[];
  ereignisse: EreignisText[];
};

export const HEUTE = heuteJson as {
  staedte: { nr: number; name: string; land: number }[];
  laender: { nr: number; name: string; zollunion: boolean; nachbarn: number[] }[];
  zoll: { nr: number; original: number | null; x: number; y: number; grenze: number[]; ort: string }[];
  waren_umbenannt: Record<string, string>;
};

export const ANZAHL_STAEDTE = 76;
export const ANZAHL_STANDORTSTAEDTE = 26;
export const ANZAHL_WAREN = 42;
export const ANZAHL_PLAETZE = 4;
export const ANZAHL_LKW_TYPEN = 4;
export const MAX_SPIELER = 5;
