#!/usr/bin/env python3
"""Annotiert die Disassembly von TRUCKING.PRG (siehe disasm.py).

Aufruf:  python3 -I tools/re/annotate.py build/TRUCKING.dis > build/TRUCKING.ann

- jsr -n(a6): Aufrufe der GFA-Laufzeitbibliothek, Namen aus RT ('?' = Vermutung).
  a6 = Textanfang + 0x287c; Routine liegt bei Textoffset 0x287c - n.
- a5@(x): Variablen des BASIC-Programms, benannt V_xxxx (Offset im BSS: 0xb1fe + x).
- Gleitkommakonstanten (GFA, 48 Bit: Mantisse 32 Bit, Exponent mit Bias 511) werden ausgerechnet,
  wenn sie als `movel #m,%d3 / movel|moveq #,%d4 / movel #e,%d5` (oder d0/d1/d2) geladen werden.
- `lea ADR,%a0 ; jsr 346(a6)` ist ein GOSUB auf eine Prozedur.
"""
import re, sys

RT = {
    -9250: 'FAC1=(a0)', -9254: 'd0=INT((a0))', -9274: 'FAC2=(a0)+?', -9230: '(a0)=FAC1',
    -9148: 'FAC1+=FAC2', -9152: 'FAC1=FAC2-FAC1?', -8922: 'FAC1*=FAC2', -8810: 'FAC1=FAC2/FAC1?',
    -8804: 'FAC1/=FAC2?',
    -7480: 'FAC1=FLOAT(d0)', -7416: 'd0=INT(FAC1)', -7636: 'd0=TRUNC(FAC1)?',
    -7256: 'CMP FAC1,FAC2 (a)', -7250: 'CMP FAC1,FAC2 (b)', -7330: 'CMP FAC1,FAC2 (c)',
    -7274: 'CMP FAC (d)', -7226: 'CMP FAC (e)',
    -5660: '(a0)+=FAC1', -5664: '(a0)-=FAC1', -5646: '(a0)*=FAC1', -5632: '(a0)/=FAC1',
    -5618: 'd0=INT(RND*FAC1)  [RANDOM]', -5082: 'FAC1=RND',
    -3566: 'LIT$ (a)', -3554: 'LIT$ (b)', -3542: 'LIT$ (c)', -3528: 'LIT$ (d)',
    -1258: 'PRINT AT(d0,d1)?', 346: 'GOSUB a0',
}

FLOATREG = [('d0', 'd1', 'd2'), ('d3', 'd4', 'd5')]

def gfa_float(m, e):
    exp = (e & 0x3ff) - 511
    sign = -1 if (e & 0x8000) or (e < 0) else 1
    m &= 0xffffffff
    return sign * m / 2**32 * 2**exp

def imm(s):
    m = re.search(r'#(-?\d+)', s)
    return int(m.group(1)) if m else None

def main(path):
    lines = open(path).read().splitlines()
    out = []
    for i, l in enumerate(lines):
        note = ''
        m = re.search(r'jsr %fp@\((-?\d+)\)|jmp %fp@\((-?\d+)\)', l)
        if m:
            n = int(m.group(1) or m.group(2))
            note = RT.get(n, f'RT{n}')
        l2 = re.sub(r'%a5@\((-?\d+)\)', lambda mm: f'V_{0xb1fe + int(mm.group(1)):04x}', l)
        for regs in FLOATREG:
            if re.search(rf'movel #-?\d+,%{regs[0]}$', l) and i + 2 < len(lines):
                a, b = lines[i + 1], lines[i + 2]
                if re.search(rf',%{regs[1]}$', a) and re.search(rf'movel #-?\d+,%{regs[2]}$', b):
                    mm, ee = imm(l), imm(b)
                    if mm is not None and ee is not None and 400 < (ee & 0x3ff) < 640:
                        note = f'const {regs[0]}..{regs[2]} = {gfa_float(mm, ee):.6g}'
        out.append(l2 + (f'\t; {note}' if note else ''))
    print('\n'.join(out))

if __name__ == '__main__':
    main(sys.argv[1])
