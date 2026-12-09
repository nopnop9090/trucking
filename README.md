# TRUCKING – Browser-Remake

Remake des Atari-ST-Wirtschaftsspiels „TRUCKING – Trans-Europa, The Trucking Game“ von Martin Bormann (1988,
als PD-Software/Freeware verbreitet) für den Browser, auf Desktop, Tablet und Smartphone. Als Spediteur kaufen bis zu fünf Spieler
LKWs, wählen Standorte, nehmen Aufträge an und planen Routen quer durch Mitteleuropa, mit Zoll, Pannen, Sabotage und
dem LKW-Rennen um den Jackpot.

**Stand:** Schritt 3 von 4 (Oberfläche). Das Spiel ist im Browser spielbar, auf Desktop und Handy, als PWA auch
offline. Umschaltbar zwischen „Original 1988“ (DM, Grenzen von 1988) und „Heute“ (Euro, heutige Karte, Maut).
Der Abgleich mit dem Original im Emulator folgt in Schritt 4.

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
