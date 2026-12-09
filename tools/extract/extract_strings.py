#!/usr/bin/env python3
"""Extrahiert Texte und DATA-Zeilen aus TRUCKING.PRG (kompiliertes GFA-BASIC, 1988).

Aufruf:  python3 -I tools/extract/extract_strings.py original/TRUCKING docs/original/extracted

Erzeugt:
  trucking_data.tsv   Datensegment (DATA-Zeilen des BASIC-Programms), ein Eintrag pro Zeile
  trucking_ui.tsv     Textkonstanten im Code (Offset im Textsegment, Text). Der Compiler legt sie
                      direkt hinter den Aufruf der Laufzeitroutine: jsr -n(a6), Länge als Wort, Text.
  tru_high_ui.tsv     dasselbe für TRU_HIGH.PRG (Anzeige der Bestenliste)
Zeichensatz: Atari-ST-Zeichensatz ~ CP437 (ä=0x84, ö=0x94, ü=0x81, ß=0x9e).
"""
import struct, sys, os

def atari(b: bytes) -> str:
    return b.decode('cp437').replace('₧', 'ß')

def segments(path):
    d = open(path, 'rb').read()
    assert d[:2] == b'\x60\x1a', 'kein TOS-Programm'
    tlen, dlen = struct.unpack('>II', d[2:10])
    return d[28:28 + tlen], d[28 + tlen:28 + tlen + dlen]

def printable(b):
    return all(c >= 0x20 for c in b)

def inline_strings(text):
    """Liefert (offset_call, offset_text, länge, text) für alle Inline-Literale."""
    out, i = [], 0
    while i < len(text) - 6:
        if text[i:i + 2] == b'\x4e\xae':
            ln = struct.unpack('>H', text[i + 4:i + 6])[0]
            s = text[i + 6:i + 6 + ln]
            if 1 <= ln < 300 and len(s) == ln and printable(s):
                out.append((i, i + 6, ln, atari(s)))
                i += 6 + ln + (ln & 1)
                continue
        i += 2
    return out

def main(src, dst):
    os.makedirs(dst, exist_ok=True)
    text, data = segments(os.path.join(src, 'TRUCKING.PRG'))
    with open(os.path.join(dst, 'trucking_data.tsv'), 'w', encoding='utf-8') as f:
        f.write('idx\toffset_data\ttext\n')
        pos = 0
        for idx, item in enumerate(data.split(b'\x00')):
            f.write(f'{idx}\t0x{pos:04x}\t{atari(item)}\n')
            pos += len(item) + 1
    for prg, out in [('TRUCKING.PRG', 'trucking_ui.tsv'), ('TRU_HIGH.PRG', 'tru_high_ui.tsv')]:
        text, _ = segments(os.path.join(src, prg))
        with open(os.path.join(dst, out), 'w', encoding='utf-8') as f:
            f.write('offset_call\trt\ttext\n')
            for call, _, _, s in inline_strings(text):
                rt = struct.unpack('>h', text[call + 2:call + 4])[0]
                f.write(f'0x{call:05x}\t{rt}\t{s}\n')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
