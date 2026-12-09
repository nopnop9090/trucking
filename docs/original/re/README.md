# Rückübersetzung von TRUCKING.PRG

## Ablauf

```
sudo apt-get install binutils-m68k-linux-gnu
python3 -I tools/extract/extract_strings.py original/TRUCKING docs/original/extracted
python3 -I tools/extract/tos_reloc.py original/TRUCKING/TRUCKING.PRG build/TRUCKING
python3 -I tools/re/disasm.py build/TRUCKING > build/TRUCKING.dis
python3 -I tools/re/annotate.py build/TRUCKING.dis > build/TRUCKING.ann
python3 -I tools/re/pseudo.py build/TRUCKING.dis > build/TRUCKING.pseudo
python3 -I tools/extract/make_data_json.py .
```

`build/` ist nicht im Repository (abgeleitete Inhalte, siehe [LEGAL.md](../../LEGAL.md)).

## Aufbau des Programms

- TOS-Programm: Text 0x10444, Daten 0x171e, BSS 0x562e Bytes.
- Textsegment 0x0000–0x29ff: GFA-Basic-Laufzeitbibliothek. Aufruf über `jsr -n(a6)`, a6 = Textanfang + 0x287c.
- 0x2a54 ff.: das BASIC-Programm. Hauptprogramm bis 0xa5d2 (mit `GOTO`-Sprüngen), danach Prozeduren, aufgerufen mit
  `lea ADR,a0 ; jsr 346(a6)` (GOSUB).
- Variablen: a5-relativ im BSS, Namen siehe [`tools/re/vars.tsv`](../../../tools/re/vars.tsv).
- Zahlen: GFA-Gleitkomma, 48 Bit (32 Bit Mantisse, Exponent mit Bias 511, Vorzeichen im obersten Bit). In Registern
  „FAC1“ = d0/d1/d2, „FAC2“ = d3/d4/d5.
- Textkonstanten stehen im Code direkt hinter dem Aufruf: `jsr -n(a6)`, Länge als Wort, Text, ggf. Füllbyte.
- DATA-Zeilen bilden das Datensegment (nullterminierte Texte). `RESTORE` setzt einen Byte-Offset (`a4@(2786)`).

## Wichtige Laufzeitroutinen

| Offset | Bedeutung |
|---|---|
| −9250 / −9274 | FAC1 / FAC2 aus Variable laden |
| −9230 | FAC1 in Variable speichern |
| −9148, −9152, −8922, −8804, −8810 | Addition, Subtraktion, Multiplikation, Division (zwei Richtungen) |
| −7330, −7274, −7250, −7256, −7226, −7220 | Vergleiche =, <>, <, >, >=, <= |
| −5660, −5664, −5646, −5632 | ADD, SUB, MUL, DIV auf Variable |
| −5618 | RANDOM(FAC1) (XBIOS Random) |
| −7480 / −7416 / −7560 | Ganzzahl → FAC, FAC → Ganzzahl, INT |
| −7202 / −7194 | FAC × 2 / FAC × 2^d3 |
| −2958, −2534 / −2824, −2454 | Feldelement lesen / schreiben (1- und mehrdimensional) |
| −762 / −710 | READ Text / READ Zahl |
| −4402 | ALERT |
| −6740 / −6550 | FOR / NEXT |
| −6926 / −6884 | INC / DEC |
| −5330, −4016 | Textposition, TEXT |
