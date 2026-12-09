/** Routenkarte: Punkte antippen, Länder- und Zollregeln, GO mit Versicherung und Sabotage (docs/spec/route.md). */
import { ware } from '../../engine/auftraege';
import { fahren, sabotagePruefen } from '../../engine/fahrt';
import { landName, stadt } from '../../engine/karte';
import { fahrtPruefen, MAX_PUNKTE, punktHinzufuegen, routeBeginnen, type Punkt, type Route } from '../../engine/route';
import type { App } from '../app';
import { auswahl, meldung, zweiKnoepfe } from '../dialog';
import { h } from '../dom';
import { geld, zahl } from '../format';
import { karte } from '../karte';
import { fahrtbericht } from './bericht';
import { zumMenue } from './menue';

let route: Route | null = null;
let fuerAuftrag: unknown = null;

function neu(app: App): void {
  route = routeBeginnen(app.s).route;
  fuerAuftrag = app.s.auftraege[app.s.auftragWahl ?? -1] ?? null;
}

/** Route aus Punkten neu aufbauen (für „Rückgängig“). */
function nachspielen(app: App, punkte: Punkt[]): void {
  neu(app);
  for (const p of punkte) {
    const e = punktHinzufuegen(app.s, route!, p);
    if (e.ok) route = e.route;
  }
}

async function hinzufuegen(app: App, p: Punkt): Promise<void> {
  const e = punktHinzufuegen(app.s, route!, p);
  if (e.ok) route = e.route;
  else await app.hinweise(e.meldungen); // Route bleibt erhalten (DEV-009)
  app.zeichnen();
}

export function routenkarte(app: App): HTMLElement {
  const s = app.s, r = app.r, sp = app.ich;
  const a = s.auftraege[s.auftragWahl ?? -1];
  if (!route || fuerAuftrag !== a) neu(app);
  const rt = route!;
  const imRoute = new Set(rt.punkte.filter((p) => p.art === 'stadt').map((p) => p.nr));
  const standortNr = sp.standorte[s.platz];
  const punkte = [
    ...r.karte.zoll.map((z) => ({ id: `z${z.nr}`, x: z.x, y: z.y, art: 'zoll' as const, name: z.ort ? `Zoll ${z.ort}` : `Zollstation ${z.nr}`,
      wahl: () => hinzufuegen(app, { art: 'zoll', nr: z.nr }) })),
    ...r.karte.staedte.map((c) => ({
      id: `s${c.nr}`, x: c.x, y: c.y, art: (c.nr === standortNr ? 'standort' : 'stadt') as 'standort' | 'stadt', name: c.name,
      klasse: [a && c.nr === a.von ? 'von' : '', a && c.nr === a.nach ? 'nach' : '', imRoute.has(c.nr) ? 'inroute' : '', c.nr === standortNr ? 'heimat' : '']
        .filter(Boolean).join(' ') || undefined,
      wahl: () => hinzufuegen(app, { art: 'stadt', nr: c.nr }),
    })),
  ];
  const linie = [rt.start, ...rt.punkte];
  const name = (p: Route['punkte'][number]) => (p.art === 'zoll' ? 'ZOLL' : stadt(r.karte, p.nr).name);
  const w = a ? ware(s, a.ware) : null;
  const geladen = a ? rt.punkte.some((p) => p.art === 'stadt' && p.nr === a.von) : false;
  const geliefert = a ? rt.punkte.some((p) => p.art === 'stadt' && p.nr === a.nach) : false;

  const panel = h('aside', { class: 'seitenleiste' },
    a && w ? h('div', { class: 'papier auftragskopf' },
      h('div', null, h('b', null, w.name), ' · ', r.lkw[a.lkwTyp - 1]!.name),
      h('div', { class: 'strecke' }, h('span', { class: `marke von ${geladen ? 'ok' : ''}` }, stadt(r.karte, a.von).name), ' → ',
        h('span', { class: `marke nach ${geliefert ? 'ok' : ''}` }, stadt(r.karte, a.nach).name)),
      h('div', { class: 'blass' }, `Wert ${geld(r, a.wert)} · Angebot ${geld(r, a.angebot)}`)) : null,
    h('div', { class: 'papier routeninfo' },
      h('div', { class: 'zeile' }, h('b', null, `${zahl(rt.km)} km`), h('span', { class: 'blass' }, `${rt.punkte.length}/${MAX_PUNKTE} Punkte`),
        h('span', { class: 'rechts blass' }, 'Land: ', h('b', null, landName(r.karte, rt.land) || '–'))),
      h('ol', { class: 'punktliste' },
        h('li', { class: 'start' }, `Start: ${standortNr != null ? stadt(r.karte, standortNr).name : '(kein Standort)'}`),
        rt.punkte.map((p) => h('li', { class: p.art }, name(p), h('small', null, ` ${p.km} km`)))),
      h('p', { class: 'blass klein' }, r.id === 'heute'
        ? 'Innerhalb der EU kein Zoll. In die Schweiz, nach Serbien und nach Kaliningrad nur über eine Zollstation an dieser Grenze.'
        : 'Jeder Grenzübertritt nur über eine Zollstation: Stadt → Zoll → Stadt im Nachbarland.')),
    h('div', { class: 'knoepfe routenknoepfe' },
      h('button', { onclick: () => { route = null; zumMenue(app); } }, 'Zurück'),
      h('button', { onclick: () => { neu(app); app.zeichnen(); }, disabled: !rt.punkte.length }, 'Neu'),
      h('button', { onclick: () => { nachspielen(app, rt.punkte.slice(0, -1).map((p) => ({ art: p.art, nr: p.nr }) as Punkt)); app.zeichnen(); }, disabled: !rt.punkte.length }, 'Rückgängig'),
      h('button', { class: 'haupt', 'data-fokus': 'go', onclick: () => go(app) }, 'GO')));

  return h('main', { class: 'seite kartenseite' },
    h('header', { class: 'kopfleiste' }, h('h1', null, 'Route'), h('span', { class: 'blass' }, `${sp.firma} · Kapital ${geld(r, sp.kapital)}`)),
    h('div', { class: 'kartenlayout' },
      h('div', { class: 'kartenspalte' }, karte({ regelsatz: s.regelsatz, punkte, linie, alleNamen: false })),
      panel));
}

