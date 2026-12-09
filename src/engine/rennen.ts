/** Jackpot und LKW-Rennen (docs/spec/rennen.md). */
import type { Spiel } from './zustand';
import { regeln } from './zustand';

export const ZIEL_X = 630;
export const ATARI = 'ATARI';

export interface RennErgebnis {
  /** Teilnehmer: Spieler 0 … n−1, Index n = ATARI */
  teilnehmer: string[];
  /** Vorrücken je Schritt und Teilnehmer; im letzten Schritt fehlen die Teilnehmer nach dem Sieger */
  schritte: number[][];
  sieger: number;
  /** Jackpot, um den gefahren wurde */
  jackpot: number;
  /** ausgezahlter Jackpot, 0 wenn der ATARI gewinnt */
  gewinn: number;
  meldung: string;
}

/** Neue Schwelle „LKW-Rennen ab“ = n × 20 000 + 30 000 + RANDOM(10 000) `[0x2d9a] [0x10392]`. */
export function neueRennschwelle(spiel: Spiel): number {
  const r = regeln(spiel);
  return spiel.spieler.length * r.rennenProSpieler + r.rennenBasis + spiel.rng.random(r.rennenSpanne);
}

/** Rennen findet statt, wenn die Schwelle kleiner als der Jackpot ist `[0x2e18]`. */
export function rennenFaellig(spiel: Spiel): boolean {
  return spiel.rennenAb < spiel.jackpot;
}

/**
 * Rennen austragen `[0xfbda]`: n + 1 Bahnen, je Schritt rückt jeder der Reihe nach um RANDOM(n + 1) vor.
 * Über x = 630 beginnt die zweite Runde bei x = 0; wer zum zweiten Mal x = 630 überschreitet, gewinnt sofort.
 */
export function rennenAustragen(spiel: Spiel): RennErgebnis {
  const n = spiel.spieler.length;
  const teilnehmer = [...spiel.spieler.map((s) => s.name), ATARI];
  const x = new Array<number>(n + 1).fill(0);
  const runde = new Array<number>(n + 1).fill(0);
  const schritte: number[][] = [];
  let sieger = -1;
  while (sieger < 0) {
    const schritt: number[] = [];
    for (let i = 0; i <= n; i++) {
      const d = spiel.rng.random(n + 1);
      schritt.push(d);
      x[i]! += d;
      if (x[i]! > ZIEL_X) {
        runde[i]! += 1;
        x[i] = 0;
        if (runde[i] === 2) {
          sieger = i;
          break;
        }
      }
    }
    schritte.push(schritt);
  }
  const topf = spiel.jackpot;
  const gewinn = sieger < n ? topf : 0;
  if (sieger < n) spiel.spieler[sieger]!.kapital += gewinn;
  spiel.jackpot = regeln(spiel).jackpotStart;
  spiel.rennenAb = neueRennschwelle(spiel);
  return {
    teilnehmer,
    schritte,
    sieger,
    jackpot: topf,
    gewinn,
    meldung: `Sieger des Rennens\nund des JACKPOTS\nist : ${teilnehmer[sieger]}`,
  };
}
