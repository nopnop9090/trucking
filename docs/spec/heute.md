# Regelsatz „Heute“ (DEV-001)

Umschaltbar beim Spielstart, je Spiel fest. Alle anderen Regeln wie im Original (die übrigen Dateien in `docs/spec/`).
Umsetzung: `src/engine/regelsatz.ts`, Daten: [`data/heute.json`](../../data/heute.json). Tests: `tests/engine/*.test.ts`
(Abschnitte „Heute“) und `tests/engine/balance.test.ts`.

## Währung

- Euro, Kurs 1,95583 DM.
- Feste Beträge des Originals auf glatte Werte gesetzt:

| Betrag | Original | Heute |
|---|---|---|
| Startkapital | 100 000 DM | 50 000 € |
| Dispokredit | −(90 000 + RANDOM(50 000)) | −(45 000 + RANDOM(25 000)) |
| Jackpot-Start | 5 000 | 2 500 |
| Rennschwelle | n × 20 000 + 30 000 + RANDOM(10 000) | n × 10 000 + 15 000 + RANDOM(5 000) |
| WEITER (davon Jackpot) | 10 000 (5 000) | 5 000 (2 500) |
| Standortpauschale / Erlös | 10 000 / 7 000 | 5 000 / 3 500 |
| Doppelkauf / Verkauf ohne LKW | 5 000 / 10 000 | 2 500 / 5 000 |
| Sabotage (Jackpot, Reserve) | 10 000 (5 000, 15 000) | 5 000 (2 500, 7 500) |
| Abschleppen, Ersatzfahrer | 1 000 | 500 |
| Ereignis 30 (Anteil) | 25 000 | 12 500 |
| Ereignis 31 | 436 | 223 |

- LKW-Preise auf 100 € gerundet (18 700, 43 500, 100 600, 120 400), LKW- und Standortabgaben auf 10 €.
- Warenwerte auf zwei geltende Stellen gerundet (z. B. 15 000 DM → 7 700 €).
- Zufalls- und Formelbeträge (Pannen, Strafen, Reifen, Check-up-Anteil, Angebotsanteile, Dieselpreis) werden wie im Original in
  DM gewürfelt und dann umgerechnet. So ziehen beide Regelsätze dieselben Zufallszahlen in derselben Reihenfolge.
- Prozentwerte (Versicherung, Zoll, Strafen 10 %/15 %, Steuer, Zinsen) gelten unverändert.
- Punkte: Kapital zählt mit INT(Kapital / 5) statt / 10, damit Euro-Spielstände mit DM-Spielständen vergleichbar sind.
  Je Regelsatz gibt es eine eigene Bestenliste.

## Karte

Die Pixelpositionen und die Entfernungsformel des Originals bleiben (gleiche km). Geändert sind Namen, Staaten und Zoll.

Heutige Namen: Wilhelmsha. → Wilhelmshaven, Berlin/W. → Berlin, Brünn → Brno, Danzig → Gdańsk, Posen → Poznań, Mühlh. → Mulhouse, Clermont-F. → Clermont-Ferrand, Temesvar → Timișoara, Großwarein → Oradea, Szegedin → Szeged, Fünfkirchen → Pécs, Ostrau → Ostrava, Kattowitz → Katowice, Lodz → Łódź, Thorn → Toruń, Königsberg → Kaliningrad, Stettin → Szczecin, Erfurth → Erfurt.
Waren: Videorecorder → Spielkonsolen, Oel → Heizöl.

Länder, Zollunion und Nachbarn (Nachbarn schließen Durchfahrten durch Slowenien und die Slowakei ein, die keine Stadt auf der
Karte haben: Italien/Österreich – Kroatien, Tschechien/Polen – Ungarn):

