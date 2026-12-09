#!/usr/bin/env python3
"""Erzeugt src/ui/karte_pfade.ts: Mitteleuropa-Karte im Pixelraum der Originalkarte (640 × 400).

Grundlage: Natural Earth (gemeinfrei, naturalearthdata.com) ne_50m_admin_0_countries und, für die innerdeutsche
Grenze von 1988, die deutschen Länder aus ne_10m_admin_1_states_provinces.

Die Geodaten werden mit einer Thin-Plate-Spline-Abbildung so verzogen, dass die 76 Städte genau auf ihren
Pixelpositionen des Originals liegen (Passpunkte: tools/map/staedte_geo.json). Damit gelten die Entfernungen und
Klickflächen des Originals unverändert, und die Karte sieht trotzdem aus wie Mitteleuropa.

Aufruf: python3 -I tools/map/make_karte.py <ordner mit den geojson-Dateien> .
Benötigt numpy und shapely.
"""
import json, math, pathlib, sys
import numpy as np
from shapely.geometry import shape, box, Polygon, MultiPolygon
from shapely.ops import unary_union

B, H = 640, 400
RAND = 40  # über den Rand hinaus zeichnen, damit Zoom nicht an Kanten endet

GRUPPEN_1988 = {
    'SUN': ['RUS', 'LTU', 'LVA', 'EST', 'BLR', 'UKR', 'MDA'],
    'YUG': ['SVN', 'HRV', 'BIH', 'SRB', 'MNE', 'MKD', 'KOS'],
    'CSK': ['CZE', 'SVK'],
}
NAMEN_HEUTE = {
    'FRA': 'Frankreich', 'LUX': 'Luxemburg', 'BEL': 'Belgien', 'NLD': 'Niederlande', 'DEU': 'Deutschland', 'CHE': 'Schweiz',
    'AUT': 'Österreich', 'ITA': 'Italien', 'SVN': 'Slowenien', 'HRV': 'Kroatien', 'SRB': 'Serbien', 'ROU': 'Rumänien',
    'HUN': 'Ungarn', 'CZE': 'Tschechien', 'SVK': 'Slowakei', 'POL': 'Polen', 'RUS': 'Russland', 'DNK': 'Dänemark',
    'GBR': 'Großbritannien', 'BIH': 'Bosnien und Herzegowina', 'UKR': 'Ukraine', 'LTU': 'Litauen', 'BLR': 'Belarus',
    'LIE': 'Liechtenstein', 'SWE': 'Schweden', 'MNE': 'Montenegro', 'KOS': 'Kosovo', 'MDA': 'Moldau', 'BGR': 'Bulgarien',
}
NAMEN_1988 = dict(NAMEN_HEUTE, DEU='BRD', DDR='DDR', NLD='Holland', SUN='Sowjetunion', YUG='Jugoslawien', CSK='Tschechoslowakei')
DDR_LAENDER = {'Mecklenburg-Vorpommern', 'Brandenburg', 'Berlin', 'Sachsen', 'Sachsen-Anhalt', 'Thüringen'}


def tps_fit(src, dst, lam=1e-3):
    n = len(src)
    d = np.linalg.norm(src[:, None, :] - src[None, :, :], axis=2)
    K = np.where(d > 0, d * d * np.log(d + 1e-12), 0.0) + lam * np.eye(n)
    P = np.hstack([np.ones((n, 1)), src])
    A = np.zeros((n + 3, n + 3))
    A[:n, :n] = K; A[:n, n:] = P; A[n:, :n] = P.T
    rhs = np.zeros((n + 3, 2)); rhs[:n] = dst
    w = np.linalg.solve(A, rhs)
    def f(pts):
        pts = np.asarray(pts, dtype=float)
        d = np.linalg.norm(pts[:, None, :] - src[None, :, :], axis=2)
        U = np.where(d > 0, d * d * np.log(d + 1e-12), 0.0)
        return U @ w[:n] + np.hstack([np.ones((len(pts), 1)), pts]) @ w[n:]
    return f


def vor(lat, lon):
    return (lon * math.cos(math.radians(50)), lat)


