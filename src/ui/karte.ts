/**
 * Karte Mitteleuropas als SVG im Pixelraum der Originalkarte (640 × 400), mit Zoom und Verschieben.
 * Länder aus Natural Earth (src/ui/karte_pfade.ts), je nach Regelsatz mit den Grenzen von 1988 oder heute.
 * Ein Tipp wählt den nächstgelegenen anklickbaren Punkt (Trefferfläche mindestens 22 Bildschirmpixel).
 */
import type { RegelsatzId } from '../engine/regelsatz';
import { h, s } from './dom';
import { KARTE_B, KARTE_H, LAENDER_1988, LAENDER_HEUTE } from './karte_pfade';

export interface KartenPunkt {
  id: string;
  x: number;
  y: number;
  art: 'stadt' | 'zoll' | 'standort';
  name?: string;
  klasse?: string;
  /** anklickbar */
  wahl?: () => void;
}

export interface KartenOptionen {
  regelsatz: RegelsatzId;
  punkte: KartenPunkt[];
  /** Linienzug (z. B. Route) */
  linie?: { x: number; y: number }[];
  /** Ausschnitt beim Öffnen (Mitte) */
  mitte?: [number, number];
  /** Etiketten aller Städte zeigen (sonst nur hervorgehobene) */
  alleNamen?: boolean;
}

/** Ländernamen am Kartenrand nach innen schieben (Breite grob geschätzt bei 9 px Schrift) */
function etikettX(name: string, x: number): number {
  const halb = name.length * 2.6 + 4;
  return Math.min(KARTE_B - halb, Math.max(halb, x));
}

export function karte(opt: KartenOptionen): HTMLElement {
  const laender = opt.regelsatz === 'heute' ? LAENDER_HEUTE : LAENDER_1988;
  const svg = s('svg', { class: 'karte', viewBox: `0 0 ${KARTE_B} ${KARTE_H}`, role: 'img', 'aria-label': 'Karte Mitteleuropa' },
    s('rect', { x: -60, y: -60, width: KARTE_B + 120, height: KARTE_H + 120, class: 'meer' }),
    s('g', { class: 'laender' }, laender.map((l) => s('path', { d: l.pfad, class: `land land-${l.id}` }))),
    s('g', { class: 'landnamen' }, laender.filter((l) => l.etikett).map((l) =>
      s('text', { x: etikettX(l.name, l.etikett![0]!), y: l.etikett![1], class: 'landname' }, l.name))));
  if (opt.linie && opt.linie.length > 1) {
    svg.append(s('polyline', { points: opt.linie.map((p) => `${p.x},${p.y}`).join(' '), class: 'route' }));
    opt.linie.slice(1).forEach((p, i) => svg.append(s('text', { x: p.x + 4, y: p.y + 9, class: 'routennr' }, String(i + 1))));
  }
  const gPunkte = s('g', { class: 'punkte' });
  for (const p of opt.punkte) {
    const g = s('g', { class: `punkt ${p.art} ${p.klasse ?? ''} ${p.wahl ? 'waehlbar' : ''}`, 'data-id': p.id });
    if (p.art === 'zoll') {
      g.append(s('circle', { cx: p.x, cy: p.y, r: 3.6 }), s('line', { x1: p.x - 3.6, y1: p.y, x2: p.x + 3.6, y2: p.y }));
    } else if (p.art === 'standort') {
      g.append(s('rect', { x: p.x - 3.2, y: p.y - 3.2, width: 6.4, height: 6.4 }));
    } else {
      g.append(s('circle', { cx: p.x, cy: p.y, r: 2.2 }));
    }
    if (p.name && (opt.alleNamen || p.klasse)) g.append(s('text', { x: p.x + 4, y: p.y - 3, class: 'stadtname' }, p.name));
    if (p.name) g.append(s('title', null, p.name));
    gPunkte.append(g);
  }
  svg.append(gPunkte);

  const waehlbar = opt.punkte.filter((p) => p.wahl);
  svg.addEventListener('click', (e) => {
    if (!waehlbar.length) return;
    const r = svg.getBoundingClientRect();
    const vb = (svg.getAttribute('viewBox') ?? '').split(' ').map(Number);
    const [vx = 0, vy = 0, vw = KARTE_B] = vb;
    const massstab = r.width / vw;
    const mx = vx + (e.clientX - r.left) / massstab;
    const my = vy + (e.clientY - r.top) / massstab;
    const grenze = Math.max(8, 22 / massstab);
    let best: KartenPunkt | null = null;
    let bestD = Infinity;
    for (const p of waehlbar) {
      // Zollstationen leicht bevorzugen wie im Original (dort zuerst geprüft)
      const d = Math.hypot(p.x - mx, p.y - my) * (p.art === 'zoll' ? 0.85 : 1);
      if (d < bestD) { bestD = d; best = p; }
    }
    if (best && bestD <= grenze) best.wahl!();
  });
  return zoombar(svg as SVGSVGElement, opt.mitte);
}

