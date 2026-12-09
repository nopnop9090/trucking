/** Titel und Spielstart: Regelsatz, Unternehmer, Spielstand fortsetzen oder laden. */
import { MAX_SPIELER } from '../../engine/daten';
import { regelsatz, type RegelsatzId } from '../../engine/regelsatz';
import { MAX_NAMENSLAENGE, neuesSpiel } from '../../engine/spiel';
import type { App } from '../app';
import { meldung } from '../dialog';
import { h } from '../dom';
import { autosaveLaden, einstellung, einstellungSetzen, importieren } from '../speicher';
import { hall } from './hall';
import { zumMenue } from './menue';

export function titel(app: App): HTMLElement {
  const stand = autosaveLaden();
  let id = einstellung<RegelsatzId>('regelsatz', 'original');
  let anzahl = Number(einstellung('anzahl', '2')) || 2;
  const namen: { name: string; firma: string }[] = JSON.parse(einstellung('namen', '[]') || '[]');
  const felder = h('div', { class: 'spielerfelder' });
  const zeichneFelder = () => {
    felder.replaceChildren(...Array.from({ length: anzahl }, (_, i) => {
      const n = namen[i] ?? { name: '', firma: '' };
      namen[i] = n;
      return h('div', { class: 'spielerfeld' },
        h('span', { class: 'nr' }, `${i + 1}`),
        h('input', { type: 'text', maxlength: MAX_NAMENSLAENGE, placeholder: `Unternehmer ${i + 1}`, value: n.name, 'aria-label': `Name Unternehmer ${i + 1}`,
          oninput: (e: Event) => { n.name = (e.target as HTMLInputElement).value; } }),
        h('input', { type: 'text', maxlength: MAX_NAMENSLAENGE, placeholder: 'Firma', value: n.firma, 'aria-label': `Firma Unternehmer ${i + 1}`,
          oninput: (e: Event) => { n.firma = (e.target as HTMLInputElement).value; } }));
    }));
  };
  zeichneFelder();
  const anzahlKnoepfe = h('div', { class: 'segment', role: 'group', 'aria-label': 'Anzahl der Unternehmer' },
    Array.from({ length: MAX_SPIELER }, (_, i) => h('button', { type: 'button', class: anzahl === i + 1 ? 'an' : '', 'aria-pressed': String(anzahl === i + 1),
      onclick: (e: Event) => {
        anzahl = i + 1;
        anzahlKnoepfe.querySelectorAll('button').forEach((b, j) => { b.classList.toggle('an', j === i); b.setAttribute('aria-pressed', String(j === i)); });
        zeichneFelder();
        (e.target as HTMLElement).focus();
      } }, String(i + 1))));
  const modusKarte = (m: RegelsatzId, titelText: string, text: string) => h('label', { class: `modus ${id === m ? 'an' : ''}` },
    h('input', { type: 'radio', name: 'modus', value: m, checked: id === m, onchange: () => {
      id = m;
      document.querySelectorAll('.modus').forEach((el) => el.classList.toggle('an', el.querySelector('input')!.checked));
    } }),
    h('b', null, titelText), h('small', null, text));

  const starten = async () => {
    const teilnehmer = namen.slice(0, anzahl).map((n, i) => ({
      name: n.name.trim() || `Spieler ${i + 1}`,
      firma: n.firma.trim() || `Spedition ${i + 1}`,
    }));
    einstellungSetzen('regelsatz', id);
    einstellungSetzen('anzahl', String(anzahl));
    einstellungSetzen('namen', JSON.stringify(namen.slice(0, anzahl)));
    app.spiel = neuesSpiel({ spieler: teilnehmer, regelsatz: id, seed: (Math.random() * 2 ** 32) >>> 0 });
    app.speichern();
    zumMenue(app);
  };

  return h('main', { class: 'start' },
    h('section', { class: 'titelbild' },
      h('div', { class: 'lkwbild', 'aria-hidden': 'true' }, lkwSvg()),
      h('h1', null, 'TRUCKING'),
      h('p', { class: 'unter' }, 'Trans-Europa – The Trucking Game'),
      h('p', { class: 'blass' }, 'Kaufen Sie LKWs, wählen Sie Standorte, nehmen Sie Aufträge an und planen Sie Routen quer durch Mitteleuropa. Ein bis fünf Unternehmer, dazu der ATARI im LKW-Rennen um den Jackpot.')),
    stand ? h('section', { class: 'papier fortsetzen' },
      h('div', null, h('b', null, 'Spiel fortsetzen'), h('div', { class: 'blass' },
        `${regelsatz(stand.spiel.regelsatz).name} · Runde ${stand.spiel.runde} · ${stand.spiel.spieler.map((p) => p.name).join(', ')}`)),
      h('button', { class: 'haupt', onclick: () => { app.spiel = stand.spiel; zumMenue(app); } }, 'Weiterspielen')) : null,
    h('section', { class: 'papier neues' },
      h('h2', null, 'Neues Spiel'),
      h('div', { class: 'modi' },
        modusKarte('original', 'Original 1988', 'D-Mark, Karte mit den Grenzen von 1988, Zoll an jeder Grenze – alle Zahlen wie im Atari-Original.'),
        modusKarte('heute', 'Heute', 'Euro, heutige Grenzen und Ortsnamen, Zoll nur noch an Grenzen zur Schweiz, zu Serbien und Kaliningrad, dafür LKW-Maut je km.')),
      h('div', { class: 'zeile' }, h('span', null, 'Anzahl der Unternehmer'), anzahlKnoepfe),
      felder,
      h('div', { class: 'zeile rechts' },
        h('button', { onclick: async () => {
          const sp = await importieren();
          if (!sp) return meldung('Die Datei ist kein Spielstand von TRUCKING.');
          app.spiel = sp;
          app.speichern();
          zumMenue(app);
        } }, 'Spielstand laden …'),
        h('button', { onclick: () => app.zeige(hall(id, () => app.zeige(titel))) }, 'Yuppi Hall'),
        h('button', { class: 'haupt', onclick: starten }, 'Spiel starten'))));
}

export function lkwSvg(): SVGElement {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 120 50" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="8" width="72" height="28" rx="2" fill="#e2bd6b" stroke="#1d232b" stroke-width="2"/><path d="M76 16h22l12 12v8H76z" fill="#c3953a" stroke="#1d232b" stroke-width="2"/><rect x="82" y="19" width="13" height="8" fill="#9cc3d9" stroke="#1d232b" stroke-width="1.5"/><circle cx="20" cy="40" r="7" fill="#1d232b"/><circle cx="56" cy="40" r="7" fill="#1d232b"/><circle cx="96" cy="40" r="7" fill="#1d232b"/><text x="38" y="27" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="11" fill="#1d232b">TRUCKING</text></svg>`;
  return t.content.firstElementChild as SVGElement;
}
