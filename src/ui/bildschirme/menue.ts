/** Hauptmenü mit Kopfkasten, Standortplätzen, LKW-Tabelle, Aufträgen und Aktionen (docs/spec/ablauf.md). */
import { auftraegeErzeugen, auftragWaehlen, ware } from '../../engine/auftraege';
import { eintragen } from '../../engine/bestenliste';
import { stadt } from '../../engine/karte';
import { checkUp, lkwInfo, reifenText, reifenWechseln, tanken, tuevText } from '../../engine/lkw';
import { dieselpreisWuerfeln, platzWaehlen, punkteBerechnen, titel as titelText, weiter, type NachAktion } from '../../engine/spiel';
import type { App } from '../app';
import { fenster, frage, meldung, zweiKnoepfe } from '../dialog';
import { h } from '../dom';
import { diesel, geld, zahl } from '../format';
import { autosaveLoeschen, bestenliste, bestenlisteSpeichern, exportieren, importieren } from '../speicher';
import { hall } from './hall';
import { laden } from './laden';
import { rennen } from './rennen';
import { routenkarte } from './route';
import { standortkarte } from './standorte';
import { titel } from './start';

/** Hauptmenü zeigen; wie im Original wird dabei ein neuer Dieselpreis gewürfelt `[0x2fd2]`. */
export function zumMenue(app: App): void {
  punkteBerechnen(app.s); // [0x2fd8] bei jeder Rückkehr ins Hauptmenü
  dieselpreisWuerfeln(app.s);
  app.speichern();
  app.zeige(menue);
}

/** Folgen einer Aktion zeigen: Rennen, Bestenliste, Spielerwechsel; danach Hauptmenü. */
export async function nachAktionZeigen(app: App, n: NachAktion): Promise<void> {
  app.speichern();
  if (n.rennen) await rennen(app, n.rennen);
  if (n.bestenliste) {
    const { liste, plaetze } = eintragen(bestenliste(app.s.regelsatz), app.s.spieler);
    bestenlisteSpeichern(app.s.regelsatz, liste);
    await new Promise<void>((weiterMachen) => app.zeige(hall(app.s.regelsatz, () => weiterMachen(), plaetze)));
  }
  if (n.spielerwechsel) {
    const sp = app.ich;
    const zeilen = [`Runde ${app.s.runde}: ${sp.name} (${sp.firma}) ist am Zug.`];
    if (n.zinsen) zeilen.push(`Kreditzinsen (2%): ${geld(app.r, n.zinsen)}`);
    if (n.abgaben) zeilen.push(`Abgaben pro Runde: ${geld(app.r, -n.abgaben)}`);
    if (app.s.spieler.length > 1 || n.zinsen || n.abgaben) await meldung(zeilen.join('\n'), 'Los geht’s');
  }
  zumMenue(app);
}

