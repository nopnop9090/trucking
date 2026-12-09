#!/usr/bin/env python3
"""Disassembly von TRUCKING.PRG mit eingefügten Textkonstanten.

Aufruf:
  python3 -I tools/extract/tos_reloc.py original/TRUCKING/TRUCKING.PRG build/TRUCKING
  python3 -I tools/re/disasm.py build/TRUCKING > build/TRUCKING.dis

Der GFA-Compiler legt Textkonstanten direkt hinter den Aufruf `jsr -n(a6)`. objdump würde die
Textbytes als Code lesen; deshalb wird das Textsegment stückweise zwischen den Konstanten
disassembliert. Benötigt m68k-linux-gnu-objdump (Paket binutils-m68k-linux-gnu).
"""
import subprocess, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'extract'))
from extract_strings import inline_strings  # noqa: E402

def objdump(path, start, stop):
    r = subprocess.run(['m68k-linux-gnu-objdump', '-D', '-b', 'binary', '-m', 'm68k:68000',
                        f'--start-address={start}', f'--stop-address={stop}', path],
                       capture_output=True, text=True, check=True)
    return [l for l in r.stdout.splitlines() if l[:1] == ' ' and ':' in l]

def main(build):
    path = os.path.join(build, 'text.bin')
    text = open(path, 'rb').read()
    pos = 0
    for call, toff, ln, s in inline_strings(text):
        if call + 4 > pos:
            for l in objdump(path, pos, call + 4):
                print(l)
        print(f'{toff:8x}:\t\t\t\t.str "{s}"')
        pos = toff + ln + (ln & 1)
    for l in objdump(path, pos, len(text)):
        print(l)

if __name__ == '__main__':
    main(sys.argv[1])
