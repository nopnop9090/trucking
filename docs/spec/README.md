# Spezifikation von TRUCKING (Original, 1988)

Beschreibung der Spielregeln von „TRUCKING – Trans-Europa, The Trucking Game“ (Martin Bormann, 20.04.1988,
GFA-Basic, kompiliert), so wie das Programm sie umsetzt. Grundlage ist die Rückübersetzung von
`original/TRUCKING/TRUCKING.PRG` (siehe [`docs/original/re/README.md`](../original/re/README.md)) und die Anleitung
`TRUCKING.INF`.

Quellenmarken:
- `[0x2e2a]` Adresse im Textsegment von `TRUCKING.PRG` (Pseudocode: `build/TRUCKING.pseudo`, erzeugt mit `tools/re/pseudo.py`)
- `[DATA:n]` Eintrag n in [`docs/original/extracted/trucking_data.tsv`](../original/extracted/trucking_data.tsv)
- `[INF]` Anleitung `original/TRUCKING/TRUCKING.INF`
- `[SCR]` Screenshot (`docs/original/screens/`); `[EMU]` im Emulator nachgeprüft
- **unsicher:** Stelle ist gelesen, aber noch nicht im Emulator bestätigt

Schreibweise: `RANDOM(n)` = ganze Zufallszahl 0 … n−1 (GFA-Basic). `INT` rundet ab. Alle Beträge in DM.

| Datei | Inhalt |
|---|---|
| [ablauf.md](ablauf.md) | Spielstart, Runden und Züge, Hauptmenü, Kredit und Zinsen, Diesel, Spielstand |
| [standorte.md](standorte.md) | Standorte wählen, verschieben, aufgeben |
| [lkw.md](lkw.md) | LKW-Typen, Kauf und Verkauf, Zustand (TÜV, Reifen, Kilometer), Reifen und Check-up |
| [auftraege.md](auftraege.md) | Erzeugung der Aufträge, Wert und Frachtangebot |
| [route.md](route.md) | Routenplanung auf der Karte, Kilometer, Länder und Zoll |
| [fahrt.md](fahrt.md) | Fahrtablauf: Versicherung, Sabotage, Pannen, Strafen, Ereignisse, Abrechnung |
| [rennen.md](rennen.md) | Jackpot und LKW-Rennen |
| [punkte.md](punkte.md) | Punkte, Titel, Bestenliste („Yuppi Hall“) |
| [karte.md](karte.md) | Städte, Länder, Nachbarschaften, Zollstationen (Daten in `data/*.json`) |
| [heute.md](heute.md) | Regelsatz „Heute“: Euro, heutige Karte, Zoll nur an echten Grenzen, Maut (DEV-001) |