export function menue(app: App): HTMLElement {
  const s = app.s, sp = app.ich, r = app.r;
  const standortName = (p: number) => { const n = sp.standorte[p]; return n == null ? 'frei' : stadt(r.karte, n).name; };

  const kopf = h('button', { class: 'kopfkasten', onclick: () => uebersicht(app), title: 'Übersicht aller Unternehmer' },
    h('div', { class: 'wer' }, h('b', null, sp.firma), h('span', null, sp.name)),
    h('dl', null,
      h('dt', null, 'Kapital'), h('dd', { class: sp.kapital < 0 ? 'rot' : '' }, geld(r, sp.kapital)),
      h('dt', null, 'Dispokredit bis'), h('dd', null, geld(r, sp.dispo)),
      h('dt', null, 'Abgaben pro Runde'), h('dd', null, geld(r, sp.abgaben)),
      h('dt', null, 'Kreditzinsen (2%)'), h('dd', null, geld(r, sp.zinsen))),
    h('dl', { class: 'zaehler' },
      h('dt', null, 'Runde'), h('dd', null, String(s.runde)),
      h('dt', null, 'Spieler'), h('dd', null, `${s.aktiv + 1}/${s.spieler.length}`),
      h('dt', null, 'Auftrag'), h('dd', null, `${s.auftragZaehler}/3`),
      h('dt', null, 'LKWs'), h('dd', null, String(sp.anzahlLkw)),
      h('dt', null, 'Fahrt'), h('dd', null, String(s.fahrt))));

  const plaetze = h('div', { class: 'plaetze', role: 'group', 'aria-label': 'Standortplatz wählen' },
    [0, 1, 2, 3].map((p) => h('button', { class: `platz ${s.platz === p ? 'an' : ''} ${sp.standorte[p] == null ? 'frei' : ''}`, 'aria-pressed': String(s.platz === p),
      'data-fokus': `platz${p}`, onclick: () => { platzWaehlen(s, p); dieselpreisWuerfeln(s); app.zeichnen(); } },
      h('small', null, `Standort ${p + 1}`), standortName(p))));

  const lkwZeilen = r.lkw.map((t) => {
    const l = sp.lkw[s.platz]![t.nr - 1];
    return h('tr', { class: l ? '' : 'leer' },
      h('td', null, l ? h('button', { class: 'link', onclick: () => infoZeigen(app, t.nr), 'data-fokus': `info${t.nr}` }, t.name) : t.name),
      h('td', null, l ? (l.gefahren ? '1 *' : '1') : '0'),
      h('td', { class: 'z' }, l ? `${zahl(l.vorrat)} l` : '–'),
      h('td', { class: 'z' }, l ? `${zahl(l.tacho)} km` : '–'),
      h('td', null, l ? h('button', { class: 'klein', 'data-fokus': `tank${t.nr}`, title: `Eine Tankfüllung (${t.tank} l) für ${geld(r, Math.floor((t.tank * s.dieselCent) / 100))}`,
        onclick: async () => { const e = tanken(s, t.nr); await app.hinweise(e.meldungen); dieselpreisWuerfeln(s); app.speichern(); app.zeichnen(); } }, 'Tanken') : null));
  });
  const lkwTabelle = h('section', { class: 'papier lkws' },
    h('div', { class: 'zeile' }, h('h2', null, `LKWs am Standort ${s.platz + 1}`), h('span', { class: 'blass rechts' }, 'Diesel: ', h('b', null, diesel(r, s.dieselCent)), ' je Liter')),
    h('table', null,
      h('thead', null, h('tr', null, h('th', null, 'LKW'), h('th', null, 'Besitz'), h('th', { class: 'z' }, 'Vorrat'), h('th', { class: 'z' }, 'Tacho'), h('th', null, ''))),
      h('tbody', null, lkwZeilen)),
    h('p', { class: 'blass klein' }, '* = in diesem Zug gefahren. Tanken kauft eine Tankfüllung Vorrat; jede Fahrt beginnt mit vollem Tank.'));

  const rechts = s.auftraege.length
    ? h('section', { class: 'papier auftraege' }, h('h2', null, 'Aufträge'),
      h('div', { class: 'auftragsliste' }, s.auftraege.map((a, i) => {
        const w = ware(s, a.ware);
        return h('button', { class: `auftrag ${s.auftragWahl === i ? 'an' : ''}`, 'aria-pressed': String(s.auftragWahl === i), 'data-fokus': `auftrag${i}`,
          onclick: () => { auftragWaehlen(s, i); app.zeichnen(); } },
          h('div', { class: 'ware' }, h('b', null, w.name), h('span', null, r.lkw[a.lkwTyp - 1]!.name)),
          h('div', { class: 'strecke' }, `${stadt(r.karte, a.von).name} → ${stadt(r.karte, a.nach).name}`, h('small', null, ` ca. ${zahl(a.km)} km`)),
          h('div', { class: 'betraege' }, h('span', null, 'Wert ', h('b', null, geld(r, a.wert))), h('span', null, 'Angebot ', h('b', null, geld(r, a.angebot)))));
      })),
      h('p', { class: 'blass klein' }, s.auftragWahl === null ? 'Auftrag antippen, dann ROUTE planen.' : 'Gewählt. Jetzt ROUTE planen.'))
    : h('section', { class: 'papier stand' },
      h('dl', null,
        h('dt', null, 'Bisher erreichte Punkte'), h('dd', null, zahl(sp.punkte)),
        h('dt', null, 'Titel'), h('dd', null, titelText(sp.lkwPunkte)),
        h('dt', null, 'JACKPOT'), h('dd', null, geld(r, s.jackpot)),
        h('dt', null, 'LKW-Rennen ab'), h('dd', null, geld(r, s.rennenAb))));

  const aktion = (text: string, info: string, f: () => void, haupt = false) =>
    h('button', { class: `aktion ${haupt ? 'haupt' : ''}`, onclick: f, 'data-fokus': `a-${text}` }, h('b', null, text), h('small', null, info));
  const aktionen = h('nav', { class: 'aktionen' },
    aktion('AUFTRÄGE', 'vier neue Aufträge', async () => {
      const e = auftraegeErzeugen(s);
      await app.hinweise(e.meldungen);
      app.speichern();
      app.zeichnen();
    }, !s.auftraege.length),
    aktion('ROUTE', 'Route planen und losfahren', async () => {
      if (s.auftragWahl === null) return meldung('Eine Festlegung der Route\nohne Auftrag ist nicht\nmöglich !!', 'Na gut');
      app.zeige(routenkarte);
    }, s.auftragWahl !== null),
    aktion('STANDORTE', 'setzen, umziehen, aufgeben', () => app.zeige(standortkarte)),
    aktion('LKW', 'kaufen und verkaufen', () => app.zeige(laden)),
    aktion('WEITER', `Zug beenden (${geld(r, r.weiterKosten)})`, async () => {
      const ok = await zweiKnoepfe(`Zug beenden? WEITER kostet ${geld(r, r.weiterKosten)},\ndavon ${geld(r, r.weiterJackpot)} in den Jackpot.`, 'WEITER|Abbruch');
      if (ok) await nachAktionZeigen(app, weiter(s));
    }),
    aktion('YUPPI HALL', 'Bestenliste', () => app.zeige(hall(s.regelsatz, () => app.zeige(menue)))),
    aktion('SPIEL', 'speichern, laden, beenden', () => spielMenue(app)));

  return h('main', { class: 'menue' },
    h('header', { class: 'menuekopf' }, kopf),
    h('section', { class: 'standortleiste' }, plaetze),
    h('div', { class: 'menuemitte' }, h('div', { class: 'links' }, lkwTabelle), h('div', { class: 'rechtsspalte' }, rechts)),
    aktionen);
}

