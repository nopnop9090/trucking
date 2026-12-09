/** Modale Dialoge als Promises (Meldung, Frage, Auswahl, Texteingabe). Tastatur: Return = Standard, Esc = Abbruch. */
import { h, zeilen } from './dom';

export interface Knopf<T> {
  text: string;
  wert: T;
  haupt?: boolean;
  abbruch?: boolean;
  deaktiviert?: boolean;
}

function oeffnen(inhalt: HTMLElement, tasten: (e: KeyboardEvent) => void): () => void {
  const schleier = h('div', { class: 'schleier', role: 'dialog', 'aria-modal': 'true' }, inhalt);
  const vorher = document.activeElement as HTMLElement | null;
  document.body.append(schleier);
  const fn = (e: KeyboardEvent) => {
    e.stopPropagation();
    tasten(e);
  };
  window.addEventListener('keydown', fn, true);
  return () => {
    window.removeEventListener('keydown', fn, true);
    schleier.remove();
    vorher?.focus?.();
  };
}

export function frage<T>(text: string | Node, knoepfe: Knopf<T>[], titel?: string, extra?: Node, klasse = ''): Promise<T> {
  return new Promise((fertig) => {
    let schliessen = () => {};
    const ende = (w: T) => {
      schliessen();
      fertig(w);
    };
    const btns = knoepfe.map((k) => h('button', { class: k.haupt ? 'haupt' : '', disabled: k.deaktiviert, onclick: () => ende(k.wert) }, k.text));
    const box = h('div', { class: `dialog ${klasse}` }, titel ? h('h2', null, titel) : null,
      h('div', { class: 'text' }, typeof text === 'string' ? zeilen(text) : text), extra ?? null, h('div', { class: 'knoepfe' }, btns));
    schliessen = oeffnen(box, (e) => {
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement && box.contains(e.target))) {
        const k = knoepfe.find((x) => x.haupt) ?? knoepfe[0]!;
        e.preventDefault();
        ende(k.wert);
      } else if (e.key === 'Escape') {
        const k = knoepfe.find((x) => x.abbruch) ?? (knoepfe.length === 1 ? knoepfe[0] : undefined);
        if (k) ende(k.wert);
      }
    });
    (btns[knoepfe.findIndex((k) => k.haupt)] ?? btns[0])?.focus();
  });
}

/** Alert-Box wie im Original: Text und ein Knopf mit dem Originaltext (z. B. „Jammer“). */
export function meldung(text: string, knopf = 'OK', titel?: string): Promise<void> {
  return frage<void>(text, [{ text: knopf.trim() || 'OK', wert: undefined, haupt: true, abbruch: true }], titel, undefined, 'alert');
}

/** Frage mit zwei Knöpfen aus dem Original („Herdamit|Abernein“); true = erster Knopf. */
export function zweiKnoepfe(text: string, knoepfe: string, titel?: string, ersterIstStandard = true): Promise<boolean> {
  const [a = 'Ja', b = 'Nein'] = knoepfe.split('|').map((k) => k.trim());
  return frage(text, [
    { text: a, wert: true, haupt: ersterIstStandard },
    { text: b, wert: false, abbruch: true, haupt: !ersterIstStandard },
  ], titel, undefined, 'alert');
}

export function auswahl<T>(titel: string, optionen: { text: string; wert: T; deaktiviert?: boolean; info?: string }[], text?: string): Promise<T | null> {
  return new Promise((fertig) => {
    let schliessen = () => {};
    const ende = (w: T | null) => {
      schliessen();
      fertig(w);
    };
    const liste = h('div', { class: 'auswahl' },
      optionen.map((o) => h('button', { disabled: o.deaktiviert, onclick: () => ende(o.wert) }, o.text, o.info ? h('small', null, o.info) : null)));
    const box = h('div', { class: 'dialog' }, h('h2', null, titel), text ? h('div', { class: 'text' }, zeilen(text)) : null, liste,
      h('div', { class: 'knoepfe' }, h('button', { onclick: () => ende(null) }, 'Abbruch')));
    schliessen = oeffnen(box, (e) => {
      if (e.key === 'Escape') ende(null);
    });
    (liste.querySelector('button:not(:disabled)') as HTMLButtonElement | null)?.focus();
  });
}

/** Beliebiger Inhalt als Dialog mit „Schließen“. */
export function fenster(titel: string, inhalt: Node, knopf = 'Schließen'): Promise<void> {
  return frage<void>(inhalt, [{ text: knopf, wert: undefined, haupt: true, abbruch: true }], titel, undefined, 'breit');
}
