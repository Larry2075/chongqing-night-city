"""Compile the outer building layer, from official Overture and GHSL tiles.

Run in an external cache with the packages listed in docs/relief.md. The
runtime receives one approximate oriented box per selected distant footprint.
None of the raw vector tile attributes or imagery goes into the renderer.
"""
import argparse
import base64
from concurrent.futures import ThreadPoolExecutor
import gzip
import json
import math
from pathlib import Path
import struct
from zipfile import ZipFile

import mapbox_vector_tile as mvt
import numpy as np
from pmtiles.reader import Reader
from pyproj import Transformer
import rasterio as rio
import requests
from requests.adapters import HTTPAdapter, Retry
from scipy import ndimage as nd
import shapely

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('cache', type=Path)
parser.add_argument('--release', default='2026-11-18.0')
parser.add_argument('--fetch-only', action='store_true')
args = parser.parse_args()
cache = args.cache
cache.mkdir(parents=True, exist_ok=True)
url = f'https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/{args.release}/buildings.pmtiles'
height_product = 'GHS_BUILT_H_ANBH_E2018_GLOBE_R2023A_54009_100'
height_url = ('https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/GHSL/GHS_BUILT_H_GLOBE_R2023A/'
              f'{height_product}/V1-0/tiles/{height_product}_V1_0_R6_C28.zip')

session = requests.Session()
session.mount('https://', HTTPAdapter(max_retries=Retry(
    total=3, backoff_factor=.5, status_forcelist=[500, 502, 503, 504])))

def fetch(offset, size):
    path = cache/f'{offset}-{size}.bin'
    if offset+size <= 16384 and (cache/'head.bin').exists():
        return (cache/'head.bin').read_bytes()[offset:offset+size]
    if path.exists() and path.stat().st_size == size:
        return path.read_bytes()
    r = session.get(url, headers={'Range': f'bytes={offset}-{offset+size-1}'}, stream=True, timeout=45)
    r.raise_for_status()
    if r.status_code != 206 or int(r.headers['Content-Length']) != size:
        r.close()
        raise ValueError('PMTiles server did not honour the byte range')
    content = r.content
    path.write_bytes(content)
    return content


def xy(lon, lat):
    return int((lon+180)/360*16384), int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*8192)


def get_tile(key):
    i, j = key
    path = cache/f'14-{i}-{j}.mvt'
    if path.exists():
        return
    tile = Reader(fetch).get(14, i, j)
    if tile:
        path.write_bytes(tile)


start, bottom = xy(106.51, 29.507)
end, top = xy(106.635, 29.637)
pairs = [(i, j) for i in range(start, end+1) for j in range(top, bottom+1)]
with ThreadPoolExecutor(4) as pool:
    list(pool.map(get_tile, pairs))
world = json.loads((ROOT/'data/geography.js').read_text().split(' = ', 1)[1].strip().rstrip(';'))
sx, sz = world['scale']
lon0, lat0 = world['origin']


def distance(x, z):
    return np.maximum(np.maximum(-650-x, x-1100), np.maximum(-520-z, z-1450))