/** Zoom und Verschieben: ein Finger/Maus zieht, zwei Finger oder Strg+Mausrad zoomen, Knöpfe +/−/⟲. */
function zoombar(svg: SVGSVGElement, mitte?: [number, number]): HTMLElement {
  let vx = 0, vy = 0, vw = KARTE_B;
  const verhaeltnis = () => { const r = svg.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? r.height / r.width : KARTE_H / KARTE_B; };
  const minB = 120;
  function setzen(): void {
    const q = verhaeltnis();
    vw = Math.max(minB, Math.min(KARTE_B, vw));
    const vh = vw * q;
    vx = Math.max(0, Math.min(KARTE_B - vw, vx));
    vy = vh >= KARTE_H ? (KARTE_H - vh) / 2 : Math.max(0, Math.min(KARTE_H - vh, vy));
    svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh}`);
    svg.style.setProperty('--z', String(KARTE_B / vw));
  }
  function start(): void {
    vw = KARTE_B;
    if (mitte) { vw = KARTE_B / 1.6; vx = mitte[0] - vw / 2; vy = mitte[1] - (vw * verhaeltnis()) / 2; }
    setzen();
  }
  function zoom(faktor: number, ux?: number, uy?: number): void {
    const q = verhaeltnis();
    const cx = ux ?? vx + vw / 2, cy = uy ?? vy + (vw * q) / 2;
    const neu = Math.max(minB, Math.min(KARTE_B, vw / faktor));
    vx = cx - ((cx - vx) * neu) / vw; vy = cy - ((cy - vy) * neu) / vw;
    vw = neu; setzen();
  }
  const zuKarte = (px: number, py: number): [number, number] => {
    const r = svg.getBoundingClientRect();
    return [vx + ((px - r.left) / r.width) * vw, vy + ((py - r.top) / r.width) * vw];
  };
  const zeiger = new Map<number, { x: number; y: number }>();
  let gezogen = false, weg = 0, abstand0 = 0;
  svg.addEventListener('pointerdown', (e) => {
    zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (zeiger.size === 1) { gezogen = false; weg = 0; }
    if (zeiger.size === 2) { const [a, b] = [...zeiger.values()]; abstand0 = Math.hypot(a!.x - b!.x, a!.y - b!.y); }
  });
  svg.addEventListener('pointermove', (e) => {
    const alt = zeiger.get(e.pointerId);
    if (!alt) return;
    const neu = { x: e.clientX, y: e.clientY };
    zeiger.set(e.pointerId, neu);
    const r = svg.getBoundingClientRect();
    if (zeiger.size === 1) {
      weg += Math.hypot(neu.x - alt.x, neu.y - alt.y);
      if (weg < 6 || vw >= KARTE_B - 0.5) return;
      if (!gezogen) { gezogen = true; try { svg.setPointerCapture(e.pointerId); } catch { /* egal */ } }
      vx -= ((neu.x - alt.x) / r.width) * vw; vy -= ((neu.y - alt.y) / r.width) * vw;
      setzen();
    } else if (zeiger.size === 2) {
      gezogen = true;
      const [a, b] = [...zeiger.values()];
      const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      if (abstand0 > 0) { const [ux, uy] = zuKarte((a!.x + b!.x) / 2, (a!.y + b!.y) / 2); zoom(d / abstand0, ux, uy); }
      abstand0 = d;
    }
  });
  const ende = (e: PointerEvent) => { zeiger.delete(e.pointerId); if (zeiger.size < 2) abstand0 = 0; };
  svg.addEventListener('pointerup', ende);
  svg.addEventListener('pointercancel', ende);
  svg.addEventListener('click', (e) => { if (gezogen) { e.stopImmediatePropagation(); e.preventDefault(); gezogen = false; } }, true);
  svg.addEventListener('wheel', (e) => {
    if (!e.ctrlKey && vw >= KARTE_B - 0.5) return;
    e.preventDefault();
    const [ux, uy] = zuKarte(e.clientX, e.clientY);
    zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, ux, uy);
  }, { passive: false });
  const knopf = (t: string, l: string, f: () => void) => h('button', { class: 'klein', type: 'button', 'aria-label': l, title: l, onclick: f }, t);
  const leiste = h('div', { class: 'zoomleiste' },
    knopf('+', 'Hineinzoomen', () => zoom(1.5)), knopf('−', 'Herauszoomen', () => zoom(1 / 1.5)), knopf('⟲', 'Ganze Karte', () => { mitte = undefined; start(); }));
  const huelle = h('div', { class: 'zoomhuelle' }, svg, leiste);
  let gestartet = false;
  new ResizeObserver(() => { if (!gestartet) { gestartet = true; start(); } else setzen(); }).observe(svg as unknown as Element);
  return huelle;
}
