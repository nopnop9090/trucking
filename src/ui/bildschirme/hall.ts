/** Bestenliste „Yuppi Hall“. */
import type { RegelsatzId } from '../../engine/regelsatz';
import { regelsatz } from '../../engine/regelsatz';
import type { App } from '../app';
import { h } from '../dom';
import { zahl } from '../format';
import { bestenliste } from '../speicher';

export function hall(id: RegelsatzId, zurueck: () => void, neu: (number | null)[] = []) {
  return (_app: App): HTMLElement => {
    const liste = bestenliste(id);
    return h('main', { class: 'seite' },
      h('header', { class: 'kopfleiste' }, h('h1', null, 'Yuppi Hall'), h('span', { class: 'blass' }, regelsatz(id).name),
        h('button', { class: 'haupt', onclick: zurueck, 'data-fokus': 'zurueck' }, 'Zurück')),
      h('section', { class: 'papier' },
        h('p', { class: 'blass' }, 'Eingetragen wird einmal im Spiel, nach der 10. Runde, mit den Punkten jedes Unternehmers.'),
        h('table', { class: 'hall' },
          h('thead', null, h('tr', null, h('th', null, 'Platz'), h('th', null, 'Name'), h('th', null, 'Firma'), h('th', { class: 'z' }, 'Punkte'))),
          h('tbody', null, liste.map((e, i) => h('tr', { class: neu.includes(i + 1) ? 'neu' : '' },
            h('td', null, String(i + 1)), h('td', null, e.name), h('td', null, e.firma), h('td', { class: 'z' }, zahl(e.punkte))))))));
  };
}
