#!/usr/bin/env python3
"""Übersetzt die Disassembly von TRUCKING.PRG in lesbaren Pseudocode (Hilfsmittel, keine
vollständige Dekompilierung).

Aufruf:  python3 -I tools/re/pseudo.py build/TRUCKING.dis [START END] > build/TRUCKING.pseudo

Verfolgt die Register des kompilierten GFA-BASIC (FAC1 = d0-d2, FAC2 = d3-d5, Ganzzahl in d0,
Stapel) als Ausdrücke und gibt Zuweisungen, Vergleiche, Sprünge, Textausgaben und GOSUBs aus.
Nicht erkannte Befehle erscheinen unverändert mit '|'. Variablennamen siehe VARS.
"""
import re, sys

BIAS = 511
VARS = {}
DATAIDX = {}  # Byte-Offset im Datensegment -> Eintragsnummer (trucking_data.tsv)  # V_xxxx -> sprechender Name, wird beim Lesen ergänzt (vars.tsv)

def vname(off):
    k = f'V_{0xb1fe + off:04x}'
    return VARS.get(k, k)

def fl_unpacked(m, e, lo=0):
    m &= 0xffffffff; e &= 0xffffffff
    v = (m + (lo & 0xffff) / 65536) / 2**32 * 2**((e & 0x3ff) - BIAS)
    return -v if e & 0x80000000 or e & 0x8000 else v

def fl_packed(m, e):
    m &= 0xffffffff
    if (e & 0x3ff) == 0 and (m & 0x7fffffff) == 0:
        return 0.0
    v = (m | 0x80000000) / 2**32 * 2**((e & 0x3ff) - BIAS)
    return -v if m & 0x80000000 else v

def num(x):
    return str(int(x)) if x == int(x) else f'{x:.6g}'

CMP = {-7330: '=', -7274: '<>', -7250: '<', -7256: '>', -7226: '>=', -7220: '<='}

