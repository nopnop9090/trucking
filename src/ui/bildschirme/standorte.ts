/** Standortkarte: Platz wählen, Standortstadt antippen, Standort aufgeben (docs/spec/standorte.md). */
import { stadt } from '../../engine/karte';
import { standortAufgeben, standortSetzen } from '../../engine/standorte';
import type { App } from '../app';
import { zweiKnoepfe } from '../dialog';
import { h } from '../dom';
import { geld } from '../format';
import { karte } from '../karte';
import { zumMenue } from './menue';

let gewaehlt = 0;

export function standortkarte(app: App): HTMLElement {
  const s = app.s, sp = app.ich, r = app.r;
  if (gewaehlt > 3) gewaehlt = 0;
  const eigene = new Map(sp.standorte.map((n, p) => [n, p] as const).filter(([n]) => n != null) as [number, number][]);
  const punkte = r.karte.staedte.filter((c) => c.standort).map((c) => ({
    id: `s${c.nr}`, x: c.x, y: c.y, name: c.name,
    art: eigene.has(c.nr) ? ('standort' as const) : ('stadt' as const),
    klasse: eigene.has(c.nr) ? `eigen platz${eigene.get(c.nr)! + 1}` : 'standortstadt',
    wahl: async () => {
      const e = standortSetzen(s, gewaehlt, c.nr);
      await app.hinweise(e.meldungen);
      app.speichern();
      app.zeichnen();
    },
  }));
  const plaetze = [0, 1, 2, 3].map((p) => {
    const n = sp.standorte[p];
    const c = n == null ? null : stadt(r.karte, n);
    return h('div', { class: `platzkarte ${gewaehlt === p ? 'an' : ''}` },
      h('button', { class: 'platzwahl', 'aria-pressed': String(gewaehlt === p), 'data-fokus': `pw${p}`, onclick: () => { gewaehlt = p; app.zeichnen(); } },
        h('small', null, `Standort ${p + 1}`), h('b', null, c ? c.name : 'frei'),
        c ? h('small', null, `Abgabe ${geld(r, c.abgabe)} pro Runde`) : h('small', null, 'Stadt antippen zum Setzen')),
      c ? h('button', { class: 'klein', onclick: async () => {
        // Knöpfe wie im Original: „Nix da|Ja doch“, Standard „Nix da“
        const nixDa = await zweiKnoepfe('Möchten Sie wirklich Ihren\nStandort aufgeben ?', 'Nix da|Ja doch');
        if (nixDa) return;
        const e = standortAufgeben(s, p);
        await app.hinweise(e.meldungen);
        app.speichern();
        app.zeichnen();
      } }, 'Aufgeben') : null);
  });
  return h('main', { class: 'seite kartenseite' },
    h('header', { class: 'kopfleiste' }, h('h1', null, 'Standorte'),
      h('span', { class: 'blass' }, `${sp.firma} · Kapital ${geld(r, sp.kapital)}`),
      h('button', { class: 'haupt', onclick: () => zumMenue(app), 'data-fokus': 'zurueck' }, 'Zurück')),
    h('div', { class: 'kartenlayout' },
      h('div', { class: 'kartenspalte' }, karte({ regelsatz: s.regelsatz, punkte, alleNamen: true })),
      h('aside', { class: 'seitenleiste' },
        h('p', { class: 'blass' }, `Platz wählen, dann eine der 26 Standortstädte antippen. Pauschale ${geld(r, r.standortPauschale)}; die LKWs gehören zum Platz und ziehen mit um.`),
        h('div', { class: 'platzkarten' }, plaetze))));
}
