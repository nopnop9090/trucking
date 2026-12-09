# TRUCKING – Browser-Remake

[![▶ Jetzt spielen](https://img.shields.io/badge/%E2%96%B6%20Jetzt%20spielen-im%20Browser-c3953a?style=for-the-badge)](https://nopnop9090.github.io/trucking/)

**[▶ Hier klicken und spielen: nopnop9090.github.io/trucking](https://nopnop9090.github.io/trucking/)** – läuft im Browser auf Desktop und Handy, ohne Installation.

![Routenplanung im Modus „Original 1988“](docs/screens/route.png)

Remake des Atari-ST-Wirtschaftsspiels „TRUCKING – Trans-Europa, The Trucking Game“ von Martin Bormann (1988,
als PD-Software/Freeware verbreitet) für den Browser, auf Desktop, Tablet und Smartphone. Als Spediteur kaufen bis zu fünf Spieler
LKWs, wählen Standorte, nehmen Aufträge an und planen Routen quer durch Mitteleuropa, mit Zoll, Pannen, Sabotage und
dem LKW-Rennen um den Jackpot.

**Stand:** Alle vier Schritte erledigt. Das Spiel ist im Browser spielbar, auf Desktop und Handy, als PWA auch
offline, umschaltbar zwischen „Original 1988“ (DM, Grenzen von 1988) und „Heute“ (Euro, heutige Karte, Maut).
Regeln und Zahlen sind im Emulator gegen das Original geprüft.

- [Plan](docs/PLAN.md)
- [Spielregeln des Originals](docs/spec/README.md)
- [Was über das Original bekannt ist](docs/original/README.md)
- [Abweichungen vom Original](docs/DEVIATIONS.md)
- [Rechtliche Bestandsaufnahme](docs/LEGAL.md)
- Archivversion: [`original/TRUCKING`](original/TRUCKING)

## Spielanleitung

**Ziel:** Möglichst viele Punkte sammeln. Punkte = LKW-Punkte × 1 500 + Kapital / 10 + 2 000 je Standort
(im Modus „Heute“ Kapital / 5). Nach der 10. Runde kommen die Unternehmer in die Bestenliste, die „Yuppi Hall“.

**Ablauf eines Zuges**
1. **STANDORTE:** Bis zu vier Standorte in den 26 Standortstädten eröffnen (Pauschale 10 000 DM bzw. 5 000 €,
   danach Abgaben je Runde). Zuerst einen Platz wählen, dann die Stadt auf der Karte antippen.
2. **LKW:** Am gewählten Standort LKWs kaufen, je Standort einen von jeder Marke (Midi-Truck, Street-Master,
   Big Mac, Uni-Trans). Größere LKWs fahren wertvollere Fracht, kosten aber mehr Abgaben und Diesel.
3. **AUFTRÄGE:** Vier Angebote ansehen (bis zu dreimal neu würfeln) und eines antippen. Jeder Auftrag verlangt
   eine bestimmte LKW-Marke.
4. **ROUTE:** Vom Standort zur Startstadt des Auftrags (dort wird geladen), dann zur Zielstadt (dort wird geliefert),
   höchstens 11 Punkte. Im Original geht es über jede Grenze nur über eine Zollstation (Kreis mit Strich), im Modus
   „Heute“ nur noch an den Grenzen zur Schweiz, zu Serbien und zu Kaliningrad, dafür kostet jeder km Maut.
5. **GO:** Auf Wunsch eine Frachtversicherung abschließen (5 % des Warenwerts), dann fahren. Unterwegs drohen
   Reifenpannen, Strafen für abgefahrene Reifen oder fehlenden TÜV, Motorschäden und Ereignisse. Im Spiel zu mehreren
   kann ein Mitspieler die Fahrt sabotieren. Der Fahrtbericht zeigt Frachtrate, Kosten und Ergebnis.
6. Jeder LKW fährt einmal pro Zug. **WEITER** beendet den Zug vorzeitig (10 000 DM, davon die Hälfte in den Jackpot).

**Tipps:** Diesel lohnt sich zu tanken, wenn der Preis niedrig ist. In der LKW-Info (Name des LKWs antippen) lassen
sich Reifen wechseln und ein Check-up machen. Strafen, Zoll und Pannen füllen den Jackpot. Ist er voll, gibt es das
LKW-Rennen: Alle Unternehmer und der ATARI fahren um den Jackpot.

**Bedienung:** Maus, Touch oder Tastatur. Auf der Karte wählt ein Tipp den nächstgelegenen Punkt; zoomen mit zwei
Fingern, Strg + Mausrad oder den Knöpfen am Kartenrand. Der Spielstand wird nach jeder Aktion im Browser gespeichert
und lässt sich unter SPIEL als Datei sichern. Als App installieren: im Browser-Menü „Zum Startbildschirm“ bzw.
„Installieren“; danach läuft das Spiel auch offline.

## Aufbau

- `original/TRUCKING/`: Disketteninhalt des Originals (ohne fremde Beigaben, ohne personenbezogene Daten).
- `docs/original/extracted/`: Texte und DATA-Zeilen aus `TRUCKING.PRG`.
- `data/*.json`: Spieldaten (Städte, Länder, Zoll, Waren, LKWs, Texte), erzeugt mit `tools/extract/make_data_json.py`.
- `docs/spec/`: Spielregeln mit Quellenangaben.
- `src/engine/`: Spiel-Engine ohne Oberfläche (Regelsätze in `regelsatz.ts`, Zugablauf in `spiel.ts`, Fahrt in `fahrt.ts`).
- `src/ui/`: Oberfläche ohne Framework (`bildschirme/` je Bildschirm, `karte.ts` mit Zoom, `stil.css`).
- `public/`: PWA-Manifest, Service Worker, Icons (erzeugt mit `tools/icons/render.mjs`), Badge.
- `tests/engine/`: Tests je Regel mit Verweis auf `docs/spec/`.
- `tools/map/`: Kartengenerator aus Natural Earth (`python3 tools/map/make_karte.py <ne-ordner> .`).
- `tools/`: Werkzeuge zur Extraktion und Rückübersetzung (siehe [docs/original/re/README.md](docs/original/re/README.md)).

## Entwickeln

```sh
npm install
npm run dev        # Entwicklungsserver
npm run build      # statische Seite in dist/
npm test           # Vitest
npm run typecheck  # TypeScript
```

## Veröffentlichen

`npm run build` erzeugt in `dist/` eine statische Seite mit relativen Pfaden; sie läuft in jedem Unterordner eines
Webservers. Für die PWA (Offline-Modus, Installation) ist HTTPS nötig.

GitHub Pages: Jeder Push auf `main` baut, testet und veröffentlicht die Seite automatisch
([`.github/workflows/pages.yml`](.github/workflows/pages.yml)); von Hand geht es unter *Actions → Pages → Run
workflow*. Voraussetzung: unter *Settings → Pages* ist als Quelle „GitHub Actions“ gewählt.
