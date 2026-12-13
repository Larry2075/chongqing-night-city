"""Offline import of GLO-30 and two 10 m Sentinel-2 L2A composites.

Run with Python 3, numpy, rasterio, scipy, pyproj, shapely and an external
cache directory. Only quantised relief and a vegetation score go into the
WebGL build. All pixel transforms use pixel centres, WGS84 and UTM zone 48N.
See docs/relief.md and THIRD_PARTY_NOTICES.md for source and licence details.
"""
import argparse
import base64
import gzip
import json
from pathlib import Path

import numpy as np
import rasterio as rio
import shapely
from pyproj import Transformer
from rasterio.windows import from_bounds
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('cache', type=Path)
args = parser.parse_args()
args.cache.mkdir(parents=True, exist_ok=True)
survey = json.loads((ROOT/'data/geography.js').read_text().split(' = ', 1)[1].strip().rstrip(';'))
lon0, lat0 = survey['origin']
sx, sz = survey['scale']
to_utm = Transformer.from_crs(4326, 32648, always_xy=True)
dem = 'Copernicus_DSM_COG_10_N29_00_E106_00_DEM'
source = f'https://copernicus-dem-30m.s3.eu-central-1.amazonaws.com/{dem}/{dem}.tif'
sat = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/48/R/XT/2026'


def window(url, bounds):
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',
                 GDAL_HTTP_MAX_RETRY='2', GDAL_HTTP_TIMEOUT='80', GDAL_HTTP_VERSION='1.1'):
        with rio.open(url) as ds:
            win = from_bounds(*bounds, transform=ds.transform).round_offsets().round_lengths()
            return ds.read(1, window=win), ds.window_transform(win)


def composite(day, month):
    bands = []
    for name, band in [('red', 'B04'), ('green', 'B03'), ('nir', 'B08')]:
        path = args.cache / f'{day}-{name}.npy'
        if not path.exists():
            url = f'{sat}/{month}/S2B_48RXT_{day}_0_L2A/{band}.tif'
            data, tr = window(url, (649340, 3268540, 656940, 3276940))
            np.save(path, data)
            path.with_suffix('.json').write_text(json.dumps({'transform': list(tr)[:6], 'source': url}))
        a, _, c, _, e, f = json.loads(path.with_suffix('.json').read_text())['transform']
        assert (a, c, e, f) == (10, 649340, -10, 3276940)
        bands.append(np.load(path).squeeze().astype('float32'))
    return bands


def ramp(a, b, v):
    k = np.clip((v-a)/(b-a), 0, 1)
    return k*k*(3-2*k)


path = args.cache/'crop.tif'
if not path.exists():
    heights, transform = window(source, (106.39, 29.41, 106.76, 29.74))
    with rio.open(path, 'w', driver='GTiff', width=heights.shape[1], height=heights.shape[0],
                  count=1, dtype=heights.dtype, crs='EPSG:4326', transform=transform) as dst:
        dst.write(heights, 1)
with rio.open(path) as ds:
    heights = ds.read(1)
    tr = ds.transform
    assert ds.crs.to_epsg() == 4326

r, g, n = composite('20260721', 7)
r2, g2, n2 = composite('20261128', 11)
ndvi = (n-r) / np.maximum(1, n+r)
winter = (n2-r2) / np.maximum(1, n2+r2)
trees = ramp(.35, .73, .76*ndvi+.24*winter)
# The summer water carries sediment. Use both dates, reject isolated shadows.
water = ((g-n > 60) & (g2-n2 > 125)) | ((g2-n2 > 335) & (n < 1300))
labels, _ = nd.label(nd.binary_closing(water, iterations=2))
counts = np.bincount(labels.ravel())
water = (counts[labels] > 1000) & (labels > 0)
trees = nd.gaussian_filter(np.where(water, 0, trees), 1.12)
water = nd.gaussian_filter(water.astype('float32'), 1.15)

# A DSM includes high-rises. Suppress local positive outliers in developed
# areas, allowing continuous forested ridges to retain their full relief.
iz, ix = np.mgrid[:heights.shape[0], :heights.shape[1]]
lon, lat = tr.c + (ix+.5)*tr.a, tr.f + (iz+.5)*tr.e
u, v = to_utm.transform(lon, lat)
px, py = (u-649340)/10-.5, (3276940-v)/10-.5
confidence = ramp(0, 12, np.minimum.reduce([px, py, 759-px, 839-py]))
near_water = nd.map_coordinates(water, (py, px), order=1, mode='nearest')
green = nd.map_coordinates(trees, (py, px), order=1, mode='nearest')
broad = ramp(245, 435, heights)
green = green*confidence + (.17+.68*broad)*(1-confidence)
river = (heights < 169.6) | ((near_water > .79) & (confidence > .5) & (heights < 185))
# Keep the river out of the morphological opening of steep banks.
nearest = nd.distance_transform_edt(river, return_distances=False, return_indices=True)
dry = heights[tuple(nearest)]
small = nd.grey_opening(dry, size=(3, 3))
broad = nd.grey_opening(dry, size=(7, 7))
valley = nd.percentile_filter(small, 28, size=5)
lower = np.maximum(dry-38, .46*small+.22*broad+.32*valley)
ground = dry + (lower-dry)*(.96-.77*green)
ground -= (3.5+4.0*green)*ramp(171, 193, dry)
ground = nd.gaussian_filter(ground, .77)
# Outside the detailed OSM area, the flattened river in GLO-30 continues
# the two channels. Sentinel fills narrow gaps such as bridge decks.
flood = (river | ((near_water > .64) & (confidence > .8) & (heights < 196)))
flood = nd.binary_closing(flood, iterations=1)
regional = np.where(flood, 165, ground)
regional = nd.gaussian_filter(regional, .45)
land = shapely.unary_union([shapely.Polygon(p) for p in survey['lands'].values()])
shapely.prepare(land)


