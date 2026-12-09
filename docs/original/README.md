# Das Original

„TRUCKING“ (im Programm „TRUCKING – the Game“ und „The Trucking Game“, in Katalogen „Trans-Europa – The Trucking Game“),
Version vom 20.04.1988, von Martin Bormann. Wirtschaftsspiel für 1 bis 5 Spieler auf dem Atari ST mit
Monochrom-Monitor (640 × 400). Geschrieben in GFA-Basic, kompiliert. Der Quelltext liegt nicht vor.

## Dateien in [`original/TRUCKING`](../../original/TRUCKING)

| Datei | Inhalt |
|---|---|
| `TRUCKING.PRG` | Das Spiel (73 049 Bytes, kompiliertes GFA-Basic mit eingebundener Laufzeitbibliothek) |
| `TRU_HIGH.PRG` | „TRUCKING High-Score Killer“: setzt die Bestenliste zurück |
| `TRUCKING.INF` | Anleitung „TRUCKER PD-INFO“ (Atari-Zeichensatz, CR/LF). Anschrift und Bankverbindung des Autors entfernt |
| `TRUCKING.SET/TITEL.PIC` | Titelbild. Die Zeile mit Anschrift und Bankverbindung des Autors (y 315–329) ist weiß überschrieben |
| `TRUCKING.SET/KARTE_ZL.PIC` | Routenkarte mit 76 Städten und Zollstationen |
| `TRUCKING.SET/STANDORT.PIC` | Standortkarte |
| `TRUCKING.SET/LKW_KAUF.PIC` | LKW-Laden |
| `TRUCKING.SET/DESK.PIC` | Hintergrund des Hauptmenüs |
| `TRUCKING.SET/LKW.SPR`, `PFEIL.SPR` | Sprites (LKW im Rennen, Standortpfeil) |
| `TRUCKING.SET/TRUCKER.HC` | Bestenliste („Yuppi Hall“), Namen früherer Spieler ersetzt |
| `TRUCKING.SET/TRU.JUP` | Spielstand, Namen ersetzt |
| `NEODESK.DAT` | Diskettenkennung der PD-Serie (`PD_2004`) |

Die `*.PIC`-Dateien sind 32 000 Bytes Bildschirmspeicher ohne Kopf (1 Bit je Pixel). Als PNG umgewandelt in
[`screens/`](screens/) (`*_pic.png`), dazu zwei Aufnahmen des Hauptmenüs vom Projektinhaber (`grab0001.png`, `grab0002.png`) und eigene Emulator-Aufnahmen (`emu_*.png`, Hatari mit EmuTOS, siehe `tools/emulator/`).

**Entfernt** (fremde Programme auf derselben Diskette): die PD-Demo von „TYCOON“ (Budgie UK / Filthy Rich Software,
Dateien `TYCOON*`, `CH.PRG`, `BUDGIE.TIT`, `LAND.PI1`, `LAND2.DAT`, `FIRST.DAT`, `RIVER.DAT`, `DELTA.SET`,
`AUTO/DESK_PIC.PRG`) und das Spiel `CITY` (Ordner `CITY`).

## Ausgewertet

- [`extracted/trucking_data.tsv`](extracted/trucking_data.tsv): alle DATA-Zeilen (Städte, Koordinaten, Abgaben, Waren,
  LKWs, Zollstationen, Länder, Nachbarschaften, Beurteilungen, Titel, Ereignistexte).
- [`extracted/trucking_ui.tsv`](extracted/trucking_ui.tsv): alle Texte im Programmcode (Menüs, Meldungen, Dialoge) mit Adresse.
- [`extracted/tru_high_ui.tsv`](extracted/tru_high_ui.tsv): Texte von `TRU_HIGH.PRG`.
- Spielregeln: [`docs/spec/`](../spec/README.md). Vorgehen bei der Rückübersetzung: [`re/README.md`](re/README.md).
