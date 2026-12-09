# Spielablauf

## Spielstart `[0xd25e] [0x2b2e]`

- Titelbild mit Abfrage „Load | Save | Weiter“ (Spielstand laden oder neu beginnen).
- Neues Spiel: Anzahl Unternehmer 1 bis 5 (Eingabe wird wiederholt, wenn > 5 oder < 1) `[0x2bcc]`.
- Je Spieler Name und Firmenname, je höchstens 15 Zeichen `[0x2cde]`.
- Ein zusätzlicher Teilnehmer `ATARI` (Name Nr. Spielerzahl+1) nimmt nur am LKW-Rennen teil und sabotiert
  im Einzelspiel `[0x2c54]`.
- Startwerte je Spieler `[0xd28c]`:
  - Kapital 100 000
  - Dispokredit: −(90 000 + RANDOM(50 000)), also −90 000 … −139 999, je Spieler eigens gewürfelt `[0xd3b0]` `[EMU]`
  - keine LKWs, keine Standorte, Abgaben 0, Punkte 0
- Jackpot 5 000 `[0xd42c]`. Schwelle für das LKW-Rennen: Spielerzahl × 20 000 + 30 000 + RANDOM(10 000) `[0x2d9a]` `[EMU]` (2 Spieler: 70 887).
- Runde 1, Fahrt 1, aktueller Standort 1.

## Runde und Zug `[0x2dfa]`

Die Spieler sind reihum am Zug. Ein Zug besteht aus Menübesuchen und Fahrten; **pro LKW eine Fahrt**.

Nach jeder Fahrt und nach „Weiter“ läuft folgender Ablauf:

1. Punkte des aktuellen Spielers neu berechnen (siehe [punkte.md](punkte.md)) `[0x2dfa]`.
2. Ist die Rennschwelle kleiner als der Jackpot, findet das LKW-Rennen statt `[0x2e04]`.
3. Hat der Spieler weniger LKWs als der Fahrtzähler (alle LKWs gefahren oder „Weiter“ gewählt), ist der nächste Spieler dran `[0x2e2a]`:
   - Spielernummer +1. Nach dem letzten Spieler wieder Spieler 1, **Runde +1** `[0x2e7e]`.
   - Ein interner Rundenzähler wird mitgezählt. Erreicht er 10, wird einmalig die Bestenliste aktualisiert `[0x2eb4]` (siehe [punkte.md](punkte.md)). Der Zähler wird danach nicht zurückgesetzt, die Bestenliste wird also nur nach der 10. Runde eingetragen. Im Maschinencode bestätigt: Der Zähler wird nur beim Laden eines Spielstands gesetzt `[0xd5aa]` und nirgends zurückgesetzt; die Bestenliste wird an keiner anderen Stelle aktualisiert (einziger Aufruf von `[0xf89e]`). Ob das gewollt war, bleibt offen; das Remake übernimmt es.
   - Fahrtzähler = 1.
   - Besitzt der neue Spieler LKWs: jeder LKW bekommt 8 Verschleißpunkte, und alle LKWs sind wieder fahrbereit `[0xe5c2]`.
   - Kapital < 0: Zinsen = INT(Kapital / 100 × 2), also 2 % des negativen Kapitals, werden abgezogen. Sonst Zinsen 0 `[0x2f1a]`.
   - Abgaben pro Runde werden abgezogen `[0x2f94]`.
   - Aktueller Standort = 1.
4. Auftragszähler und gewählter Auftrag = 0 `[0x2fca]` (auch ohne Spielerwechsel).
5. Hauptmenü zeichnen. Dabei wird jedes Mal ein neuer Dieselpreis gewürfelt (siehe unten) `[0x2fd2]`.

Hinweis: Ein Spieler ohne LKW kommt trotzdem ins Menü (er hat Fahrtzähler 1 und 0 LKWs, die Prüfung
findet erst nach seiner Aktion statt).

## Hauptmenü `[0x2fd2]`

Felder (Klickbereiche in Pixeln stehen jeweils an der genannten Adresse):

