import {smooth} from '../dayou/mesh.js';
import {study} from './ormes-study.js';

const white='#fff7e6',jade='#73f9d4',gold='#ffc762',ink='#071115',sans='"Microsoft YaHei"',mono='Consolas',brush='Town, KaiTi';

async function load(path){
  const img=new Image();
  img.src=path;await img.decode();
  return img;
}
async function font(name,path){
  const f=new FontFace(name,'url('+path+')');
  await f.load();document.fonts.add(f);
}
const stages=[
  [4,8,'红军路','城南的早班车'],[8,12,'城南','广场与上学路'],
  [12,17.9,'西山沟','酉州茶馆'],[18,22,'河街','烙粉铺开锅了'],
  [22,24,'碧津广场','天桥上望河'],[24,26,'碧津桥','1983 年 · 局部推演'],
  [26,30,'碧津桥','今日 · 桥廊'],[30,32,'河街','沿河人家'],
  [32,35,'雅浦泉','巷子里的水声'],[35,41,'鲤鱼桥','拾级到河边'],
  [41,44,'酉城河','雪后想象'],[44,48,'碧津广场','灯火映入河里'],
  [48,52,'酉州古城','南门灯起'],[52,59,'桃花源','大酉洞天']
];
export async function create(w,h,making){
  await font('Town','/town/town.ttf');
  const tall=w<h;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d',{alpha:false});
  const shape=(a,b)=>tall?b:a;
  const text=(s,x,y,size,color=white,align='center',family=sans,weight=400)=>{
    c.font=weight+' '+size+'px '+family;
    c.textBaseline='middle';c.textAlign=align;c.fillStyle=color;
    const len=c.measureText(String(s)).width;
    if(align==='left'&&x+len>w+1||align==='center'&&len>w+1)throw Error('Type overflow '+s);
    c.fillText(s,x,y);
  };
  const space=(s,x,y,size,color,letter=4,align='left',family=sans)=>{
    c.letterSpacing=letter+'px';
    text(s,x,y,size,color,align,family);c.letterSpacing='0px';
  };
  function rect(x,y,a,b,col){c.fillStyle=col;c.fillRect(x,y,a,b)}
  function circle(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
  function stroke(x,y,a,b,col,r){c.strokeStyle=col;c.lineWidth=r;c.strokeRect(x,y,a,b)}
  function line(x,y,a,b,col,r=2){c.strokeStyle=col;c.lineWidth=r;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
  function gradient(x,y,a,b,col,alpha){
    const g=c.createLinearGradient(x,y,a,b);
    g.addColorStop(0,col+alpha);g.addColorStop(1,col+'00');rect(0,0,w,h,g);
  }
  function shadow(v=14){c.shadowColor='#061416cb';c.shadowBlur=v;c.shadowOffsetY=v*.19}
  function seal(x,y,size,a='重',b='庆'){
    c.save();c.translate(x,y);c.rotate(-.045);
    rect(-size*.55,-size*.25,size*1.1,size*2.07,'#b53021');
    stroke(-size*.49,-size*.18,size*.98,size*1.94,'#ffdfae',1.6);
    text(a,0,size*.37,size*.9,white,'center',brush);
    text(b,0,size*1.22,size*.9,white,'center',brush);c.restore();
  }
  const graphics=making?await study(load):null;
  const api={c,text,space,rect,circle,stroke,line,sans,mono};
  function name(time,final,cover=false){
    const life=cover?1:smooth(0,.6,time);
    const y=cover?h*.656:final?shape(412,603):shape(433,965);
    const size=cover?shape(262,249):shape(212,224);
    const x=w*.5-shape(3,21);
    c.save();
    c.globalAlpha*=life;
    c.translate(0,27*(1-life));
    if(cover)gradient(0,h,0,h*.22,ink,'de');
    else {
      const g=c.createRadialGradient(x,y,12,x,y,tall?517:629);
      g.addColorStop(0,'#08162279');g.addColorStop(1,'#08162200');rect(0,0,w,h,g);
    }
    shadow(21);
    const glyphs='酉阳';
    for(let i=0;i<2;i++){
      c.save();c.globalAlpha*=cover?1:smooth(i*.15,i*.15+.44,time);
      text(glyphs[i],x+(i-.5)*(size*1.05+life*6),y+(i===0?8:-6),size,white,'center',brush);c.restore();
    }
    c.shadowBlur=0;
    seal(x+size*1.17,y-size*.38,size*.154);
    shadow();
    const yp=y+size*.75;
    const title=cover?'沿着河，走回酉阳老城':final?'穿过大酉洞，便是桃花源':'沿着酉城河，走一趟老城';
    space(title,x,yp,shape(39,44),white,shape(7,4),'center','KaiTi');
    if(!cover)space('WEBGL   /   艺术化复原',x,yp+shape(66,84),shape(21,28),'#ffe4b6',4,'center');
    c.restore();
  }
  function location(t){
    const found=stages.find(([a,b])=>t>=a&&t<b);
    if(!found)return;
    const [a,b,region,detail]=found,j=smooth(0,.32,t-a)*(1-smooth(b-.28,b,t));
    const x=shape(110,79),y=shape(h-144,h-503);
    c.save();c.globalAlpha=j;
    const g=c.createRadialGradient(x,y,6,x,y,shape(503,548));
    g.addColorStop(0,'#071418aa');g.addColorStop(1,'#07141800');rect(0,0,w,h,g);
    c.translate(0,(1-j)*21);
    line(x,y-43,x,y+67,'#ffcb75',5);shadow(11);
    space(region,x+26,y-16,shape(56,65),white,5,'left','KaiTi');
    space(detail,x+28,y+49,shape(31,39),'#ffdfa8',3);
    c.restore();
  }
  function hook(t,cover=false){
    c.save();
    gradient(0,0,0,h*.565,ink,'dc');
    const a=cover?'用 AI 还原酉阳':t<3?'用 AI 还原酉阳':'一张照片，怎么变成';
    const b=cover?'卡在这 5 级台阶':t<3?'卡在这 5 级台阶':'一条能走的路？';
    const j=cover?1:smooth(.12,.46,t%3);
    const top=cover?323:266;
    shadow(18);
    space('重庆   /   酉阳老城',73,top-96,34,white,5);
    text(a,68,top+20,85,white,'left',sans,700);
    c.globalAlpha=j;
    text(b,66,top+141+(1-j)*36,cover?108:101,gold,'left',sans,700);
    c.shadowBlur=0;line(74,top+231,74+159*j,top+231,gold,7);
    if(cover){
      gradient(0,h,0,h*.63,ink,'70');
      text('从照片到实机漫游',416,1513,52,white,'left',sans,700);
      line(196,1572,383,1510,gold,4);circle(196,1572,10,gold);
    }else{
      gradient(0,h*.89,0,h*.69,ink,'a0');
      text('鲤鱼桥河畔   /   模型推演',72,1450,35,white,'left');
    }
    c.restore();
  }
  function display(t,cover){
    if(cover){if(making)hook(1,true);else name(1,false,true);return}
    if(making){
      if(t<6)hook(t);
      else if(t<32)graphics(api,t);
      else if(t<36){
        c.save();gradient(0,0,0,608,ink,'ae');shadow(14);
        text(t<34?'现在，走下去。':'脚下就是酉城河。',74,310,72,white,'left',sans,700);
        space('第一人称   /   实机画面',81,413,32,jade,3);c.restore();
      }else if(t>=47.14){
        c.save();c.globalAlpha=smooth(47.14,47.87,t);
        gradient(0,0,0,823,ink,'bb');shadow(14);
        text('酉阳',503,416,183,white,'center',brush);seal(722,348,35);
        space('你认出了哪一段路？',520,578,43,white,4,'center');
        space('WebGL 实机   /   艺术化复原',520,1460,31,'#ffe4b6',2,'center');
        c.restore();
      }
    }else{
      if(t<4){c.save();c.globalAlpha=1-smooth(3.53,4,t);name(t+.14,false);c.restore()}
      else if(t<59)location(t);
      else name(t-59,true);
    }
    // The picture breathes to black on the resolving chord.
    const end=making?50:64;
    const v=smooth(end-.79,end,t);
    if(v)rect(0,0,w,h,'rgba(4,12,15,'+v+')');
  }
  return async ({plate,t,cover,preview})=>{
    if(plate){
      const im=await load('/frames/'+plate);
      c.drawImage(im,0,0,w,h);im.src='';
      const shade=c.createRadialGradient(w*.5,h*.49,Math.min(w,h)*.305,w*.5,h*.49,Math.hypot(w,h)*.546);
      shade.addColorStop(0,'#00040800');shade.addColorStop(1,'#0213224b');rect(0,0,w,h,shade);
    }else rect(0,0,w,h,ink);
    c.save();display(t,cover);c.restore();
    if(preview&&!cover){
      const sm=document.createElement('canvas');sm.width=w/2;sm.height=h/2;
      sm.getContext('2d').drawImage(canvas,0,0,sm.width,sm.height);
      return sm.toDataURL('image/jpeg',.95).split(',')[1];
    }
    return canvas.toDataURL('image/jpeg',cover?.97:.98).split(',')[1];
  };
}
