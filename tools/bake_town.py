"""Bake and fingerprint matching daylight and lamp data from one export.

    python tools/bake_town.py [plaza bridge ...]
    python tools/bake_town.py --verify [--geometry]

The default run also resumes an interrupted pass. It always re-exports a
zone before deciding whether the baked files are still reusable.
"""
import argparse
from datetime import datetime, timezone
import gzip
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess
import tempfile
from time import perf_counter

import bake_lamps
import bake_street
from bake_street import ROOT

OUT = ROOT/'town'/'baked'
MANIFEST = OUT/'surveys.json'
EXPORT = ROOT/'tools'/'export-light.mjs'


def digest(path):
    h = sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1 << 20), b''):
            h.update(block)
    return h.hexdigest()


def inspect_pair(folder, key):
    fingerprints = {}
    for suffix, magic, size in [('bin', b'YYB1', 640**2+128**2*30),
                                ('lamps', b'YYN1', 128**2*(9+26))]:
        name = key+'.'+suffix+'.gz'
        path = folder/name
        frame = gzip.decompress(path.read_bytes())
        if frame[:4] != magic or len(frame) != size*4+4:
            raise ValueError('Bad header or grid size in '+name)
        if len(set(frame[4:])) < 3:
            raise ValueError('Empty light field in '+name)
        fingerprints[name] = {'bytes': path.stat().st_size, 'sha256': digest(path)}
    return fingerprints


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('zones', nargs='*')
    parser.add_argument('--spp', type=int, default=96)
    parser.add_argument('--paths', type=int, default=24)
    parser.add_argument('--bounces', type=int, default=6)
    parser.add_argument('--samples', type=int, default=8)
    parser.add_argument('--force', action='store_true')
    parser.add_argument('--verify', action='store_true')
    parser.add_argument('--geometry', action='store_true', help='also compare exported scene and emitter hashes')
    args = parser.parse_args()
    args.debug = False
    if args.spp < 4 or not 0 < args.paths <= args.spp or not 0 < args.bounces <= 32 or not 0 < args.samples <= 24:
        parser.error('invalid sampling settings')
    keys = json.loads(subprocess.check_output(['node', EXPORT, '--list']))
    zones = args.zones or keys
    if len(set(zones)) != len(zones) or set(zones)-set(keys):
        parser.error('unknown or duplicate zone')
    config = dict(spp=args.spp, paths=args.paths, bounces=args.bounces, lamp_samples=args.samples)
    kernels = {name: digest(ROOT/'tools'/name) for name in ('bake_street.py', 'bake_lamps.py', 'embree4.py')}
    entries = json.loads(MANIFEST.read_text(encoding='utf8'))['zones'] if MANIFEST.exists() else {}
    count = 0
    start = perf_counter()
    OUT.mkdir(exist_ok=True)
    for i, key in enumerate(zones):
        t = perf_counter()
        print(f'[{i+1}/{len(zones)}] {key}', flush=True)
        saved = entries.get(key, {})
        expected = dict(settings=config, kernels=kernels)
        with tempfile.TemporaryDirectory(dir=OUT, prefix='.stage-') as temp:
            folder = Path(temp)
            src, lights = folder/'scene.bin', folder/'sources.json'
            if not args.verify or args.geometry:
                subprocess.run(['node', EXPORT, key, src, lights], check=True)
                expected.update(geometry=digest(src), emitters=digest(lights))
            current = all(saved.get(field) == value for field, value in expected.items())
            if current:
                try:
                    current = saved.get('files') == inspect_pair(OUT, key)
                except (ValueError, EOFError, OSError):
                    current = False
            if args.verify:
                if not current:
                    raise RuntimeError('Stale or missing light data for '+key)
                continue
            if current and not args.force:
                print('  reused checked pair', flush=True)
                continue
            bake_street.run(key, args, source=src, out=folder)
            bake_lamps.bake(key, args.samples, source=src, photons=lights, folder=folder)
            files = inspect_pair(folder, key)
            expected.update(files=files, seconds=round(perf_counter()-t, 2),
                            finished_utc=datetime.now(timezone.utc).isoformat(timespec='seconds'))
            for name in files:
                os.replace(folder/name, OUT/name)
            entries[key] = expected
            record = dict(format=1, zones={k: entries[k] for k in keys if k in entries})
            stage = folder/'surveys.json'
            stage.write_text(json.dumps(record, indent=2)+'\n', encoding='utf8', newline='\n')
            os.replace(stage, MANIFEST)
            count += 1
    print(f'PASS {len(zones)} pairs, {count} rebuilt, {perf_counter()-start:.1f} seconds')


if __name__ == '__main__':
    main()
