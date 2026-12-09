# TRUCKING – Browser-Remake

Remake des Atari-ST-Wirtschaftsspiels „TRUCKING – Trans-Europa, The Trucking Game“ von Martin Bormann (1988,
Public Domain/Freeware) für den Browser, auf Desktop, Tablet und Smartphone. Als Spediteur kaufen bis zu fünf Spieler
LKWs, wählen Standorte, nehmen Aufträge an und planen Routen quer durch Mitteleuropa, mit Zoll, Pannen, Sabotage und
dem LKW-Rennen um den Jackpot.

**Stand:** Schritt 2 von 4 (Engine). Die Spielregeln laufen als TypeScript-Engine mit Tests, umschaltbar zwischen
„Original 1988“ (DM) und „Heute“ (Euro, heutige Karte, Maut). Die Oberfläche folgt in Schritt 3.

- [Plan](docs/PLAN.md)
- [Spielregeln des Originals](docs/spec/README.md)
- [Was über das Original bekannt ist](docs/original/README.md)
- [Abweichungen vom Original](docs/DEVIATIONS.md)
- [Rechtliche Bestandsaufnahme](docs/LEGAL.md)
- Archivversion: [`original/TRUCKING`](original/TRUCKING)

## Aufbau

- `original/TRUCKING/`: Disketteninhalt des Originals (ohne fremde Beigaben, ohne personenbezogene Daten).
- `docs/original/extracted/`: Texte und DATA-Zeilen aus `TRUCKING.PRG`.
- `data/*.json`: Spieldaten (Städte, Länder, Zoll, Waren, LKWs, Texte), erzeugt mit `tools/extract/make_data_json.py`.
- `docs/spec/`: Spielregeln mit Quellenangaben.
- `src/engine/`: Spiel-Engine ohne Oberfläche (Regelsätze in `regelsatz.ts`, Zugablauf in `spiel.ts`, Fahrt in `fahrt.ts`).
- `tests/engine/`: Tests je Regel mit Verweis auf `docs/spec/`.
- `tools/`: Werkzeuge zur Extraktion und Rückübersetzung (siehe [docs/original/re/README.md](docs/original/re/README.md)).

## Entwickeln

```sh
npm install
npm test           # Vitest
npm run typecheck  # TypeScript
```
