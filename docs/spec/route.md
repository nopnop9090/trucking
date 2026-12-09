# Route `[0x5a20]`

Ohne gewählten Auftrag: „Eine Festlegung der Route ohne Auftrag ist nicht möglich!!“.

Bildschirm `KARTE_ZL.PIC` (76 Städte als Punkte, 31 Zollstationen als Kreise mit Querbalken). Oben links:
Startstadt und Zielstadt des Auftrags, darunter die bisher geplanten km. Unten links: Land des letzten Punkts.
Felder „Zurück“ (x 0–60), „Neu“ (x 68–123, Route neu beginnen), „GO“ (x 130–161), jeweils y 0–22.

## Planung

- Startpunkt ist der aktuelle Standort (Pixelposition des Pfeils) `[0x5b76]`. Dessen Land wird bestimmt.
- Jeder weitere Punkt wird angeklickt: eine Stadt (Trefferfeld ±7 px) oder eine Zollstation (±5 px) `[0x5f0a] [0x6312]`.
- Höchstens 11 Punkte (Zähler 12 erreicht → „Weiter geht's nicht. Eine Weltreise ist bei Neckermann billiger!“) `[0x5e96]`.
- **Teilstrecke** km = INT((|Δx| + |Δy|) × 2,3) zum vorigen Punkt; die Summe wird angezeigt `[0x625e] [0x6584]` `[EMU]` (Frankfurt → Köln: 128 km).
- Land eines Stadtpunkts: erstes Land in [`data/laender.json`](../../data/laender.json), dessen Rechteck (x1, y1, x2, y2) den Punkt
  echt enthält `[0xa7d2]`. Alle 76 Städte liegen in mindestens einem Rechteck. **Zollstationen bekommen kein Land**: der Klick auf
  eine Zollstation ruft die Landbestimmung nicht auf `[0x5f0a]`–`[0x62e0]`, das „aktuelle Land“ bleibt das der vorigen Stadt.
- Zu Beginn jeder Route werden die Routenfelder geleert (`ARRAYFILL`) `[0x5ad6]`. Ein geparkter Pfeil liegt bei (20, 300) und damit
  im Rechteck Frankreichs.

## Länder und Zoll `[0x6706] [0x680a] [0x60f4]`

- Zwei Zollstationen direkt hintereinander: „Die Höflichkeit gebietet es, durch mind. 1 Stadt dieses schönen Landes zu fahren.“, Route wird verworfen.
- Wechselt das Land von einem Punkt zum nächsten:
  - war der vorige Punkt **keine** Zollstation: „Ihr Ziel: ‹Land› – Sie haben den Zoll vergessen!“, Route verworfen `[EMU]`;
  - war er eine Zollstation, muss das alte Land in der Nachbarliste (`nachbarn`) des neuen stehen, sonst
    „Veranstalten Sie ein internationales Länderhüpfen? Sie haben den Zoll vergessen!“, Route verworfen.
- Eine Zollstation zählt so als Grenzübergang: Stadt (Land A) → Zollstation → Stadt (Land B).

Geklärt (Code gelesen): Da Zollstationen kein Land haben, ist es gleich, auf welcher Seite der Grenze sie liegen. Geprüft
wird erst bei der nächsten Stadt: altes Land (das der Stadt vor der Zollstation) muss in der Nachbarliste des neuen stehen.

Folgen der Rechtecke `[SCR]`-frei, aber aus den Daten: Brüssel, Luxemburg (Stadt) und Genf liegen im Rechteck Frankreichs,
Stettin in dem der DDR, Königsberg in dem Polens. Paris → Brüssel geht daher ohne Zoll, Brüssel → Antwerpen braucht Zoll.

## GO `[0x694c]`

Vor der Fahrt wird geprüft:

1. Standort vorhanden, sonst „Ich sehe keinen Standort! Soll ich von Hawaii aus starten??“.
2. Am aktuellen Platz steht ein LKW des geforderten Typs, sonst „Möchten Sie den Transport mit einer Schubkarre erledigen??“.
3. Dieser LKW ist in diesem Zug noch nicht gefahren, sonst „Dieser LKW wurde in dieser Runde bereits gefahren!“.

Die Route muss weder die Start- noch die Zielstadt enthalten; die Folgen regelt die Abrechnung ([fahrt.md](fahrt.md)).
GO ohne einen einzigen Punkt arbeitet im Original mit alten Werten der Routenfelder; das Remake behandelt das als Fahrt ohne Punkte (DEV-007).
