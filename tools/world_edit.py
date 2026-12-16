"""Step Inside Youyang. Render two native framings from WebGL camera plates.

OUT is the camera cache. PLATES may name a second cache of existing Ormes shots.
Set YOUYANG_FONTS to a directory with the local typefaces named below.
"""
import os, subprocess, argparse
from pathlib import Path
from functools import lru_cache
from PIL import Image, ImageFont, ImageFilter, ImageDraw
import numpy as np

ROOT=Path(__file__).resolve().parent.parent
OUT=Path(os.getenv('OUT','stills')).resolve()
PLATES=Path(os.getenv('PLATES',OUT))
DEST=Path(os.getenv('RELEASE',ROOT.parent/'发布素材')).resolve()
FF=os.getenv('FFMPEG','ffmpeg')
FONTS=Path(os.getenv('YOUYANG_FONTS','C:/Windows/Fonts'))
BONE='#fff5df'
GOLD='#ffd791'
FPS=30
FRAMES=36*FPS

def ease(v):
    v=max(0,min(1,v))
    return v*v*(3-2*v)

@lru_cache(None)
def font(name,size):
    path=ROOT/'town/town.ttf' if name=='brush' else FONTS/name
    return ImageFont.truetype(str(path),size)

def label(layer,text,xy,face,size,colour=BONE,space=0,align='center'):
    draw=ImageDraw.Draw(layer)
    x,y=xy
    ft=font(face,size)
    ww=[draw.textlength(t,font=ft) for t in text]
    length=sum(ww)+space*(len(ww)-1)
    if align=='center':x-=length/2
    if x<0 or x+length>layer.width:raise ValueError((text,x,length))
    for ch,width in zip(text,ww):
        draw.text((x+width/2,y),ch,fill=colour,font=ft,anchor='mm')
        x+=space+width

def layout(w,h=400):
    return Image.new('RGBA',(w,h))

def shadow(img,weight=.8,sigma=10):
    m=img.getchannel('A').filter(ImageFilter.GaussianBlur(sigma))
    under=Image.new('RGBA',img.size,(0,10,16))
    under.putalpha(m.point(lambda v:int(v*weight)))
    under.alpha_composite(img)
    return under

def paste(frame,img,x,y,alpha):
    if alpha<=0:return
    mask=img.getchannel('A')
    if alpha<1:mask=mask.point(lambda v:round(v*alpha))
    frame.paste(img,(round(x),round(y)),mask)

@lru_cache(None)
def logo(w,final):
    im=layout(w,490)
    cx=w/2
    size=230 if w==1080 else 206
    # Project brush lettering and small seal. Typography is drawn at output size.
    label(im,'酉',(cx-.595*size,178),'brush',size)
    label(im,'阳',(cx+.415*size,160),'brush',size)
    stamp=layout(62,107)
    d=ImageDraw.Draw(stamp)
    d.rounded_rectangle((1,2,59,102),4,fill='#b5321f',outline='#ff9472',width=2)
    d.rectangle((5,6,55,98),outline=BONE,width=1)
    for i,ch in enumerate('重庆'):label(stamp,ch,(30,31+42*i),'simkai.ttf',39)
    im.alpha_composite(stamp.rotate(-3,Image.Resampling.BICUBIC),(int(cx+1.015*size),78))
    label(im,'YOUYANG',(cx,323 if w==1080 else 306),'times.ttf',74 if w==1080 else 67,BONE,15)
    label(im,'CHONGQING   /   CHINA',(cx,396 if w==1080 else 374),'arialbd.ttf',26,GOLD,7)
    if final:
        label(im,'WebGL  三维重建    ·    AI-ASSISTED RECONSTRUCTION',(cx,462 if w==1080 else 442),'msyh.ttc',24 if w==1080 else 22,BONE,1)
    return shadow(im,1.4)

@lru_cache(None)
def sub(w,zh,en):
    tall=w==1080
    im=layout(w,174)
    label(im,zh,(w/2,53),'msyhbd.ttc',48 if tall else 43,BONE,2)
    label(im,en,(w/2,119),'georgia.ttf',39 if tall else 36,'#fff9ef',0)
    return shadow(im,1.7,6)

@lru_cache(None)
def year(w):
    ink='#2a231b'
    m=layout(w,220)
    label(m,'1983',(4,78),'times.ttf',140,ink,2,'left')
    ImageDraw.Draw(m).rectangle((9,156,67,161),fill='#b33d24')
    label(m,'碧津桥  /  BIJIN BRIDGE',(93,158),'msyhbd.ttc',29,ink,1,'left')
    label(m,'局部复原   ·   RECONSTRUCTION',(9,203),'msyh.ttc',23,ink,2,'left')
    return m

@lru_cache(None)
def place(w,zh,en):
    im=layout(w,145)
    label(im,zh,(3,54),'simkai.ttf',66,BONE,4,'left')
    ImageDraw.Draw(im).rectangle((9,115,55,119),fill=GOLD)
    label(im,en,(74,115),'arialbd.ttf',24,GOLD,4,'left')
    return shadow(im,1.4,8)

