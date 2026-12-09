/** Spielstand als JSON (DEV-002). Der Zufallsgenerator wird mit seinem Zustand gespeichert. */
import { Rng } from './rng';
import type { Spiel } from './zustand';

export const SPIELSTAND_VERSION = 1;

export function spielstandSpeichern(spiel: Spiel): string {
  const { rng, ...rest } = spiel;
  return JSON.stringify({ ...rest, rng: rng.state });
}

export function spielstandLaden(json: string): Spiel {
  const d = JSON.parse(json) as Omit<Spiel, 'rng'> & { rng: number };
  if (d.version !== SPIELSTAND_VERSION) throw new Error(`Unbekannte Spielstandversion ${String(d.version)}`);
  if (d.regelsatz !== 'original' && d.regelsatz !== 'heute') throw new Error('Unbekannter Regelsatz');
  return { ...d, rng: new Rng(d.rng) };
}
