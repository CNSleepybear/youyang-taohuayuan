// World geometry and image measurements used in the explanatory film.
// Keep this outside the shipped viewer. The only photograph-derived data
// here are numerical fiducials, no source photo is loaded by the editor.
import * as T from '../dayou/engine.js';
import {clamp,smooth,mix} from '../dayou/mesh.js';
import {decodeKit} from '../town/kit.js';
import {springPoints,originalSpring} from './field-projection.mjs';
import {landing as t,lookoutPath,shrubs,inlet,low,inletLevel,platform,stoneX} from '../town/landing.js';

const gold='#ffc562',ink='#091217',white='#f9f5df',jade='#70f5d2',red='#ff7252';
const now=springPoints(),start=springPoints(originalSpring,true);
const rms=pts=>Math.sqrt(pts.reduce((a,[n,x,y,u,v])=>a+(x-u)**2+(y-v)**2,0)/pts.length).toFixed(1);
const oldBed=[19.108,26.56,2.147,3.248],newBed=shrubs[4];
export async function study(load){
  const well=await load('/spring-frame');
  const [facade,balcony]=await Promise.all(['residential','balconies'].map(s=>load('/town/textures/'+s+'.webp')));
  const buf=(await fetch('/town/street.bin.gz')).body.pipeThrough(new DecompressionStream('gzip'));
  const kit=decodeKit(await new Response(buf).arrayBuffer());
  const {verts,indices}=kit.get('riverkiosk');
  const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  r.setSize(1080,1100,false);
  const lens=new T.PerspectiveCamera(40,1080/1100,.03,130);
  const scene=new T.Scene(),tower=new T.Group(),building=new T.Group();
  scene.add(tower,building);
  scene.add(new T.HemisphereLight(0xfff6cf,0x94bdce,1.78));
  function lamp(x,y,z,color,v){
    const l=new T.DirectionalLight(color,v);l.position.set(x,y,z);scene.add(l);
  }
  lamp(-4,7,4,0xffdb9b,2.5);
  lamp(3,2,-1.8,0x8affff,2.2);
  const pos=[],color=[];
  for(let j=0;j<verts.length;j+=8){
    pos.push(verts[j],verts[j+2],-verts[j+1]);
    color.push(...verts.slice(j+5,j+8));
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));
  g.setIndex(new T.BufferAttribute(indices,1));
  g.computeVertexNormals();
  const solid=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.8,side:T.DoubleSide});
  const wood=new T.Mesh(g,solid);
  const edge=new T.LineSegments(new T.EdgesGeometry(g,34),new T.LineBasicMaterial({color:0xffd482,transparent:true}));
  const dust=new T.Points(g,new T.PointsMaterial({color:0x9cffee,size:.009,transparent:true,depthWrite:false}));
  tower.add(wood,edge,dust);
  const height=new T.Plane(new T.Vector3(0,-1,0),0);
  for(const m of [solid,edge.material])m.clippingPlanes=[height];
  r.localClippingEnabled=true;
  const slabs=[];
  for(const [index,img] of [facade,balcony].entries()){
    const texture=new T.Texture(img);
    texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;
    const skin=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide});
    const side=new T.MeshStandardMaterial({color:0x897760,flatShading:true});
    for(let row=0;row<4;row++)for(let col=0;col<4;col++){
      const geom=new T.BoxGeometry(1.727,1.531,.11);
      const uv=geom.getAttribute('uv');
      for(let i=0;i<uv.count;i++)uv.setXY(i,(col+uv.getX(i))/4,(3-row+uv.getY(i))/4);
      const slab=new T.Mesh(geom,[side,side,side,side,skin,side]);
      const pivot=new T.Group();
      pivot.rotation.y=index?Math.PI/2:0;
      building.add(pivot);pivot.add(slab);
      slabs.push({slab,index,row,col});
    }
  }
  function three(u,kiosk){
    tower.visible=kiosk;building.visible=!kiosk;
    if(kiosk){
      height.constant=mix(-.2,6.21,smooth(.3,3.35,u));
      dust.material.opacity=.68*(1-smooth(1.1,3.58,u));
      edge.material.opacity=.76-.72*smooth(1.13,3.8,u);
      const t=u*.451+.34,d=13.12-1.5*smooth(0,4,u);
      lens.position.set(d*Math.sin(t),8.5-4.6*smooth(.3,4,u),d*Math.cos(t));
      lens.lookAt(0,2.82,0);
    }else{
      for(const {slab,index,row,col} of slabs){
        const delay=index*.36+.16*(3-row)+.095*col,j=smooth(.05+delay,1.72+delay,u);
        slab.position.set((col-1.5)*(1.73+.24*(1-j)),(1.5-row)*1.54+(1-j)*(row%2?1.05:-1.285),3.46+(1-j)*(col+1)*.54);
        slab.rotation.y=(1-j)*(col%2?-.66:.66);
        slab.rotation.x=(1-j)*.81;
      }
      const a=.13+.87*smooth(0,4,u),d=16.18-.46*u;
      lens.position.set(Math.sin(a)*d,1.9-.707*u,Math.cos(a)*d);
      lens.lookAt(1.16,0,1.46);
    }
    r.render(scene,lens);
    return r.domElement;
  }
  return function graphics(api,time){
    const {c,text,line,circle,rect,stroke,space,mono,sans}=api;
    const u=time%4;
    c.fillStyle=ink;c.fillRect(0,0,1080,1920);
    const haze=c.createRadialGradient(541,871,20,540,954,831);
    haze.addColorStop(0,'#1b3941');haze.addColorStop(1,'#071014');
    c.fillStyle=haze;c.fillRect(0,0,1080,1920);
    for(let x=0;x<1100;x+=54)line(x,140,x,1655,'#9bd4dd0d',1.5);
    for(let y=158;y<1656;y+=54)line(0,y,1080,y,'#9bd4dd0d',1.5);
    const head=(idx,name,title,second)=>{
      const rise=16*(1-smooth(0,.36,time-[6,12,16,20,24,28][idx-1]));
      space('0'+idx+'   /   '+name,79,202+rise,33,gold,4);
      line(80,250+rise,958,250+rise,'#74968b',1.5);
      text(title,75,350+rise,72,white,'left',sans,700);
      text(second,75,448+rise,77,jade,'left',sans,700);
    };
    const foot=(a,b)=>{
      line(80,1356,958,1356,'#739594',1.6);
      text(a,78,1430,46,white,'left',sans,600);
      text(b,80,1501,34,'#bed3cf','left');
    };
    if(time<12){
      const v=time-6;
      head(1,'雅浦泉   /   照片对位','先在实拍里','找出 28 个点');
      const x=65,y=570;
      c.save();c.translate(x,y);
      c.drawImage(well,0,0,950,628);
      rect(0,0,950,628,'rgba(1,16,20,'+(.46-.37*smooth(2,4.3,v))+')');
      stroke(0,0,950,628,'#83bcba',2);
      for(let i=0;i<now.length;i++){
        const [,a,b,m,q]=now[i],[,,,d,e]=start[i];
        const j=smooth(1.55+i*.021,3.31+i*.021,v);
        const X=mix(d,m,j),Y=mix(e,q,j);
        if(v<i*.042)continue;
        line(a-10,b,a+10,b,white,2.4);line(a,b-10,a,b+10,white,2.4);
        if(v<1.25)continue;
        line(a,b,X,Y,gold,2);
        circle(X,Y,6.4,j<.98?gold:jade);
        c.strokeStyle=j<.98?gold:jade;c.lineWidth=2;c.beginPath();c.arc(X,Y,11.5,0,7);c.stroke();
      }
      c.restore();
      circle(93,1267,7,white);text('实拍标记',118,1268,31,white,'left');
      circle(361,1267,7,v>3.82?jade:gold);text('模型投影',388,1268,31,white,'left');
      text('950 × 628',937,1268,31,'#b6c9c8','right',mono);
      if(v<2.26)foot('碑角、柱头、石栏，逐个对应','画面是模型，白色十字来自照片');
      else foot('调好机位，再修井栏的比例','投影均方根误差   '+rms(start)+'  →  '+(v>3.67?rms(now):'…')+' 像素');
    }else if(time<20){
      const kiosk=time<16;
      if(kiosk)head(2,'鲤鱼桥   /   构件','接着，立起八角亭','一层檐，再一层');
      else head(3,'河街   /   材质','AI 画出旧窗格','再把它铺回楼面');
      c.save();c.translate(539,976);c.scale(1,.32);
      for(const rad of [351,427,442]){
        c.beginPath();c.arc(0,0,rad,0,7);c.strokeStyle='#62938b';c.lineWidth=2;c.stroke();
      }
      c.restore();
      const dim=kiosk?992:869;
      c.drawImage(three(u,kiosk),(1080-dim)/2,kiosk?398:480,dim,dim*1100/1080);
      if(kiosk)foot('漫游里的八角亭，拆开来看','Blender 网格   /   '+(indices.length/3).toLocaleString('en-US')+' 个三角形');
      else foot('防盗网、衣架、窗台上的花盆','住宅贴图由 AI 生成，窗内陈设为创作');
    }else if(time<28){
      const f=time-20,detail=f>=4;
      const at=detail?smooth(4,4.8,f):0;
      const scale=mix(61,202,at),sx=540-mix((t.top+32.18)/2,29.91,at)*scale;
      const h=155+at*184,sy=882-mix(.99,2.44,at)*h;
      const X=a=>sx+a*scale,Y=y=>sy-y*h;
      if(detail)head(5,'河畔石阶   /   补上落差','模型里差了 77 厘米','试着补 5 级');
      else head(4,'河畔石阶   /   剖面','走完 26 级主阶','却迈不上汀步');
      c.save();c.beginPath();c.rect(66,501,917,812);c.clip();
      const block=(x,y,w,top,fill='#284952')=>{
        rect(X(x),Y(y),scale*w+1,880,fill);
        line(X(x),Y(y),X(x+w),Y(y),top,5);
        line(X(x),Y(y),X(x),Y(y)+620,'#567571',1.25);
      };
      block(t.top-12,t.base,12,white);
      for(let i=0;i<t.count;i++){
        if(f<i*.052)continue;
        const y=t.base-(i+1)*t.rise,a=t.top+i*t.tread;
        block(a,y,t.tread,white);line(X(a),Y(y+t.rise),X(a),Y(y),white,3);
      }
      if(f>1.33)block(platform,low,inlet.top-platform,white);
      const level=inletLevel;
      for(let i=0;i<6;i++){
        const x=X(stoneX(i)),y=Y(level-.055*Math.min(3,i));
        rect(x-.385*scale,y,.77*scale,315,'#486054');
        line(x-.385*scale,y,x+.385*scale,y,jade,6);
      }
      for(let i=0;i<inlet.count;i++){
        const j=smooth(4.7+i*.38,5.13+i*.38,f);
        if(!j)continue;
        const a=inlet.top+i*inlet.tread,y=level-1+(1+low-level-(i+1)*inlet.rise)*j;
        block(a,y,inlet.tread,gold,'#885a31');line(X(a),Y(y+inlet.rise),X(a),Y(y),gold,4);
      }
      for(let k=0;k<9;k++)for(let x=0;x<1000;x+=8){
        const y=Y(-3.35)+k*11;
        line(x,y+3*Math.sin(x/48+f*3+k),x+8,y+3*Math.sin((x+8)/48+f*3+k),'#69dec993',2);
      }
      const probe=t.top+clamp(f/1.8)*(inlet.top-t.top);
      if(f<4.14){
        const px=X(probe),py=Y(t.base-t.rise*Math.min(26,Math.ceil((probe-t.top)/t.tread)))-21;
        circle(px,py,14,f<1.79?jade:red);
        text('26 级',459,627,46,gold);
        line(368,655,452,655,gold,2);line(368,655,341,687,gold,2);
        text('汀步',879,980,38,jade);
        if(f>1.86){
          const x=X((inlet.top+t.toe)/2);
          line(x,Y(low),x,Y(level),red,4);
          circle(x,Y(low),6,red);circle(x,Y(level),6,red);
        }
      }else{
        const x=X(30.89);
        line(x,Y(low),x,Y(level),gold,3);
        for(const y of [low,level])line(x-13,Y(y),x+13,Y(y),gold,3);
        text('77 cm',x+14,Y((low+level)/2),34,gold,'left',mono);
        for(let i=0;i<5;i++)if(f>5.11+i*.38)text(i+1,X(inlet.top+(i+.5)*inlet.tread),Y(low-(i+1)*inlet.rise)-22,28,gold,'center',mono);
        if(f>6.6){
          const v=clamp((f-6.6)/1.28);
          circle(X(inlet.top+v*1.29),Y(low-v*inlet.rise*5)-53,10,jade);
        }
      }
      c.restore();
      if(detail)foot('77 ÷ 5 ＝ 15.4 厘米 / 级','这 5 级是通行推演，实景仍待核实');
      else foot('岸边平台和汀步之间还差一截','现场照片没拍清这段落差');
    }else{
      head(6,'鲤鱼桥   /   通行测试','还有个地方走不通','花坛挡了路');
      const f=smooth(1.11,2.34,u),a=oldBed.map((n,i)=>mix(n,newBed[i],f));
      const xy=(x,z)=>[481+(x-24)*61,930-(z-20)*45];
      const bed=([u,x,r,w],paint,ghost)=>{
        const [l,h]=xy(x-r,u+w);
        c.save();if(ghost)c.setLineDash([9,6]);else rect(l,h,r*122,w*90,'#25493b');
        stroke(l,h,r*122,w*90,paint,3);
        if(!ghost)for(let i=0;i<28;i++){
          const k=(i%4+.5)/4,d=(Math.floor(i/4)+.5)/7;
          circle(l+11+(r*122-22)*k,h+11+(w*90-22)*d,12+i%3*2,i%6?'#43755c':'#9da85d');
        }
        c.restore();
      };
      c.save();c.beginPath();c.rect(55,522,943,784);c.clip();
      for(let j=0;j<20;j++)line(70,520+j*42,888,520+j*42,'#315057',1.2);
      rect(879,518,127,800,'#175069');line(879,520,879,1310,'#6bd2c8',4);
      text('河',932,735,36,white);text('道',932,783,36,white);
      const path=offset=>{
        c.beginPath();
        for(let j=0;j<=240;j++){
          const z=11+j/13,x=lookoutPath(t.s+z)+offset;
          c.lineTo(...xy(x,z));
        }
      };
      path(0);c.strokeStyle='#468d8794';c.lineWidth=97;c.stroke();
      c.setLineDash([14,12]);path(0);c.lineWidth=3;c.strokeStyle=jade;c.stroke();c.setLineDash([]);
      bed(oldBed,'#ff9077',true);bed(a,f>.78?jade:red);
      const z=20.693,x=lookoutPath(t.s+z)+.78,[xx,yy]=xy(x,z);
      if(u<1.54){
        circle(xx,yy,24,red);line(xx-9,yy-9,xx+9,yy+9,ink,6);line(xx+9,yy-9,xx-9,yy+9,ink,6);
        line(xx-25,yy,198,yy,red,3);text('碰撞',132,yy,40,red);
      }else{
        const z=13+smooth(1.52,3.96,u)*14;
        circle(...xy(lookoutPath(t.s+z)+.78,z),16,jade);
        text('通行',218,859,44,jade);line(259,894,424,931,jade,3);
      }
      c.restore();
      if(u<1.65)foot('沿着步道边缘走，撞上了花坛','俯视图   /   红色标记是碰撞点');
      else foot('往河边挪，再把花坛收窄','沿步道每隔 2.5 厘米复测一次');
    }
  };
}