def main(path, start=0, end=1 << 30):
    raw = open(path).read().splitlines()
    ins = []
    for l in raw:
        m = re.match(r'\s*([0-9a-f]+):\t(?:[0-9a-f ]+\t)?(.*)', l)
        if m:
            ins.append((int(m.group(1), 16), m.group(2).strip()))
    ins = [x for x in ins if start <= x[0] < end]
    F1 = F2 = D0 = D1 = A0 = A1 = S = '?'
    D = {}
    stack = []
    cond = None
    out = []
    def emit(a, s):
        out.append(f'{a:5x}  {s}')
    i = 0
    while i < len(ins):
        a, t = ins[i]
        t = re.sub(r'%a5@\((-?\d+)\)', lambda mm: vname(int(mm.group(1))), t)
        nxt = [x[1] for x in ins[i + 1:i + 3]]
        # Gleitkommakonstante in Registern
        m = re.match(r'movel #(-?\d+),%d([03])$', t)
        if m and len(nxt) == 2:
            r = int(m.group(2))
            mm = re.match(rf'(?:moveq|movel|movew) #(-?\d+),%d{r+1}$', nxt[0])
            ee = re.match(rf'movel #(-?\d+),%d{r+2}$', nxt[1])
            if mm and ee and 400 < (int(ee.group(1)) & 0x3ff) < 640:
                v = num(fl_unpacked(int(m.group(1)), int(ee.group(1)), int(mm.group(1))))
                if r == 0: F1 = v
                else: F2 = v
                i += 3; continue
        m = re.match(r'moveq #0,%d([25])$', t)
        if m:  # Null als Gleitkommazahl (Exponent 0)
            if m.group(1) == '5': F2 = '0'
            else: F1 = '0'
            i += 1; continue
        # gepackte Konstante direkt in Variable
        m = re.match(r'lea (\S+),%a0$', t)
        if m and len(nxt) == 2:
            mm = re.match(r'movel #(-?\d+),%a0@\+$', nxt[0]); ee = re.match(r'movew #(-?\d+),%a0@$', nxt[1])
            if mm and ee:
                emit(a, f'{m.group(1)} = {num(fl_packed(int(mm.group(1)), int(ee.group(1))))}')
                i += 3; continue
        if m:
            A0 = m.group(1); i += 1; continue
        m = re.match(r'lea (\S+),%a1$', t)
        if m: A1 = m.group(1); i += 1; continue
        m = re.match(r'(?:moveq|movel|movew) #(-?\d+),%d(\d)$', t)
        if m:
            D[int(m.group(2))] = m.group(1)
            if m.group(2) == '0' and i + 1 < len(ins) and ins[i + 1][1] == 'addl %a5,%d0':
                D[0] = '&' + vname(int(m.group(1))); i += 2; continue
            i += 1; continue
        if t == 'movel %d0,%sp@-': stack.append(D.get(0, '?')); i += 1; continue
        if t == 'movel %a1@+,%a0@+' and i + 1 < len(ins) and ins[i + 1][1] == 'movew %a1@,%a0@':
            emit(a, f'{A0} = {A1}'); i += 2; continue
        if t == 'moveml %d0-%d2,%sp@-': stack.append(F1); i += 1; continue
        if t == 'moveml %sp@+,%d3-%d5': F2 = stack.pop() if stack else '?'; i += 1; continue
        if t == 'moveml %sp@+,%d0-%d2': F1 = stack.pop() if stack else '?'; i += 1; continue
        if t == 'pea %a0@': stack.append(S); i += 1; continue
        m = re.match(r'movel %sp@\+,%d(\d)$', t)
        if m: D[int(m.group(1))] = stack.pop() if stack else '?'; i += 1; continue
        if t == 'moveal %sp@+,%a0': A0 = stack.pop() if stack else '?'; i += 1; continue
        if t == 'moveal %sp@+,%a1': A1 = stack.pop() if stack else '?'; i += 1; continue
        m = re.match(r'movel #(\d+),%a4@\(2786\)$', t)
        if m: emit(a, f'RESTORE data+{m.group(1)}  [{DATAIDX.get(int(m.group(1)), "?")}]'); i += 2; continue
        if t == 'clrl %a4@(2786)': emit(a, 'RESTORE data+0  [Eintrag 0]'); i += 1; continue
        m = re.match(r'pea (0x[0-9a-f]+)$', t)
        if m: stack.append(str(int(m.group(1), 16))); i += 1; continue
        m = re.match(r'movew #(-?\d+),%sp@-$', t)
        if m: stack.append(m.group(1)); i += 1; continue
        m = re.match(r'clrw (\S+)$', t)
        if m and not m.group(1).startswith('%'): emit(a, f'{m.group(1)}% = 0'); i += 1; continue
        m = re.match(r'(?:jsr|jmp) %fp@\((-?\d+)\)', t)
        if m:
            n = int(m.group(1))
            if n == -9250: F1 = A0
            elif n == -9274: F2 = A0
            elif n == -9230: emit(a, f'{A0} = {F1}')
            elif n == -9254: D[0] = A0
            elif n == -9148: F1 = f'({F1} + {F2})'
            elif n == -9152: F1 = f'({F2} - {F1})'
            elif n == -8922: F1 = f'{F1} * {F2}'
            elif n == -8804: F1 = f'{F1} / {F2}'
            elif n == -8810: F1 = f'{F2} / {F1}'
            elif n == -7480: F1 = D.get(0, '?')
            elif n in (-7416, -7636): D[0] = f'int({F1})'
            elif n in CMP:
                cond = f'{F1} {CMP[n]} {F2}'
                nx = [x[1] for x in ins[i + 1:i + 5]]
                if len(nx) == 4 and nx[0] == 'moveq #0,%d0' and nx[1] == 'tstw %d2' and nx[2].startswith('beqs') and nx[3] == 'moveq #-1,%d0':
                    D[0] = cond; cond = None; i += 5; continue
                D[0] = cond
            elif n == -5660: emit(a, f'ADD {A0}, {F1}')
            elif n == -5664: emit(a, f'SUB {A0}, {F1}')
            elif n == -5646: emit(a, f'MUL {A0}, {F1}')
            elif n == -5632: emit(a, f'DIV {A0}, {F1}')
            elif n == -5618: F1 = f'RANDOM({F1})'
            elif n == -2958: F1 = f'{A1}({D.get(0,"?")})'
            elif n == -2534:
                k = int(D.get(7, '2')); idx = stack[-(k - 1):] if k > 1 else []
                del stack[len(stack) - len(idx):]
                F1 = f'{A1}({",".join(idx + [D.get(0, "?")])})'
            elif n == -2386: D[0] = f'&{A1}({D.get(0,"?")})'
            elif n in (-2384,):
                k = int(D.get(7, '2')); idx = stack[-(k - 1):] if k > 1 else []
                del stack[len(stack) - len(idx):]
                D[0] = f'&{A1}({",".join(idx + [D.get(0, "?")])})'
            elif n == -2858: S = f'{A1}$({D.get(0,"?")})'
            elif n == -3634: S = f'STR$({F1})'
            elif n in (-3566, -3554, -3542, -3528):
                if i + 1 < len(ins) and ins[i + 1][1].startswith('.str'):
                    S = ins[i + 1][1][5:]; i += 1
                if n in (-3542, -3528): emit(a, f'PRINT {S}')
            elif n == -3260: S = f'{A1} + {S}'
            elif n == -6926: emit(a, f'INC {A0}')
            elif n == -762: S = 'READ$'
            elif n == -4402: D[0] = f'ALERT({D.get(0,"?")},{S},{D.get(1,"?")})'
            elif n == -6884: emit(a, f'DEC {D.get(0,"?")}')
            elif n == -6900: emit(a, f'INC {D.get(0,"?")}')
            elif n == -710: F1 = 'READ'
            elif n == -2694: emit(a, f'DIM {A1}({D.get(0,"?")})')
            elif n == -2692:
                k = int(D.get(7, '2')); idx = stack[-(k - 1):]; del stack[len(stack) - len(idx):]
                emit(a, f'DIM {A1}({",".join(idx[::-1] + [D.get(0,"?")])})')
            elif n == -2824: emit(a, f'{A1}({stack.pop() if stack else "?"}) = {F1}')
            elif n == -2454:
                k = int(D.get(7, '2')); idx = stack[-k:]; del stack[len(stack) - len(idx):]
                emit(a, f'{A1}({",".join(idx)}) = {F1}')
            elif n == -2734: emit(a, f'{A1}$({stack.pop() if stack else "?"}) = {S}')
            elif n == -7152: emit(a, f'PRINT {F1}')
            elif n == -6958: emit(a, f'DEC {A0}')
            elif n == -3658: S = f'CHR$({D.get(0,"?")})'
            elif n == -7560: F1 = f'INT({F1})'
            elif n == -7202: F1 = f'{F1} * 2'
            elif n == -7194: F1 = f'{F1} * 2^({D.get(3,"?")})'
            elif n == -1538: F1 = 'INPUT'
            elif n == -7128: emit(a, 'PRINT (Zeilenende)')
            elif n == -5330: emit(a, f'AT y={D.get(0,"?")} x={D.get(1,"?")}')
            elif n == -4016: emit(a, f'TEXT {S}')
            elif n == -6740: emit(a, f'FOR {A0} TO {F1}')
            elif n == -6550: emit(a, 'NEXT')
            elif n == -1258: emit(a, f'PRINT AT {D.get(0,"?")},{D.get(1,"?")}')
            elif n == 346: emit(a, f'GOSUB {A0}')
            else: emit(a, f'RT{n}  [d0={D.get(0,"?")} d1={D.get(1,"?")} a0={A0} a1={A1} F1={F1}]')
            i += 1; continue
        m = re.match(r'(beqs|bnes|beqw|bnew|bras|braw|jmp) (0x[0-9a-f]+)$', t)
        if m:
            op = m.group(1)
            if op.startswith('bne') and cond: emit(a, f'IF {cond} GOTO {m.group(2)}'); cond = None
            elif op.startswith('beq') and cond: emit(a, f'IF NOT ({cond}) GOTO {m.group(2)}'); cond = None
            else: emit(a, f'GOTO {m.group(2)}' if op[0] in 'bj' and op not in ('beqs', 'bnes') else f'{op} {m.group(2)}')
            i += 1; continue
        m = re.match(r'(andl|orl) %sp@\+,%d0$', t)
        if m:
            o = stack.pop() if stack else '?'
            D[0] = f'({o}) {"AND" if m.group(1)=="andl" else "OR"} ({D.get(0, "?")})'; i += 1; continue
        if t == 'movel %d0,%d2' and i + 2 < len(ins) and ins[i + 1][1] == 'sne %d2':
            cond = D.get(0, '?'); i += 3; continue
        m = re.match(r'movel (V_\w+|[a-z_]\w*),%d(\d)$', t)
        if m: D[int(m.group(2))] = m.group(1) + '%'; i += 1; continue
        m = re.match(r'movel %d0,(V_\w+|[a-z_]\w*)$', t)
        if m: emit(a, f'{m.group(1)}% = {D.get(0, "?")}'); i += 1; continue
        if t in ('tstw %d2', 'moveq #-1,%d0', 'extw %d2', 'nop'):
            i += 1; continue
        emit(a, f'| {t}')
        i += 1
    print('\n'.join(out))

if __name__ == '__main__':
    import os
    vf = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vars.tsv')
    if os.path.exists(vf):
        for l in open(vf, encoding='utf-8'):
            if l.strip() and not l.startswith('#'):
                k, v = l.split('\t')[:2]; VARS[k] = v.strip()
    df = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'docs', 'original', 'extracted', 'trucking_data.tsv')
    if os.path.exists(df):
        for l in list(open(df, encoding='utf-8'))[1:]:
            p = l.split('\t'); DATAIDX[int(p[1], 16)] = f'Eintrag {p[0]}: {p[2].strip()[:20]}'
    a = sys.argv[1:]
    main(a[0], int(a[1], 16) if len(a) > 1 else 0, int(a[2], 16) if len(a) > 2 else 1 << 30)