def shore_audit():
    """Image/plan overlap, not an elevation or survey-accuracy statistic."""
    inverse = Transformer.from_crs(32648, 4326, always_xy=True)
    rows, cols = np.indices(g.shape)
    lng, lat = inverse.transform(649340+(cols+.5)*10, 3276940-(rows+.5)*10)
    x, z = (lng-lon0)*sx, (lat-lat0)*sz
    # Stay inside the clipping frame so no land outside the model is water.
    study = (x > -642) & (x < 1092) & (z > -512) & (z < 1442)
    model = ~shapely.contains_xy(land, x, z) & study
    result = dict(boundsXZ=[-642, -512, 1092, 1442], crs='EPSG:32648',
                  pixelSideMeters=10, sampledPixels=int(study.sum()),
                  planWaterPixels=int(model.sum()), dates={},
                  method='Pixel centre in OSM water polygon vs B03 minus B08 > 100 DN, '
                         '3x3 cross closing once, 4-connected components > 200 pixels. '
                         'Not ground truth. Shadows, bridges and seasonal flow affect this index.')
    for day, difference in [('20260721', g-n), ('20261128', g2-n2)]:
        labels, _ = nd.label(nd.binary_closing(difference > 100, iterations=1))
        counts = np.bincount(labels.ravel())
        wet = (counts[labels] > 200) & (labels > 0) & study
        common, union = int((wet & model).sum()), int((wet | model).sum())
        result['dates'][day] = dict(item=f'S2B_48RXT_{day}_0_L2A', waterProxyPixels=int(wet.sum()),
                                    intersectionPixels=common, unionPixels=union,
                                    iou=round(common/union, 6))
    (ROOT/'docs/shore-audit.json').write_text(json.dumps(result, indent=2)+'\n')


shore_audit()


def lattice(a, b):
    return np.r_[np.arange(a-3120, a-320, 40), np.arange(a-320, a, 20),
                 np.arange(a, b+1, 10), np.arange(b+20, b+321, 20), np.arange(b+360, b+3121, 40)]


def encode(xs, zs, dest, district):
    x, z = np.meshgrid(xs, zs)
    i, j = (lon0+x/sx-tr.c)/tr.a-.5, (lat0+z/sz-tr.f)/tr.e-.5
    def sample(a):
        return nd.map_coordinates(a, (j, i), order=1)
    color = np.clip(np.rint(sample(green)*15), 0, 15).astype(np.uint16)
    h = sample(ground if district else regional)
    if district:
        # Infill any water cell with the nearest dry terrain before applying
        # the surveyed shoreline profile in src/geography.js.
        sea = ~shapely.contains_xy(land, x, z)
        nearest = nd.distance_transform_edt(sea, return_distances=False, return_indices=True)
        h = h[tuple(nearest)]
    else:
        h[(x > -650) & (x < 1100) & (z > -520) & (z < 1450)] = 170
        color[h == 170] = 0
    assert h.min() >= 100 and h.max() < 1120
    h = np.rint((h-100)*4).astype(np.int32)
    delta = np.diff(h, axis=1, prepend=h[:, :1]*0)
    samples = (((delta << 1) ^ (delta >> 31)) << 4) | color
    assert samples.max() < 65536
    payload = gzip.compress(samples.astype('<u2').tobytes(), compresslevel=9, mtime=0)
    code = base64.b64encode(payload).decode('ascii')
    dest.write_text('// Generated by scripts/prepare-relief.py. See THIRD_PARTY_NOTICES.md.\n'
                    f'export const width={len(xs)},height={len(zs)};\n'
                    f'export const encoded="{code}";\n')
    print(dest.name, h.shape, len(payload), 'bytes')


encode(np.arange(-650, 1101, 10), np.arange(-520, 1451, 10), ROOT/'data/relief.js', True)
encode(lattice(-650, 1100), lattice(-520, 1450), ROOT/'data/ranges.js', False)
