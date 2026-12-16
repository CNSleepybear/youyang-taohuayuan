"""Offline diffuse light and short-range visibility for street meshes.

    python tools/bake_street.py plaza bridge
Requires NumPy, Node.js and the Embree 4 library shipped with Blender.
Input data, directions and RNG seed are independent of the working directory.
"""
import argparse
import gzip
import json
import math
import os
from pathlib import Path
import subprocess
import tempfile
import time

import numpy as np

from embree4 import Scene

ROOT = Path(__file__).resolve().parents[1]


def unit(v):
    return v * (1/np.sqrt(np.maximum(1.e-12, (v*v).sum(axis=-1))))[...,None]


def dot(a, b):
    return (a*b).sum(axis=-1)


def load(f):
    with open(f,'rb') as inp:
        t = json.loads(inp.readline())
        n = t['floorSize']
        curve = np.fromfile(inp, '<f4', n)
        pavement = np.fromfile(inp, '<f4', n*n)
        vertices,indices,colors = [],[],[]
        start = 0
        while True:
            info = np.fromfile(inp, '<u4', 2)
            if not info.size:
                break
            v, count = map(int,info)
            vertices.append(np.fromfile(inp,'<f4',v*3).reshape(-1,3))
            indices.append(np.fromfile(inp,'<u4',count*3).reshape(-1,3)+start)
            colors.append(np.fromfile(inp,'<f4',count*2).reshape(-1,2))
            start += v
    vertices,indices = np.vstack(vertices),np.vstack(indices)
    scene = Scene(vertices,indices)
    p,q,r = vertices[indices].transpose(1,0,2)
    scene.normal = unit(np.cross(q-p,r-p))
    scene.surface = np.vstack(colors)
    return t, curve, pavement, scene


def sphere(random,n):
    # Unit sphere + receiving normal gives a cosine-weighted hemisphere.
    ys = random(n,dtype=np.float32)*2-1
    angle = random(n,dtype=np.float32)*math.tau
    r = np.sqrt(np.maximum(0,1-ys*ys))
    return np.column_stack((np.cos(angle)*r,ys,np.sin(angle)*r))


def diffuse(scene, p, ray, distance, face, random, count):
    # Split the first sky hit off from the path. For subsequent bounces,
    # store vicarious illumination as a single luminance. Colour temperature
    # is assigned by time of day at playback, independent of direct light.
    total = np.zeros(len(p),np.float32)
    active = np.flatnonzero(face >= 0)
    xyz, direction = p[active],ray[active]
    tri, length = face[active], distance[active]
    throughput = np.ones(len(active),np.float32)
    for bounce in range(count):
        if not active.size:
            break
        albedo, glow = scene.surface[tri].T
        total[active] += throughput*glow
        throughput *= albedo
        valid = throughput >= .013
        if not np.any(valid):
            break
        xyz += direction*length[:,None]
        normal = scene.normal[tri[valid]]
        normal[dot(normal,direction[valid])>0] *= -1
        xyz, active, throughput = xyz[valid]+normal*.013,active[valid],throughput[valid]
        direction = unit(normal+sphere(random,len(active)))
        length,tri = scene.trace(xyz,direction,reach=81,ids=True)
        miss = tri < 0
        # A slightly brighter zenith with a dim horizon under cloud.
        total[active[miss]] += throughput[miss]*np.maximum(0,.32+.68*direction[miss,1])*(direction[miss,1]>0)
        valid = ~miss
        xyz, direction, length, tri = xyz[valid], direction[valid], length[valid], tri[valid]
        active, throughput = active[valid],throughput[valid]
    return total


