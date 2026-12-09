/** Fahrt: Versicherung, Sabotage, Pannen, Strafen, Zoll, Maut, Ereignisse, Abrechnung (docs/spec/fahrt.md). */
import { entfernung, stadt } from './karte';
import { lkwEntfernen, lkwTyp, zustand } from './lkw';
import type { Meldung } from './meldung';
import { bericht, ereignis, hinweis } from './meldung';
import { geld } from './regelsatz';
import type { Route } from './route';
import { fahrtPruefen } from './route';
import { dieselpreisWuerfeln, nachAktion, type NachAktion } from './spiel';
import type { Spiel } from './zustand';
import { amZug, gewaehlterAuftrag, lkwAmPlatz, regeln } from './zustand';
import { ware } from './auftraege';

export interface FahrtOptionen {
  /** Frachtversicherung „5 % des Transportwertes“ */
  versichern: boolean;
  /** Mehrspieler: Index des Mitspielers, der sabotieren will (nach „Jawohlja“ und „HIER“), sonst null */
  saboteur?: number | null;
}

/** 0 = keine Sabotage, 1 = erfolgreich, 2 = fehlgeschlagen */
export type SabotageStand = 0 | 1 | 2;

export interface FahrtErgebnis {
  geladen: boolean;
  geliefert: boolean;
  /** fahrtbeendendes Ereignis (20, 21, 23, 24, 25) oder null */
  ereignis: number | null;
  abgeschleppt: boolean;
  stillgelegt: boolean;
  sabotage: SabotageStand;
  /** ausgezahlte Frachtrate vor Steuer, 0 wenn keine */
  fracht: number;
  /** gefahrene km einschließlich Rückfahrt (0 bei Ereignis 21) */
  km: number;
  kapitalAenderung: number;
}

export interface Fahrtbericht {
  meldungen: Meldung[];
  ergebnis: FahrtErgebnis;
  nach: NachAktion;
}

/** Ereignisse, mit denen die Fahrt endet. */
const ENDE = new Set([20, 21, 23, 24, 25]);

/** „Machst du Witze? Ohne Geld keine Sabotage!“, wenn Dispokredit > Kapital − 15 000 `[0x6e3c]`. */
export function sabotagePruefen(spiel: Spiel, saboteur: number): Meldung | null {
  const s = spiel.spieler[saboteur];
  if (!s || saboteur === spiel.aktiv) return hinweis('Ungültige Spielernummer');
  if (s.dispo > s.kapital - regeln(spiel).sabotageReserve) {
    return hinweis(`Hey, ${s.name}\n \nMachst du Witze ?\nOhne Geld keine Sabotage !`, 'Na gut');
  }
  return null;
}

function ereignisText(spiel: Spiel, id: number | string): string[] {
  return regeln(spiel).ereignisTexte.find((e) => e.id === id)?.zeilen ?? [];
}

/**
 * Fahrt nach GO `[0x694c]`–`[0xa5c8]`. Die Abfragen (Versicherung, Sabotage) beantwortet die Oberfläche vorher.
 * Danach läuft der Zugablauf (`nachAktion`), sein Ergebnis steht in `nach`.
 */
