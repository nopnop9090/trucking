# Rechte-Dokumentation

Stand: 09.12.2026. Dieses Dokument ist **keine Rechtsberatung**. Es sammelt Fakten, Quellen und offene Fragen, damit
eine rechtliche Prüfung vor der Veröffentlichung schnell möglich ist. Es wird bei jeder Übernahme oder Neuerstellung
von Inhalten fortgeschrieben.

## 1. Ausgangslage

- **Original:** „TRUCKING“ bzw. „Trans-Europa – The Trucking Game“, Version 1.0 vom 20.04.1988, von Martin Bormann.
  GFA-Basic, kompiliert, für Atari ST mit Monochrom-Monitor.
- **Verbreitung:** als Public-Domain-/Freeware-Programm auf mehreren PD-Serien, laut
  [atariuptodate.de](https://atariuptodate.de/en/10893/trans-europa-the-trucking-game): AM 023, GFA-Club 183,
  Poolware P 2004, Karstadt PD 239; Lizenzangabe dort „Freeware“. Die vorliegende Diskette stammt aus der
  Poolware-Serie (Diskettenkennung `PD_2004` in `NEODESK.DAT`).
- **Bedingungen des Originals:** Die Anleitung `TRUCKING.INF` trägt die Überschrift „TRUCKER PD-INFO“ und bittet am Ende
  um eine freiwillige Spende („der sich über eine Transitgebühr HIGHWAYmäßig freut“). Eine Klausel gegen kommerzielle
  Nutzung oder Veränderung ist in Anleitung und Programmtexten **nicht** enthalten (geprüft: alle Texte in
  `docs/original/extracted/`).
- „Public Domain“ bedeutete in der deutschen Heimcomputerszene der späten 1980er meist „frei kopierbar“, nicht
  Gemeinfreiheit im Rechtssinn. Das Urheberrecht des Autors besteht fort (Schutzdauer 70 Jahre nach Tod, § 64 UrhG).
- **Vorhaben:** Nicht-kommerzielles Browser-Remake, veröffentlicht mit Quellcode, Spielmechanik nachgebaut,
  Oberfläche und Karte neu gestaltet.

## 2. Bestandsaufnahme der Inhalte

| Inhalt | Herkunft | Verwendung im Remake (geplant) | Offene Frage |
|---|---|---|---|
| Spielidee, Regeln, Zahlenwerte | Bormann | Nachbau (`docs/spec/`, `data/*.json`) | F1 |
| Städte- und Warenlisten, Ereignistexte, Meldungen | Bormann | Übernahme, sprachlich unverändert | F1 |
| Bilder `*.PIC` (Titel, Karte, Standortkarte, LKW-Laden, Desktop), Sprites | Bormann | Nur Referenz; höchstens optionaler Retro-Modus | F2 |
| Karte im Remake | Neu gezeichnet aus Natural Earth 1:50m (Ländergrenzen) und 1:10m (Bundesländer für BRD/DDR); Natural Earth ist gemeinfrei (naturalearthdata.com, „public domain“) | `src/ui/karte_pfade.ts`, erzeugt mit `tools/map/make_karte.py`; die Geometrie ist so verzerrt, dass die 76 Städte auf ihren Originalpixeln liegen. Die Shapefiles selbst liegen nicht im Repository | – |
| Badge „Developed by AI, not by humans“ | notbyhumans.fyi; laut Website frei für private und kommerzielle Nutzung, einzige Bedingung: die Aussage muss zutreffen; Verlinkung erbeten | Unveränderte lokale Kopie in `public/badges/`, in der Fußzeile mit Link auf https://notbyhumans.fyi. Keine Anfrage an fremde Server beim Spielen | – |
| LKW-Grafiken, Icons, Gestaltung der Oberfläche | Neu für das Remake | Eigene SVGs (`src/ui/bildschirme/`, `tools/icons/icon.svg`) | – |
| Anleitung `TRUCKING.INF`, Titelbild `TITEL.PIC` | Bormann | Im Repository als Teil der Archivversion; Anschrift und Bankverbindung des Autors entfernt (im Text ersetzt, im Bild weiß überschrieben) | – |
| Spielstand `TRU.JUP`, Bestenliste `TRUCKER.HC` | Spieler der Archivdiskette | Im Repository; Vornamen der früheren Spieler durch ANNA und BERND ersetzt | – |
| Screenshots `grab0001/0002.png` | Emulator-Aufnahmen des Projektinhabers | Spielername im Bild durch ANNA ersetzt | – |
| Disassembly und Pseudocode von `TRUCKING.PRG` | Abgeleitet aus dem Original | Nur zur Analyse; nicht im Repository (wird per Skript in `build/` erzeugt) | F3 |
| TYCOON-Demo (Budgie UK / Filthy Rich Software), CITY | Fremde Programme auf derselben Diskette | **Nicht** übernommen | – |
| Emulator-Werkzeuge | Hatari (GPL), EmuTOS (GPL) | Nur zur Analyse | – |

## 3. Offene Fragen

- **F1:** Ist der Nachbau der Spielmechanik mit unveränderten Texten und Zahlen bei einem Freeware-Programm ohne
  Nutzungsbedingungen zulässig, wenn das Remake nicht kommerziell und quelloffen ist? Ist eine Kontaktaufnahme mit dem
  Autor sinnvoll (Einverständnis einholen)?
- **F2:** Dürfen die Originalbilder in einem optionalen Retro-Modus gezeigt werden?
- **F3:** Ist es unbedenklich, die Werkzeuge zur Rückübersetzung zu veröffentlichen (ohne die erzeugte Disassembly)?

## 4. Maßnahmen

- Urheberschaft wird in README, Titelbildschirm und Fußzeile genannt.
- Keine personenbezogenen Daten im Repository (siehe Tabelle).
- Die Diskettenbeigaben anderer Autoren sind entfernt.