@lru_cache(None)
def shade(w,h,top):
    t=np.linspace(0,1,h,dtype='f')
    k=np.clip((t-top)/(1-top),0,1)
    return Image.fromarray(np.clip(255*k*k*(3-2*k),0,255).astype('uint8')[:,None]).resize((w,h))

def fadebase(im,amount,top):
    if amount>0:
        a=shade(*im.size,top)
        im.paste((3,13,21),(0,0,*im.size),a.point(lambda v:v*amount))

@lru_cache(None)
def curve(name):
    # Leave the print silver-toned and the architectural passes cool.
    night=name in ('arrival','flight','shop','lamp','red','neon','gate')
    cave=name in ('cave','light')
    xs=[0,20,55,115,172,225,255]
    ys=[(1,22,70,137,191,239,254),(6,27,69,129,184,232,251),(11,35,78,134,180,219,242)] if night else (
       [(2,27,72,124,183,236,255),(7,34,82,136,190,239,253),(12,39,85,142,188,232,249)] if cave else
       [(3,15,48,117,181,235,255),(9,23,57,119,181,232,251),(14,31,64,120,174,220,246)])
    return np.rint([np.interp(range(256),xs,channel) for channel in ys]).astype(int).ravel().tolist()

def grade(im,name):
    if name in ('mesh','rafters'):
        glow=im.resize((im.width//5,im.height//5)).filter(ImageFilter.GaussianBlur(1.7)).resize(im.size)
        from PIL import ImageChops
        return ImageChops.screen(im,glow.point([i*.42 for i in range(256)]*3))
    if name=='memory':return im.copy()
    return im.point(curve(name))

def wipe(a,b,u,mode=1):
    if u<=0:return a
    if u>=1:return b
    # Full-frame, registered camera passes. A narrow glint marks the moving seam.
    w,h=a.size
    x,y=np.meshgrid(np.linspace(0,1,w//2,dtype='f'),np.linspace(0,1,h//2,dtype='f'))
    k=(x*.86+y*.14 if mode==1 else (1-y)*.87+x*.13 if mode==2 else y*.91+x*.09)
    z=(ease(u)*1.09-.045)-k
    def mask(m):return Image.fromarray((np.clip(m,0,1)*255).astype('uint8')).resize((w,h),Image.Resampling.BILINEAR)
    out=Image.composite(b,a,mask(.5+z*60))
    out.paste((255,224,164) if mode!=1 else (133,254,243),(0,0,w,h),mask(.93*np.exp(-np.abs(z)*291)))
    return out

# Frame-accurate cuts at 30 fps. Each range refers to a continuous camera take.
EDL=[
    (0,'arrival',0,59),(60,'dive',0,59),(120,'memory',0,119),
    (240,'current',0,59),(300,'fly',7,42),(330,'bus',47,87),(345,'square',17,37),
    (360,'tea',25,115),(397,'cups',14,50),(420,'red',5,42),(443,'chef',9,33),
    (458,'spring',31,80),(480,'rafters',0,89),(570,'feet',3,113),
    (615,'mouth',24,110),(645,'cave',10,84),(677,'light',5,87),(720,'rush',0,59),
    (780,'built',0,119),(855,'shop',14,39),(870,'lamp',5,79),(900,'flight',0,179)
]

def shot(shape,i):
    j=max(j for j,row in enumerate(EDL) if row[0]<=i)
    start,name,first,last=EDL[j]
    stop=EDL[j+1][0] if j+1<len(EDL) else FRAMES
    f=(i-start)/(stop-start-1)
    if name=='feet': f=.43*f+.57*ease(f)
    ix=round(first+f*(last-first))
    def read(key):
        rel=Path('plates')/shape/key/(str(ix)+'.jpg')
        file=OUT/rel if (OUT/rel).is_file() else PLATES/rel
        with Image.open(file) as src:
            expected=(1080,1920) if shape=='tall' else (1920,1080)
            if src.size!=expected:raise ValueError(str(file))
            return grade(src,key)
    def change(a,b,u,mode):
        if u<=0:return read(a)
        if u>=1:return read(b)
        return wipe(read(a),read(b),u,mode)
    if name=='memory':
        if i<189:return change('memory','mesh',(i-161)/26,1)
        return change('mesh','built',(i-194)/29,2)
    if name=='rafters':return change('rafters','roof',(i-504)/37,2)
    if name=='built':
        if i<818:return change('built','winter',(i-790)/21,3)
        return change('winter','neon',(i-818)/21,1)
    return read(name)

def frame(shape,i,cover=False):
    tall=shape=='tall'
    im=shot(shape,i)
    w,h=im.size
    t=i/FPS
    if cover or t<2 or t>=32:
        end=t>=32 and not cover
        u=t-32 if end else t
        a=1 if cover else ease(u/(.54 if end else .25))*(1 if end else 1-ease((u-1.74)/.25))
        fadebase(im,a*(.68 if tall else .78),.33 if tall else .24)
        y=(.51 if tall else .43)*h+(1-a)*37
        paste(im,logo(w,end),0,y,a)
        if cover:
            mark=layout(w,110)
            label(mark,'走 进 一 张 老 照 片',(w/2,42),'simkai.ttf',46,BONE,3)
            paste(im,shadow(mark),0,y+(475 if tall else 425),1)
    if not cover:
        if 120<=i<167:
            a=(1-ease((i-159)/8))
            paste(im,year(w),w*.077,h*(.166 if tall else .046),a)
        for s,e,zh,en in [(2.04,5.43,'一张老照片，能走进去吗？','Can you step inside an old photo?'),
            (6.28,9.9,'我们用 AI 和代码，重建了家乡。','We rebuilt our hometown with AI and code.'),
            (16.05,18.92,'一根梁，一片瓦。','Beam by beam. Tile by tile.'),
            (21.48,25.9,'穿过大酉洞，就是桃花源。','Beyond Dayou Cave lies Peach Blossom Spring.')]:
            if s<=t<e:
                a=ease((t-s)/.17)*(1-ease((t-e+.2)/.2))
                fadebase(im,.82*a,.395 if tall else .54)
                paste(im,sub(w,zh,en),0,(.672 if tall else .76)*h+12*(1-a),a)
        for s,e,zh,en in [(12,14,'酉州茶馆','YOUZHOU TEAHOUSE'),(14,15.26,'酉阳烙粉','YOUYANG LUOFEN')]:
            if s<=t<e:
                a=ease((t-s)/.13)*(1-ease((t-e+.12)/.12))
                fadebase(im,.74*a,.45 if tall else .59)
                paste(im,place(w,zh,en),w*.075-16*(1-a),(.668 if tall else .75)*h,a)
        if i>=1062:im=Image.blend(im,Image.new('RGB',im.size,'#030809'),ease((i-1062)/17))
    return im

def edit(shape,preview):
    tall=shape=='tall'
    folder=OUT/'check'/shape
    folder.mkdir(parents=True,exist_ok=True)
    stem='酉阳老城-走进一张老照片-'+('竖屏' if tall else '横屏')+'-1216'
    dest=DEST/(stem+'.mp4')
    DEST.mkdir(parents=True,exist_ok=True)
    if preview:
        for i in (28,83,139,174,190,209,229,284,341,377,404,428,465,499,524,551,602,639,678,705,752,800,829,842,871,906,948,1002,1051):
            frame(shape,i).save(folder/f'{i}.jpg',quality=94)
        frame(shape,940,True).save(folder/'cover.jpg',quality=94)
        return
    p=subprocess.Popen([FF,'-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',
        '1080x1920' if tall else '1920x1080','-framerate','30','-i','pipe:0','-i',str(OUT/'world-master.wav'),
        '-c:v','libx264','-threads','8','-preset','fast','-crf','16','-g','60','-pix_fmt','yuv420p',
        '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709','-colorspace','bt709',
        '-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-af','volume=-0.6dB',
        '-movflags','+faststart','-metadata','title=酉阳 · 走进一张老照片 | Step Inside Youyang',
        '-metadata','comment=AI-assisted WebGL reconstruction of Youyang, Chongqing, China. Original score.',
        str(dest)],stdin=subprocess.PIPE)
    try:
        for i in range(FRAMES):
            p.stdin.write(frame(shape,i).tobytes())
            if (i+1)%180==0:print(shape,i+1,flush=True)
    finally:
        p.stdin.close()
        p.wait()
    if p.returncode:raise RuntimeError('Failed to encode '+shape)
    frame(shape,940,True).save(dest.with_suffix('.jpg'),quality=96,subsampling=0)
    web=ROOT/('youyang-'+shape+'.mp4')
    subprocess.run([FF,'-v','error','-y','-i',str(dest),'-vf','scale='+('720:1280' if tall else '1280:720')+':flags=lanczos',
        '-c:v','libx264','-threads','6','-preset','medium','-crf','21','-c:a','copy','-movflags','+faststart',str(web)],check=True)
    for video in (dest,web):
        info=subprocess.run([FF,'-hide_banner','-xerror','-i',str(video),'-af','ebur128=peak=true','-f','null','-'],
                         capture_output=True,check=True).stderr.decode('utf8','replace')
        import re
        assert int(re.findall(r'frame=\s*(\d+)',info)[-1])==FRAMES and '48000 Hz, stereo' in info
        assert -19<float(re.findall(r'I:\s+([-\d.]+) LUFS',info)[-1])<-10
        assert float(re.findall(r'Peak:\s+([-\d.]+) dBFS',info)[-1])<0
        (OUT/(video.stem+'.log')).write_text(info,encoding='utf8')
        print('PASS',video.name,video.stat().st_size,'bytes',flush=True)

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--preview',action='store_true')
    ap.add_argument('--shape',choices=['wide','tall'])
    args=ap.parse_args()
    for fmt in ([args.shape] if args.shape else ['tall','wide']):edit(fmt,args.preview)
