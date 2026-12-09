# Jackpot und LKW-Rennen

## Jackpot

Start 5 000 `[0xd42c]`. In den Jackpot fließen (jeweils zusätzlich zum Abzug beim Spieler, falls nicht anders gesagt):
WEITER (5 000 von 10 000), doppelter LKW-Kauf (5 000), Verkauf ohne LKW (10 000), Reifen, Check-up, Versicherung,
Sabotage (5 000 von 10 000; im Einzelspiel 5 000 ohne Zahler), Reifenpanne, Abschleppen, Reifen-/TÜV-Strafe,
Motorschaden, Zoll, Ereignisse 22/28/29, Strafen 10 % und 15 %, ein Viertel der Rate bei erfolgreicher Sabotage, Steuerabzug.
**Nicht** in den Jackpot: Standortpauschale, LKW-Kauf, Tanken, Haftung, Rückfahrt, Zinsen, Abgaben, Ereignis 31.

## Rennen `[0xfbda]`

Wird geprüft, nachdem ein Spieler seine Aktion beendet hat ([ablauf.md](ablauf.md)): Rennen, wenn
„LKW-Rennen ab“ < Jackpot.

- Teilnehmer: alle Spieler und der ATARI (n + 1 Bahnen).
- Jede Bahn startet links. In jedem Schritt rückt jeder Teilnehmer der Reihe nach um RANDOM(n + 1) Pixel vor
  (n = Spielerzahl; im Einzelspiel also 0 oder 1 Pixel) `[0x100a4]`.
- Überschreitet ein LKW x = 630, beginnt er die zweite Runde (eine Zeile tiefer, wieder links). Wer zum zweiten Mal
  x = 630 überschreitet, gewinnt sofort; die übrigen Teilnehmer dieses Schritts ziehen nicht mehr `[0x10144]`.
- Meldung „Sieger des Rennens und des JACKPOTS ist: ‹Name›“ (HURRA). Ist der Sieger ein Spieler, Kapital += Jackpot.
  Gewinnt der ATARI, verfällt der Jackpot.
- Danach Jackpot = 5 000 und neue Schwelle = Spielerzahl × 20 000 + 30 000 + RANDOM(10 000) `[0x10392]`.
