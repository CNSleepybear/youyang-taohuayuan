import {rng} from '../dayou/mesh.js';
import {MAT,leaves,tint} from './mesh.js';
import {spray} from './canopy.js';

// A close shoulder of the valley. Shape, treeline and the exposed outcrops
// are art directed. The more distant contours still come from the DEM.
export function hillsideForest(b,far,{road=0,side=-1,s,w=91,d=43,height=68,seed=117}){
  const r=rng(seed),rows=far?16:24,columns=far?37:56;
  const at=(u,v)=>{
    const sweep=11*Math.sin(5.1*u+1.97*v)+5.2*Math.sin(17.3*u-v);
    const x=d+74*v+sweep*(.51+.49*v);
    const z=s+w*(u-.5)+8.1*Math.sin(5*v-.94*u);
    const rate=.72+.05*u+.119*Math.sin(6.36*u-.93*v+seed)+.046*Math.sin(24*u+seed*.73);
    const fall=.11+.89*Math.min(1,5.8*Math.min(u,1-u));
    const y=-2.46+(height*(rate+.29*u)*Math.pow(v,1.24)+2.24*Math.sin(15*u+7*v)*v+3.76*Math.sin(x*.183))*fall;
    return [road+side*x,y,z];
  };
  b.use(MAT.woodland).grid(columns,rows,(u,v)=>{
    const p=at(u,v),tone=.896+.079*Math.sin(u*12.7+v*12.6);
    b.v(p,(seed%3?u:1-u)*w/72,.024+v*.952,tint(0xddddd8,tone));
  });
  // Nearby crowns carry their own silhouette and cast broken shadows.
  for(let i=0;i<(far?131:211);i++){
    const u=r(.01,.99),v=i%3===0?.994:r(.071,.984),p=at(u,v);
    if(p[1]<1)continue;
    const c=r()>.68?[.728,.671,.54]:[.496,.66,.589];
    const h=r(3.19,8.1);
    for(let k=0;k<(far?2:4);k++){
      const angle=k*2.4+i*.518;
      spray(b,[p[0]-side*r(.24,1.31),p[1]-2.107,p[2]],2,angle,h*.864,h*r(.72,1.03),c,r(-1.61,1.61),0,true);
    }
    if(!far&&i%3===0&&v<.53){
      b.use(MAT.bark).post(p[0],p[2],p[1]-1.06,h*.89,.144,0x7a6556,.06);
      leaves(b,r,[p[0],p[1]+h*.81,p[2]],h*.44,5,7,c);
    }
  }
}

