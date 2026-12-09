import { Skript } from '../../src/engine/rng';
import { neuesSpiel } from '../../src/engine/spiel';
import type { RegelsatzId } from '../../src/engine/regelsatz';
import type { Auftrag, Spiel } from '../../src/engine/zustand';
import { leererLkw } from '../../src/engine/zustand';
import { regelsatz } from '../../src/engine/regelsatz';

/** Spiel mit n Spielern; Startwürfe: Dispo je Spieler 0, Rennschwelle 0, Diesel 58 (1,13 DM). */
export function testSpiel(n = 1, id: RegelsatzId = 'original'): { spiel: Spiel; rng: Skript } {
  const rng = new Skript([...new Array(n).fill(0), 0, 58]);
  const spiel = neuesSpiel({
    spieler: ['ANNA', 'BERND', 'CARLA', 'DIRK', 'EMIL'].slice(0, n).map((name) => ({ name, firma: `${name} GmbH` })),
    regelsatz: id,
    rng,
  });
  return { spiel, rng };
}

/** Standort und LKW direkt setzen (ohne Kosten). */
export function ausstatten(spiel: Spiel, stadtNr: number, typ: number, platz = 0, spieler = spiel.aktiv): void {
  const s = spiel.spieler[spieler]!;
  const r = regelsatz(spiel.regelsatz);
  if (s.standorte[platz] == null) s.anzahlStandorte += 1;
  s.standorte[platz] = stadtNr;
  s.abgaben += r.karte.staedte[stadtNr - 1]!.abgabe;
  s.lkw[platz]![typ - 1] = leererLkw();
  s.abgaben += r.lkw[typ - 1]!.abgabe;
  s.anzahlLkw += 1;
  s.lkwPunkte += typ;
}

/** Auftrag direkt vorgeben und wählen. */
export function auftrag(spiel: Spiel, a: Partial<Auftrag> & Pick<Auftrag, 'von' | 'nach' | 'lkwTyp'>): Auftrag {
  const voll: Auftrag = { ware: 31, wert: 15000, angebot: 9000, km: 0, ...a };
  spiel.auftraege = [voll];
  spiel.auftragWahl = 0;
  return voll;
}

/** Städte nach Namen (Original-Schreibweise). */
export function nr(name: string): number {
  const i = regelsatz('original').karte.staedte.findIndex((s) => s.name === name);
  if (i < 0) throw new Error(`Stadt ${name} unbekannt`);
  return i + 1;
}
