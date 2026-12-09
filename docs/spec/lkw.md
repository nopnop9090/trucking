# LKW

## Typen `[DATA:380–387] [DATA:525–544]`

| Nr | Name | Preis | Tank l | Verbrauch l/100 km | Abgabe/Runde | km/h | Radius km |
|---|---|---|---|---|---|---|---|
| 1 | Midi-Truck | 36 500 | 65 | 12 | 230 | 120 | 541 |
| 2 | Street-Master | 85 000 | 150 | 22 | 810 | 120 | 681 |
| 3 | Big Mac | 196 734 | 250 | 65 | 3 850 | 130 | 384 |
| 4 | Uni-Trans | 235 500 | 250 | 78 | 4 400 | 110 | 320 |

Radius = Tank / Verbrauch × 100 (nur Anzeige). Die LKW-Nummer ist zugleich ihr Wert für Titel und Punkte
(„LKW-Punkte“, siehe [punkte.md](punkte.md)).

## Besitz

Jeder Standortplatz (1–4) kann **je Typ genau einen** LKW haben, also höchstens 16 LKWs. Je LKW werden
gespeichert: Besitz, gefahren in diesem Zug, Dieselvorrat, Tacho (km gesamt), Reifen-km, Verschleißpunkte.

## Kauf `[0xab7a]`

Im LKW-Laden (`LKW_KAUF.PIC`, vier Bilder im Quadrat) „KAUFEN“ und dann ein Bild anklicken:

1. Kein Standort am aktuellen Platz: „Kauf ohne Standort nicht möglich“.
2. Kapital − Preis < Dispokredit: „NO MONEY“.
3. Typ am aktuellen Platz schon vorhanden: „Ein LKW dieser Marke reicht aus. Dieser Spaß kostet Sie 5.000 DM“,
   Kapital −5 000, Jackpot +5 000.
4. Bestätigung „Sie haben die Absicht, den LKW … zu kaufen“ (Richtig | Falsch). Bei „Richtig“:
   Kapital −= Preis, Abgaben += Abgabe des Typs, alle Zustandswerte 0, Anzahl LKWs +1, LKW-Punkte += Typnummer.

## Verkauf `[0xb386]`

„VERKAUFEN“ und Bild anklicken:

1. Kein Standort: Meldung.
2. Kein LKW dieses Typs am Platz: „Verkauf ohne LKW – Dieser Spaß kostet 10.000 DM“, Kapital −10 000, Jackpot +10 000.
3. Angebot = INT(Preis / 100 × 85); bei Tacho > 100: − INT(Tacho / 10); bei Verschleiß > 16: − INT(Verschleiß × 10) `[0xb90a]`.
4. Abfrage „Ja | Nixda“. Bei „Ja“: Kapital += Angebot, Abgaben −= Abgabe des Typs, Zustand 0, Anzahl LKWs −1, LKW-Punkte −= Typnummer.

Die Anleitung spricht von einem Angebot, das man „ein anderes Mal erneut versuchen“ kann. Im Programm ist das Angebot
nicht zufällig; es ändert sich nur mit Tacho und Verschleiß.

## Zustand `[0xe6cc]`

Drei Stufen werden aus den Zählern des LKWs berechnet (jeweils die höchste zutreffende Stufe):

**Reifen** aus Reifen-km: < 5 000 → 1; > 5 000 → 2; > 8 000 → 3; > 10 500 → 4; > 13 000 → 5; > 15 500 → 6; > 17 000 → 7; > 19 999 → 8.
Texte 1–8: sehr gut, gut, befriedigend, ausreichend, angenagtes Profil, kaum Profil, glatt wie ein Aal, schrecklich.
(Genau 5 000 Reifen-km bzw. genau 50 Verschleißpunkte ergeben keine Stufe; die Variable behält den Wert der letzten Berechnung,
auch eines anderen LKWs `[0xe714]` `[0xe8c2]`. Das Remake setzt dann Stufe 1, DEV-006.)

**TÜV** aus Verschleißpunkten: < 50 → 1; > 50 → 2; > 100 → 3; > 250 → 4; > 550 → 5; > 700 → 6; > 850 → 7; > 1 000 → 8.
Texte: sehr gut, gut, befriedigend, ausreichend, mangelhaft, riskant, baldige Stillegung erforderlich, TÜV - Schock.

**Kilometerstufe** aus Tacho: ≤ 5 000 → 0; > 5 000 → 1; > 25 000 → 2; > 40 000 → 3; > 75 000 → 4; > 100 000 → 5.
Bei Stufe 4: „LKW wird bald Stillgelegt! Sehr hohe Kilometerleistung!“; bei Stufe 5 wird der LKW beim Ansehen der
Info sofort stillgelegt (entfernt ohne Erlös) `[0x4e86]`. Dabei vergisst das Original, die Abgabe des LKWs von den Abgaben
abzuziehen `[0x4f16]`–`[0x5044]`: sie wird weiter jede Runde fällig (im Regelsatz „Heute“ behoben, DEV-001).

Verschleißpunkte entstehen durch: +8 je LKW zu Beginn jedes eigenen Zuges, nach jeder Fahrt + INT(gefahrene km / km/h),
Reifenpanne +1, Ereignisse (+112 Gefängnis, +24 Lackierung).

## LKW-Info `[0x47f0]`

Klick auf den Namen eines eigenen LKWs im Hauptmenü zeigt: Tankinhalt, Verbrauch, Abgaben, km/h, Radius, Dieselvorrat,
„für KM“ (= INT(Vorrat / Verbrauch × 100)), TÜV- und Reifenbeurteilung sowie zwei Felder:

- **REIFEN**: Preis = Typnummer × 300 + RANDOM(Typnummer × 300). Klick: Kapital −= Preis, Jackpot += Preis, Reifen-km = 0 `[0x4d00] [0x5118]`.
- **CHECK-UP**: Preis = Verschleißpunkte + INT(LKW-Preis / 100). Klick: Kapital −= Preis, Jackpot += Preis, Verschleiß = 0 `[0x4d60] [0x521c]`.

Der Reifenpreis wird bei jedem Öffnen der Info neu gewürfelt.
