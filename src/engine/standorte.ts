/** Standorte setzen, umziehen, aufgeben (docs/spec/standorte.md). */
import type { Meldung } from './meldung';
import { hinweis } from './meldung';
import { geld } from './regelsatz';
import type { Spiel } from './zustand';
import { amZug, regeln } from './zustand';
import { stadt } from './karte';

export interface Aktion {
  ok: boolean;
  meldungen: Meldung[];
}

/** Pfeil des Platzes auf eine Standortstadt setzen `[0xc29c]`. */
export function standortSetzen(spiel: Spiel, platz: number, stadtNr: number): Aktion {
  const r = regeln(spiel);
  const s = amZug(spiel);
  const ziel = stadt(r.karte, stadtNr);
  if (!ziel.standort || platz < 0 || platz >= s.standorte.length) return { ok: false, meldungen: [] };
  if (s.standorte.includes(stadtNr)) return { ok: false, meldungen: [hinweis('Keine Doppeltbelegung!', 'Gut Gut')] };
  if (s.kapital - r.standortPauschale < s.dispo) return { ok: false, meldungen: [hinweis('NO MONEY', 'Jammer')] };
  const alt = s.standorte[platz];
  if (alt != null) s.abgaben -= stadt(r.karte, alt).abgabe;
  else s.anzahlStandorte += 1;
  s.abgaben += ziel.abgabe;
  s.kapital -= r.standortPauschale;
  s.standorte[platz] = stadtNr;
  return {
    ok: true,
    meldungen: [hinweis(`Es wird eine Standort-\npauschale von ${geld(r, r.standortPauschale)}\nerhoben.`, 'Jawoll')],
  };
}

/** Besetzten Platz aufgeben (nach der Abfrage „Möchten Sie wirklich Ihren Standort aufgeben?“) `[0xc604]`. */
export function standortAufgeben(spiel: Spiel, platz: number): Aktion {
  const r = regeln(spiel);
  const s = amZug(spiel);
  const alt = s.standorte[platz];
  if (alt == null) return { ok: false, meldungen: [] };
  if (s.lkw[platz]!.some((l) => l !== null)) {
    return { ok: false, meldungen: [hinweis('***   Verkauf unmöglich   ***\n      LKW im Standort', 'Herrje')] };
  }
  const meldungen: Meldung[] = [];
  if (spiel.rng.random(100) < 51) {
    s.kapital += r.standortErloes;
    meldungen.push(hinweis(`Ein Interessent zahlt\n${geld(r, r.standortErloes)} für Ihr\nStandortgebäude.`, 'Na denn'));
  } else {
    meldungen.push(hinweis('Ihr Makler hat keinen\nInteressenten für Ihr\nStandortgebäude gefunden', 'Schade'));
  }
  s.standorte[platz] = null;
  s.abgaben -= stadt(r.karte, alt).abgabe;
  s.anzahlStandorte -= 1;
  return { ok: true, meldungen };
}
