"""Direct illumination of the after-dark town, in the daylight survey grid.

    python tools/bake_lamps.py gate bridge plaza --samples 4

All lights use the same BVH as the daylight bake. Integrate visibility
of finite sources at floor and volume sample positions. Store RGB incident
light and the vertical moment of its predominant direction. Low frequency
multiple scattering and contact AO come from the separate diffuse bake.
"""
import argparse
import gzip
import json
import math
import os
import subprocess
import tempfile
import time
from pathlib import Path

import numpy as np
from bake_street import ROOT, load, dot, unit, blur

GRID, LEVELS = 128, 26
# Use a one-pixel guard ring on each side of a floor page. Nine pages
# allow the entire solution to share one sampler with the volume.
FLOOR = 3*(GRID-2)


def positions(t,curve,pavement,floor):
    n,h = (FLOOR,1) if floor else (GRID,LEVELS)
    j,i = np.mgrid[0:n,0:n]
    a = t['a']+((i+.5)/n-.5)*t['w']
    s = t['s']+((j+.5)/n-.5)*t['d']
    offset = np.interp((j+.5)*len(curve)/n-.5,np.arange(len(curve)),curve)
    xyz = np.empty((h,n,n,3),np.float32)
    xyz[...,0] = a+offset
    xyz[...,2] = -s
    if floor:
        side = t['floorSize']
        xyz[0,...,1] = pavement.reshape(side,side)[
            np.int32((j+.5)*side/n),np.int32((i+.5)*side/n)]+.059
    else:
        xyz[...,1] = (t['low']+(t['high']-t['low'])*(np.arange(h)+.5)/h)[:,None,None]
    return xyz


def box(t,curve,node,floor):
    n,h = (FLOOR,1) if floor else (GRID,LEVELS)
    x,y,s = map(float,node[:3])
    r=float(node[6])
    def bounds(start,end,scale):
        return slice(max(0,math.floor(start*scale)),min(scale,math.ceil(end*scale)))
    z = .5+(-s-t['s'])/t['d']
    v = bounds(z-r/t['d'],z+r/t['d'],n)
    if v.stop<=v.start:
        return
    slab = curve[bounds(v.start/n,v.stop/n,len(curve))]
    u = bounds(.5+(x-slab.max()-t['a']-r)/t['w'],.5+(x-slab.min()-t['a']+r)/t['w'],n)
    height=t['high']-t['low']
    w = slice(0,1) if floor else bounds((y-t['low']-r)/height,(y-t['low']+r)/height,h)
    if u.stop>u.start and w.stop>w.start:
        return w,v,u


