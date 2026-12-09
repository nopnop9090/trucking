#!/usr/bin/env python3
"""Erzeugt data/*.json aus den DATA-Zeilen von TRUCKING.PRG.

Aufruf:  python3 -I tools/extract/make_data_json.py .
Voraussetzung: docs/original/extracted/trucking_data.tsv (tools/extract/extract_strings.py).

Die Lesereihenfolge folgt der Init-Prozedur des Originals (Textoffset 0xc988 ff., siehe
docs/original/re/README.md): RESTORE-Sprünge und Schleifengrenzen sind dort abgelesen.
Koordinaten sind Pixel auf den Originalkarten (640 x 400, monochrom).
"""
import json, os, sys

def load(root):
    rows = open(os.path.join(root, 'docs/original/extracted/trucking_data.tsv'), encoding='utf-8').read().splitlines()[1:]
    return [r.split('\t', 2)[2] for r in rows]

def num(s):
    v = float(s)
    return int(v) if v == int(v) else v

def main(root):
    d = load(root)
    out = os.path.join(root, 'data'); os.makedirs(out, exist_ok=True)
    src = 'TRUCKING.PRG, Datensegment (DATA-Zeilen), Index = Zeile in docs/original/extracted/trucking_data.tsv'
    p = 0
    names = d[0:76]; p = 76
    xy = [(num(d[p + 2 * i]), num(d[p + 2 * i + 1])) for i in range(76)]; p += 152
    abg = [num(x) for x in d[p:p + 26]]; p += 26
    staedte = [{'nr': i + 1, 'name': names[i], 'x': xy[i][0], 'y': xy[i][1],
                'standort': i < 26, 'abgabe_pro_runde': abg[i] if i < 26 else None} for i in range(76)]
    waren = []
    for i in range(42):
        waren.append({'nr': i + 1, 'name': d[p], 'typ': num(d[p + 1]), 'wert': num(d[p + 2])}); p += 3
    lkw = []
    for i in range(4):
        lkw.append({'nr': i + 1, 'name': d[p], 'preis': num(d[p + 1])}); p += 2
    bilder = d[p:p + 5]; p += 5
    zoll = []
    for i in range(31):
        zoll.append({'nr': i + 1, 'x': num(d[p]), 'y': num(d[p + 1])}); p += 2
    laender = []
    for i in range(14):
        laender.append({'nr': i + 1, 'name': d[p], 'x1': num(d[p + 1]), 'y1': num(d[p + 2]),
                        'x2': num(d[p + 3]), 'y2': num(d[p + 4])}); p += 5
    for i in range(4):
        lkw[i].update({'tank_l': num(d[p]), 'verbrauch_l_100km': num(d[p + 1]), 'abgabe_pro_runde': num(d[p + 2]),
                       'kmh': num(d[p + 3]), 'radius_km': num(d[p + 4])}); p += 5
    for i in range(14):
        nb = []
        while d[p] != '-1':
            nb.append(num(d[p])); p += 1
        p += 1
        laender[i]['nachbarn'] = nb
    tuev = d[p:p + 8]; p += 8
    reifen = d[p:p + 8]; p += 8
    titel = d[p:p + 6]; p += 6
    ereignisse = []
    while p + 5 <= len(d) and d[p].strip():
        ereignisse.append({'block': len(ereignisse) + 1, 'zeilen': [x.rstrip() for x in d[p:p + 5]]}); p += 5
    def w(name, obj):
        json.dump({'quelle': src, 'daten': obj}, open(os.path.join(out, name), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        open(os.path.join(out, name), 'a').write('\n')
    w('staedte.json', staedte)
    w('waren.json', waren)
    w('lkw.json', lkw)
    w('zoll.json', zoll)
    w('laender.json', laender)
    # Zuordnung der Textblöcke zu den Ereignisnummern (RANDOM(70) = 20..31) und Sabotage-Meldungen,
    # abgelesen an den RESTORE-Befehlen der Fahrtsimulation (docs/spec/fahrt.md)
    ids = [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 'sabotage_erfolg', 'sabotage_fehlschlag', 'sabotage_abgebrochen', 30, 31]
    w('texte.json', {'tuev': tuev, 'reifen': reifen, 'titel': titel, 'bilder': bilder,
                     'ereignisse': [{'id': i, 'zeilen': e['zeilen']} for i, e in zip(ids, ereignisse)]})
    print('gelesen bis Eintrag', p, 'von', len(d))

if __name__ == '__main__':
    main(sys.argv[1])
