# Fahrt `[0x694c]`–`[0xa5c8]`

Nach „GO“ und den Prüfungen aus [route.md](route.md). Bezeichnungen: *Typ* = Nummer des geforderten LKWs (1–4),
*Wert* = Warenwert des Auftrags, *Angebot* = Frachtangebot, *Strecke* = geplante Punkte P1 … Pn mit Teilstrecken km(i).

## 1. Vorbereitung

1. LKW als „gefahren“ markieren `[0x6b70]`.
2. **Frachtversicherung** „Preis: 5 % des Transportwertes“ (Herdamit | Abernein). Bei Ja: Kapital −= INT(Wert / 100 × 5),
   Jackpot += derselbe Betrag, Ladung versichert `[0x6bfa]`.
3. **Sabotage** `[0x6cba]`:
   - Mehrere Spieler: Abfrage „Möchte einer der werten Mitspieler diese Fahrt SABOTIEREN?“. Bei Ja Eingabe der
     Spielernummer. Gilt Dispokredit > Kapital − 15 000 für den Saboteur: „Machst du Witze? Ohne Geld keine Sabotage!“.
     Sonst „Dieser Spaß kostet 10.000 DM“ (HIER | Ach nee). Bei HIER: Saboteur Kapital −10 000, Jackpot +5 000;
     Erfolg, wenn RANDOM(20) > 10 (9 von 20), sonst Fehlschlag.
   - Ein Spieler: Mit RANDOM(200) < 100 versucht der ATARI eine Sabotage: Jackpot +5 000 (bezahlt niemand), Fehlschlag;
     dann mit RANDOM(200) < 100 wird daraus ein Erfolg `[0x7044]`.
4. Fahrtbericht-Kopf: Firma, LKW, Standort, Fracht, von, nach, Wert, Angebot.
5. **Zoll je Zollstation** = INT(Wert / 100) `[0x7496]`. Neuer Dieselpreis würfeln `[0x74a0]`.
6. **Rückfahrt-km** = INT((|Δx| + |Δy|) × 2,3) vom letzten Routenpunkt zum Standort; Rückfahrtkosten =
   INT(Verbrauch × Rückfahrt-km / 100 × Dieselpreis) `[0x75aa] [0x7604]`.
7. Tank = voller Tank des Typs; verbrauchter Diesel = 0.
8. Zustand berechnen ([lkw.md](lkw.md)). Ist Kilometerstufe 5, TÜV 8 oder Reifen 8: „Dieser LKW wird mit sofortiger
   Wirkung stillgelegt, weil er eine erhebliche Gefahr für den Straßenverkehr darstellt.“ → weiter wie Ereignis 21 `[0x76d6]`.
9. Die drei Stufen werden für die Fahrt mit 10 multipliziert (Reifen 10–80, TÜV 10–80, km 0–50) `[0x77dc]`.

## 2. Je Routenpunkt i = 1 … n `[0x784c]`

1. Diesel der Teilstrecke = INT(Verbrauch × km(i) / 100). Ab hier beginnt jeder Schleifendurchlauf `[0x784c]`.
2. **Reifenpanne**, wenn RANDOM(km(i)) > 200: Kosten = 25 + RANDOM(Typ × 25), in den Jackpot; Verschleiß +1 `[0x78cc]`.
3. Tank −= Diesel, verbrauchter Diesel += Diesel. Solange Tank ≤ 0 `[0x7af2]`:
   - Meldung „* DIESELVERBRAUCH *“ mit der verbrauchten Menge.
   - Reicht der Dieselvorrat des LKWs für den verbrauchten Diesel: Vorrat −= verbraucht, Tank += verbraucht, verbraucht = 0.
   - Sonst „Es ist nicht genug Diesel vorrätig, um den nächsten Ort zu erreichen. Abschleppkosten: 1000 DM“:
     Kapital −1 000, Jackpot +1 000, Vorrat = 0, **Fahrt abgebrochen** (weiter mit Abschnitt 3).