export function fahren(spiel: Spiel, route: Route, opt: FahrtOptionen): Fahrtbericht {
  const fehler = fahrtPruefen(spiel);
  if (fehler) throw new Error(fehler.text);
  const r = regeln(spiel);
  const g = (n: number) => geld(r, n);
  const sp = amZug(spiel);
  const kapitalVorher = sp.kapital;
  const a = gewaehlterAuftrag(spiel)!;
  const typ = a.lkwTyp;
  const t = lkwTyp(spiel, typ);
  const l = lkwAmPlatz(spiel, typ)!;
  const standortNr = sp.standorte[spiel.platz]!;
  const standortStadt = stadt(r.karte, standortNr);
  const out: Meldung[] = [];
  const zahlen = (betrag: number, jackpot: boolean) => {
    sp.kapital -= betrag;
    if (jackpot) spiel.jackpot += betrag;
  };

  // 1. Vorbereitung
  l.gefahren = true;
  const versichert = opt.versichern;
  if (versichert) zahlen(Math.floor((a.wert * 5) / 100), true);

  let sabotage: SabotageStand = 0;
  let saboteur: number | null = null;
  if (spiel.spieler.length > 1) {
    const nr = opt.saboteur;
    if (nr != null) {
      const f = sabotagePruefen(spiel, nr);
      if (f) out.push(f);
      else {
        saboteur = nr;
        sabotage = spiel.rng.random(20) > 10 ? 1 : 2;
        spiel.spieler[nr]!.kapital -= r.sabotageKosten;
        spiel.jackpot += r.sabotageJackpot;
      }
    }
  } else if (spiel.rng.random(200) < 100) {
    // Einzelspiel: der ATARI sabotiert, bezahlt wird niemand `[0x7044]`
    spiel.jackpot += r.sabotageJackpot;
    sabotage = 2;
    if (spiel.rng.random(200) < 100) sabotage = 1;
  }

  const w = ware(spiel, a.ware);
  out.push(
    bericht('FAHRTBERICHT'),
    bericht(`Firma       : ${sp.firma}`),
    bericht(`LKW         : ${t.name}`),
    bericht(`Standort    : ${standortStadt.name}`),
    bericht(`Fracht      : ${w.name}`),
    bericht(`von         : ${stadt(r.karte, a.von).name}`),
    bericht(`nach        : ${stadt(r.karte, a.nach).name}`),
    bericht(`Wert        : ${g(a.wert)}`),
    bericht(`Angeb.      : ${g(a.angebot)}`),
  );

  const zoll = Math.floor(a.wert / 100);
  dieselpreisWuerfeln(spiel);
  const letzterPunkt = route.punkte[route.punkte.length - 1] ?? route.start;
  const rueckKm = entfernung(letzterPunkt, standortStadt);
  const rueckKosten = Math.floor((t.verbrauch * rueckKm * spiel.dieselCent) / 10000);
  const maut = r.mautCentProKm?.[typ - 1] ?? 0;
  let tank = t.tank;
  let verbraucht = 0;
  let geladen = false;
  let geliefert = false;
  let strecke = 0;
  let ende: number | null = null;
  let abgeschleppt = false;
  let stillgelegt = false;

  const z = zustand(l);
  if (z.kmStufe === 5 || z.tuev === 8 || z.reifen === 8) {
    out.push(
      bericht('Dieser LKW wird mit sofortiger'),
      bericht('Wirkung Stillgelegt, weil'),
      bericht('er eine erhebliche Gefahr für'),
      bericht('den Straßenverkehr darstellt.'),
    );
    stillgelegt = true;
    ende = 21;
  }
  const reifen10 = z.reifen * 10;
  const tuev10 = z.tuev * 10;
  const km10 = z.kmStufe * 10;

  // 2. Je Routenpunkt
  for (let i = 0; ende === null && i < route.punkte.length; i++) {
    const p = route.punkte[i]!;
    const diesel = Math.floor((t.verbrauch * p.km) / 100);
    if (spiel.rng.random(Math.max(p.km, 1)) > 200) {
      const kosten = r.betrag(25 + spiel.rng.random(typ * 25));
      out.push(bericht('# REIFENPANNE #'), bericht(`Kosten : ${g(kosten)}`));
      zahlen(kosten, true);
      l.verschleiss += 1;
    }
    tank -= diesel;
    verbraucht += diesel;
    while (tank <= 0) {
      out.push(bericht(`* DIESELVERBRAUCH * ${verbraucht} l`));
      if (l.vorrat >= verbraucht) {
        l.vorrat -= verbraucht;
        tank += verbraucht;
        verbraucht = 0;
      } else {
        out.push(
          bericht('* Es ist nicht genug Diesel vorrätig,'),
          bericht('* um den nächsten Ort zu erreichen.'),
          bericht(`* Abschleppkosten : ${g(r.abschleppKosten)}`),
        );
        zahlen(r.abschleppKosten, true);
        l.vorrat = 0;
        verbraucht = 0;
        abgeschleppt = true;
        break;
      }
    }
    if (abgeschleppt) break;

    if (reifen10 > spiel.rng.random(100) && reifen10 > 30) {
      const strafe = r.betrag(typ * reifen10);
      out.push(bericht(`~ Miese REIFEN - Strafe : ${g(strafe)}`));
      zahlen(strafe, true);
    }
    if (tuev10 > spiel.rng.random(100) && tuev10 > 40) {
      const strafe = r.betrag(typ * tuev10);
      out.push(bericht(`> LKW - Ordnungsstrafe  : ${g(strafe)}`));
      zahlen(strafe, true);
    }
    if (km10 > 20 && km10 > spiel.rng.random(100)) {
      // Klammerung des letzten Summanden unsicher (fahrt.md)
      const basis = spiel.rng.random(500) + 100;
      const kosten = r.betrag(basis + spiel.rng.random(15) * km10 + 1);
      out.push(bericht(`^ Motorschaden      : ${g(kosten)}`));
      zahlen(kosten, true);
    }

    if (p.art === 'zoll') {
      const betrag = geladen ? zoll : 0;
      out.push(bericht(`${i + 1}. Ziel : ZOLL ${r.waehrung}: ${betrag}`));
      zahlen(betrag, true);
    } else {
      out.push(bericht(`${i + 1}. Ziel : ${stadt(r.karte, p.nr).name}   ${p.km} Km`));
      if (p.nr === a.von) geladen = true;
      if (p.nr === a.nach) geliefert = true;
    }
    strecke += p.km;
    if (maut > 0 && p.km > 0) {
      const m = Math.floor((p.km * maut) / 100);
      out.push(bericht(`  Maut : ${g(m)}`));
      zahlen(m, true);
    }

    if (i === route.punkte.length - 1) break;

    const e = spiel.rng.random(70);
    if (e >= 20 && e <= 31) {
      out.push(ereignis(ereignisText(spiel, e)));
      if (e === 22) zahlen(r.ersatzfahrer, true);
      else if (e === 26) l.verschleiss += 112;
      else if (e === 27) l.tacho += spiel.rng.random(500) + 100;
      else if (e === 28) {
        l.verschleiss += 24;
        const kosten = r.betrag(spiel.rng.random(600) + 200);
        out.push(bericht(`Kosten : ${g(kosten)}`));
        zahlen(kosten, true);
      } else if (e === 29) {
        const strafe = r.betrag(spiel.rng.random(500) + 120);
        out.push(bericht(`Strafe : ${g(strafe)}`));
        zahlen(strafe, true);
      } else if (e === 30) sp.kapital += r.fundAnteil;
      else if (e === 31) zahlen(r.walzerStrafe, false);
      if (ENDE.has(e)) ende = e;
    }
  }

  // 3. Abrechnung `[0x8f06]`
  out.push(bericht('-------------------------------------'));
  const haftung = () => {
    if (versichert) out.push(bericht('Die Ladung ist versichert'));
    else sp.kapital -= a.wert;
  };
  const keineFracht = () => out.push(bericht('* Sie erhalten keine Frachtgebühr !'));
  /** `[0xa5d2]`: fehlgeschlagene Sabotage gilt als nicht durchgeführt, danach keine Sabotage mehr. */
  const sabotageErledigt = () => {
    if (sabotage === 2) out.push(ereignis(ereignisText(spiel, 'sabotage_abgebrochen')));
    sabotage = 0;
  };
  let fracht = 0;
  let laufendeKosten = true;
  let rueckfahrt = true;
  const sabotageAmAnfang = sabotage;

  if (ende === 20 || ende === 24 || ende === 25) {
    haftung();
    keineFracht();
    sabotageErledigt();
    rueckfahrt = false;
  } else if (ende === 21) {
    haftung();
    lkwEntfernen(spiel, typ, true);
    keineFracht();
    rueckfahrt = false;
    laufendeKosten = false;
  } else if (abgeschleppt) {
    keineFracht();
    rueckfahrt = false;
  } else {
    if (ende === 23) {
      l.verschleiss = 0;
      l.tacho = 0;
      l.reifenKm = 0;
      geladen = true;
      geliefert = true;
    } else if (!geladen && geliefert) {
      const strafe = Math.floor(a.wert / 10);
      out.push(bericht('* Sie sind ohne Fracht gefahren !'), bericht('* Strafe : 10 % des Warenwertes !'), bericht(g(strafe)));
      zahlen(strafe, true);
      sabotageErledigt();
    } else if (geladen && !geliefert) {
      out.push(
        bericht('* Sie haben an die falsche Adresse'),
        bericht('* geliefert. Sie haften in Höhe des'),
        bericht('* Warenwertes !'),
      );
      sp.kapital -= a.wert;
      sabotageErledigt();
    } else if (!geladen && !geliefert) {
      const strafe = Math.floor((a.wert * 15) / 100);
      out.push(
        bericht('* Hoffentlich hatten Sie Spaß an der'),
        bericht('* Rundreise - so ganz ohne Ladung.'),
        bericht('* Strafe : 15 % des Warenwertes !'),
        bericht(g(strafe)),
      );
      zahlen(strafe, true);
      sabotageErledigt();
    }
  }

  if (rueckfahrt) {
    out.push(bericht(`RÜCKFAHRT-KOSTEN : ${g(rueckKosten)}   Für ${rueckKm} Km`));
    sp.kapital -= rueckKosten;
    if (maut > 0 && rueckKm > 0) {
      const m = Math.floor((rueckKm * maut) / 100);
      out.push(bericht(`  Maut : ${g(m)}`));
      zahlen(m, true);
    }
    if (sabotage === 1) {
      out.push(ereignis(ereignisText(spiel, 'sabotage_erfolg')));
      if (saboteur !== null) {
        spiel.spieler[saboteur]!.kapital += Math.floor(a.angebot / 2);
        spiel.jackpot += Math.floor(a.angebot / 4);
      }
    } else {
      if (sabotage === 2) out.push(ereignis(ereignisText(spiel, 'sabotage_fehlschlag')));
      if (geladen && geliefert) {
        fracht = a.angebot;
        sp.kapital += fracht;
        const satz = spiel.rng.random(20) + 1;
        const steuer = Math.floor((a.angebot * satz) / 100);
        out.push(bericht(`Steuerabzug : ${satz} % der Frachtrate`), bericht(g(steuer)));
        zahlen(steuer, true);
      }
    }
  }

  if (laufendeKosten) {
    sp.kapital -= Math.floor((t.tank * spiel.dieselCent) / 100);
    // Rückfahrt-km zählen auch nach abgebrochener Fahrt `[0xa3da]`
    strecke += rueckKm;
    l.tacho += strecke;
    l.reifenKm += strecke;
    l.verschleiss += Math.floor(strecke / t.kmh);
    l.vorrat = Math.max(0, l.vorrat - verbraucht);
  }
  out.push(bericht('KLICK MAUS'));
  spiel.fahrt += 1;

  const ergebnis: FahrtErgebnis = {
    geladen,
    geliefert,
    ereignis: ende,
    abgeschleppt,
    stillgelegt,
    sabotage: sabotageAmAnfang,
    fracht,
    km: laufendeKosten ? strecke : 0,
    kapitalAenderung: sp.kapital - kapitalVorher,
  };
  return { meldungen: out, ergebnis, nach: nachAktion(spiel) };
}
