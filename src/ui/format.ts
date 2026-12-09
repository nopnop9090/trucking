import { geld as geldR, dieselText, type Regelsatz } from '../engine/regelsatz';

export function zahl(x: number): string {
  return Math.trunc(x).toLocaleString('de-DE');
}
export function geld(r: Regelsatz, x: number): string {
  return geldR(r, x);
}
export function diesel(r: Regelsatz, cent: number): string {
  return dieselText(r, cent);
}
