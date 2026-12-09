#!/usr/bin/env python3
"""Liest ein TOS-Programm (PRG) und gibt Segmente sowie die Relocation-Liste aus.
Aufruf: python3 -I tos_reloc.py PRG OUTDIR
Erzeugt OUTDIR/text.bin, OUTDIR/data.bin, OUTDIR/reloc.txt (Offsets relativ zum Textanfang, hex)."""
import struct, sys, os
d = open(sys.argv[1], 'rb').read(); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
tl, dl, bl, sl = struct.unpack('>IIII', d[2:18])
body = d[28:28 + tl + dl]
open(f'{out}/text.bin', 'wb').write(body[:tl]); open(f'{out}/data.bin', 'wb').write(body[tl:])
p = 28 + tl + dl + sl
first = struct.unpack('>I', d[p:p + 4])[0]; p += 4
rel = []
if first:
    a = first; rel.append(a)
    while True:
        b = d[p]; p += 1
        if b == 0: break
        if b == 1: a += 254; continue
        a += b; rel.append(a)
open(f'{out}/reloc.txt', 'w').write('\n'.join(f'{x:x}' for x in rel))
print(f'text={tl:#x} data={dl:#x} bss={bl:#x} sym={sl:#x} relocs={len(rel)}')
