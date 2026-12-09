/** Routenplanung auf der Karte (docs/spec/route.md). */
import { entfernung, landName, landNachRechteck, sindNachbarn, stadt } from './karte';
import type { Meldung } from './meldung';
import { hinweis } from './meldung';
import type { Spiel } from './zustand';
import { amZug, gewaehlterAuftrag, lkwAmPlatz, regeln } from './zustand';

export const MAX_PUNKTE = 11;
/** Position eines geparkten Standortpfeils `[0xd28c]`. */
export const PARKPOSITION = { x: 20, y: 300 } as const;

export type Punkt = { art: 'stadt'; nr: number } | { art: 'zoll'; nr: number };

export interface Routenpunkt {
  art: 'stadt' | 'zoll';
  nr: number;
  x: number;
  y: number;
  /** Teilstrecke vom vorigen Punkt */
  km: number;
  /** Land der Stadt; Zollstationen bekommen im Original kein Land (0) */
  land: number;
}

export interface Route {
  start: { x: number; y: number; land: number };
  /** Land des zuletzt angeklickten Stadtpunkts (bzw. des Starts) */
  land: number;
  punkte: Routenpunkt[];
  km: number;
}

export type RoutenErgebnis =
  | { ok: true; route: Route }
  | { ok: false; route: Route; meldungen: Meldung[]; verworfen: boolean };

/**
 * Route beginnen `[0x5a20]`: Start ist die Position des Standortpfeils am aktuellen Platz (geparkt: 20, 300).
 * Ohne gewählten Auftrag gibt es keine Route.
 */
export function routeBeginnen(spiel: Spiel): { route: Route | null; meldungen: Meldung[] } {
  if (!gewaehlterAuftrag(spiel)) {
    return { route: null, meldungen: [hinweis('Eine Festlegung der Route\nohne Auftrag ist nicht\nmöglich !!', 'Na gut')] };
  }
  const r = regeln(spiel);
  const nr = amZug(spiel).standorte[spiel.platz] ?? null;
  const pos = nr != null ? stadt(r.karte, nr) : PARKPOSITION;
  const land = nr != null ? stadt(r.karte, nr).land : landNachPixel(spiel, pos.x, pos.y);
  return { route: { start: { x: pos.x, y: pos.y, land }, land, punkte: [], km: 0 }, meldungen: [] };
}

/** Land einer Pixelposition ohne Stadt (geparkter Pfeil): Original nach Rechteck, Heute nach der nächsten Stadt. */
function landNachPixel(spiel: Spiel, x: number, y: number): number {
  if (spiel.regelsatz === 'original') return landNachRechteck(x, y);
  const karte = regeln(spiel).karte;
  let best = karte.staedte[0]!;
  for (const s of karte.staedte) if (entfernung(s, { x, y }) < entfernung(best, { x, y })) best = s;
  return best.land;
}

function letzter(route: Route): { x: number; y: number; zoll: boolean } {
  const p = route.punkte[route.punkte.length - 1];
  return p ? { x: p.x, y: p.y, zoll: p.art === 'zoll' } : { x: route.start.x, y: route.start.y, zoll: false };
}

/**
 * Punkt anklicken `[0x5e96]`–`[0x68f8]`. Bei einem Zoll- oder Länderfehler verwirft das Original die ganze Route
 * (`verworfen`); die Oberfläche beginnt dann neu mit `routeBeginnen`.
 */
export function punktHinzufuegen(spiel: Spiel, route: Route, punkt: Punkt): RoutenErgebnis {
  const r = regeln(spiel);
  const karte = r.karte;
  if (route.punkte.length >= MAX_PUNKTE) {
    return {
      ok: false,
      route,
      verworfen: false,
      meldungen: [hinweis("Weiter geht's nicht.\nEine Weltreise ist bei\nNeckermann billiger !", 'Jajaja')],
    };
  }
  const vorher = letzter(route);
  const fehler = (text: string, knopf: string): RoutenErgebnis => ({ ok: false, route, verworfen: true, meldungen: [hinweis(text, knopf)] });

  if (punkt.art === 'zoll') {
    const z = karte.zoll.find((s) => s.nr === punkt.nr);
    if (!z) throw new Error(`Zollstation ${punkt.nr} gibt es nicht`);
    if (vorher.zoll) {
      return fehler('Die Höflichkeit gebietet es,\ndurch mind. 1 Stadt dieses\nschönen Landes zu fahren .', 'Schaumal');
    }
    const km = entfernung(vorher, z);
    const p: Routenpunkt = { art: 'zoll', nr: z.nr, x: z.x, y: z.y, km, land: 0 };
    return { ok: true, route: { ...route, punkte: [...route.punkte, p], km: route.km + km } };
  }

  const s = stadt(karte, punkt.nr);
  const alt = route.land;
  const neu = s.land;
  if (neu !== alt) {
    const huepfen = 'Veranstalten Sie ein\ninternationales Länderhüpfen ?\nSie haben den Zoll vergessen !';
    const vergessen = `Ihr Ziel: ${landName(karte, neu)}\nSie haben den Zoll vergessen !`;
    if (r.id === 'original') {
      // `[0x6706]` voriger Punkt Zoll: altes Land muss Nachbar des neuen sein; `[0x680a]` sonst Zoll vergessen
      if (vorher.zoll && !sindNachbarn(karte, alt, neu)) return fehler(huepfen, 'ZOLL');
      if (!vorher.zoll) return fehler(vergessen, 'ZOLL');
    } else {
      if (!sindNachbarn(karte, alt, neu)) return fehler('Veranstalten Sie ein\ninternationales Länderhüpfen ?\nFahren Sie durch die Nachbarländer !', 'ZOLL');
      if (karte.brauchtZoll(alt, neu)) {
        const z = vorher.zoll ? route.punkte[route.punkte.length - 1] : undefined;
        const station = z ? karte.zoll.find((x) => x.nr === z.nr) : undefined;
        const passt = station?.grenze?.includes(alt) && station.grenze.includes(neu);
        if (!passt) return fehler(vergessen, 'ZOLL');
      }
    }
  }
  const km = entfernung(vorher, s);
  const p: Routenpunkt = { art: 'stadt', nr: s.nr, x: s.x, y: s.y, km, land: neu };
  return { ok: true, route: { ...route, land: neu, punkte: [...route.punkte, p], km: route.km + km } };
}

/** Prüfungen bei GO `[0x694c]`: Standort, passender LKW am Platz, LKW noch nicht gefahren. */
export function fahrtPruefen(spiel: Spiel): Meldung | null {
  const a = gewaehlterAuftrag(spiel);
  if (!a) return hinweis('Eine Festlegung der Route\nohne Auftrag ist nicht\nmöglich !!', 'Na gut');
  if (amZug(spiel).standorte[spiel.platz] == null) {
    return hinweis('Ich sehe keinen Standort !\nSoll ich von Hawaii\naus starten ??', 'Oha');
  }
  const l = lkwAmPlatz(spiel, a.lkwTyp);
  if (!l) return hinweis('Möchten Sie den Transport\nmit einer Schubkarre\nerledigen ??', 'No LKW');
  if (l.gefahren) return hinweis('Dieser LKW wurde\nin dieser Runde\nbereits gefahren !', 'Soso');
  return null;
}
