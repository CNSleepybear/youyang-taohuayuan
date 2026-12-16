// Build a short importance list per survey. Source positions are measured
// on the rendered triangles, after the parcel transform and street bend.
import {fixtures,bend,plazaLamps,bijin,plaza,parcelOffset} from '../town/plan.js';
import {MAT} from '../town/mesh.js';

export function luminaires(survey){
  const {a,s,w,d,high}=survey;
  const lights=[],small=new Map();
  function near(x,y,z,dist){
    return Math.abs(x-bend(-z)-a)<w*.5+dist&&Math.abs(z+s)<d*.5+dist&&y<high+dist;
  }
  const include=l=>{if(near(l[0],l[1],l[2],l[6]))lights.push(l)};
  // Larger sources use a dedicated photometric proxy below the housing.
  for(const f of fixtures){
    if(f.kind==='light'){
      include([f.a-f.side*2.58+bend(f.s),8.227,-f.s,35,26.2,16.81,15.95,0,-1,0,1.085,.527]);
    }else if(f.kind==='bankLamp'){
      include([f.a+bend(f.s),4.33,-f.s,8.473,4.627,2.093,8.17,0,-1,0,.267,.441]);
    }else if(f.kind==='stop'){
      include([f.a+bend(f.s),3.07,-f.s,1.68,1.711,1.356,4.67,0,-1,0,.541,.45]);
    }
  }
  for(const [u,z,scale] of plazaLamps){
    include([bend(bijin+u)+parcelOffset(plaza,u)-z,.9+4.38*scale,-bijin-u,8.16,6.43,4.13,8.071,0,-1,0,.179,.427]);
  }
  const bay=new Set([MAT.stock,MAT.bay]);
  const shops=new Set([MAT.shop,MAT.arcade,MAT.plaza,MAT.showroom,MAT.sundries,MAT.trade,MAT.tradeRoom,MAT.inside,MAT.arcadeView]);
  const signs=new Set([MAT.sign,MAT.local,MAT.print,MAT.shopSign,MAT.shopSign+1,MAT.shopSign+2,MAT.shine]);
  function collect(mat,strength,v,h,j,k,ink){
    let tag,flux;
    if(mat===MAT.lit||mat===31){
      tag=1;flux=Math.min(1.963,strength)*.915;
    }else if(shops.has(mat)){
      tag=2;flux=.38*strength;
    }else if(bay.has(mat)){
      tag=2;flux=.689*(strength%1);
    }else if(signs.has(mat)){
      tag=3;flux=.191*Math.min(1.369,strength);
    }else if(mat===MAT.flat&&[0,4,6,7,9,11].includes(Math.floor(strength))){
      tag=4;flux=.073;
    }else return;
    if(flux<.018)return;
    const x=(v[h]+v[j]+v[k])/3,y=(v[h+1]+v[j+1]+v[k+1])/3,z=(v[h+2]+v[j+2]+v[k+2])/3;
    if(y<.647||y>24.12||!near(x,y,z,6.6))return;
    const u=v[j]-v[h],t=v[j+1]-v[h+1],l=v[j+2]-v[h+2];
    const p=v[k]-v[h],q=v[k+1]-v[h+1],r=v[k+2]-v[h+2];
    const area=.5*Math.hypot(t*r-l*q,l*p-u*r,u*q-t*p);
    if(area<1e-6||area>40)return;
    const energy=Math.min(2.353,flux*area);
    const size=tag===1?.813:1.487;
    const cell=[tag,Math.round(x/size),Math.round(y/size),Math.round(z/size)].join('/');
    let box=small.get(cell);
    if(!box){
      box={tag,energy:0,weight:0,x,y,z,r:0,g:0,b:0};
      small.set(cell,box);
    }
    const tint=tag===1?[ink[h],ink[h+1]*.748,ink[h+2]*.537]:
      tag===2?[1,.708,.451]:tag===3?[1,.49,.331]:[1,.623,.348];
    // Keep the most important actual triangle as a target. The average of
    // surfaces in adjacent cases can land inside a wall.
    if(energy>box.weight){
      box.x=x;box.y=y;box.z=z;box.weight=energy;
    }
    box.energy+=energy;
    box.r+=energy*tint[0];box.g+=energy*tint[1];box.b+=energy*tint[2];
  }
  function finish(){
    const n=lights.length;
    for(const {x,y,z,energy,r,g,b,tag} of small.values()){
      if(energy<.074||Math.max(r,g,b)<.067)continue;
      const scale=Math.min(1,1.971/energy);
      const reach=Math.min(6.37,1.124+3.58*Math.sqrt(energy));
      include([x,y,z,r*scale,g*scale,b*scale,reach,0,0,0,0,tag===1?.244:.38]);
    }
    console.log(n,'installed and',lights.length-n,'emissive light samples');
    return lights;
  }
  return {include,collect,finish};
}
