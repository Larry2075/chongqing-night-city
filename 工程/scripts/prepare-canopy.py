"""Reproject summer and winter Sentinel-2 samples for small urban gardens.

The compressed product is only a build input. Use an external directory for
the six source windows. Run with --check to compare to the committed classes.
"""
import argparse
import base64
import gzip
import json
from pathlib import Path

import numpy as np
import rasterio as rio
from pyproj import Transformer
from rasterio.windows import from_bounds

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('cache', type=Path)
parser.add_argument('--check', action='store_true')
args = parser.parse_args()
args.cache.mkdir(exist_ok=True, parents=True)
survey = json.loads((root/'data/geography.js').read_text().split(' = ', 1)[1].strip().rstrip(';'))
lon, lat = survey['origin']
sx, sz = survey['scale']
to_utm = Transformer.from_crs(4326, 32648, always_xy=True)
bounds = 650810, 3270480, 655290, 3273460
source = 'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/48/R/XT/2026'


def sample(day, band):
    dest = args.cache/f'{day}{band}.npy'
    if not dest.exists():
        url = f'{source}/{int(day[4:6])}/S2B_48RXT_{day}_0_L2A/{band}.tif'
        with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',
                     GDAL_HTTP_MAX_RETRY='2', GDAL_HTTP_TIMEOUT='80', GDAL_HTTP_VERSION='1.1'):
            with rio.open(url) as ds:
                window = from_bounds(*bounds, transform=ds.transform).round_offsets().round_lengths()
                assert ds.crs.to_epsg() == 32648
                assert list(ds.window_transform(window))[:6] == [10, 0, bounds[0], 0, -10, bounds[3]]
                np.save(dest, ds.read(1, window=window))
    image = np.load(dest).astype(float)
    assert image.shape == (298, 448)
    return image


def season(day):
    r, g, n = (sample(day, band) for band in ['B04', 'B03', 'B08'])
    return (n-r)/np.maximum(1, n+r), g-n


summer, water = season('20260721')
winter, wet = season('20261128')
# Short vegetation and mixed tree/pavement pixels fall below the threshold
# for mature trees. Keep these as a separate colour class. Mask open water.
score = np.clip((.74*summer+.26*winter-.193)/.398, 0, 1)
score = np.where((water > 100) & (wet > 100), 0, score*(.884+.116*score))
x0, z0, step = -553, -371, 3.5
width, height = 413, 283
j, i = np.mgrid[:height, :width]
u, v = to_utm.transform(lon+(x0+step*i)/sx, lat+(z0+step*j)/sz)
px, py = (u-bounds[0])/10-.5, (bounds[3]-v)/10-.5
w, h = np.clip(px, 0, 446.999), np.clip(py, 0, 296.999)
col, row = w.astype(int), h.astype(int)
a, b = w-col, h-row
value = ((1-a)*score[row, col]+a*score[row, col+1])*(1-b)
value += ((1-a)*score[row+1, col]+a*score[row+1, col+1])*b
edge = np.minimum.reduce([px, py, 447-px, 297-py])
classes = np.rint(15*value*np.clip(edge/12, 0, 1)).astype(np.uint8)
payload = classes.tobytes()
dest = root/'data/canopy.js'
header = ('// Derived from Copernicus Sentinel data (2026). See scripts/prepare-canopy.py.\n'
          f'export const x0={x0},z0={z0},step={step},width={width},height={height};\n')
if args.check:
    prefix, encoded = dest.read_text().split('export const encoded=')
    assert prefix == header
    assert gzip.decompress(base64.b64decode(json.loads(encoded.strip().rstrip(';')))) == payload
else:
    code = base64.b64encode(gzip.compress(payload, compresslevel=9, mtime=0)).decode('ascii')
    dest.write_text(header+f'export const encoded="{code}";\n')
print(f'{width} x {height} samples, {np.count_nonzero(classes)} with additional ground cover')