4. **Reifenstrafe** (RANDOM(100) wird immer gezogen): wenn Reifen×10 > RANDOM(100) und Reifen×10 > 30: Strafe Typ × Reifen×10, in den Jackpot `[0x7e80]`.
5. **TÜV-Ordnungsstrafe**: wenn TÜV×10 > RANDOM(100) und TÜV×10 > 40: Strafe Typ × TÜV×10, in den Jackpot `[0x803c]`.
6. **Motorschaden**: wenn km-Stufe×10 > 20 und > RANDOM(100) (RANDOM nur, wenn > 20): Kosten 100 + RANDOM(500) + (RANDOM(15) × km-Stufe×10) + 1,
   in den Jackpot `[0x81fc]`. Klammerung im Maschinencode bestätigt: RANDOM(15) wird mit km-Stufe×10 multipliziert, danach 1 addiert `[0x82c0–0x82fc]`.
7. **Punkt anzeigen** `[0x8416]`:
   - Zollstation: „Ziel: ZOLL DM:“ Zoll bezahlen (in den Jackpot), aber 0 DM, solange die Ware noch nicht geladen ist.
   - Stadt: Ist es die Startstadt des Auftrags → Ware geladen. Ist es die Zielstadt → Ware geliefert. Beide Merker sind
     unabhängig; die Reihenfolge wird nicht geprüft `[0x8624]`.
   - km(i) zur Gesamtstrecke addieren.
8. Letzter Punkt erreicht → Abschnitt 3.
9. **Ereignis**: e = RANDOM(70); bei 20 ≤ e ≤ 31 tritt Ereignis e ein (12 von 70 je Punkt) `[0x8798]`. Texte in
   [`data/texte.json`](../../data/texte.json) (`ereignisse`).

   | e | Ereignis | Wirkung | Fahrt endet |
   |---|---|---|---|
   | 20 | Fahrer fährt volltrunken gegen einen Baum | Haftung für die Ladung, keine Fracht | ja |
   | 21 | Fahrer brennt mit Anhalterin durch | LKW verloren (ohne Erlös), Haftung, keine Fracht | ja |
   | 22 | Fahrer findet 100 000 DM und verschwindet | Ersatzfahrer 1 000 (Jackpot) | nein |
   | 23 | Unverschuldeter Unfall | LKW wie neu (Verschleiß, Tacho, Reifen 0), Fracht wird bezahlt | ja |
   | 24 | Ladung am Truck Stop gestohlen | Haftung, keine Fracht | ja |
   | 25 | Fahrer verkauft die Ladung zum halben Preis | Haftung, keine Fracht | ja |
   | 26 | Fahrer 14 Tage im Gefängnis (Monopoly mit Falschgeld) | Verschleiß +112 | nein |
   | 27 | Sehr holprige Strecke | Tacho + 100 + RANDOM(500) | nein |
   | 28 | Pin-up-Girl auf den LKW gemalt | Verschleiß +24, Kosten 200 + RANDOM(600) (Jackpot) | nein |
   | 29 | Radaranlage durch Fahrtsog zerstört | Strafe 120 + RANDOM(500) (Jackpot) | nein |
   | 30 | 50 000 DM im Abfallkorb gefunden, geteilt | Kapital + 25 000 | nein |
   | 31 | Walzertakt auf der Autobahn | Ordnungsstrafe 436 (nicht in den Jackpot) | nein |

   **Haftung** `[0xa74a]`: Ist die Ladung versichert, „Die Ladung ist versichert“; sonst Kapital −= Wert.

## 3. Abrechnung `[0x8f06]`

