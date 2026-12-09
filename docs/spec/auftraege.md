# Aufträge `[0xeb4e]`

Klick auf „AUFTRÄGE“ erzeugt vier neue Aufträge (höchstens viermal pro Zug, siehe [ablauf.md](ablauf.md)).
Ein Auftrag wird durch Klick ins Auftragsfeld gewählt; es gilt immer nur der zuletzt gewählte.

Zwei Schleifen: erst je Auftrag i = 1 … 4 die Schritte 1–3, danach in einer zweiten Schleife je Auftrag die Schritte 4–6 `[0xf07c]`.
Die Reihenfolge der Zufallszahlen ist also: Ware, (LKW), RANDOM(3000) für alle vier Aufträge, dann von, nach je Auftrag.

1. **Ware**: w = 1 + RANDOM(42) aus [`data/waren.json`](../../data/waren.json) (`name`, `typ`, `wert`) `[DATA:254–379]`.
2. **LKW-Typ und Warenwert** nach `typ` der Ware:

   | typ | geforderter LKW | Warenwert |
   |---|---|---|
   | 1–4 | genau dieser Typ | `wert` |
   | 5 | 1 + RANDOM(3), also Typ 1–3 | `wert` × Faktor |
   | 6 | 1 + RANDOM(4), also Typ 1–4 | `wert` × Faktor |
   | 7 | 2 + RANDOM(2), also Typ 2–3 | `wert` × Faktor |
   | 8 | 2 + RANDOM(1), also immer Typ 2 | `wert` × Faktor |

   Faktor nach gewürfeltem LKW: Typ 1 × 2, Typ 2 × 7,5, Typ 3 × 25, Typ 4 × 40 `[0xee9a]`.
   Beispiele `[SCR]`: Möbel (typ 8, wert 1 000) → Street-Master, Wert 7 500; Äpfel (typ 5, wert 900) → Midi-Truck, Wert 1 800.
3. **Grundangebot** = INT(Warenwert / 100 × 50) + RANDOM(3 000) `[0xf044]`.
4. **Städte**: von = 1 + RANDOM(76), nach = 1 + RANDOM(76); nur nach wird neu gewürfelt, solange beide gleich sind `[0xf07c]` `[0xf15a]`.
5. **Entfernung** „ca. … Km“ = INT((|Δx| + |Δy|) × 2,3) mit den Kartenkoordinaten der beiden Städte `[0xf2f2]`.
6. **Frachtangebot** = Grundangebot + INT(Entfernung / 2) `[0xf31a]`.

Geprüft an `[SCR]` grab0002 und `[EMU]` emu_auftraege.png (Oel, Äpfel, Benzin, Tiefkühlkost passen): Steine, Uni-Trans, Lübeck → Paris, ca. 993 km, Wert 15 000, Angebot 9 175
(7 500 + 496 + 1 179 Zufall) passt zur Formel.

Ob der Spieler den geforderten LKW besitzt und wo die Städte liegen, prüft erst die Fahrt.