async function go(app: App): Promise<void> {
  const s = app.s, r = app.r;
  const fehler = fahrtPruefen(s);
  if (fehler) return meldung(fehler.text, fehler.knopf);
  const a = s.auftraege[s.auftragWahl!]!;
  if (!route!.punkte.length) {
    const ok = await zweiKnoepfe('Die Route hat noch keinen Punkt.\nTrotzdem losfahren?', 'Losfahren|Abbruch', undefined, false);
    if (!ok) return;
  }
  const versichern = await zweiKnoepfe(`Wünschen Sie eine\nFrachtversicherung ?\nPreis: 5% des Transportwertes (${geld(r, Math.floor((a.wert * 5) / 100))})`, 'Herdamit|Abernein');
  let saboteur: number | null = null;
  if (s.spieler.length > 1) {
    const ja = !(await zweiKnoepfe('Möchte einer der werten\nMitspieler diese Fahrt\nSABOTIEREN ?', 'Nixda|Jawohlja'));
    if (ja) {
      const nr = await auswahl('*** SABOTAGE ***', s.spieler.map((p, i) => ({ text: `${i + 1}: ${p.name}`, wert: i, deaktiviert: i === s.aktiv, info: p.firma })),
        'Wer will Sabotieren ?');
      if (nr !== null) {
        const f = sabotagePruefen(s, nr);
        if (f) await meldung(f.text, f.knopf);
        else if (await zweiKnoepfe(`OK, ${s.spieler[nr]!.name}\nDieser Spaß kostet ${geld(r, r.sabotageKosten)}.`, 'HIER|Ach nee')) saboteur = nr;
      }
    }
  }
  const b = fahren(s, route!, { versichern, saboteur });
  route = null;
  app.speichern();
  app.zeige(fahrtbericht(b));
}