| Nr | Land | EU-Zollunion | Nachbarn |
|---|---|---|---|
| 1 | Frankreich | ja | Luxemburg, Belgien, Deutschland, Schweiz, Italien |
| 2 | Luxemburg | ja | Frankreich, Belgien, Deutschland |
| 3 | Belgien | ja | Frankreich, Luxemburg, Niederlande, Deutschland |
| 4 | Niederlande | ja | Belgien, Deutschland |
| 5 | Deutschland | ja | Frankreich, Luxemburg, Belgien, Niederlande, Schweiz, Österreich, Tschechien, Polen |
| 6 | Schweiz | **nein** | Frankreich, Deutschland, Österreich, Italien |
| 7 | Österreich | ja | Deutschland, Schweiz, Italien, Tschechien, Ungarn, Kroatien |
| 8 | Italien | ja | Frankreich, Schweiz, Österreich, Kroatien |
| 9 | Kroatien | ja | Italien, Österreich, Ungarn, Serbien |
| 10 | Serbien | **nein** | Kroatien, Ungarn, Rumänien |
| 11 | Rumänien | ja | Serbien, Ungarn |
| 12 | Ungarn | ja | Österreich, Kroatien, Serbien, Rumänien, Tschechien, Polen |
| 13 | Tschechien | ja | Deutschland, Österreich, Polen, Ungarn |
| 14 | Polen | ja | Deutschland, Tschechien, Russland (Kaliningrad), Ungarn |
| 15 | Russland (Kaliningrad) | **nein** | Polen |

## Routenregeln

- Wechselt das Land, muss das alte Land Nachbar des neuen sein, sonst „Länderhüpfen“.
- Zwischen zwei Ländern der Zollunion ist keine Zollstation nötig.
- Liegt eines der beiden Länder außerhalb (Schweiz, Serbien, Russland), muss der vorige Punkt eine Zollstation **an genau dieser
  Grenze** sein, sonst „Sie haben den Zoll vergessen!“.
- Zwei Zollstationen hintereinander bleiben verboten; höchstens 11 Punkte.

Zollstationen (neue Positionen aus der geografischen Lage des Grenzübergangs über dieselbe Abbildung wie die Karte, `tools/map/make_karte.py`):

| Nr | Grenzübergang | Grenze | Position | Herkunft |
|---|---|---|---|---|
| 1 | Genf/Bardonnex | Frankreich – Schweiz | (163, 310) | Original Nr. 9 |
| 2 | Basel/Weil am Rhein | Deutschland – Schweiz | (213, 287) | Original Nr. 12 |
| 3 | St. Margrethen | Österreich – Schweiz | (252, 311) | Original Nr. 13 |
| 4 | Chiasso | Italien – Schweiz | (223, 352) | Original Nr. 11 |
| 5 | Moravița/Vatin | Rumänien – Serbien | (568, 359) | Original Nr. 18 |
| 6 | Röszke/Horgoš | Ungarn – Serbien | (549, 333) | neu |
| 7 | Bajakovo/Batrovci | Kroatien – Serbien | (498, 370) | neu |
| 8 | Grzechotki/Mamonowo | Polen – Russland (Kaliningrad) | (538, 16) | neu |

## Maut

Statt der vielen Zollstationen kostet jede Teilstrecke und die Rückfahrt Maut je km, in den Jackpot:

| LKW | Midi-Truck | Street-Master | Big Mac | Uni-Trans |
|---|---|---|---|---|
| Cent je km | 16 | 22 | 31 | 35 |

Orientierung: deutsche LKW-Maut nach Gewichtsklasse (7,5–12 t bis über 18 t mit 5 Achsen).

## Behobener Fehler

Die Stilllegung in der LKW-Info zieht die Abgabe des LKWs ab (im Original vergessen, siehe [lkw.md](lkw.md)).

## Balance

`tests/engine/balance.test.ts` spielt 300 Spiele mit einem einfachen Spieler je Regelsatz mit gleichem Startwert und vergleicht das
mittlere Endkapital nach 15 Runden (in DM umgerechnet). Bei Einführung: Original 14 264 DM, Heute 13 793 DM.
