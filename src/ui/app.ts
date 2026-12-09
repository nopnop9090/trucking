/** App-Zustand und Bildschirmwechsel. */
import type { Meldung } from '../engine/meldung';
import { regelsatz, type Regelsatz } from '../engine/regelsatz';
import type { Spiel, Spieler } from '../engine/zustand';
import { h } from './dom';
import { meldung } from './dialog';
import { autosave } from './speicher';

export type Bildschirm = (app: App) => HTMLElement;

export class App {
  spiel: Spiel | null = null;
  private aktuell: Bildschirm | null = null;
  private tastenHandler: ((e: KeyboardEvent) => void) | null = null;

  constructor(readonly wurzel: HTMLElement) {
    window.addEventListener('keydown', (e) => this.tastenHandler?.(e));
  }

  get s(): Spiel {
    if (!this.spiel) throw new Error('Kein Spiel');
    return this.spiel;
  }
  get ich(): Spieler {
    return this.s.spieler[this.s.aktiv]!;
  }
  get r(): Regelsatz {
    return regelsatz(this.s.regelsatz);
  }

  zeige(b: Bildschirm): void {
    this.aktuell = b;
    this.tastenHandler = null;
    this.zeichnen(true);
  }

  /** Aktuellen Bildschirm neu aufbauen (nach Aktionen). */
  zeichnen(nachOben = false): void {
    if (!this.aktuell) return;
    const y = window.scrollY;
    const fokusId = (document.activeElement as HTMLElement | null)?.dataset?.fokus;
    this.wurzel.replaceChildren(this.aktuell(this), fuss());
    if (fokusId) (this.wurzel.querySelector(`[data-fokus="${fokusId}"]`) as HTMLElement | null)?.focus();
    window.scrollTo(0, nachOben ? 0 : y);
  }

  tasten(fn: (e: KeyboardEvent) => void): void {
    this.tastenHandler = fn;
  }

  /** Hinweise der Engine nacheinander als Alert-Boxen zeigen. */
  async hinweise(out: readonly Meldung[]): Promise<void> {
    for (const m of out) if (m.art === 'hinweis') await meldung(m.text, m.knopf);
  }

  speichern(): void {
    if (this.spiel) autosave(this.spiel);
  }
}

function fuss(): HTMLElement {
  return h('footer', { class: 'fuss' },
    'Remake von „TRUCKING – Trans-Europa“ (Atari ST, Martin Bormann 1988, als PD-Software verbreitet). Karte: Natural Earth. ',
    h('a', { href: 'https://github.com/nopnop9090/trucking', target: '_blank', rel: 'noopener' }, 'Quelltext und Dokumentation'),
    h('a', { class: 'badge', href: 'https://notbyhumans.fyi', target: '_blank', rel: 'noopener', title: 'Entwickelt von einer KI (Claude)' },
      h('img', { src: './badges/developed-paper.svg', width: 165, height: 54, alt: 'Developed by AI, not by humans' })));
}
