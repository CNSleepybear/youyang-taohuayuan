"""Minimal CPU packet tracer. Embree 4 C ABI, no build step or add-ons.

Sources: embree4/{rtcore_ray,rtcore_common,rtcore_geometry,rtcore_scene}.h
Set EMBREE4 to the shared library of another local installation if needed.
"""
import ctypes as C
import os
import platform
from pathlib import Path

import numpy as np


def library():
    if os.name == 'nt':
        base = Path(os.getenv('ProgramFiles', 'C:/Program Files')) / 'Blender Foundation'
        paths = sorted(base.glob('Blender */blender.shared/embree4.dll'))
        fallback = str(paths[-1]) if paths else 'embree4.dll'
    else:
        fallback = 'libembree4.' + ('dylib' if platform.system() == 'Darwin' else 'so')
    path = Path(os.getenv('EMBREE4', fallback))
    if os.name == 'nt' and path.is_absolute():
        with os.add_dll_directory(str(path.parent)):
            return C.CDLL(str(path))
    return C.CDLL(str(path))


ptr, u32, size = C.c_void_p, C.c_uint, C.c_size_t


def aligned(size, dtype=np.float32):
    # RTCRayHit16 and its int32 lane mask are aligned to 64 bytes.
    a = np.empty(size+16, dtype=dtype)
    i = (-a.ctypes.data//4) % 16
    return a[i:i+size]


class Scene:
    def __init__(self, vertices, indices):
        e = self.lib = library()
        def fn(name, result, *args):
            call = getattr(e, 'rtc'+name)
            call.argtypes, call.restype = args, result
            return call
        self.destroy = fn('ReleaseDevice', None, ptr)
        self.release = fn('ReleaseScene', None, ptr)
        self.error = fn('GetDeviceError', u32, ptr)
        self.intersect = fn('Intersect16', None, ptr, ptr, ptr, ptr)
        self.device = fn('NewDevice', ptr, C.c_char_p)(b'threads=8')
        if not self.device:
            raise RuntimeError('Could not initialise Embree 4')
        self.scene = fn('NewScene', ptr, ptr)(self.device)
        geom = fn('NewGeometry', ptr, ptr, u32)(self.device, 0)
        buf = fn('SetNewGeometryBuffer', ptr, ptr, u32, u32, u32, size, size)
        if indices.max() >= len(vertices):
            raise ValueError('Triangle outside input buffer')
        for arr, kind, fmt, dtype in [(vertices, 1, 0x9003, np.float32), (indices, 0, 0x5003, np.uint32)]:
            data = np.ascontiguousarray(arr,dtype=dtype)
            if data.shape != (len(data), 3):
                raise ValueError('Expected Nx3 buffer')
            at = buf(geom,kind,0,fmt,12,len(data))
            if not at:
                raise MemoryError('Embree mesh allocation failed')
            C.memmove(at, data.ctypes.data, data.nbytes)
        fn('CommitGeometry',None,ptr)(geom)
        fn('AttachGeometry',u32,ptr,ptr)(self.scene,geom)
        fn('ReleaseGeometry',None,ptr)(geom)
        fn('CommitScene',None,ptr)(self.scene)
        self.check()
        self.mask = aligned(16,np.int32)
        self.mask.fill(-1)
        self.pool = None

    def check(self):
        code = self.error(self.device)
        if code:
            raise RuntimeError('Embree error '+str(code))

    def close(self):
        if self.scene:
            self.release(self.scene)
            self.destroy(self.device)
            self.scene = self.device = None

    def trace(self, origins, directions, reach=100., near=.012, ids=False):
        # Packets may have unused trailing lanes. Reuse the last valid ray
        # in those lanes, then slice away their results.
        count = len(origins)
        packets = (count+15)//16
        if self.pool is None or len(self.pool) < packets:
            self.pool = aligned(packets*24*16).reshape(packets,24,16)
            self.pool.fill(0)
        out = self.pool[:packets]
        for j in range(3):
            for channel, data in [(j,origins),(4+j,directions)]:
                if data.ndim == 1:
                    out[:,channel] = data[j]
                else:
                    a = np.ascontiguousarray(data[:,j])
                    if count%16:
                        a = np.pad(a,(0,16-count%16),'edge')
                    out[:,channel] = a.reshape(packets,16)
        out[:,3] = near
        out[:,8] = reach
        out.view(np.int32)[:,9] = -1
        out.view(np.int32)[:,17:19] = -1
        addr, step = out.ctypes.data, out.strides[0]
        call, mask, scene = self.intersect, self.mask.ctypes.data, self.scene
        for p in range(addr,addr+step*packets,step):
            call(mask,scene,p,None)
        self.check()
        length = out[:,8].flatten()[:count]
        if not ids:
            return length
        return length,out.view(np.int32)[:,17].flatten()[:count]


if __name__ == '__main__':
    import time
    with np.errstate(all='raise'):
        test = Scene(np.array([[-2,0,-2],[0,0,2],[2,0,-2]]),np.array([[0,1,2]]))
        p = np.array([[0.,1,0],[1,1,1],[0,3,-.7]],dtype=np.float32)
        d = np.array([0,-1,0],dtype=np.float32)
        t, ids = test.trace(p,d,ids=True)
        assert np.allclose(t,[1,100,3]) and list(ids)==[0,-1,0],(t,ids)
        rays=np.tile(p,(320001,1))
        start=time.perf_counter()
        for j in range(3):
            l=test.trace(rays,d)
        print('PASS:',round(3*len(rays)/1e6/(time.perf_counter()-start),2),'Mray/s',test.lib._name)
        test.close()

