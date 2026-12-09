/** LKW-Rennen um den Jackpot: Wiedergabe der von der Engine ausgewürfelten Schritte (docs/spec/rennen.md). */
import { ZIEL_X, type RennErgebnis } from '../../engine/rennen';
import type { App } from '../app';
import { meldung } from '../dialog';
import { h } from '../dom';
import { geld } from '../format';
import { lkwSvg } from './start';

export function rennen(app: App, e: RennErgebnis): Promise<void> {
  return new Promise((fertig) => {
    const r = app.r;
    const n = e.teilnehmer.length;
    const x = new Array<number>(n).fill(0);
    const runde = new Array<number>(n).fill(0);
    const bahnen = e.teilnehmer.map((name, i) => {
      const lkw = h('div', { class: 'renn-lkw' }, lkwSvg());
      const balken = h('div', { class: 'bahn' }, h('div', { class: 'ziel' }), lkw);
      return { el: h('div', { class: `bahnzeile ${i === n - 1 ? 'atari' : ''}` }, h('span', { class: 'bahnname' }, name), balken, h('span', { class: 'runde' }, 'Runde 1')), lkw };
    });
    let s = 0;
    let fertigGezeigt = false;
    const gesamt = e.schritte.length;
    const proFrame = Math.max(1, Math.ceil(gesamt / 420));
    const zeichnen = () => {
      bahnen.forEach((b, i) => {
        const anteil = (runde[i]! * ZIEL_X + x[i]!) / (2 * ZIEL_X);
        b.lkw.style.left = `calc(${Math.min(1, anteil) * 100}% - ${Math.min(1, anteil) * 60}px)`;
        (b.el.querySelector('.runde') as HTMLElement).textContent = runde[i]! >= 2 ? 'Ziel!' : `Runde ${runde[i]! + 1}`;
      });
    };
    const schritt = () => {
      for (let k = 0; k < proFrame && s < gesamt; k++, s++) {
        e.schritte[s]!.forEach((d, i) => {
          x[i]! += d;
          if (x[i]! > ZIEL_X) { runde[i]! += 1; x[i] = 0; }
        });
      }
      zeichnen();
      if (s < gesamt) requestAnimationFrame(schritt);
      else void ende();
    };
    const ende = async () => {
      if (fertigGezeigt) return;
      fertigGezeigt = true;
      s = gesamt;
      runde[e.sieger] = 2; x[e.sieger] = 0;
      zeichnen();
      await meldung(`Sieger des Rennens\nund des JACKPOTS\nist : ${e.teilnehmer[e.sieger]}${e.gewinn ? `\n\n+ ${geld(r, e.gewinn)}` : '\n\nDer Jackpot verfällt.'}`, 'HURRA');
      fertig();
    };
    const seite = h('main', { class: 'seite rennen' },
      h('header', { class: 'kopfleiste' }, h('h1', null, '*** DAS LKW-RENNEN ***'),
        h('span', { class: 'blass' }, `Der Jackpot ist voll! Es geht um ${geld(r, e.jackpot)}`),
        h('button', { onclick: () => void ende() }, 'Überspringen')),
      h('section', { class: 'papier rennbahn' }, bahnen.map((b) => b.el)));
    app.wurzel.replaceChildren(seite);
    window.scrollTo(0, 0);
    const start = h('button', { class: 'haupt startknopf', onclick: () => { start.remove(); requestAnimationFrame(schritt); } }, '*  START  *  PENG');
    seite.querySelector('.rennbahn')!.append(start);
    start.focus();
  });
}
