# Punkte, Titel, Bestenliste

## LKW-Punkte

Summe der Typnummern aller LKWs eines Spielers (Midi 1, Street 2, Big Mac 3, Uni 4), höchstens 4 Plätze × 10 = 40.
Wird bei Kauf, Verkauf, Stilllegung und Verlust angepasst.

## Punkte `[0xfad6]`

Neu berechnet nach jeder Aktion (vor dem Spielerwechsel) `[0x2e00]` und für den Spieler am Zug bei jeder Rückkehr ins Hauptmenü `[0x2fd8]`, also auch gleich beim Spielstart (100 000 DM → 10 000 Punkte) `[EMU]`:

Punkte = LKW-Punkte × 1 500 + (Kapital > 0 ? INT(Kapital / 10) : 0) + Anzahl Standorte × 2 000

## Titel `[0x36b8]`

| LKW-Punkte | Titel |
|---|---|
| 0–1 | Fußgänger |
| 2–11 | Driver |
| 12–21 | Big Trucker |
| 22–31 | Street Champ |
| 32–39 | Highway Master |
| 40 | Super Trucker |

(Schwellen 1, 11, 21, 31, 41 in Zehnerschritten; genau 40 ergibt den sechsten Titel.)

## Bestenliste „Yuppi Hall“ `[0xf368] [0xf89e]`

- Datei `TRUCKING.SET/TRUCKER.HC`: 20 Einträge zu je Platz, Name, Firma, Punkte (eine Zeile je Wert). Fehlt die Datei:
  „Wo ist die Highscore-Datei geblieben?“.
- Grundbestand: 20 × ATARI / TRUCKING mit 50 000, 49 900, 49 700, 49 400 … 31 000 Punkten (Abstände 100, 200, 300 …; die
  Datei auf der Diskette enthält davon noch 17). `TRU_HIGH.PRG` („High-Score Killer“) setzt die Liste
  zurück („auf max 50000, min 30000 P.“).
- Eintragen: einmalig nach der 10. Runde, je Spieler an der ersten Stelle, deren Punkte kleiner sind; die folgenden
  Einträge rücken nach, der letzte fällt heraus. Danach wird die Liste angezeigt und gespeichert.
- Anzeige über „Show Yuppi Hall“ jederzeit.
