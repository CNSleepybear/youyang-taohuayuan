// Photo study of the west end of Bijin Bridge. Local u points up the valley
// (to the right from the crossing), d into the shopping street. The front
// elevation is constrained by the county photograph. Depths are estimates.
import {rng,mix,TAU} from '../dayou/mesh.js';
import {MAT,PAVE,rgb,tint,line} from './mesh.js';
import {bijin,plazaLamps,mopeds,bendCorner,carport,carportSide,wallD,galleryPosts} from './plan.js';
import {frontage} from './storefront.js';
import {tile} from './signs.js';
import {letterUV} from './lettering.js';
import {insert} from './kit.js';
import {shadeTree} from './props.js';
import {cols,rows,count,flagRest,height as flagH} from './pennants.js';
import {screen,screenSlope,flagBase,poles,floors,linkDepth,linkEdge,railEnds,frontRails,
  blocks as barriers,bollardDepths,porchColumns,northDoor,doorSill,innerPosts,notices,
  shopBoard,canopyEdge,salePanel,racks,rackTop} from './bijin-plan.js';

const bone=0xd3d1c6,ash=0xb2b0a2,black=0x2a3033,metal=0x858b8b,blue=0x245789;
const {at,label,panel,strip,shop,glass,surface}=frontage(bijin);
function drum(b,far){
  const {u,d,r,lip,top}=bendCorner;
  const arc=(t,radius=r)=>[u+radius*Math.sin(Math.PI*.5*t),d-radius*Math.cos(Math.PI*.5*t)];
  const n=far?8:24;
  for(let i=0;i<n;i++){
    const p=arc(i/n),q=arc((i+1)/n);
    surface(b,p,q,lip,top-lip,0xc5c8c8,MAT.fascia,2,i*r*Math.PI*.5/n);
    for(const y of [lip,top])strip(b,p,q,y,.156,.35,y<6?metal:ash);
    surface(b,p,q,4.078,lip-4.073,0x97968e,MAT.cladding);
    for(const y of [4.102,top+.011]){
      b.use(MAT.grain).quad(at(u,d,y),at(...p,y),at(...q,y),at(u,d,y),ash);
    }
    if(!far){
      strip(b,p,q,lip-.154,.073,.287,0x686963);
      strip(b,p,q,4.128,.088,.228,0x969890);
      strip(b,p,q,top+.103,.064,.281,0x696d6c);
      if(i%3===1)strip(b,arc(i/n,r-.112),arc((i+1)/n,r-.112),4.078,.035,.061,0xffe5ae,MAT.lit,1.14);
    }
  }
  for(let i=0;i<3;i++)shop(b,arc(i/3,r-.45),arc((i+1)/3,r-.45),'萝布仓储',i?5:3,far,{banner:false});
  for(const t of [0,.33,.69,1]){
    const [x,z]=arc(t,r-.33);
    b.use(MAT.tile).post(-z,bijin+x,.89,3.57,.256,ash,.256,10);
  }
  strip(b,[-38,16.52],[u+.11,16.52],12.22,15.45,.67,ash,MAT.tile);
  strip(b,[-38,15.99],[u,15.99],19.97,.37,1.38,bone);
  const span=u+38;
  for(let i=0;i<4;i++){
    const p=-38+i*span/4,q=p+span/4;
    shop(b,[p,15.8],[q,15.8],['黄金','数码','萝布仓储','萝布仓储'][i],i===1?3:1,far);
  }
  for(let k=0;k<3;k++){
    const y=5.12+k*4.79;
    glass(b,[-38,15.97],[u,15.97],y+.21,y+3.76,far,.78+k*.085);
    strip(b,[-38,15.78],[u,15.78],y+4.18,1.15,.487,bone,MAT.tile);
    label(b,['黄金','餐饮','影城'][k],[-31,15.51],[-23.23,15.51],y+3.696,1.015);
    label(b,['净水','家纺','优选'][k],[-23.2,15.51],[u-1.64,15.51],y+3.696,1.015);
  }
  for(const [name,y,h] of [['旺角网咖',5.59,5.81],['故事里',11.5,6.98]]){
    const left=u-2.16;
    strip(b,[left,15.426],[u-.12,15.426],y+h*.5,h,.59,0x3f3432);
    label(b,name,[left,15.112],[u-.12,15.112],y,h,.86);
  }
  label(b,'交通',[-25.6,15.499],[-12.21,15.499],2.846,.82,1.08);
  strip(b,[-25.6,15.624],[-12.21,15.624],3.26,.86,.217,0x76211c);
  for(const x of [-24.59,-13.21]){
    line(b,at(x,15.62,3.691),at(x,15.64,4.352),.017,0x654334);
    if(x> -18)line(b,at(x,15.62,3.691),at(x,16.964,4.249),.017,0x654334);
  }
  // Close the outside of the party wall and coping of the flat roof.
  surface(b,[-38,66],[-38,16.4],.77,19.15,ash);
  surface(b,[-7.75,25.05],[-7.75,31.55],4.11,top-4.11,bone);
  for(const y of [5.87,11.13,16.55]){
    glass(b,[-7.64,23.5],[-7.64,30.2],y,y+1.786,far);
    label(b,y<7?'门店':y<12?'餐饮':'影城',[-7.55,23.6],[-7.55,30.27],y+1.846,1.39);
  }
}
function screenWall(b,far){
  const end=38;
  const p=u=>[u,wallD(u)];
  panel(b,p(8.22),p(end),l=>{
    surface(b,l(0),l(1),5.06,15.07,bone,MAT.fascia,3);
    surface(b,l(0,-.61),l(1,-.61),5,15.07,ash);
    strip(b,l(0),l(1),20.09,.23,1.24,ash);
    strip(b,l(0),l(1),5.27,.42,1.15,0x7f776e);
    const {from,to,top,base,depth}=screen;
    const t=x=>(x-8.22)/(end-8.22),mount=(u,off)=>l(t(u),off);
    const mid=(top+base)/2,h=top-base;
    strip(b,mount(from,.299),mount(to,.299),mid,h+.033,.545,0x454648);
    strip(b,mount(from,depth-.045),mount(to,depth-.045),mid,h-.045,.054,0x191f23,MAT.cladding);
    for(const y of [base,top])strip(b,mount(from-.105,depth),mount(to+.105,depth),y,.203,.142,0xb7c0c1);
    for(const x of [from,to]){
      const pt=mount(x,depth);
      b.use(MAT.metal).beam(at(...pt,base-.081),at(...pt,top+.081),.159,.189,0xb3bcbf);
    }
    if(!far)for(let i=0;i<=11;i++){
      const x=mix(from+.071,to-.071,i/11);
      line(b,at(...mount(x,0),base-.613),at(...mount(x,.538),base+.06),.017,metal);
      line(b,at(...mount(x,.02),top+.47),at(...mount(x,.538),top-.1),.014,metal);
      for(const y of [base-.603,top+.472]){
        const pt=mount(x,.056);
        b.use(MAT.metal).beam(at(...pt,y-.081),at(...pt,y+.081),.127,.068,0x565c59);
      }
    }
    // In the 2026 frontage the closed bay is narrower than the appliance
    // store. The following units beyond the frame are illustrative.
    const bays=[8.22,12.19,17.68,23.77,30.83,38];
    for(let j=0;j<bays.length-1;j++){
      const a=p(bays[j]),c=p(bays[j+1]);
      shop(b,a,c,['门店','京东家电','优选','黄金','净水'][j],j===1?3:j%2?5:4,far,{shutter:j===0,banner:j!==0});
      if(j===0)strip(b,l(0,.044),l(t(bays[1]),.044),4.502,.979,.291,0x887c66,MAT.cladding);
    }
    if(!far&&b.kit?.has('washer')){
      for(const i of [0,1,2]){
        insert(b,'washer',at(...mount(12.94+.69*i,-.456),1.009),-1,1,false,1,-Math.atan(screenSlope));
      }
    }
    const endSign=t(21.21);
    strip(b,l(0,.19),l(endSign,.19),5.815,1.113,.47,0x8c2d29);
    label(b,'边幅',l(0,.44),l(endSign*.566,.44),5.334,.976,.52);
    label(b,'家纺',l(endSign*.566,.44),l(endSign,.44),5.334,.976,.52);
    for(const k of [0,1,2]){
      glass(b,l(.619,.09),l(.996,.09),5.44+k*4.83,8.49+k*4.83,far);
      label(b,['餐饮','影城','数码'][k],l(.626,.16),l(.98,.16),8.552+k*4.83,1.41);
    }
    if(b.kit?.has('tailor'))insert(b,'tailor',at(...mount(14.57,.12),7.216),-1,.816,false,.92,-Math.atan(screenSlope),null,.83);
    else label(b,'家纺',mount(10.54,.18),mount(18.69,.18),6.61,1.23);
  });
  surface(b,p(end),[end,66],.78,19.36,ash);
  surface(b,[8.22,31.59],p(8.22),4.78,15.36,bone,MAT.fascia,1);
  strip(b,[8.24,25.53],p(8.22),5.12,.37,.88,bone);
  label(b,'影城',[8.08,23.6],[8.08,18.28],13.5,3.06);
  // Side entrance before the galleries.
  shop(b,[8.21,24.24],[8.21,18.18],'数码',3,far);
  b.use(MAT.tile).post(-18.22,bijin+8.218,.78,4.439,.341,ash,.341,12);
}
function railing(b,p,q,y,far,open=false){
  strip(b,p,q,y+(open?.061:.151),open?.177:.342,.16,ash,MAT.fascia);
  strip(b,p,q,y+1.073,.08,.081,0xadada6);
  strip(b,p,q,y+.582,.056,.052,metal);
  if(far)return;
  panel(b,p,q,(l,w)=>{
    for(let n=Math.round(w/(open?.22:.429)),i=0;i<n;i++){
      const x=l(i/n);
      line(b,at(...x,y+(open?.14:.294)),at(...x,y+1.057),.026,metal,4);
    }
  });
}
// Individual railing panels turn the bend. Photographing them frontally
// can make these look like one continuous advertising board.
function hanging(b,key,p,q,y,h,k=.67){
  strip(b,p,q,y+h*.5,h+.038,.058,0x7f796f);
  panel(b,p,q,l=>{
    label(b,key,l(.009,.033),l(.991,.033),y,h,k);
    for(const t of [.08,.92])line(b,at(...l(t,-.046),y-.067),at(...l(t,-.046),y+h+.034),.014,0x635e52,4);
  });
}
function tileLetter(b,p,q,y,t,n){
  panel(b,p,q,(l,w)=>{
    const h=w*.95,z=y-h*.5;
    strip(b,l(.034,.044),l(.966,.044),y,h,.052,0xa29882,MAT.metal);
    const face=(s,d)=>at(...l(s,.081),d);
    b.use(MAT.sign,.513).decal(face(.063,z+.013),face(.937,z+.013),face(.937,z+h-.013),face(.063,z+h-.013),0xe3e2dc,letterUV(t,n));
    for(const i of [.186,.813])line(b,at(...l(i,.016),z-.031),at(...l(i,.016),y+.437),.009,0x625644,4);
  });
}
function mallLink(b,far,level,y,d){
  // Leave an open slot between the curved gallery and the diagonal
  // overhang. Both slabs meet the side galleries over the shop fronts.
  const rear=d==null,w=rear?9.004:14.178;
  const e=rear?canopyEdge:x=>linkEdge(x,d);
  const endAt=rear?()=>50.45:x=>e(x)+(level?3.637:2.908+.26*Math.max(-4,Math.min(1.55,x)));
  const n=far?8:24;
  const top=level===2;
  for(let j=0;j<n;j++){
    const u=(j/n-.5)*w,v=((j+1)/n-.5)*w;
    const p=[u,e(u)],q=[v,e(v)],back=[v,endAt(v)],end=[u,endAt(u)];
    surface(b,p,q,y-.879,.879,0x988f7e,MAT.fascia);
    surface(b,back,end,y-.879,.879,ash);
    for(const z of [y-.879,y]){
      const vertices=[at(...p,z),at(...q,z),at(...back,z),at(...end,z)];
      if(z<y)vertices.reverse();
      b.use(MAT.cladding).quad(...vertices,rear&&z<y?0xfff2e5:ash);
    }
    strip(b,p,q,y-.858,.094,.103,rear?0x346a5b:0x65615b,MAT.grain);
    railing(b,p,q,y,far,true);
    railing(b,back,end,y,far,true);
    if(far)continue;
    if(!(j%3))for(let m=1;m<=(rear?6:3);m++){
      const z=mix(e(u),endAt(u),m/(rear?7:4)),x=bijin+u;
      b.use(MAT.metal).post(-z,x,y-.904,.027,rear?.067:.094,black);
      b.use(MAT.lit,rear?1.47:2.04).disk(-z,y-.907,x,rear?.046:.077,0xffebc8,-1,8,1);
    }
    if(top&&j>=4&&j<20){
      tileLetter(b,p,q,y+.647,'小吃美食休闲娱乐服装鞋包日用百货',j-4);
    }
  }
  if(far)return;
  if(level===0&&!rear){
    const [a,f,h,k]=tile('交通'),n=19;
    // The two front ties wrap the round posts. The lower hem falls
    // slightly further, so no letter is projected through a column.
    const pt=(t,u)=>{
      const [x,y,r]=galleryPosts[0],[X,Y,R]=galleryPosts[1],fold=Math.sin(t*Math.PI);
      return at(mix(x,X,t),mix(y-r,Y-R,t)-.059+fold*(.15+.04*Math.sin(t*8+u)),
        y0+.635*u-.103*fold*(1.27-.23*u));
    };
    const y0=y+.231;
    for(let i=0;i<n;i++){
      const start=i/n,stop=(i+1)/n;
      b.use(MAT.sign,.416).quad(pt(start,0),pt(stop,0),pt(stop,1),pt(start,1),0xeab9ad,h/n,k,a+h*start,f);
      for(let m=0;m<2;m++)line(b,pt(start,m),pt(stop,m),.012,0x75251c,5);
    }
    for(const end of [0,1])for(let m=0;m<2;m++)line(b,pt(end,m),at(galleryPosts[end][0],galleryPosts[end][1],y0+.635*m),.014,0xf8e0c3,6);
  }
  if(level===1){
    // Individual blue acrylic characters with exposed backing rails.
    const [a,f,w,h]=tile('数码');
    const chars=[.145,.327,.498,.676,.856];
    for(let j=0;j<5;j++){
      const x=(j-2)*1.036+.743;
      const p=[x-.482,e(x-.482)-.163],q=[x+.482,e(x+.482)-.163];
      panel(b,p,q,l=>{
        strip(b,l(.049,0),l(.951,0),y+.641,.936,.11,0x1a4482);
        for(const h of [y+.287,y+.938]){
          line(b,at(...l(.201,0),h),at(...l(.201,-.228),h),.026,metal,6);
          line(b,at(...l(.86,0),h),at(...l(.86,-.228),h),.026,metal,6);
        }
        const z=y+.228;
        b.use(MAT.sign,.524).decal(at(...l(.059,.06),z),at(...l(.941,.06),z),
          at(...l(.941,.06),z+.833),at(...l(.059,.06),z+.833),0x78a9e7,[a+(chars[j]-.08)*w,f+.157*h,.16*w,h*.69]);
      });
    }
    hanging(b,'净水',[-4.209,e(-4.209)-.133],[-3.139,e(-3.139)-.133],y+.406,.338);
  }
  if(rear)hanging(b,'内街',[-3.979,e(-3.979)-.126],[3.979,e(3.979)-.126],y+.052,.853,.779);
}
// Rounded feet and a narrow web cast their own shadows on the road.
// Keep the painted blue and white stripes continuous round the shoulders.
function divider(b,u,from,to){
  const shape=[[-.294,.782],[-.287,.91],[-.188,1.061],[-.117,1.424],[-.102,1.478],[.102,1.478],
               [.117,1.424],[.188,1.061],[.287,.91],[.294,.782]];
  const point=(q,d)=>at(u+q[0],d,q[1]);
  const n=7,blue=0x234563;
  for(let j=0;j<n;j++){
    const c=j%2?blue:0xa8a9a6;
    const p=mix(from,to,j/n),q=mix(from,to,(j+1)/n);
    for(let k=1;k<shape.length;k++){
      const a=shape[k-1],d=shape[k];
      b.use(MAT.grain).quad(point(a,p),point(d,p),point(d,q),point(a,q),c);
    }
  }
  for(const z of [from,to]){
    for(let i=1;i<shape.length/2;i++){
      b.use(MAT.grain).quad(point(shape[i-1],z),point(shape[i],z),point(shape.at(-1-i),z),point(shape.at(-i),z),0x85898c);
    }
  }
}
// The red header ends at a recessed, stepped entrance. The photograph
// shows only the front of the shop. The short vestibule is interpretive.
function northEntry(b,far){
  const {left:l,right:r,first,run,rise,count,back}=northDoor;
  const w=r-l,mid=(l+r)/2,sill=doorSill,landing=first+run*count;
  const band=(u,y,h,t,c,mat=MAT.grain)=>strip(b,[-u,l],[-u,r],y,h,t,c,mat);
  band(9.743,3.535,.527,.39,0x651718,MAT.cladding);
  label(b,'北门入口',[-9.526,l],[-9.526,r],3.292,.48,1.09);
  band(9.75,4.109,.654,.368,0x81332f,MAT.cladding);
  label(b,'餐饮',[-9.543,l],[-9.543,mid],3.818,.618,.84);
  label(b,'童装',[-9.543,mid],[-9.543,r],3.818,.618,.94);
  shop(b,[-9.74,r],[-9.74,50.45],'童装',5,far,{banner:false});
  strip(b,[-9.62,r],[-9.62,50.45],3.918,1.026,.274,0x855a3d,MAT.timber);
  for(let i=0;i<count;i++){
    const u=first+run*(i+.5),top=.9+(i+1)*rise;
    band(u,top-.068,.093,run,0x847466);
    band(u,top-.012,.024,run+.016,0x97322a);
    if(!far)band(u-run*.5+.028,top+.002,.005,.018,0xc6a47d,MAT.brushed);
  }
  band((back+landing)/2,sill-.064,.128,back-landing,0xbcac90,MAT.polished);
  band(10.8,3.356,.201,2.445,0xe5d6bb,MAT.cladding);
  // Use the same stock atlas at the *back* of the recess only.
  b.use(MAT.plaza,.472).grid(1,1,(x,y)=>b.v(at(-back,l+x*w,sill+y*(3.29-sill)),.039+.39*x,.69+.291*y,0xffedcf));
  for(const d of [l,r]){
    b.use(MAT.tile).box(-d,2.06,bijin-10.808,.194,2.369,2.586,0x9d9080);
    b.use(MAT.brushed).box(-d,2.051,bijin-9.586,.257,2.34,.214,0x5a4c3d);
  }
  if(far)return;
  for(const side of [-1,1]){
    const d=mid+side*(w*.5-.462),z=bijin-9.77;
    b.use(MAT.brushed).box(-d,sill+.993,z,.061,2,.077,0x7f745e);
    b.windows.use(MAT.glass,.241).page(-d-side*.181,sill+.063,z,.347,1.908,0x8c9b96,-1);
    for(const y of [sill+.069,2.224,3.173]){
      b.box(-d-side*.18,y,z,.366,.049,.037,y===2.224?0x87321c:metal);
    }
    const aisle=mid+side*(w*.5-.388);
    for(const u of [10.1,11.481]){
      b.use(MAT.lit,1.67).box(-mid-side*.728,3.247,bijin-u,.683,.02,.091,0xffedbe);
      b.use(MAT.brushed).post(-aisle,bijin-u,sill,1.51,.027,metal);
    }
    line(b,at(-10.05,aisle,sill+1.513),at(-11.532,aisle,sill+1.513),.021,metal,6);
    if(b.kit?.has('clothes'))for(let i=0;i<5;i++){
      insert(b,'clothes',at(-10.298-i*.22,aisle,sill),-1,.915,false,.83,Math.PI*.5+.043*Math.sin(3.2*i),[3,2,0,7,5][i]);
    }
  }
  for(let i=0;i<Math.floor((50.45-r)/.199);i++){
    b.use(MAT.timber).box(-r-.127-i*.199,3.913,bijin-9.476,.065,1.007,.054,0x8e6544);
  }
  // Mat and the threshold finish flush with the top riser.
  b.use(MAT.cloth).flat(-mid,sill+.004,bijin-10.041,2.517,.773,0x78352b);
}
// Pale display on the left of the shop. The reference resolves yellow
// diamonds but the lettering on them is too small to identify.
function saleWindow(b,far,from,to){
  strip(b,[-7.81,from],[-7.81,to],3.916,1.145,.21,0xbdb6a6,MAT.cladding);
  if(far)return;
  for(const h of [3.363,3.55,4.326])strip(b,[-7.677,from],[-7.677,to],h,.042,.053,0x746354,MAT.brushed);
  surface(b.windows,[-7.767,from+.088],[-7.767,to-.08],1.08,2.206,0x9cafac,MAT.glass,.102);
  const width=(to-from)/8;
  for(let j=0;j<8;j++){
    const d=from+(j+.5)*width,h=2.392+.057*Math.cos(j*2.891);
    const p=(x,y,k=0)=>at(-7.936+k,d+x,h+y);
    line(b,p(0,.427),p(0,3.662-h),.007,0xc5ae8b,4);
    b.use(MAT.cladding).quad(p(-.39,0),p(0,-.493),p(.39,0),p(0,.493),0xffdb56);
    for(const x of [-1,1])for(const y of [-1,1]){
      line(b,p(x*.372,0,.004),p(0,y*.47,.004),.009,0xb03923,4);
    }
    const face=(x,y)=>p(x*.199,y*.22,.009);
    b.use(MAT.sign,.82).decal(face(-1,-1),face(1,-1),face(1,1),face(-1,1),0xffffff,letterUV('换季清仓',j%4));
  }
}
function galleries(b,far){
  const levels=floors;
  for(const [u,d,r] of galleryPosts){
    const x=-d,s=bijin+u;
    b.use(MAT.fascia).post(x,s,.744,levels[2]-.731,r,0x958c7c,r,16);
    b.use(MAT.grain).post(x,s,.754,.234,r*1.085,0x615951,r*1.085,16);
    for(const y of [1.285,2.458,3.64,6.538,7.693,8.789,10.97,12.062,13.27]){
      b.use(MAT.metal).post(x,s,y,.019,r+.006,0x565449,r+.006,16);
    }
    for(const y of levels){
      b.use(MAT.fascia).box(x-.176,y-.404,s,1.114,.819,.729,ash);
    }
    if(u<0){
      b.use(MAT.metal).box(x+r+.021,9.554,s,.052,2.008,.688,blue);
      label(b,'旺角网咖',[u-.311,d-r-.06],[u+.311,d-r-.06],8.578,1.94,.563);
    }
  }
  for(const side of [-1,1]){
    const u=side*carportSide;
    for(const z of porchColumns[+(side>0)]){
      if(galleryPosts.some(([a,d])=>a===u&&d===z))continue;
      b.use(MAT.fascia).post(-z,bijin+u,.875,levels[2]-.843,.389,0xa89d8a,.389,far?6:14);
      if(!far){
        for(const y of [1.03,1.78,2.84,3.83,4.86,9.17,13.26]){
          b.use(MAT.metal).post(-z,bijin+u,y,.029,.396,0x555550,.397,14);
        }
      }
    }
    
    for(let j=0;j<carport.length-1;j++){
      const z=carport[j],e=carport[j+1];
      const pos=t=>[side*(j===0?7.82:9.74),mix(z,e,side<0?t:1-t)];
      const title=[['萝布仓储','萝布仓储','北门入口','餐饮'],['数码','家纺','黄金','优选']][side<0?0:1][j];
      if(title==='北门入口')northEntry(b,far);
      else shop(b,pos(0),pos(1),title,j%2?5:1,far,{banner:false,displayOnly:title==='萝布仓储'});
      const outside=t=>[side*(j===0?7.624:9.54),pos(t)[1]];
      if(side<0&&j===0)saleWindow(b,far,z,e);
      else if(title!=='北门入口'){
        strip(b,pos(0),pos(1),3.935,1.162,.289,black);
        label(b,title,outside(0),outside(1),3.385,1.085,title==='萝布仓储'?1.26:.869);
      }
      if(!far&&title==='萝布仓储'&&j===1){
        const glaze=(a,c)=>surface(b.windows,[-9.704,a],[-9.704,c],1.073,2.25,0x92aaad,MAT.glass,.105);
        const {from,to}=salePanel;
        glaze(z+.25,from-.01);glaze(to+.013,e-.123);
        strip(b,[-9.717,from-.036],[-9.717,to+.049],2.182,2.349,.068,0x7a4331);
        label(b,'换季',[-9.663,from],[-9.663,to],1.061,2.265,.97);
      }
      for(let i=0;i<3;i++){
        const y=levels[i],wall=10.61*side;
        strip(b,[wall,z],[wall,e],y+2.24,4.64,.49,0x898077,MAT.tile);
        if(i<2)glass(b,[side*10.24,z],[side*10.24,e],y+.24,y+3.61,far);
        b.use(MAT.tile).box(-(z+e)/2,y-.41,bijin+side*7.742,e-z+.018,.838,6.48,ash);
        if(!far)for(let m=0;m<5;m++){
          const a=mix(z,e,(m+.5)/5);
          for(const x of [6,8.63]){
            b.use(MAT.metal).post(-a,bijin+side*x,y-.849,.023,.074,0x625b54);
            b.use(MAT.lit,1.86).disk(-a,y-.852,bijin+side*x,.053,0xffeccb,1,8,1);
          }
        }
        railing(b,[4.55*side,z],[4.55*side,e],y,far);
        const sequence=side<0?[['美食广场二楼','音乐餐吧②楼','折扣服饰','餐饮美食'],['童装童鞋','儿童乐园','美容美发','生活超市'],['休闲茶楼','时尚女装','眼镜配镜','品牌家纺']]:
          [['黄金首饰','餐饮美食','时尚女装','休闲茶楼'],['品牌家纺','眼镜配镜','休闲茶楼','儿童乐园'],['美容美发','足浴养生','餐饮美食','生活超市']];
        const t=sequence[i][j];
        if(!far){
          const u=side*4.412,mid=(z+e)/2;
          for(let k=0;k<t.length;k++){
            const p=mid-side*(k-t.length*.5)*.619;
            tileLetter(b,[u,p],[u,p-.619*side],y+.649,t,k);
          }
        }
      }
    }
    // Rounded returns at the near end of the three elevated passages.
    if(side===-1)continue;
    for(const y of levels){
      let prev=[side*8.26,20.11];
      for(let k=1;k<=9;k++){
        const t=k*Math.PI/18;
        const p=[side*(8.26-3.71*Math.sin(t)),23.9-3.79*Math.cos(t)];
        strip(b,prev,p,y-.41,.84,.212,ash,MAT.fascia);
        for(const y0 of [y-.824,y])b.use(MAT.grain).quad(at(...prev,y0),at(...p,y0),at(side*10.68,23.94,y0),at(side*10.68,23.94,y0),bone);
        railing(b,prev,p,y,far);
        prev=p;
      }
    }
  }
  for(const [i,y] of levels.entries())mallLink(b,far,i,y,linkDepth);
  mallLink(b,far,0,levels[0]);
  for(const side of [-1,1])shop(b,[side<0?-10:0,61.55],[side<0?0:10,61.55],side<0?'内街':'黄金',1,far);
  b.use(MAT.fascia).box(-65,9.946,bijin,6.27,12.08,23,0x908c83);
  // Repeated small windows set well behind the cladding.
  for(const y of [5.55,9.72,13.1])glass(b,[-10,61.68],[10,61.68],y,y+2.41,far);
}
function towers(b,far,r){
  // The apartment wings rise *behind* the lower retail podium. Face the
  // street with narrow stair slots between pairs of projecting balconies.
  for(const side of [-1,1]){
    for(const [idx,[start,d,w,n]] of [[9.81,27.21,27.4,13],[8.1,44.8,24.9,16]].entries()){
      const center=side*(start+w*.5),base=idx?15.8:19.91,h=n*3.06;
      b.use(MAT.tile).box(-d-6.62,base+h*.5,bijin+center,12.92,h,w,0xaba99c);
      b.use(MAT.balcony).page(-d-6.62,base,bijin+side*(start-.016),12.94,h,0xc7c6bd,side,1,n/4);
      const nBay=idx?7:8,pane=w/nBay;
      for(let i=0;i<nBay;i++){
        const u=center+((i+.5)-nBay/2)*pane;
        const loggia=i%3===0,tall=i===2||i===5;
        const face=d-(tall?.39:loggia?1.24:.77);
        const style=loggia?MAT.balcony:MAT.windows;
        b.use(MAT.tile).box(-mix(face,d,.5),base+h*.5,bijin+u,d-face+.19,h,pane-.08,loggia?0xb1a795:0xdedcd2);
        for(let j=0;j<Math.min(far?1:5,Math.ceil(n/4));j++){
          const floors=far?n:Math.min(n-j*4,4),id=Math.floor(r(0,4));
          b.use(style).panel(-face+.102,base+j*12.24,bijin+u,pane-.19,floors*3.06,0xcfcdc3,-1,.242,floors*.25,id*.25,.0);
        }
        if(!far)for(let j=0;j<Math.min(9,n);j++){
          const z=base+3.06*j;
          b.use(MAT.grain).box(-face+.13,z+.08,bijin+u,.34,.168,pane,0x989790);
          if(loggia){
            b.use(MAT.metal).box(-face+.26,z+1.14,bijin+u,.059,.054,pane,0x393c3d);
            for(let v=-2;v<=2;v++)b.box(-face+.25,z+.644,bijin+u+v*.574,.035,1.043,.041,0x413f3b);
          }
          if(r()<.28){
            const m=bijin+u-pane*.39;
            b.use(MAT.cladding).box(-face+.324,z+.693,m,.335,.581,.781,0xbebfb9);
            b.use(MAT.metal).disk(-face+.498,z+.702,m+.07,.239,0x555957,1,8);
          }
        }
      }
      b.use(MAT.cladding).box(-d-6.62,base+h+.29,bijin+center,16.1,.61,w+.51,ash);
    }
    // Back edge and the less visible return at the base of each wing.
    b.use(MAT.fascia).box(-46,9.49,bijin+side*24.9,41.68,18.05,25.64,ash);
    b.use(MAT.tile).box(-24.6,10.28,bijin+side*24.87,4.09,19.15,26.01,ash);
  }
  for(let i=0;i<23;i++){
    const x=-24+2.2*i;
    shadeTree(b,r,-82-r(0,8),bijin+x,r(5,12),far,false,22.6+.74*Math.sin(x*.2));
  }
  for(let j=0;j<8;j++){
    const col=tint(0x354e34,r(.71,1.14));
    b.use(MAT.wall).panel(-79+j,1,bijin,75,19.6+Math.sin(j*3)*.7,col,-1,4,3);
  }
  b.use(MAT.grain).box(-88,12,bijin,19,22.1,63,0x424d33);
}
// Freestanding fixtures, photographed just across the inner zebra crossing.
// Shutters and the till beyond them are still shallow reconstructions.
function shopGoods(b,wet){
  for(const [u,d,first,half] of racks){
    const scale=(rackTop-.9)/1.538;
    b.use(MAT.metal);
    for(const k of [-1,1]){
      const z=d+k*half;
      line(b,at(u,z,1.018),at(u,z,rackTop+.007),.021,metal,7);
      line(b,at(u-.299,z,1.027),at(u+.299,z,1.027),.021,metal,7);
      for(const i of [-1,1]){
        const wheel=at(u+i*.266,z,.957);
        b.post(wheel[0],wheel[2],.949,.07,.019,metal);
        b.pole([wheel[0]-.023,wheel[1],wheel[2]],[wheel[0]+.023,wheel[1],wheel[2]],.057,.057,black,7);
        b.disk(...wheel,.059,black,1,9);
      }
    }
    line(b,at(u,d-half-.042,rackTop),at(u,d+half+.042,rackTop),.016,0xd6d1bc,7);
    line(b,at(u,d-half,1.069),at(u,d+half,1.069),.018,metal,6);
    if(b.kit?.has('clothes')){
      for(let i=0;i<7;i++){
        const z=d+(i-3)*.123;
        insert(b,'clothes',at(u,z,.9),-1,.88+.086*Math.cos(i*3.87),false,.94+.1*Math.sin(i*1.273),.047*Math.sin(4*i),[first,first,3,8,5,4,2][i],scale,.887);
      }
    }
    line(b,at(u,d+.114,rackTop),at(u+.414,d+.114,rackTop),.014,metal,6);
    if(b.kit?.has('clothes'))insert(b,'clothes',at(u+.368,d+.114,.9),-1,.94,false,1,Math.PI*.5,first,scale);
  }
  for(const d of [32.64,salePanel.to+.313]){
    strip(b,[-9.516,d-.27],[-9.516,d+.27],2.134,2.481,.148,0xaa1913);
    strip(b,[-9.437,d-.221],[-9.437,d+.221],2.37,2.482,.022,0xde2716,MAT.shine,.32);
    for(let i=0;i<4;i++){
      const h=1.321+i*.527;
      b.use(MAT.lit,1.24).disk(-d,h,bijin-9.411,.141,0xffd594,1,9,2);
    }
  }
  const {d,u}=shopBoard;
  const p=(u,z,y)=>at(u,z,y);
  b.use(MAT.metal).box(-d,1.424,bijin+u-.028,.639,1.017,.04,ash);
  label(b,'禁停',[u,d-.31],[u,d+.31],.953,.936,.87);
  for(const s of [-1,1]){
    const x=d+s*.327;
    b.use(MAT.metal);
    line(b,p(u+.01,x,.9),p(u+.01,x,1.98),.019,bone);
    line(b,p(u+.01,x,1.87),p(u-.47,x,.9),.016,metal);
  }
  for(let i=0;i<9;i++){
    wet.use(PAVE.mark).flat(-42.813,.783,bijin+(i-4)*.817,3.568,.413,0xbfbeb1);
  }
}
function streetFurniture(b,wet,far){
  for(const side of [-1,1]){
    const z=bijin+side*3.87;
    b.use(MAT.grain).box(-35.04,.842,z,57.45,.18,.131,bone);
    for(const [lo,hi] of frontRails){
      const n=Math.ceil((hi-lo)/2),gap=(hi-lo)/n;
      for(const y of [1.1,1.905])strip(b,[side*lo,6.63],[side*hi,6.63],y,.065,.078,bone);
      for(let i=0;i<=n;i++){
        const x=bijin+side*(lo+i*gap);
        b.use(MAT.metal).box(-6.63,1.422,x,.082,1.058,.082,blue);
        b.box(-6.63,1.965,x,.112,.041,.112,blue);
        if(!far&&i<n)for(let j=1;j<12;j++)b.box(-6.63,1.51,x+side*j*gap/12,.032,.824,.031,bone);
      }
    }
    for(const d of bollardDepths){
      const x=bijin+side*4.099;
      b.use(MAT.grain).post(-d,x,.9,.541,.137,0x8e8e84,.118,9);
      b.disk(-d,1.442,x,.118,ash,-1,9,1);
      if(!far)for(const y of [1.16,1.29])b.use(MAT.metal).post(-d,x,y,.066,.137,0xe1a127);
    }
    if(!far){
      if(side===-1)for(let i=0;i<9;i++)wet.use(PAVE.mark).flat(-22.55,.783,bijin+(i-4)*.82,2.41,.413,0xc6c4b6);
      for(let i=0;i<9;i++){
        const point=u=>at(u,25.83+i*1.21+side*u,.782);
        const left=Math.max(-3.77,(25.81-25.83-i*1.21)/1),right=Math.min(3.77,36.2-25.83-i*1.21);
        if(left+.01>=right)continue;
        const p=point(left*side),q=point(right*side);
        wet.use(PAVE.mark).quad(p,q,[q[0]-.114,q[1],q[2]],[p[0]-.114,p[1],p[2]],0xce992e);
      }
    }
  }
  const u=.46;
  for(const [x,d] of barriers)divider(b,u,x,d);
  for(const [x,d] of railEnds){
    if(x===35.03){
      strip(b,[u,x],[u,d],.867,.178,.382,0xd4ccba,MAT.grain);
      strip(b,[u,x],[u,d],.964,.031,.392,0xede8dc,MAT.cladding);
    }
    for(const y of [1.08,1.36,1.51])strip(b,[u,x],[u,d],y,.061,.064,bone);
    for(let i=0,n=Math.ceil((d-x)/2);i<=n;i++){
      b.use(MAT.metal).box(-mix(x,d,i/n),1.185,bijin+u,.073,.857,.069,blue);
    }
  }
  if(!far){
    for(let i=1;i<6;i++){
      const d=30.27-i*1.23;
      for(const side of [1,-1]){
        const x=side>0?-2.48:2.48;
        const u=side>0?2.48:-2.48;
        wet.use(PAVE.mark).quad(at(x,d+2.48,.785),at(u,d-2.48,.785),at(u,d-2.41,.785),at(x,d+2.55,.785),0xb18342);
      }
    }
  }
  // Three flagpoles stand on a low chamfered plinth, before the curved return.
  for(let j=0;j<3;j++){
    b.use(MAT.grain).box(-flagBase.d,1+j*.134,bijin+flagBase.u,flagBase.l-j*.17,.178,flagBase.w-j*.113,0x714138);
    const [x,d,h]=poles[j],z=bijin+x;
    b.use(MAT.metal).post(-d,z,1.28,h-1.27,.063,bone,.033,10);
    b.post(-d,z,h,.094,.069,0xc29b53);
    // A fold must remain attached to the same line after applying the
    // district's chord. Wind is solved directly in world coordinates.
    const origin=h-.174;
    b.use(MAT.metal).post(-d,z+.056,1.462,origin-1.363,.006,0xaba18b);
    for(const y of [origin,origin-flagH]){
      b.post(-d,z,y-.029,.058,.054,0xbfa076,.054,10);
      line(b,at(x,d,y),at(x+.094,d,y),.016,0xc6bda5,6);
    }
    b.grid(cols,rows,(s,t,i,k)=>{
      const [dx,dy,dz]=flagRest(s,t);
      b.use(MAT.pennant,j*count+k*(cols+1)+i);
      b.v(at(x+.073-dz,d-dx-dz*b.anchor.slope,origin+dy),s,t,[0xf5d74c,0xd20c12,0x40b7ec][j]);
    });
  }
  for(const [x,d,k] of plazaLamps)if(b.kit?.has('bijinlamp')&&!far)insert(b,'bijinlamp',at(x,d,.9),-1,k,false,1,0,null,k);
  if(far)return;
  for(const [i,[x,d,t]] of mopeds.entries()){
    if(!b.kit?.has('moped'))continue;
    insert(b,'moped',at(x,d,.916),-1,1,false,1,t,rgb([0xa63732,0x394654,0xffe6c4,0x5c777f,0x23201e,0xb2b6b9][i%6]));
  }
  for(const [u,d] of innerPosts){
    const s=bijin+u;
    b.use(MAT.grain).turn(-d,s,[[.894,.129],[1.329,.129],[1.36,.103],[1.362,.001]],0x998e7d,10);
    for(const y of [1.043,1.168]){
      b.use(MAT.metal).post(-d,s,y,.057,.132,0x393732,.132,10);
      b.use(MAT.metal).post(-d,s,y+.015,.043,.134,0xe5a127,.134,10);
    }
  }
  for(let i=0;i<6;i++){
    const d=41.88+i*1.38;
    for(const slope of [-1,1]){
      const a=d+.782*slope,c=d-.782*slope;
      wet.use(PAVE.mark).quad(at(4.037,a,.908),at(5.604,c,.908),at(5.604,c+.084,.908),at(4.037,a+.084,.908),0xba8b3a);
    }
  }
  for(const [x,d,theta] of notices){
    const si=Math.sin(theta),co=Math.cos(theta);
    const p=(a,z=0)=>[x+a*co+z*si,d+a*si-z*co];
    strip(b,p(-.32),p(.32),1.487,.908,.035,metal);
    label(b,'禁停',p(-.31,.022),p(.31,.022),1.049,.88,1);
    for(const k of [-1,1]){
      const foot=z=>at(...p(k*.309,z),.9),hinge=at(...p(k*.309),1.937);
      b.use(MAT.metal);
      line(b,foot(0),hinge,.018,metal);
      line(b,foot(-.423),hinge,.018,bone);
      line(b,at(...p(k*.309),1.195),at(...p(k*.309,-.313),1.195),.009,metal);
    }
  }
  shopGoods(b,wet);
}
export function market({b,wet,far,mark},t){
  b.rigid(t.s,t.w);
  b.windows.anchor=b.anchor;
  wet.anchor=b.anchor;
  drum(b,far);
  mark?.('plaza','drum');
  screenWall(b,far);
  mark?.('plaza','screen');
  galleries(b,far);
  mark?.('plaza','passage');
  towers(b,far,rng(20169));
  mark?.('plaza','towers');
  streetFurniture(b,wet,far);
  mark?.('plaza','furniture');
  b.rigid();
  wet.anchor=b.windows.anchor=null;
}