def lit(scene,t,xyz,curve,sources,floor,samples):
    rnd = np.random.default_rng(128906)
    result = np.zeros((*xyz.shape[:-1],4), np.float32)
    rays = 0
    for node in sources:
        target = box(t,curve,node,floor)
        if target is None:
            continue
        origin,ink,radius = node[:3],node[3:6],node[6]
        axis = unit(node[7:10])
        power,size = node[10:12]
        p = xyz[target].reshape(-1,3)
        ray = origin-p
        length2 = dot(ray,ray)
        valid = (length2 < radius*radius) & (p[:,1]>-10)
        if not np.any(valid):
            continue
        ray = ray[valid]
        length2 = length2[valid]
        length = np.sqrt(np.maximum(length2,1e-6))
        light = ray/length[:,None]
        irradiance = np.minimum(1.,(1.-length/radius)*2.54)**2
        irradiance /= .74+1.38*size*size+length2
        if power>0:
            cosine = np.maximum(0.,dot(-light,axis))
            irradiance *= .064+.936*np.power(cosine,power)
        if floor:
            irradiance *= np.maximum(0.,light[:,1])
        hot = irradiance*ink.max()>.0021
        if not np.any(hot):
            continue
        base,vec = p[valid][hot],ray[hot]
        count = len(base)
        # Only large or nearby fittings need multiple evaluations.
        k = min(samples,2 if np.max(ink)<1.28 else samples) if floor else max(1,samples//3)
        amount = np.zeros(count,np.float32)
        taps = max(.071,min(.326,size*.683))
        for j in range(k):
            aim = vec
            if k>1:
                shift = unit(rnd.random((count,3),dtype=np.float32)-.5)
                aim = vec+shift*taps*((j+.31)/k)**.333
            stop = scene.trace(base,aim,reach=1.0,near=.002)
            # End-point bias fits the shade, diffuser or luminous panel.
            amount += (1.-stop)*length[hot] < min(.436,size*.666)
        rays += k*count
        e = irradiance[hot]*amount/k
        out = np.zeros((len(p),4),np.float32)
        at=np.flatnonzero(valid)[hot]
        out[at,:3] = e[:,None]*ink
        if not floor:
            out[at,3] = light[hot,1]*e*np.sum(ink)
        result[target] += out.reshape(result[target].shape)

    # Filter penumbras spatially, then normalise the direction using filtered
    # radiant energy. Keep lit door reveals and the unlit back of a pier apart.
    indirect = result
    for k in range(1 if floor else 0,3):
        indirect = blur(indirect,k)
    result = result*(.68 if floor else .411)+indirect*(.32 if floor else .589)
    mean = result[...,:3].sum(axis=-1)
    result[...,3] = 0 if floor else np.clip(.5+.5*result[...,3]/(.034+mean),0,1)
    result[...,:3] = np.sqrt(np.minimum(result[...,:3]/4.,1.))
    print(' ', 'pavement' if floor else 'volume',rays,'rays',round(float((mean>.026).mean()),3),'lit',flush=True)
    result = np.round(np.round(result*47.)*(255./47.)).astype(np.uint8)
    if not floor:
        return result
    face = GRID-2
    padded=np.pad(result[0],((1,1),(1,1),(0,0)),mode='edge')
    return np.stack([padded[y*face:y*face+GRID,x*face:x*face+GRID] for y in range(3) for x in range(3)])


def bake(key,samples,*,source=None,photons=None,folder=None):
    start=time.perf_counter()
    folder = folder or ROOT/'town'/'baked'
    with tempfile.TemporaryDirectory() as tmp:
        if source is None:
            source,photons = Path(tmp)/'scene.bin',Path(tmp)/'sources.json'
            subprocess.run(['node',ROOT/'tools'/'export-light.mjs',key,source,photons],check=True)
        t,curve,ground,scene = load(source)
        try:
            lights = np.array(json.loads(photons.read_text(encoding='utf8')),np.float32)
            if not np.isfinite(lights).all() or lights.shape[1:]!=(12,):
                raise ValueError('Unexpected emitters in '+key)
            faces = [lit(scene,t,positions(t,curve,ground,floor),curve,lights,floor,samples) for floor in [True,False]]
        finally:
            scene.close()
    joined = np.concatenate(faces)
    if joined.shape!=(9+LEVELS,GRID,GRID,4):
        raise ValueError('Unexpected volume size')
    block = gzip.compress(b'YYN1'+joined.tobytes(),compresslevel=6,mtime=0)
    path = folder/(key+'.lamps.gz')
    task = folder/(key+'.lamps.tmp')
    task.write_bytes(block)
    os.replace(task,path)
    print(' ',key,len(block),'bytes',round(time.perf_counter()-start,1),'s',flush=True)


if __name__=='__main__':
    opts=argparse.ArgumentParser()
    opts.add_argument('surveys',nargs='*')
    opts.add_argument('--samples',default=4,type=int)
    args=opts.parse_args()
    keys=json.loads(subprocess.check_output(['node',ROOT/'tools'/'export-light.mjs','--list']))
    if not 1<=args.samples<=24 or set(args.surveys)-set(keys):
        opts.error('invalid lamp settings')
    for key in args.surveys or keys:
        bake(key,args.samples)
