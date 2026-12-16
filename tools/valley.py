"""Bake valley horizon angles for 320 observer locations. Runtime is offline.

Python 3 + NumPy + Pillow. Give the folder containing elevation.png and
elevation2.png (Terrarium z11 x=1642..1643, y=852). USGS elevation data,
OSM chainage estimates and sources in town/SOURCES.md. No imagery exported.
"""
import argparse
import gzip
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TOWN = ROOT / "town"
WIDTH, HEIGHT, DEPTH = 768, 64, 5
S0, S1 = -3410, -145
SIDE = 151
ANGLES = ((np.arange(WIDTH) + .5) / WIDTH - .5) * (2 * np.pi)
D = np.r_[np.arange(205, 1330, 31), np.arange(1340, 5850, 48)]
EAST = np.sin(ANGLES)[:, None] * D
NORTH = np.cos(ANGLES)[:, None] * D


def height_grid(directory):
    tiles = []
    for fname in ("elevation.png", "elevation2.png"):
        with Image.open(directory / fname) as img:
            assert img.size == (256, 256)
            rgb = np.asarray(img, dtype=np.float64)
        tiles.append(rgb[:, :, 0]*256.0 + rgb[:, :, 1] + rgb[:, :, 2]/256.0 - 32768)
    return np.hstack(tiles)


def sample(h, x, y):
    # Terrain data are cell centred, in web mercator pixels.
    i, j = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32)
    assert i.min() >= 0 and i.max()+1 < h.shape[1] and j.min() >= 0 and j.max()+1 < h.shape[0]
    fx, fy = x-i, y-j
    return ((1-fx)*h[j, i] + fx*h[j, i+1])*(1-fy) + ((1-fx)*h[j+1, i] + fx*h[j+1, i+1])*fy


def column(h, s, data):
    ref = max(data[0, 3], min(s, data[-1, 3]))
    lon, lat = [np.interp(s, data[:, 3], data[:, k]) for k in (1, 2)]
    phi = np.radians(lat)
    mpp = (2*np.pi*6378137*np.cos(phi))/(2048*256)
    cx = ((lon+180)/360*2048 - 1642)*256 - .5
    cy = ((1-np.arcsinh(np.tan(phi))/np.pi)*1024 - 852)*256 - .5 - (s-ref)/mpp
    # Smooth the river level so that a pixel on top of a house / bridge
    # cannot raise the whole observer plane. Use one datum for both banks.
    ground = np.percentile(sample(h, cx + np.arange(-1, 2), cy + np.arange(-2, 3)[:, None]), 25)
    out = []
    for side in np.linspace(-SIDE, SIDE, DEPTH):
        z = sample(h, cx+(EAST+side)/mpp, cy-NORTH/mpp)
        angle = np.arctan2(z - (ground+2.48), D)
        ridges = []
        for lo, hi in [(200, 990), (925, 2480), (2330, 5810)]:
            sel = (D >= lo) & (D <= hi)
            span = angle[:, sel]
            ridges.append(np.maximum(0, span.max(axis=1))/.80)
            if lo == 200:
                distance = D[sel][span.argmax(axis=1)] / 1000
        # Anti-alias short angular discontinuities, keeping the azimuth wrap.
        bands = np.stack(ridges + [distance], axis=1)
        out.append(bands*.5 + .25*(np.roll(bands, 1, axis=0)+np.roll(bands, -1, axis=0)))
    return np.stack(out)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("folder", type=Path, nargs="?", default=ROOT.parent/"tools"/"youyang-study"/"refs")
    args = p.parse_args()
    data = np.loadtxt(TOWN/"intervals.csv", delimiter=",", skiprows=1)
    h = height_grid(args.folder)
    skyline = np.stack([column(h, s, data) for s in np.linspace(S0, S1, HEIGHT)], axis=1)
    print("Valley [deg] min, median, max by range")
    for n in range(3):
        print(np.round(np.degrees(np.quantile(skyline[:, :, :, n]*.80, (0, .5, 1))), 2))
    print("Bijin [deg] S SW W NW N NE E SE")
    print(np.round(np.degrees(skyline[2, 30, ::WIDTH//8, :3]*.80), 2))
    assert np.isfinite(skyline).all() and skyline.max() <= 1.0
    payload = gzip.compress(np.round(skyline*255).astype("u1").tobytes(), compresslevel=9, mtime=0)
    (TOWN/"valley.bin.gz").write_bytes(payload)
    print(len(payload), "bytes")


if __name__ == "__main__":
    main()