def main(src, root):
    root = pathlib.Path(root)
    geo = json.load(open(root / 'tools/map/staedte_geo.json'))
    st = json.load(open(root / 'data/staedte.json'))['daten']
    quelle = np.array([vor(*p) for p in geo['lage']])
    ziel = np.array([[s['x'], s['y']] for s in st], dtype=float)
    f = tps_fit(quelle, ziel)
    fehler = np.abs(f(quelle) - ziel).max()
    print('größter Passfehler', round(float(fehler), 2), 'px')

    welt = json.load(open(pathlib.Path(src, 'ne_50m_admin_0_countries.geojson')))
    rahmen_geo = box(-6, 41, 28, 58)  # grob in Grad, vor dem Verziehen
    rahmen_px = box(-RAND, -RAND, B + RAND, H + RAND)
    laender = {}
    for ft in welt['features']:
        p = ft['properties']
        iso = p.get('ADM0_A3') or p.get('ISO_A3')
        g = shape(ft['geometry'])
        if not g.intersects(rahmen_geo):
            continue
        laender[iso] = g.intersection(rahmen_geo)
    # Deutschland 1988 aus den Ländern
    adm1 = json.load(open(pathlib.Path(src, 'ne_10m_admin_1_states_provinces.geojson')))
    ost, west = [], []
    for ft in adm1['features']:
        p = ft['properties']
        if p.get('adm0_a3') != 'DEU':
            continue
        (ost if p.get('name') in DDR_LAENDER else west).append(shape(ft['geometry']).buffer(0))
    ddr = unary_union(ost).buffer(0.002).intersection(laender['DEU'])
    brd = laender['DEU'].difference(ddr)

    def verziehen(g):
        def ring(coords):
            pts = np.array([vor(lat, lon) for lon, lat in coords])
            return [tuple(map(float, q)) for q in f(pts)]
        polys = [g] if isinstance(g, Polygon) else list(getattr(g, 'geoms', []))
        out = []
        for pg in polys:
            if not isinstance(pg, Polygon) or pg.is_empty:
                continue
            out.append(Polygon(ring(pg.exterior.coords), [ring(i.coords) for i in pg.interiors]).buffer(0))
        return unary_union(out).intersection(rahmen_px) if out else Polygon()

    def pfad(g):
        polys = [g] if isinstance(g, Polygon) else list(getattr(g, 'geoms', []))
        teile = []
        for pg in polys:
            if not isinstance(pg, Polygon) or pg.area < 0.5:
                continue
            pg = pg.simplify(0.25)
            for r in [pg.exterior, *pg.interiors]:
                teile.append('M' + 'L'.join(f'{x:.1f},{y:.1f}' for x, y in list(r.coords)[:-1]) + 'Z')
        return ''.join(teile)

    def fassung(geos, namen):
        out = []
        for iso, g in geos.items():
            w = verziehen(g)
            if w.is_empty:
                continue
            sichtbar = w.intersection(box(0, 0, B, H))
            pos = None
            if not sichtbar.is_empty and sichtbar.area > 150:
                gross = max(getattr(sichtbar, 'geoms', [sichtbar]), key=lambda x: x.area)
                c = gross.representative_point()
                pos = [round(c.x), round(c.y)]
            out.append({'id': iso, 'name': namen.get(iso, iso), 'pfad': pfad(w), 'etikett': pos})
        return out

    heute = fassung(laender, NAMEN_HEUTE)
    alt = {k: v for k, v in laender.items() if k != 'DEU'}
    for gruppe, mitglieder in GRUPPEN_1988.items():
        teile = [alt.pop(m) for m in mitglieder if m in alt]
        if teile:
            alt[gruppe] = unary_union([t.buffer(0.001) for t in teile])
    alt['DEU'] = brd
    alt['DDR'] = ddr
    damals = fassung(alt, NAMEN_1988)

    neu = {k: [round(float(x), 1) for x in f(np.array([vor(*v)]))[0]] for k, v in geo['zoll_heute_neu'].items()}
    print('neue Zollstationen (px):', neu)
    out = root / 'src/ui/karte_pfade.ts'
    out.write_text(
        '// Erzeugt von tools/map/make_karte.py aus Natural Earth (gemeinfrei). Nicht von Hand ändern.\n'
        '// Pixelraum der Originalkarte 640 × 400; die Länder reichen bis 40 px über den Rand.\n'
        'export interface KartenLand { id: string; name: string; pfad: string; etikett: number[] | null }\n'
        f'export const KARTE_B = {B};\nexport const KARTE_H = {H};\nexport const KARTE_RAND = {RAND};\n'
        f'export const LAENDER_HEUTE: KartenLand[] = {json.dumps(heute, ensure_ascii=False)};\n'
        f'export const LAENDER_1988: KartenLand[] = {json.dumps(damals, ensure_ascii=False)};\n')
    print(out, out.stat().st_size, 'Bytes')

main(sys.argv[1], sys.argv[2])
