// 2022 county stop order, restricted to this modelled stretch. Street metres
// and dwell time are artistic estimates. See SOURCES.md for the source.
export const stopList=[
  ['法院',-3024],['城南车站',-2913],['民族小学',-2829.56],['党校',-2416],['紫园广场',-2272],
  ['亚伸广场',-2154],['碧津广场',-1662.5],['县人民医院',-1423],
  ['红卫桥',-1066],['桃花源中学',-854],['街心花园',-509],
  ['土家八千',-3234,1],['伴山华府',-3002,1],['盛世华典',-2692,1],['酉州水岸',-2241,1],['酉州桥',-2092,1],
  ['碧津桥',-1657,1],['雅蒲泉',-1361,1],['实验小学',-1065,1],
  ['城北车站',-654,1,false],['利斯卡尔',-354,1,false]
].map(([name,s,e,both=true],index)=>({name,s,e:!!e,index,both,side:e?1:-1,road:e?84:0}));
export const destination=(line,up)=>up?line===102?'实验中学':'泉孔公交站':'川菁子公交总站';
export const lineKey=(line,up)=>line+(up?'上行':'下行');
export const phases=[1,3,5,6,7];
// The first 24 seconds are buses/cars, followed by clearance time, the
// pedestrian countdown, then a two second all-red interval.
export const cycle=46,walkStart=31,walkEnd=44,brakeAt=24;
export const redPhase=(time,id)=>(time+id*7+cycle)%cycle;
export function approach(v0,v,dt){
  return dt===0?v0||v:v0+(v-v0)*(1-Math.exp(-dt*(v<v0?9:2.05)));
}
export function trafficState(car,pos,bus,time,dt,crossings,gap=Infinity){
  const east=pos.a>42,dir=east?1:-1;
  if(Math.abs(Math.cos(pos.yaw))<.96)return Infinity;
  const half=bus?4.85:2.3;
  let speed=Infinity;
  for(const i of phases){
    const z=(crossings[i].s-pos.s)*dir-12.46-half;
    if(z<-.15||z>34)continue;
    const phase=redPhase(time,i);
    // Reserve enough space beyond the far crosswalk before entering.
    // This matters when a bus is dwelling just beyond Yuzhu Road.
    if(z>=0&&z<21&&gap<z+26+2*half)speed=Math.min(speed,z*.71);
    if(phase>=brakeAt){
      // Let cars inside the junction clear it before the walk phase.
      if(phase<walkStart&&z<car.v*.72)continue;
      speed=Math.min(speed,Math.max(0,z)*.52);
    }
  }
  if(!bus)return speed;
  if(car.hold>0){
    car.hold-=dt;
    return 0;
  }
  for(const stop of stopList){
    if(stop.e!==east||!stop.both&&car.line===102)continue;
    const distance=(stop.s-pos.s)*dir;
    if(stop===car.served){
      if(distance< -17||distance>64)car.served=null;
      continue;
    }
    if(distance<-.53||distance>32)continue;
    if(distance<=.68){
      if(dt>0){
        car.served=stop;
        car.hold=3.2+.39*(stop.index%4);
      }
      return 0;
    }
    speed=Math.min(speed,Math.sqrt(3.88*distance),distance*.94+.32);
  }
  return speed;
}

