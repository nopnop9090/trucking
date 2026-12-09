/** Fahrtbericht: Zeilen erscheinen nacheinander, Ereignisse als eigene Kästen (docs/spec/fahrt.md). */
import type { Fahrtbericht } from '../../engine/fahrt';
import type { App } from '../app';
import { h, zeilen } from '../dom';
import { geld } from '../format';
import { nachAktionZeigen } from './menue';

export function fahrtbericht(b: Fahrtbericht) {
  return (app: App): HTMLElement => {
    const r = app.r;
    const liste = h('div', { class: 'berichtzeilen', 'aria-live': 'polite' });
    const elemente = b.meldungen.filter((m) => m.text !== 'KLICK MAUS' && m.text !== 'FAHRTBERICHT').map((m) =>
      m.art === 'ereignis' ? h('div', { class: 'ereigniskarte' }, zeilen(m.text))
        : m.art === 'hinweis' ? h('div', { class: 'ereigniskarte hinweis' }, zeilen(m.text))
          : h('div', { class: `zeile-b ${/Strafe|PANNE|Abschlepp|Motorschaden|haften|keine Fracht/i.test(m.text) ? 'rot' : ''}` }, m.text));
    const e = b.ergebnis;
    const fazit = h('div', { class: `fazit ${e.kapitalAenderung >= 0 ? 'gruen' : 'rot'}` },
      h('b', null, `Ergebnis der Fahrt: ${e.kapitalAenderung >= 0 ? '+' : ''}${geld(r, e.kapitalAenderung)}`),
      h('small', null, e.km ? ` · ${e.km} km` : ''));
    const weiter = h('button', { class: 'haupt', 'data-fokus': 'weiter', onclick: () => fertig() }, 'Weiter');
    let i = 0;
    let timer = 0;
    const schnell = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const zeigeNaechste = () => {
      const el = elemente[i++];
      if (el) {
        liste.append(el);
        el.scrollIntoView({ block: 'nearest' });
      }
      if (i >= elemente.length) {
        clearInterval(timer);
        liste.append(fazit);
        weiter.textContent = 'KLICK MAUS';
      }
    };
    const allesZeigen = () => { while (i < elemente.length) zeigeNaechste(); };
    const fertig = () => {
      if (i < elemente.length) return allesZeigen();
      void nachAktionZeigen(app, b.nach);
    };
    if (schnell) setTimeout(allesZeigen, 0);
    else timer = window.setInterval(zeigeNaechste, 140);
    app.tasten((ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fertig(); } });
    return h('main', { class: 'seite bericht' },
      h('header', { class: 'kopfleiste' }, h('h1', null, 'FAHRTBERICHT')),
      h('section', { class: 'papier berichtpapier', onclick: () => allesZeigen() }, liste),
      h('div', { class: 'knoepfe rechts' }, weiter));
  };
}
