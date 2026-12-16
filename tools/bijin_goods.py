"""Garments settled on a hanger, and a display appliance, for 碧津广场.

The simulation is deterministic. Only its settled mesh goes to WebGL.
Local Z is measured from the shop threshold. Front is negative Y.
"""
from math import sin, cos, pi
import numpy as np
from bijin_details import shapes, PAINT, METAL, GLASS, RUBBER, STEEL, BLACK2

CLOTH = 41


def knit(part, swatch):
    loft,tube = shapes(part,swatch)
    # Sew front and back into a tube around the rail. A small shoulder
    # slope and fixed seam supply the boundary conditions. The free hem
    # is longer than the hanger so the extra fabric collects in folds.
    n,m = 32,15
    j,i = np.meshgrid(np.arange(m),np.arange(n),indexing="ij")
    u,v = i/n*2*pi,j/(m-1)
    x = .284*np.tanh(np.sin(u)*1.26)
    y = .057*np.cos(u)
    z = 1.458-.425*np.abs(x)-.772*v
    cloth = np.stack([x,y,z],axis=-1).reshape(-1,3)
    pin = cloth[:n].copy()
    pin[:,1] *= .36
    pin[:,0] *= .886
    inv = (j>0).reshape(-1,1).astype(float)
    idx = np.arange(m*n).reshape(m,n)
    # Rest lengths on the relaxed pattern. Stretch, bias and bending links.
    links=[]
    for dx,dy,rigidity in [(1,0,.96),(0,1,.974),(-1,1,.41),(1,1,.41),
                            (2,0,.16),(0,2,.13)]:
        a = idx[:m-dy].ravel()
        b = np.roll(idx[dy:],dx,axis=1).ravel()
        rest = np.linalg.norm(cloth[a]-cloth[b],axis=1,keepdims=True)
        links.append((a,b,rest,rigidity))
    cloth[:,0]*=(.895+.082*v.ravel())
    cloth[:,1]+=.017*(np.sin(5*u+.52*v)+.38*np.cos(11*u-2.3*v)).ravel()
    cloth[:,2]+=.015*(np.cos(4*u-1.4*v)*v).ravel()
    prev=cloth.copy()
    for _ in range(100):
        new=cloth+.939*(cloth-prev)
        new[:,2]-=9.81*(1/95)**2
        prev,cloth=cloth,new
        cloth[:n]=pin
        for _ in range(6):
            for a,b,l,k in links:
                d=cloth[b]-cloth[a]
                scale=(1-l/np.maximum(.000001,np.linalg.norm(d,axis=1,keepdims=True)))*k
                correction=d*scale/np.maximum(1.,inv[a]+inv[b])
                cloth[a]+=correction*inv[a]
                cloth[b]-=correction*inv[b]
            # Keep the two sides of the fabric apart inside the hanging rail.
            cloth[:,1]=np.where(np.cos(u.ravel())>.01,
                                np.maximum(cloth[:,1],.008),
                                np.minimum(cloth[:,1],-.008))
            cloth[:n]=pin
    assert np.isfinite(cloth).all() and cloth[:,2].min()>.23
    surface=swatch(0xf1eee9,CLOTH)
    for a in range(m-1):
        for k in range(n):
            q=(k+1)%n
            part.face([tuple(cloth[idx[t,w]]) for t,w in
                       [(a,k),(a,q),(a+1,q),(a+1,k)]],surface)
    # Wrists on either side of the shirt; slightly different lengths.
    for side in [-1,1]:
        loft([(side*a,y,z,w,d) for a,y,z,w,d in [
            (.294,-.016,.772+side*.021,.043,.046),(.287,-.014,.812+side*.021,.051,.049),
            (.267,-.017,.869,.061,.058),(.256,-.009,.951,.059,.049),
            (.247,-.008,1.041,.064,.053),(.236,-.011,1.086,.058,.053),
            (.232,.001,1.137,.071,.057),(.225,.0,1.243,.068,.057),
            (.216,.005,1.323,.064,.042),(.197,.0,1.367,.041,.017)
        ]],0xeae5db,CLOTH)
    part.finish('换季衣架 · 垂布和袖褶')
    tube([(-.205,0,1.353),(0,0,1.458),(.205,0,1.353),(-.205,0,1.353)],.009,0x86623e,6,PAINT)
    tube([(0,0,1.457),(0,0,1.488),(.031,0,1.539),(.022,0,1.561),
          (0,0,1.574),(-.03,0,1.557),(-.036,0,1.522)],.004,STEEL,5)
    part.finish('木衣架 · 挂钩')


def machine(p,swatch):
    loft,tube=shapes(p,swatch)
    white=0xe9e7e1
    p.box(0,0,.473,.592,.564,.852,white,PAINT,bevel=.023)
    p.box(0,.0,.899,.603,.575,.033,0xd1d1ca,PAINT,bevel=.016)
    p.box(0,.283,.803,.583,.018,.147,0xaeb4b3,METAL)
    p.box(.148,.295,.803,.262,.017,.119,0x1c262a,GLASS)
    p.box(-.18,.289,.805,.193,.034,.114,white,PAINT)
    p.box(-.18,.313,.773,.164,.021,.021,0x656465,METAL)
    for k in range(5):
        p.disc(.057+.042*k,.304,.778,.009,.003,0x819294,sides=9)
    p.disc(-.041,.29,.812,.044,.029,0xb5b1a9,sides=20)
    p.disc(-.041,.321,.812,.04,.009,0x676864,sides=20)
    for k in [-1,1]:
        p.box(.219*k,.0,.027,.069,.406,.054,RUBBER,PAINT)
    for col,shader,profile in [
        (0xa8a496,METAL,[(.294,.232),(.318,.233),(.337,.225),(.35,.211),(.337,.204)]),
        (0x373b3e,PAINT,[(.343,.214),(.354,.193),(.35,.164),(.343,.151)]),
        (0x34424b,GLASS,[(.343,.16),(.358,.133),(.376,.085),(.381,.023),(.383,.004)])
    ]:
        loft([(0,-d,.438,r,r) for d,r in profile],col,shader,n=32,axis=1,close=False)
    tube([(.195,-.343,.398),(.198,-.373,.416),(.198,-.373,.471),(.195,-.343,.493)],.009,STEEL)
    p.finish('家电卖场 · 滚筒洗衣机')


def build(Part,swatch):
    knit(Part('clothes',(23,-17,0)),swatch)
    machine(Part('washer',(25,-17,0)),swatch)