async function infoZeigen(app: App, typ: number): Promise<void> {
  const s = app.s, r = app.r;
  const info = lkwInfo(s, typ);
  if (!info) return;
  app.speichern();
  const t = info.typ, l = info.lkw, z = info.zustand;
  const inhalt = h('div', { class: 'lkwinfo' },
    h('dl', null,
      h('dt', null, 'Tankinhalt'), h('dd', null, `${t.tank} l`),
      h('dt', null, 'Verbrauch'), h('dd', null, `${t.verbrauch} l/100 km`),
      h('dt', null, 'Abgaben'), h('dd', null, geld(r, t.abgabe)),
      h('dt', null, 'km/h'), h('dd', null, String(t.kmh)),
      h('dt', null, 'Radius'), h('dd', null, `${t.radius} km`),
      h('dt', null, 'Diesel-Vorrat'), h('dd', null, `${zahl(l.vorrat)} l (für ${zahl(info.fuerKm)} km)`),
      h('dt', null, 'Tacho'), h('dd', null, `${zahl(l.tacho)} km`),
      h('dt', null, 'Reifen'), h('dd', null, `${zahl(l.reifenKm)} km`),
      h('dt', null, 'Beurteilung TÜV'), h('dd', { class: z.tuev >= 6 ? 'rot' : '' }, tuevText(z.tuev)),
      h('dt', null, 'Beurteilung Reifen'), h('dd', { class: z.reifen >= 6 ? 'rot' : '' }, reifenText(z.reifen))),
    info.warnung ? h('p', { class: 'warnung' }, info.warnung) : null);
  if (info.stillgelegt) {
    await fenster(`Info LKW: ${t.name}`, inhalt, 'Klick Maus');
    app.zeichnen();
    return;
  }
  const wahl = await frage<'reifen' | 'checkup' | null>(inhalt, [
    { text: `REIFEN (${geld(r, info.reifenPreis)})`, wert: 'reifen' },
    { text: `CHECK-UP (${geld(r, info.checkupPreis)})`, wert: 'checkup' },
    { text: 'Zurück', wert: null, haupt: true, abbruch: true },
  ], `Info LKW: ${t.name}`, undefined, 'breit');
  if (wahl === 'reifen') reifenWechseln(s, typ, info.reifenPreis);
  if (wahl === 'checkup') checkUp(s, typ, info.checkupPreis);
  app.speichern();
  app.zeichnen();
}

function uebersicht(app: App): void {
  const r = app.r;
  void fenster('Unternehmer', h('div', { class: 'tabellenhuelle' }, h('table', { class: 'uebersicht' },
    h('thead', null, h('tr', null, ['Name', 'Firma', 'Kapital', 'Kredit bis', 'LKWs', 'Standorte', 'Punkte'].map((t, i) => h('th', { class: i >= 2 ? 'z' : '' }, t)))),
    h('tbody', null, app.s.spieler.map((p, i) => h('tr', { class: i === app.s.aktiv ? 'an' : '' },
      h('td', null, p.name), h('td', null, p.firma), h('td', { class: 'z' }, geld(r, p.kapital)), h('td', { class: 'z' }, geld(r, p.dispo)),
      h('td', { class: 'z' }, String(p.anzahlLkw)), h('td', { class: 'z' }, String(p.anzahlStandorte)), h('td', { class: 'z' }, zahl(p.punkte))))))));
}

async function spielMenue(app: App): Promise<void> {
  const w = await frage<'export' | 'import' | 'neu' | 'ende' | null>(
    'Der Spielstand wird nach jeder Aktion automatisch im Browser gespeichert.', [
      { text: 'Als Datei speichern', wert: 'export' },
      { text: 'Datei laden', wert: 'import' },
      { text: 'NEU', wert: 'neu' },
      { text: 'END', wert: 'ende' },
      { text: 'NIX', wert: null, haupt: true, abbruch: true },
    ], '***   TRUCKING   ***  S P I E L');
  if (w === 'export') exportieren(app.s);
  if (w === 'import') {
    const sp = await importieren();
    if (!sp) return meldung('Die Datei ist kein Spielstand von TRUCKING.');
    app.spiel = sp;
    zumMenue(app);
  }
  if (w === 'neu' || w === 'ende') {
    const ok = await zweiKnoepfe('Das laufende Spiel wird beendet und gelöscht.', 'Beenden|Abbruch', undefined, false);
    if (!ok) return;
    autosaveLoeschen();
    app.spiel = null;
    app.zeige(titel);
  }
}

