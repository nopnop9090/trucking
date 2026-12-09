# Abweichungen vom Original

Jede bewusste Abweichung des Remakes vom Original bekommt hier einen Eintrag.

| ID | Bereich | Original | Remake | Grund |
|---|---|---|---|---|
| DEV-001 | Regelsatz | Nur DM und Grenzen von 1988 | Zusätzlich umschaltbarer Modus „Heute“: Euro, heutige Grenzen und Ortsnamen, Zoll nur an echten Zollgrenzen, LKW-Maut pro km; Einzelheiten in [spec/heute.md](spec/heute.md) | Wunsch des Projektinhabers (09.12.2026) |
| DEV-002 | Spielstände | Textdatei `*.TRU` | JSON im Browser, Export als Datei; Original-Spielstände werden nicht geladen | Nicht benötigt |
| DEV-003 | Zufall | GFA-BASIC-Zufallsgenerator | mulberry32 mit Startwert, gleiche Verteilungen (`RANDOM(n)` = 0 … n−1) und dieselbe Reihenfolge der Würfe wie im Programm | Reproduzierbare Tests und Spielstände |
| DEV-004 | Fahrt | Ereignisnummer der letzten Fahrt wirkt bei Routen ohne Ereigniswurf nach (fahrt.md) | Jede Fahrt beginnt ohne Ereignis | Offensichtlicher Fehler, der LKWs ohne Anlass kosten kann |
| DEV-005 | Rechnung | 48-Bit-Gleitkomma, z. B. `INT(Wert / 100 * 5)` | Ganzzahlig exakt gerechnet (`Math.floor(Wert * 5 / 100)`) | Gleiche Ergebnisse bis auf Rundungsgrenzfälle; die Konstante 2,3 ist im Original leicht aufgerundet, ganzzahlig ×23/10 ergibt dieselben km |
| DEV-006 | LKW-Zustand | Genau 5 000 Reifen-km bzw. 50 Verschleißpunkte übernehmen die Stufe der letzten Berechnung | Stufe 1 | Wert hängt sonst von einem anderen LKW ab |
| DEV-007 | Route | GO ohne Punkt wertet alte Routenfelder aus | Fahrt ohne Punkte (weder geladen noch geliefert) | Zustand ohne Bedeutung |
| DEV-008 | Reifenpanne | `RANDOM(km)` auch bei einer Teilstrecke von 0 km | `RANDOM(max(km, 1))` | `RANDOM(0)` ist nicht definiert |
| DEV-009 | Route | Ein unzulässiger Punkt (z. B. Grenze ohne Zoll) verwirft die ganze Route, sie muss neu eingegeben werden | Die Meldung des Originals erscheint, die Route bleibt bis zum letzten gültigen Punkt erhalten; zusätzlich „Rückgängig“ für den letzten Punkt | Auf dem Handy ist das Neutippen langer Routen mühsam; Kosten und Regeln ändern sich nicht |
| DEV-010 | Oberfläche | Monochrome GEM-Oberfläche 640 × 400 mit Maus, Pixelkarte | Neu gestaltete Oberfläche für Desktop und Handy, Karte aus Natural Earth mit Zoom, Spielstand automatisch im Browser | Mobile Nutzung; die Spielregeln bleiben unverändert |