def extract():
    # Vector tiles have a small buffer. Keep the version centred in the
    # tile, and the largest fragment for the few footprints on a seam.
    records = {}
    for i, j in pairs:
        path = cache/f'14-{i}-{j}.mvt'
        if not path.exists():
            continue
        tile = mvt.decode(gzip.decompress(path.read_bytes()), default_options={'y_coord_down': True})
        layer = tile.get('building')
        if not layer:
            continue
        n = layer['extent']
        x0 = ((i/16384*360-180)-lon0)*sx
        dx = (360/16384/n)*sx
        z0, z1 = [(math.degrees(math.atan(math.sinh(math.pi*(1-row/8192))))-lat0)*sz for row in [j, j+1]]
        dz = (z1-z0)/n
        for f in layer['features']:
            p, g = f['properties'], f['geometry']
            if p.get('is_underground') or g['type'] not in ('Polygon', 'MultiPolygon'):
                continue
            if p['@geometry_source'] not in ('doi:10.5281/zenodo.8174931', 'OpenStreetMap'):
                raise ValueError('Review attribution for '+p['@geometry_source'])
            polygons = [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
            for k, poly in enumerate(polygons):
                pts = poly[0]
                if len(pts) < 4:
                    continue
                x, z = pts[0]
                a, b = x0+x*dx, z0+z*dz
                if max(-650-a, a-1100, -520-b, b-1450) < -22:
                    continue
                if math.hypot(a-140, b-220) > 2450:
                    continue
                ring = [(x0+x*dx, z0+z*dz) for x, z in pts]
                outline = shapely.Polygon(ring)
                key = (p['id'], k)
                area = outline.area
                if area < 9 or (key in records and records[key][1] >= area):
                    continue
                h = p.get('height') or (p.get('num_floors') or 0)*3.24
                records[key] = (outline, area, h)
    with np.errstate(divide='ignore', invalid='ignore'):
        rect = shapely.minimum_rotated_rectangle([p[0] for p in records.values()])
    valid = (shapely.get_type_id(rect) == 3) & (shapely.area(rect) > 1)
    coords = shapely.get_coordinates(rect[valid]).reshape((-1, 5, 2))[:, :4]
    x, z = coords.mean(axis=1).T
    u, v = (coords[:, 1]-coords[:, 0]).T
    theta = np.mod(np.arctan2(v, u), np.pi)
    w = np.hypot(u, v)
    d = np.linalg.norm(coords[:, 1]-coords[:, 2], axis=1)
    area, actual = np.array([p[1:] for p in records.values()], dtype=float)[valid].T
    ratio = np.sqrt(np.clip(area/(w*d), .3, 1))
    w *= ratio
    d *= ratio
    use = (distance(x, z) > .55*np.maximum(w, d)) & (np.minimum(w, d) > 1.37)
    return np.stack((x, z, theta, w, d, actual), axis=1)[use]


scratch = cache/f'footprints-{args.release}.npy'
if not scratch.exists():
    np.save(scratch, extract())
footprints = np.load(scratch)
print('outlying footprints', len(footprints), 'tagged heights or levels', (footprints[:, -1] > 0).sum())
if args.fetch_only:
    raise SystemExit


def heights_at(x, z):
    path = cache/'height.zip'
    if not path.exists():
        response = session.get(height_url, timeout=240)
        response.raise_for_status()
        path.write_bytes(response.content)
    layer = next(name for name in ZipFile(path).namelist() if name.endswith('.tif'))
    with rio.open('zip://'+str(path.resolve())+'!'+layer) as ds:
        trans = Transformer.from_crs(4326, ds.crs, always_xy=True)
        i, j = ds.index(*trans.transform(lon0, lat0))
        window = rio.windows.Window(j-155, i-155, 310, 310)
        data = ds.read(1, window=window)
        u, v = (~ds.window_transform(window))*trans.transform(lon0+x/sx, lat0+z/sz)
    # A height per 100 m cell, not evidence of any one roof. Fill water
    # pixels from the closest built cell only for this neighbourhood prior.
    nearest = nd.distance_transform_edt(data <= 0, return_distances=False, return_indices=True)
    filled = data[tuple(nearest)]
    return nd.map_coordinates(filled, (v-.5, u-.5), order=1, mode='nearest')


def lattice(a, b):
    return np.r_[np.arange(a-3120, a-320, 40), np.arange(a-320, a, 20),
                 np.arange(a, b+1, 10), np.arange(b+20, b+321, 20), np.arange(b+360, b+3121, 40)]


def relief():
    raw = (ROOT/'data/ranges.js').read_text().split('encoded="')[1].split('"')[0]
    packed = gzip.decompress(base64.b64decode(raw))
    xn, zn = lattice(-650, 1100), lattice(-520, 1450)
    codes = np.frombuffer(packed, '<u2').astype(np.int32).reshape(len(zn), len(xn)) >> 4
    data = ((((codes >> 1) ^ -(codes & 1)).cumsum(axis=1)*.25)-70)*.35

    def sample(x, z):
        u = np.interp(x, xn, np.arange(len(xn)))
        v = np.interp(z, zn, np.arange(len(zn)))
        return nd.map_coordinates(data, (v, u), order=1, mode='nearest')
    return sample


ground = relief()
x, z, a, w, d, actual = footprints.T
net = heights_at(x, z)
area = w*d/(.35**2)
level = ground(x, z)
c, s = np.cos(a), np.sin(a)
corners = np.stack([ground(x+u*w*c-v*d*s, z+u*w*s+v*d*c)
                    for u in [-.5, .5] for v in [-.5, .5]])
wide = np.maximum(w, d)/np.minimum(w, d)
# Estimate only missing heights. Slender sheds and large linear footprints
# do not inherit the height of a residential tower in the same raster cell.
estimate = net*np.clip(np.power(area/370, .425), .38, 1.64)
estimate *= np.clip(1.52-wide*.19, .48, 1)
estimate = np.clip(estimate, 5, np.where(area < 150, 17, 107))
h = np.where(actual > 0, actual, np.round(estimate/3.25)*3.25)
radius = np.hypot(x-140, z-220)
keep = (level > 2.1) & (corners.min(axis=0) > .28) & (h > 2) & (h < 380)
keep &= (np.maximum(w, d) < 61) & (wide < 12) & (radius < 2250)
# Projected facade area is the priority on the far side of the river.
importance = np.sqrt(area)*(h+4)/np.maximum(730, radius)**1.62
importance *= np.where(actual > 0, 4, 1)
importance *= (1-.76*np.clip((radius-1670)/620, 0, 1))
order = np.argsort(-importance, kind='stable')
order = order[keep[order]][:13100]
# Spatial ordering helps compression and keeps neighbouring blocks together.
order = order[np.lexsort((x[order], np.floor(z[order]/32)))]
positions, shapes = bytearray(), bytearray()
clip = lambda v: max(1, min(255, round(v)))
for i in order:
    positions += struct.pack('<hhh', round(x[i]*8), round(z[i]*8), round(level[i]*16))
    shapes += struct.pack('<BBBB', clip(w[i]*4), clip(d[i]*4), round(a[i]*256/math.pi) % 256, clip(h[i]/1.5))
raw = positions+shapes
payload = gzip.compress(raw, compresslevel=9, mtime=0)
print('rendered', len(order), 'of which tagged', (actual[order] > 0).sum(), 'bytes', len(payload))
text = ('// Distant Overture footprints, simplified. See THIRD_PARTY_NOTICES.md.\n'
        '// Regenerate with scripts/prepare-horizon.py. No additional map at runtime.\n'
        'export const encoded="'+base64.b64encode(payload).decode('ascii')+'";\n')
(ROOT/'data/horizon.js').write_text(text+'export let packet;\nexport function discardHorizon(){}\n')
