# Plan: TRUCKING im Browser

**Ziel:** „TRUCKING – Trans-Europa, The Trucking Game“ (Atari ST, 1988, Martin Bormann) im Browser spielbar machen,
auf Desktop, Tablet und Smartphone. So nah wie möglich am Original (Regeln, Abläufe, Zahlen, Texte), mit neuer,
sauberer Oberfläche. Zusätzlich ein umschaltbarer Modus „Heute“ mit Euro und heutigen Grenzen.

Vorbild ist das Remake von „Knack den Tresor“ (gleiches Vorgehen, gleiche Werkzeuge).

## Grundsätze

1. **Original zuerst.** Jede Regel verweist auf eine Quelle im Original (Adresse im Programm, DATA-Eintrag, Anleitung, Screenshot).
2. **Abweichungen sind Entscheidungen** und stehen in [DEVIATIONS.md](DEVIATIONS.md).
3. **Regeln getrennt von der Oberfläche.** Die Engine ist ein testbares Modul ohne UI.
4. **Reproduzierbar.** Zufall über einen festen Seed.
5. **Mobil von Anfang an.** Jeder Bildschirm wird für schmale Displays und Touch entworfen, nicht nachträglich angepasst.

## Schritt 1: Original verstehen und festhalten

- Disketteninhalt in [`original/TRUCKING`](../original/TRUCKING), Beschreibung in [`docs/original/README.md`](original/README.md).
- Werkzeuge: Texte und DATA-Zeilen extrahieren, Disassembly, Pseudocode-Übersetzer (`tools/`).
- Regeln in [`docs/spec/`](spec/README.md), Zahlen in [`data/*.json`](../data).
- Offene, als **unsicher** markierte Stellen im Emulator (Hatari mit EmuTOS, ST-High) prüfen und Screenshots aller
  Bildschirme ablegen (`docs/original/screens/`).
- Rechtliche Bestandsaufnahme in [LEGAL.md](LEGAL.md).

**Stand:** Regeln und Daten sind aus dem Programm gelesen. Im Emulator bestätigt: Startwerte, Standort, LKW-Kauf, Aufträge, km-Formel, Zollregel. Offen: die als **unsicher** markierten Stellen und eine vollständige Testfahrt.

## Schritt 2: Engine mit Tests

- TypeScript, Vite, Vitest; reines Logikmodul `src/engine/`.
- Systeme: Spieler und Züge, Standorte, LKW (Kauf, Verkauf, Zustand, Reifen, Check-up), Diesel, Aufträge, Route
  (Länder, Zoll, km), Fahrt (Pannen, Strafen, Ereignisse, Versicherung, Sabotage, Abrechnung), Jackpot und Rennen,
  Punkte, Titel, Bestenliste, Spielstand (JSON, im Browser).
- **Regelsatz umschaltbar** beim Spielstart, je Spiel fest:
  - **Original 1988:** DM, Städte und Grenzen von 1988, Zoll an allen Grenzen, alle Zahlen wie im Original.
  - **Heute:** Euro, heutige Grenzen und Ortsnamen (z. B. Gdańsk statt Danzig, Szczecin statt Stettin, Kaliningrad statt Königsberg, keine DDR,
    Tschechien und Slowakei, Nachfolgestaaten Jugoslawiens). Zoll nur noch an echten heutigen Zollgrenzen
    (Schweiz, Serbien, Russland/Kaliningrad usw.); als Ersatz eine **LKW-Maut pro Kilometer**. Beträge werden in Euro
    umgerechnet (Kurs 1,95583) und auf glatte Werte gerundet; Spielbalance über Tests gegen den Originalmodus sichern.
- Ein Test je Regel mit Verweis auf `docs/spec/`.

## Schritt 3: Oberfläche für Desktop und Mobil

- Ohne Framework wie beim Tresor. Bildschirme: Titel und Spielstart, Hauptmenü, Standortkarte, LKW-Laden, Aufträge,
  Routenkarte, Fahrtbericht, LKW-Info, Spielerübersicht, Yuppi Hall, LKW-Rennen.
- **Karte neu gezeichnet** auf Grundlage von Natural Earth (gemeinfrei), in zwei Fassungen: Grenzen 1988 und heute.
  Städte nach geografischen Koordinaten; für den Originalmodus werden sie so abgebildet, dass die Pixelabstände
  (und damit die km) des Originals erhalten bleiben.
- Routenplanung per Tippen auf Städte und Zollstationen mit großen Trefferflächen, Zoom und Verschieben mit zwei
  Fingern, Rückgängig für den letzten Punkt.
- Schmale Layouts: Menü als Kachelraster, Aufträge als Karten, Tabellen als Listen.
- PWA mit Offline-Modus, Spielstände in localStorage mit Export als Datei.
- Optional: Original-Bilder als zuschaltbarer „Retro-Modus“, falls die Rechtelage das erlaubt (siehe LEGAL.md).

## Schritt 4: Abgleich und Veröffentlichung

- Referenzspiele im Emulator gegen die Engine prüfen (gleiche Größenordnungen, gleiche Meldungen).
- Abweichungen in DEVIATIONS.md vervollständigen.
- Statische Seite bauen, README mit Spielanleitung.

**Erledigt (09.12.2026):** Im Emulator nachgespielt (Start, Standort, LKW-Laden, Aufträge mit km, eine Fahrt mit
Panne, Strafe und Rückfahrt, Folgerunde mit Abgaben, Punkten und Jackpot): alle Zahlen und Texte passen. Dabei
gefunden und behoben: Punkte werden im Original bei jeder Rückkehr ins Hauptmenü neu berechnet, also schon beim
Start. Motorschaden-Formel und Bestenliste (nur nach Runde 10) im Maschinencode bestätigt. CI-Workflow für Tests und
Build, Pages-Workflow zum manuellen Veröffentlichen.

## Entscheidungen

| Datum | Entscheidung |
|---|---|
| 09.12.2026 | Browser-Remake nach dem Muster von „Knack den Tresor“; Mobil-Version von Anfang an. |
| 09.12.2026 | Original-Spielstände laden ist nicht nötig. |
| 09.12.2026 | Umschaltbarer Modus „Heute“ (Euro, heutige Karte). Zoll dort nur an echten Zollgrenzen, dafür Maut pro km. |
| 09.12.2026 | Fremde Programme der Diskette (TYCOON-Demo, CITY) gehören nicht zum Projekt. |

## Offene Fragen

- Höhe der Maut im Modus „Heute“ (Vorschlag: so bemessen, dass die durchschnittlichen Zollkosten einer Fahrt im
  Originalmodus ungefähr erhalten bleiben).
- Sollen bekannte Eigenheiten des Originals (z. B. Bestenliste nur nach Runde 10, Lieferung vor Abholung zählt) im
  Modus „Heute“ korrigiert werden?
