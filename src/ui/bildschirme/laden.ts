/** LKW-Laden: kaufen und verkaufen am aktuellen Standortplatz (docs/spec/lkw.md). */
import { stadt } from '../../engine/karte';
import { kaufAnfrage, kaufen, verkaufAnfrage, verkaufen, type Anfrage } from '../../engine/lkw';
import { platzWaehlen } from '../../engine/spiel';
import type { App } from '../app';
import { zweiKnoepfe } from '../dialog';
import { h } from '../dom';
import { geld } from '../format';
import { zumMenue } from './menue';

const LAENGE = [46, 62, 78, 92];

function lkwBild(typ: number): SVGElement {
  const l = LAENGE[typ - 1]!;
  const t = document.createElement('template');
  const achsen = typ <= 2 ? [l * 0.25, l + 12] : [l * 0.2, l * 0.45, l + 12];
  t.innerHTML = `<svg viewBox="0 0 120 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="${100 - l - 8}" y="${typ >= 3 ? 6 : 14}" width="${l}" height="${typ >= 3 ? 26 : 18}" rx="2" fill="#e2bd6b" stroke="#1d232b" stroke-width="2"/><path d="M94 14h12l10 10v8H94z" fill="#c3953a" stroke="#1d232b" stroke-width="2"/><rect x="98" y="17" width="8" height="6" fill="#9cc3d9"/>${achsen.map((x) => `<circle cx="${100 - l - 8 + x}" cy="36" r="5.5" fill="#1d232b"/>`).join('')}</svg>`;
  return t.content.firstElementChild as SVGElement;
}

async function antwort(app: App, a: Anfrage, ausfuehren: () => boolean): Promise<void> {
  if (a.art !== 'frage') await app.hinweise(a.meldungen);
  else if (await zweiKnoepfe(a.frage, a.knoepfe)) ausfuehren();
  app.speichern();
  app.zeichnen();
}

export function laden(app: App): HTMLElement {
  const s = app.s, sp = app.ich, r = app.r;
  const n = sp.standorte[s.platz];
  const karten = r.lkw.map((t) => {
    const l = sp.lkw[s.platz]![t.nr - 1];
    return h('article', { class: `papier lkwkarte ${l ? 'besitz' : ''}` },
      h('div', { class: 'bild' }, lkwBild(t.nr)),
      h('h2', null, t.name),
      h('div', { class: 'preis' }, geld(r, t.preis)),
      h('dl', null,
        h('dt', null, 'Tank'), h('dd', null, `${t.tank} l`),
        h('dt', null, 'Verbrauch'), h('dd', null, `${t.verbrauch} l/100 km`),
        h('dt', null, 'Radius'), h('dd', null, `${t.radius} km`),
        h('dt', null, 'km/h'), h('dd', null, String(t.kmh)),
        h('dt', null, 'Abgabe'), h('dd', null, `${geld(r, t.abgabe)}/Runde`)),
      h('div', { class: 'status' }, l ? 'an diesem Standort vorhanden' : 'nicht vorhanden'),
      h('div', { class: 'knoepfe' },
        h('button', { class: l ? '' : 'haupt', 'data-fokus': `kauf${t.nr}`, onclick: () => antwort(app, kaufAnfrage(s, t.nr), () => kaufen(s, t.nr)) }, 'Kaufen'),
        h('button', { 'data-fokus': `verk${t.nr}`, onclick: () => antwort(app, verkaufAnfrage(s, t.nr), () => verkaufen(s, t.nr)) }, 'Verkaufen')));
  });
  return h('main', { class: 'seite' },
    h('header', { class: 'kopfleiste' }, h('h1', null, 'LKW kaufen und verkaufen'),
      h('span', { class: 'blass' }, `Kapital ${geld(r, sp.kapital)} · Kredit bis ${geld(r, sp.dispo)}`),
      h('button', { class: 'haupt', onclick: () => zumMenue(app), 'data-fokus': 'zurueck' }, 'Zurück')),
    h('div', { class: 'plaetze klein', role: 'group', 'aria-label': 'Standortplatz' },
      [0, 1, 2, 3].map((p) => h('button', { class: `platz ${s.platz === p ? 'an' : ''}`, 'aria-pressed': String(s.platz === p), onclick: () => { platzWaehlen(s, p); app.zeichnen(); } },
        h('small', null, `Standort ${p + 1}`), sp.standorte[p] == null ? 'frei' : stadt(r.karte, sp.standorte[p]!).name))),
    n == null ? h('p', { class: 'hinweisband' }, 'An diesem Platz ist kein Standort: Kauf und Verkauf sind nicht möglich.') : null,
    h('div', { class: 'lkwkarten' }, karten),
    h('p', { class: 'blass klein hell' }, 'Je Standort genau ein LKW jeder Marke. Ein zweiter kostet Strafe, ebenso der Verkauf eines LKWs, den es dort nicht gibt.'));
}
