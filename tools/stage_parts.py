"""Stage selected collections and YY01 records together, retaining unrelated work.

Open the existing kit with Blender -b and pass this script a fresh directory
from YOUYANG_KIT_OUT, followed by the names of the parts to refresh. Results
go into a review directory. Neither the original nor the full rebuild is saved
over. Also check the packed kit after reopening the staged .blend.
"""
from pathlib import Path
import gzip
import hashlib
import struct
import sys
import bpy

ROOT=Path(__file__).resolve().parents[1]
LIVE=ROOT/'town'/'street.bin.gz'
NAME='酉阳街景-建筑构件.blend'
args=sys.argv[sys.argv.index('--')+1:]
stage=Path(args[0]).resolve()
target=stage/'review'
names=args[1:]
assert names and len(names)==len(set(names))


def parts(file):
    raw=gzip.decompress(file.read_bytes())
    assert raw[:4]==b'YY01'
    position=4
    items={}
    while position<len(raw):
        tag,n,m=struct.unpack_from('<12sII',raw,position)
        key=tag.rstrip(bytes(1)).decode()
        end=position+20+n*12+m*2
        assert end<=len(raw) and key not in items and 0<n<65536 and m%3==0
        items[key]=raw[position:end]
        position=end
    assert position==len(raw)
    return items


def check():
    before=parts(LIVE)
    after=parts(target/'street.bin.gz')
    built=parts(stage/ROOT.name/'town'/'street.bin.gz')
    assert list(before)==list(after)
    assert set(before)==set(bpy.data.collections.keys())
    for key,value in after.items():
        assert value==(built[key] if key in names else before[key]),key
        coll=bpy.data.collections[key]
        assert coll.objects and all(o.type=='MESH' and len(o.data.polygons) for o in coll.objects)
        if key in names:
            print('Verified',key,hashlib.sha256(value).hexdigest(),len(coll.objects),'objects')
    # Blender leaves an unused library handle in memory after appending.
    for library in bpy.data.libraries:
        assert not library.users_id,library.filepath
    if Path(bpy.data.filepath).resolve()==target/NAME:
        assert len(bpy.data.libraries)==0
    print('PASS',len(after),'parts,',len(after)-len(names),'retained, staged',names,flush=True)


if Path(bpy.data.filepath).resolve()==target/NAME:
    check()
else:
    assert Path(bpy.data.filepath).resolve()==ROOT.parent/NAME
    target.mkdir(exist_ok=True)
    records=parts(LIVE)
    built=parts(stage/ROOT.name/'town'/'street.bin.gz')
    assert records.keys()==built.keys()==set(bpy.data.collections.keys())
    for key in names:
        assert key in records
        records[key]=built[key]
    (target/'street.bin.gz').write_bytes(gzip.compress(b'YY01'+b''.join(records.values()),mtime=0))
    # Replace only mesh data on the existing objects, keeping their transforms,
    # collection order, object names, authoring origins, and viewport setup.
    with bpy.data.libraries.load(str(stage/NAME),link=False) as (source,destination):
        destination.collections=names[:]
    for key,incoming in zip(names,destination.collections):
        original=bpy.data.collections[key]
        assert len(original.objects)==len(incoming.objects)
        for old,new in zip(original.objects,incoming.objects):
            assert new.name.startswith(old.name),(key,old.name,new.name)
            assert old.location==new.location and old.type==new.type=='MESH'
            old.data=new.data
            assert len(old.data.polygons)
    # Staging collections have no scene users. Only the original object
    # links and their new meshes are needed in the saved document.
    for incoming in destination.collections:
        for obj in list(incoming.objects):
            bpy.data.objects.remove(obj,do_unlink=True)
        bpy.data.collections.remove(incoming)
    check()
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(target/NAME),compress=True,relative_remap=False)
