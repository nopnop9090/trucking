/**
 * Spielstände und Bestenlisten im Browser (DEV-002): localStorage, dazu Export/Import als JSON-Datei.
 * Fehlt localStorage (z. B. in eingebetteten Ansichten), läuft das Spiel ohne Speichern weiter.
 */
import { grundbestand, type Eintrag } from '../engine/bestenliste';
import type { RegelsatzId } from '../engine/regelsatz';
import { spielstandLaden, spielstandSpeichern } from '../engine/speicher';
import type { Spiel } from '../engine/zustand';

const PREFIX = 'trucking:';

const ls = {
  get(k: string): string | null {
    try { return localStorage.getItem(PREFIX + k); } catch { return null; }
  },
  set(k: string, v: string): void {
    try { localStorage.setItem(PREFIX + k, v); } catch { /* nicht verfügbar */ }
  },
  del(k: string): void {
    try { localStorage.removeItem(PREFIX + k); } catch { /* nicht verfügbar */ }
  },
};

export interface Autosave {
  gespeichert: string;
  spiel: Spiel;
}

export function autosave(spiel: Spiel): void {
  ls.set('autosave', JSON.stringify({ gespeichert: new Date().toISOString(), stand: spielstandSpeichern(spiel) }));
}

export function autosaveLaden(): Autosave | null {
  const t = ls.get('autosave');
  if (!t) return null;
  try {
    const d = JSON.parse(t) as { gespeichert: string; stand: string };
    return { gespeichert: d.gespeichert, spiel: spielstandLaden(d.stand) };
  } catch {
    return null;
  }
}

export function autosaveLoeschen(): void {
  ls.del('autosave');
}

export function bestenliste(id: RegelsatzId): Eintrag[] {
  const t = ls.get(`hall:${id}`);
  if (t) {
    try {
      const l = JSON.parse(t) as Eintrag[];
      if (Array.isArray(l) && l.length === 20) return l;
    } catch { /* Grundbestand */ }
  }
  return grundbestand();
}

export function bestenlisteSpeichern(id: RegelsatzId, liste: Eintrag[]): void {
  ls.set(`hall:${id}`, JSON.stringify(liste));
}

export function einstellung<T extends string>(name: string, vorgabe: T): T {
  return (ls.get(`einst:${name}`) as T | null) ?? vorgabe;
}

export function einstellungSetzen(name: string, wert: string): void {
  ls.set(`einst:${name}`, wert);
}

/** Spielstand als Datei herunterladen. */
export function exportieren(spiel: Spiel): void {
  const blob = new Blob([spielstandSpeichern(spiel)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `trucking-runde${spiel.runde}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Spielstand aus einer Datei wählen. */
export function importieren(): Promise<Spiel | null> {
  return new Promise((fertig) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.onchange = async () => {
      const f = inp.files?.[0];
      if (!f) return fertig(null);
      try {
        fertig(spielstandLaden(await f.text()));
      } catch {
        fertig(null);
      }
    };
    inp.click();
  });
}