Fahrt durch Ereignis 20, 24, 25 beendet: Haftung, „Sie erhalten keine Frachtgebühr!“, Sabotagehinweis (s. u.), weiter bei *Laufende Kosten*
(keine Rückfahrtkosten) `[0x900e]`.
Ereignis 21: Haftung, LKW entfernt (Abgaben −, LKW-Punkte −, Anzahl −1), keine Fracht, **keine** laufenden Kosten.
Abgeschleppt: „Sie erhalten keine Frachtgebühr!“, weiter bei *Laufende Kosten* (keine Rückfahrtkosten, kein Sabotagehinweis) `[0x949e]`.
Abschleppen bricht sofort ab: der Punkt wird nicht mehr ausgewertet (keine Strafen, kein Zoll, kein Laden/Liefern) `[0x7adc]`.

Sonst nach den Merkern `[0x94e6]`:

| geladen | geliefert | Folge |
|---|---|---|
| nein | ja | „Sie sind ohne Fracht gefahren! Strafe: 10 % des Warenwertes“ (Jackpot) |
| ja | nein | „Sie haben an die falsche Adresse geliefert. Sie haften in Höhe des Warenwertes!“ (Kapital −= Wert, nicht in den Jackpot) |
| nein | nein | „Hoffentlich hatten Sie Spaß an der Rundreise … Strafe: 15 % des Warenwertes“ (Jackpot) |
| ja | ja | Fracht wird bezahlt (unten) |

Dann in allen diesen Fällen (auch Ereignis 23):

1. **Rückfahrtkosten** abziehen `[0x9d8c]`.
2. **Sabotage erfolgreich** `[0x9db0]`: Meldung „SABOTAGE … die 1/2 Frachtrate erreicht das Konto des Saboteurs“.
   Mit mehreren Spielern: Saboteur += INT(Angebot / 2), Jackpot += INT(Angebot / 4). Der Spieler erhält **keine** Fracht.
   Das gilt nur nach „geladen und geliefert“ oder Ereignis 23: bei den drei Strafen oben läuft vorher der Sabotagehinweis
   `[0xa5d2]`, der die Sabotage in jedem Fall auf 0 setzt (dann bekommt der Saboteur nichts).
3. **Sabotage fehlgeschlagen**: Meldung „An den Saboteur: SABOTAGE nicht geglückt, ZAHLEN MÜSSEN SIE TROTZDEM“.
4. **Fracht** (geladen und geliefert, ohne erfolgreiche Sabotage): Kapital += Angebot; Steuerabzug s = 1 + RANDOM(20) %:
   Kapital −= INT(Angebot / 100 × s), in den Jackpot `[0xa134]`.

Sabotagehinweis bei abgebrochenen (20, 24, 25) oder bestraften Fahrten `[0xa5d2]`: war die Sabotage fehlgeschlagen, erscheint
„Sabotage wurde nicht durchgeführt, Geld wird nicht erstattet“. Danach ist die Sabotage in jedem Fall erledigt (auch eine erfolgreiche).

**Fehler im Original:** Die Ereignisnummer wird beim Start einer Fahrt nicht zurückgesetzt `[0x694c]`. Bei einer Route mit nur
einem Punkt (kein Ereigniswurf) oder beim Abschleppen vor dem ersten Wurf wertet die Abrechnung die Nummer der letzten Fahrt aus;
endete diese mit Ereignis 20, 21, 24 oder 25, wiederholt sich dessen Folge. Das Remake setzt die Nummer je Fahrt zurück (DEV-004).

**Laufende Kosten** `[0xa382]`:

1. Tank auffüllen: Kapital −= INT(Tank des Typs × Dieselpreis).
2. Gesamtstrecke += Rückfahrt-km (auch nach Abbruch durch Ereignis oder Abschleppen) `[0xa3da]`. Tacho += Gesamtstrecke, Reifen-km += Gesamtstrecke, Verschleiß += INT(Gesamtstrecke / km/h).
3. Dieselvorrat −= noch nicht ausgeglichener Verbrauch (nicht unter 0).
4. „KLICK MAUS“, Fahrtzähler +1, weiter mit dem Zugablauf ([ablauf.md](ablauf.md)).