| Feld | Wirkung | Quelle |
|---|---|---|
| Kopfkasten (Name, Firma, Abgaben, Dispokredit, Zinsen; Runde, Spieler, Auftrag, LKWs, Fahrt) | Klick: Übersicht aller Spieler (Name, Firma, Kapital, Kredit bis, LKWs, Standorte, Punkte) | `[0x577a]` |
| Standortliste (max. 4) | Klick wählt den aktuellen Standortplatz, auch einen freien | `[0x531e]` |
| WEITER | Zug beenden. Kosten 10 000, davon 5 000 in den Jackpot. (Die Anleitung nennt 5 000.) | `[0x3e2c]` |
| ROUTE | Routenkarte, siehe [route.md](route.md) | `[0x5a20]` |
| SPIEL load/save | Spielstand laden/speichern | `[0x3f36]` |
| QUIT | Abfrage „END / NEU / NIX“ | `[0x42c2]` |
| Dieselpreis | Anzeige | |
| LKW kauf/verkauf | LKW-Laden, siehe [lkw.md](lkw.md) | `[0xa9cc]` |
| Show Yuppi Hall | Bestenliste anzeigen | `[0x4058]` |
| AUFTRÄGE | Vier neue Aufträge. Der Zähler „Auftrag #“ wird vor dem Erzeugen erhöht; erreicht er 4, kommt „Keine weiteren Aufträge – Wähle WEITER“ und er bleibt bei 3. Also höchstens **dreimal** zwischen zwei Aktionen. Nach jeder Fahrt und nach WEITER werden Zähler und Auftragswahl auf 0 gesetzt `[0x2fca]` | `[0x40bc]` |
| STANDORTE | Standortkarte, siehe [standorte.md](standorte.md) | `[0x421a]` |
| Auftragsfeld | Klick wählt einen der vier Aufträge (wird invers) | `[0x5542]` |
| LKW-Tabelle (4 Zeilen: Name, Besitz 1/0 mit `*` wenn gefahren, Diesel, Tacho) | Klick auf Diesel: tanken; Klick auf Namen: LKW-Info | `[0x4446]` |

Der große Kasten rechts zeigt ohne Auftragsanzeige: bisher erreichte Punkte, Titel, Jackpot und „LKW-Rennen ab“ `[0x3646]`.

## Diesel `[0xe570] [0x4612]`

- Dieselpreis = (55 + RANDOM(120)) / 100, also 0,55 … 1,74 DM je Liter. Neu gewürfelt bei jedem Neuzeichnen des Hauptmenüs (also auch nach jedem Tankklick) und beim Start einer Fahrt.
- Tanken gilt für den LKW am aktuellen Standort. Ein Klick kauft eine Tankfüllung (`tank_l` des Typs) als
  Vorrat zum aktuellen Preis: Kapital −= INT(Tank × Preis).
- Ist der Vorrat schon größer als 9 Tankfüllungen, kommt die Meldung „Wenn Sie mehr Diesel benötigen, sollten Sie eine Ölfirma kaufen.“ und es wird nicht gekauft.
- Der Vorrat ist eine Reserve. Jede Fahrt beginnt mit vollem Tank (siehe [fahrt.md](fahrt.md)).

## Kredit `[0xb032] [0xc41c]`

Käufe sind nur möglich, wenn Kapital − Preis ≥ Dispokredit bleibt (Dispokredit ist negativ). Laufende Kosten
(Abgaben, Strafen, Zinsen) können das Kapital beliebig unter den Dispokredit drücken. Einen Konkurs gibt es nicht.

## Spielstand `[0xd442]`

Speichern und Laden als Textdatei (`*.TRU` im Ordner `TRUCKING.SET`, eine Zahl oder ein Text pro Zeile).
Beispiel: `TRUCKING.SET/TRU.JUP`. Das Remake braucht keine Original-Spielstände zu laden; die Zeilenbelegung ist
deshalb nicht weiter dokumentiert.

## QUIT `[0x42c2]`

Abfrage „END | NEU | NIX“: END beendet das Programm, NEU startet ein neues Spiel, NIX kehrt zurück.