def evaluate(scene,p,ground,spp,paths,bounces,random):
    # The four encoded terms are open sky, directional visibility (area sun),
    # reflected energy, and short-range visibility. Keep contact occlusion
    # independent of sky blockage under bridges and inside the tea house.
    n = len(p)
    phase = random(n,dtype=np.float32)*math.tau
    offset = random(n,dtype=np.float32)
    sun = unit(np.array([.58,1,.365], np.float32))
    out = np.zeros((n,4), np.float32)
    sky = np.zeros(n,np.float32)
    key_count = max(4,spp//4)
    for k in range(spp):
        sample = (k+offset)/spp
        y = np.sqrt(sample) if ground else sample*2-1
        r = np.sqrt(np.maximum(0,1-y*y))
        theta = phase + k*2.39996323
        ray = np.column_stack((np.cos(theta)*r,y,np.sin(theta)*r))
        dist, face = scene.trace(p,ray,reach=99,ids=True)
        weight = (.61+.39*y)*(y>0)
        sky += weight
        out[:,0] += weight*(face<0)
        out[:,3] += np.minimum(1,dist/(1.06 if ground else 1.43))
        # Interleave indirect paths over the full sphere, never just the
        # first (lowest) band of directions.
        if (k+1)*paths//spp != k*paths//spp:
            out[:,2] += diffuse(scene,p,ray,dist,face,random,bounces)
        if k < key_count:
            alpha = phase+k*2.39996323
            radius = np.sqrt((k+offset)/key_count)*.149
            aim = np.column_stack((sun[0]+radius*np.cos(alpha),np.full(n,sun[1]),sun[2]+radius*np.sin(alpha)))
            out[:,1] += (scene.trace(p,aim,reach=96)>95.9)
    out[:,0] /= np.maximum(1,sky)
    out[:,1] /= key_count
    out[:,2] /= max(1,paths)
    out[:,3] /= spp
    return out


def blur(a,axis):
    left = np.take(a,np.maximum(0,np.arange(a.shape[axis])-1),axis=axis)
    right = np.take(a,np.minimum(a.shape[axis]-1,np.arange(a.shape[axis])+1),axis=axis)
    return (left+right)*.25+.5*a


def bake(scene,t,curve,pavement,ground,spp,paths,bounces):
    n = t['floorSize'] if ground else t['gridSize']
    h = 1 if ground else t['levels']
    rnd = np.random.default_rng(11128 if ground else 3471)
    dest = np.zeros((n*n*h,4),np.float32)
    ys = pavement if ground else None
    # The player walks in local chainage coordinates, the BVH in world XYZ.
    slope = np.interp((np.arange(n)+.5)*len(curve)/n-.5,np.arange(len(curve)),curve).astype(np.float32)
    for base in range(0,len(dest),65536):
        index = np.arange(base,min(len(dest),base+65536))
        if ground:
            index = index[ys[index]>-10]
        if not len(index):
            continue
        u,v,y = index%n,index//n%n,index//(n*n)
        a = t['a']+((u+.5)/n-.5)*t['w']
        s = t['s']+((v+.5)/n-.5)*t['d']
        z = ys[index]+.042 if ground else t['low']+(t['high']-t['low'])*(y+.5)/h
        xyz = np.column_stack((a+slope[v],z,-s)).astype(np.float32)
        dest[index] = evaluate(scene,xyz,ground,spp,paths,bounces,rnd.random)
    dest = dest.reshape(h,n,n,4)
    valid = (pavement>-10).reshape(h,n,n,1).astype(np.float32) if ground else np.ones((h,n,n,1),np.float32)
    # Smooth the diffuse term more than contact shadows. Normalise by the
    # valid domain to avoid a second dark fringe along the collision hull.
    def filtered(a):
        for k in range(1 if ground else 0,3):
            a = blur(a,k)
        return a
    mask = filtered(valid)
    near = filtered(dest)/np.maximum(.0001,mask)
    out = .45*dest+.55*near
    out[...,2:3] = filtered(near[...,2:3])
    out[...,3] = .68*dest[...,3]+.32*near[...,3]
    if ground:
        out = np.where(valid>0,out,near)
        # Dilate invalid parking spaces or small bollard footprints with the
        # closest neighbouring illumination. Ray traced occlusion remains.
        for _ in range(3):
            mask = (mask>0).astype(np.float32)
            w = filtered(mask)
            out = np.where(mask>0,out,filtered(out*mask)/np.maximum(w,.0001))
            mask = w
        out[mask[...,0]==0] = [.45,.05,.095,.56]
    # 5 bits per channel, square-root encoding for low-amplitude radiosity.
    out[...,2] = np.sqrt(np.maximum(0,out[...,2])*1.39)
    out = np.clip(out,0,1)
    print('  mean irradiance',np.round(out.mean(axis=(0,1,2)),3),flush=True)
    return np.round(np.round(out*31)*(255/31)).astype(np.uint8)


def run(key,args,*,source=None,out=None):
    out = out or ROOT/'town'/'baked'
    out.mkdir(exist_ok=True)
    start = time.perf_counter()
    if not key.isalnum() or not key.isascii():
        raise ValueError('Invalid survey name')
    with tempfile.TemporaryDirectory() as tmp:
        if source is None:
            source = Path(tmp)/'scene.bin'
            subprocess.run(['node',ROOT/'tools'/'export-light.mjs',key,source],check=True)
        t,curve,pavement,scene = load(source)
        layers = []
        try:
            for floor in [True,False]:
                print(' ', 'pavement' if floor else 'volume',args.spp,'samples',args.paths,'paths',flush=True)
                layers.append(bake(scene,t,curve,pavement,floor,args.spp,args.paths,args.bounces))
        finally:
            scene.close()
        data = b'YYB1'+b''.join(x.tobytes() for x in layers)
        packed = gzip.compress(data,compresslevel=6,mtime=0)
        if args.debug:
            (out/(key+'.preview.gz')).write_bytes(packed)
        else:
            path = out/(key+'.bin.gz')
            task = out/(key+'.tmp')
            task.write_bytes(packed)
            os.replace(task,path)
        print(' ',key,len(packed),'bytes',round(time.perf_counter()-start,1),'s',flush=True)


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('surveys',nargs='*',default=[])
    parser.add_argument('--spp',type=int,default=48)
    parser.add_argument('--paths',type=int,default=12)
    parser.add_argument('--bounces',type=int,default=6)
    parser.add_argument('--debug',action='store_true')
    args = parser.parse_args()
    if not 4<=args.spp or not 0<args.paths<=args.spp or not 0<args.bounces<=32:
        parser.error('invalid sampling settings')
    keys=json.loads(subprocess.check_output(['node',ROOT/'tools'/'export-light.mjs','--list']))
    selected=args.surveys or keys
    if set(selected)-set(keys):
        parser.error('unknown survey '+str(set(selected)-set(keys)))
    for key in selected:
        run(key,args)

