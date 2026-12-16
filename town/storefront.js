import {mix} from '../dayou/mesh.js';
import {MAT,line,tint} from './mesh.js';
import {edition,neighbourhood} from './shops.js';
import {tile,signMat} from './signs.js';

const metal=0x858b8b,black=0x2a3033;
// Faces are specified in photographic order, left to right from the street.
// d is positive into the hills, u is north of the reference intersection.
export function frontage(center,road=0,side=-1,lift=0){
  const at=(u,d,y)=>[road+side*d,y+lift,center-side*u];
  const label=(b,key,p,q,y,h,k=.79)=>{
    b.use(signMat(key),k).decal(at(...p,y),at(...q,y),at(...q,y+h),at(...p,y+h),0xffffff,tile(key));
  };
  function surface(b,p,q,y,h,color,mat=MAT.fascia,k=0,t=0){
    const w=Math.hypot(p[0]-q[0],p[1]-q[1]);
    b.use(mat,k).quad(at(...p,y),at(...q,y),at(...q,y+h),at(...p,y+h),color,w,h,t,y);
  }
  function strip(b,p,q,y,h,depth,color,mat=MAT.metal,k=0){
    b.use(mat,k).beam(at(...p,y),at(...q,y),depth,h,color);
  }
  function panel(b,p,q,fn){
    const d=q[1]-p[1],u=q[0]-p[0],w=Math.hypot(d,u);
    const pos=(t,off=0)=>[p[0]+t*u+d/w*off,p[1]+t*d-u/w*off];
    fn(pos,w);
  }
  // Separate frame, recessed shop window, framing returns and projected rear
  // display. Turning a corner exposes the right wall of the shop.
  function shop(b,p,q,title,cell,far,{shutter=false,light=.68,banner=true,displayOnly=false}={}){
    panel(b,p,q,(l,w)=>{
      const low=.944,top=4.1;
      const depth=far?.17:1.03;
      const pt=(x,t,y)=>at(...l(x,-t),y);
      if(shutter){
        surface(b,l(.014,-.011),l(.986,-.011),low,top-low,0x76736a,MAT.shutter);
      }else{
        cell=({京东家电:1,门店:1,数码:4,黄金:3,优选:0,童装:5,家纺:2,净水:1,萝布仓储:0,北门入口:5,内街:2})[title]??cell;
        const street=cell>=6,special=edition(title);
        cell=special??cell%6;
        const u=(cell%2)*.5+.008,v=(2-Math.floor(cell/2))/3+.015;
        const text=(x,y,t)=>{
          const f=t/depth,co=.5+(x-.5)*(1-f*.38),cy=.5+(y-.5)*(1-f*.18);
          return b.v(pt(x,t,mix(low,top,y)),u+.481*co,v+.302*cy,0xeee9dc);
        };
        b.use(neighbourhood(title)!=null?MAT.trade:special!=null?MAT.sundries:street?MAT.shop:MAT.plaza,light);
        b.grid(1,1,(x,y)=>text(x,y,depth));
        for(const k of [0,1]){
          b.grid(1,1,(x,t)=>text(x,k,t*depth));
          b.grid(1,1,(t,y)=>text(k,y,t*depth));
        }
      }
      if(banner){
        strip(b,l(0,.03),l(1,.03),4.59,1.13,.41,black);
        label(b,title,l(0,.242),l(1,.242),4.076,1.06,light+.19);
      }
      if(far)return;
      strip(b,l(0,.14),l(1,.14),.946,.118,.58,0x938978,MAT.grain);
      for(const y of [1.035,3.36,3.964])strip(b,l(0),l(1),y,.077,.076,metal);
      const n=Math.max(4,2*Math.round(w/2.53));
      for(let i=0;i<=n;i++){
        const u=i/n,d=i===0||i===n?.168:.042;
        line(b,pt(u,0,.952),pt(u,0,4.16),d*.7,metal,5);
        if(!i||shutter)continue;
        const c=u-.5/n;
        strip(b,l(c-.33/n,-.39),l(c+.33/n,-.39),3.874,.026,.082,0xffdfb6,MAT.lit,1.46);
      }
      if(shutter||displayOnly)return;
      for(const side of [-1,1]){
        const u=.5+.091/w*side;
        const grip=[[0,1.72],[-.081,1.72],[-.081,2.54],[0,2.54]];
        for(let j=1;j<grip.length;j++)line(b,pt(u,...grip[j-1]),pt(u,...grip[j]),.017,0xc6c4b5,6);
        strip(b,l(side<0?0:.5+.92/w,.046),l(side<0?.5-.92/w:1,.046),1.927,.068,.009,0x922c1f);
      }
    });
  }
  function glass(b,p,q,bottom,top,far,tone=.59){
    panel(b,p,q,(l,w)=>{
      const n=Math.max(1,Math.round(w/1.42));
      for(let i=0;i<n;i++){
        const f=i/n,hot=(Math.round(i*243+p[0]*32+bottom*3.1)%7===1);
        surface(b,l(f),l((i+1)/n),bottom,top-bottom,tint(hot?0xe0b77d:0x557182,tone),MAT.glass,hot?.69:.08);
        if(!far)line(b,at(...l(f,.043),bottom),at(...l(f,.043),top),.034,metal);
      }
      for(const y of [bottom,top-.66,top])strip(b,l(0,.04),l(1,.04),y,.076,.102,metal);
    });
  }

  return {at,label,panel,strip,shop,glass,surface};
}