// Stacked white residential wings seen past the two roofs. Recess the service
// galleries and project the enclosed bays out of the concrete frame. The quiet
// flanks stay solid, so viewed end-on each block has a different silhouette.
export function tower(b,far,{a,s,side=-1,n=19,w=26,base=4.75,ink=0xd7dad6,seed=44,podium=false,red=false}){
  const r=rng(seed),dy=3.071,h=n*dy,roof=base+h;
  const cream=tint(ink,1.015),pier=tint(ink,.914),band=tint(ink,.67);
  b.rigid(s,w*.5);
  const unit=w/8;
  const scale=podium?.758:1;
  const at=(d,y,z=0)=>[a-side*d*scale,y,s+z];
  const box=(k,d,y,z,depth,height,width,c)=>b.use(k).box(...at(d,y,z),depth*scale,height,width,c,false);
  box(MAT.tile,-7.244,h/2+base,0,14.488,h-.016,w,pier);
  if(!podium)box(MAT.grain,-7.165,base/2,0,14.308,base,w,band);
  if(podium){
    const unit=w/9;
    for(let i=-4;i<=4;i++){
      const z=i*unit,service=i%2===0;
      const d=service?-14.603:-14.937;
      if(!service)box(MAT.cladding,-14.696,base+h/2,z,.438,h,unit,cream);
      b.use(service?MAT.windows:MAT.balcony).panel(...at(d,base,z),unit-.144,h,service?0xbdbbb7:0xf3ece9,-side,
        .244,n*.25,.25*Math.floor(r(0,4)),.25*Math.floor(r(0,4)));
      box(MAT.tile,-14.842,base+h/2,z+unit*.447,.687,h,.264,red&&service?0x924f43:pier);
      for(let j=0;j<n;j++){
        box(MAT.tile,-14.93,base+j*dy+.17,z,.632,.327,unit,red&&service?0xaf6c5a:cream);
      }
    }
  }
  box(MAT.cladding,-7.185,roof+.173,0,14.961,.415,w+.55,cream);
  box(MAT.tile,-7.473,roof+1.687,.81,8.942,3.216,w*.36,pier);
  box(MAT.metal,-7.473,roof+3.34,.81,9.35,.159,w*.383,band);
  for(let j=0;j<8;j++){
    const z=(j-3.5)*unit,well=j===2||j===5,outer=j===0||j===7;
    const depth=well?.16:outer?1.51:.83;
    const shade=well?0xb7c1be:outer?0xd5e0e4:0xc8cdcd;
    const panel=(outer||well?unit-.38:unit-.19);
    if(!well){
      box(MAT.tile,depth*.5,base+h/2,z,depth,h,unit-.02,j%2?cream:pier);
      box(MAT.grain,depth+.102,base+h/2,z+unit*.455,.206,h,.31,cream);
    }else box(MAT.roughcast,.041,base+h/2,z,.111,h,unit,0x777875);
    b.use(j%3&&j!==5?MAT.windows:MAT.balcony).panel(...at(depth+.024,base,z),panel,h,shade,side,.248,n*.25,.25*Math.floor(r(0,4)),.25*Math.floor(r(0,4)));
    if(red&&outer)box(MAT.roughcast,depth+.137,base+h/2,z+Math.sign(z)*unit*.397,.319,h,.862,0xbd7060);
    for(let i=0;i<n;i++){
      const y=base+dy*i,run=outer?.437:well?.916:.24;
      const top=well?0x8a9495:i%3===1?pier:cream;
      box(MAT.tile,depth+.082,y+.166,z,run,.33,unit,top);
      if(!far&&i<12){
        box(MAT.cladding,depth+.084,y+.684,z,run*.59,.134,unit,band);
        if(well){
          for(let k=0;k<2;k++)box(MAT.metal,depth+.496,y+.74+.289*k,z,.053,.051,unit,0x494d4e);
          if(i%3===1){
            box(MAT.cladding,depth+.352,y+.675,z-.674,.48,.721,1.12,0xa4a4a0);
            box(MAT.metal,depth+.599,y+.686,z-.674,.063,.453,.792,0x626868);
          }
        }
        if(outer||j===3||j===4){
          box(MAT.metal,depth+.117,y+1.817,z,.081,2.16,.074,0x65696a);
          box(MAT.metal,depth+.077,y+2.331,z,.063,.078,panel,0x4c5456);
        }
      }
    }
    if(!well)box(MAT.cladding,depth*.5,roof+.224,z,depth+.672,.492,unit+.081,cream);
  }
  for(const k of [-1,1]){
    const z=k*(w*.5+.041);
    for(const [d,block] of [[.23,2.3],[-4.456,1.353],[-9.38,1.804]]){
      b.use(MAT.windows).page(...at(d,base,z),block,h,cream,-k,.195,n*.25,.027,r());
    }
    if(red){
      box(MAT.roughcast,-2.011,base+h*.5,z,2.969,h,.251,0xb86c5c);
      box(MAT.roughcast,-9.993,base+h*.5,z,4.394,h,.188,0xa65e53);
      box(MAT.tile,-3.447,base+h*.5,z,.192,h,.293,0xebe2d4);
      for(let j=0;j<n;j++){
        const y=base+j*dy;
        b.use(MAT.glass,.083).page(...at(-2.187,y+.891,z+k*.146),1.071,1.511,0x465661,-k);
        box(MAT.cladding,-2.187,y+.81,z+k*.178,1.54,.139,.273,cream);
        box(MAT.metal,-2.187,y+1.646,z+k*.191,.064,1.507,.064,band);
      }
    }else box(MAT.tile,-1.318,base+h*.5,z,.642,h,.221,cream);
    box(MAT.tile,-12.424,base+h*.5,z,2.619,h,.14,cream);
    box(MAT.roughcast,-6.639,base+h*.5,z,.618,h,.086,band);
  }
  b.rigid();
}

