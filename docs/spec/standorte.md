# Standorte `[0xbc56]`

- Bildschirm `STANDORT.PIC`: Karte mit den 26 möglichen Standortstädten (die ersten 26 Städte in
  [`data/staedte.json`](../../data/staedte.json), `standort: true`) und vier Pfeilen (einer je Standortplatz).
  Unbenutzte Pfeile parken links unten bei (20, 300) `[0xd28c]`.
- Links unten stehen je Platz Name und Abgabe pro Runde.
- Bedienung: Pfeil anklicken (Trefferfeld ±10 px), dann eine Stadt anklicken (Trefferfeld ±10 px um die Stadt).
  „ZURÜCK“ (x 0–123, y 0–22) führt ins Hauptmenü.

## Standort setzen `[0xc29c]`

1. Ist die Stadt schon einer der eigenen Standorte: Meldung, nichts passiert.
2. Kapital − 10 000 < Dispokredit: Meldung „Jammer“, nichts passiert.
3. Sonst Meldung „Es wird eine Standortpauschale von 10.000 DM erhoben.“ und:
   - Pfeil auf die Stadt setzen.
   - Abgaben −= Abgabe des alten Standorts auf diesem Platz (falls vorhanden), Abgaben += Abgabe der neuen Stadt.
   - Kapital −= 10 000 (geht **nicht** in den Jackpot).
   - War der Pfeil vorher geparkt, Anzahl Standorte +1.

Ein besetzter Platz kann also auf eine andere Stadt umziehen; die Pauschale fällt erneut an. Die LKWs gehören zum Platz,
nicht zur Stadt, und ziehen mit um.

## Standort aufgeben `[0xc604]`

Pfeil eines besetzten Platzes anklicken und an eine Stelle ohne Stadt setzen:

1. Abfrage „Möchten Sie wirklich Ihren Standort aufgeben?“ (Nix da | Ja doch).
2. Steht auf dem Platz noch ein LKW: „Verkauf unmöglich – LKW im Standort“.
3. Sonst: mit RANDOM(100) < 51 „Ein Interessent zahlt 7.000 DM für Ihr Standortgebäude“ (Kapital += 7 000),
   sonst „Ihr Makler hat keinen Interessenten … gefunden“.
4. In beiden Fällen wird der Platz frei: Pfeil zurück auf (20, 300), Abgabe des Standorts abziehen, Anzahl Standorte −1.

## Abgaben pro Runde

Werte je Standortstadt: `abgabe_pro_runde` in `data/staedte.json` (`[DATA:228–253]`, 100 … 400). Dazu kommen die
Abgaben der LKWs (siehe [lkw.md](lkw.md)). Die Summe wird zu Beginn jedes eigenen Zuges abgezogen.
