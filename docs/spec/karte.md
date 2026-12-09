# Karte, Städte, Länder, Zoll

Alle Koordinaten sind Pixel der Originalbilder (640 × 400, monochrom). Die Routenkarte `KARTE_ZL.PIC` zeigt
Mitteleuropa mit den Grenzen von 1988 (BRD, DDR mit Berlin (West), ČSSR, Jugoslawien, Polen mit deutschen Ortsnamen).

- **Städte** [`data/staedte.json`](../../data/staedte.json) `[DATA:0–227]`: 76 Städte mit Name und Position. Die ersten 26
  sind zugleich mögliche Standorte, mit Abgabe pro Runde `[DATA:228–253]`. Kurznamen wie im Original
  („Wilhelmsha.“, „Mühlh.“, „Clermont-F.“, „Erfurth“, „Berlin/W.“).
- **Länder** [`data/laender.json`](../../data/laender.json) `[DATA:455–524] [DATA:545 ff.]`: 14 Länder mit achsenparallelem
  Rechteck (x1, y1, x2, y2) und Nachbarliste (Ländernummern). Die Rechtecke überlappen sich und decken die Karte nicht
  vollständig ab; es gilt das erste passende Rechteck. Jede der 76 Städte liegt in mindestens einem Rechteck; Zollstationen
  bekommen kein Land (siehe [route.md](route.md)).
- Auffällige Nachbarlisten des Originals: Frankreich hat Italien, Schweiz, BRD, Belgien (nicht Luxemburg); Luxemburg hat
  BRD und Belgien (nicht Frankreich); Holland hat Belgien und BRD.
- **Zollstationen** [`data/zoll.json`](../../data/zoll.json) `[DATA:393–454]`: 31 Positionen.
- **Entfernungen**: km = INT((|Δx| + |Δy|) × 2,3) (Manhattan-Abstand in Pixeln), sowohl für Aufträge als auch für die Route.

Für das Remake wird die Karte neu gezeichnet ([PLAN.md](../PLAN.md)); die Pixelkoordinaten bleiben die Grundlage der
Regeln im Modus „Original“.
