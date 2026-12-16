import {mix,smooth,clamp} from '../dayou/mesh.js';
import {branchAt,sideD} from './branch-plan.js';
import {atRed} from './hongjun-plan.js';
import {avenueside} from './avenue-plan.js';
import {inLanding} from './landing.js';
import {track,routeStart} from '../dayou/route.js';
import {crossings,hotel,sites,bend,landmarks,firstTown,pavement,lateral,nearestBridge,byBridge,bijin,bazaar,postalTurn} from './plan.js';

// The original cave retains its station numbers (and all existing film cues).
// Each town itinerary counts distance *along* its rail back from the square.
// A bridge therefore takes time and never introduces a cut or a division by zero.
export const routes={
  town:{name:'穿城',turns:[[3,27.55],[4,56.45],[5,9.35],[6,74.65],[7,9.35],[8,-8.5]]},
  avenue:{name:'主街',turns:[[8,-8.5]]},
  river:{name:'河街',turns:[[10,27.55],[4,56.45],[8,-8.5]]},
  east:{name:'东岸',turns:[[10,74.65],[8,-8.5]]}
};
function rail(turns){
  const corners=[[9.35,firstTown]];
  for(const [id,to] of turns){
    if(id===8){
      const {apron,stripes,east,corner,exit}=postalTurn,from=corners.at(-1)[0];
      if(from!==east)corners.push([from,apron],[east,apron,corner]);
      corners.push([east,stripes,from===east?3:corner],[to,stripes,exit]);
      continue;
    }
    // Keep the guide on the pedestrian apron. At Bijin the clear strip
    // lies between the kerb at 4.6 m and the first column at 5.974 m.
    const s=crossings[id].s+(id===4?-5.13:crossings[id].dir>0?5.33:-5.33);
    corners.push([corners.at(-1)[0],s],[to,s]);
  }
  corners.push([-8.5,routeStart]);
  const samples=[];
  let total=0;
  const add=(a,s)=>{
    const x=a+bend(s),prev=samples.at(-1);
    if(prev)total+=Math.hypot(x-prev.x,s-prev.s);
    samples.push({x,s,a,d:total});
  };
  const line=(a,s)=>{
    const p=samples.at(-1),n=Math.ceil(Math.hypot(p.a-a,p.s-s)/3);
    for(let j=1;j<=n;j++)add(mix(p.a,a,j/n),mix(p.s,s,j/n));
  };
  add(...corners[0]);
  for(let i=1;i<corners.length-1;i++){
    const [a,s]=corners[i],prev=corners[i-1],next=corners[i+1];
    const [u,v]=[Math.sign(prev[0]-a),Math.sign(prev[1]-s)];
    const [r,t]=[Math.sign(next[0]-a),Math.sign(next[1]-s)];
    const size=corners[i][2]??3.86;
    line(a+size*u,s+size*v);
    for(let k=1;k<=24;k++){
      const f=k/24;
      add(a+size*((1-f)**2*u+f*f*r),s+size*((1-f)**2*v+f*f*t));
    }
  }
  line(...corners.at(-1));
  const start=routeStart-total;
  for(const p of samples)p.d+=start;
  function at(d){
    let l=0,h=samples.length-1;
    while(h-l>1){
      const m=(l+h)>>1;
      if(d<samples[m].d)h=m;else l=m;
    }
    const a=samples[l],b=samples[h],t=clamp((d-a.d)/(b.d-a.d));
    return {x:mix(a.x,b.x,t),s:mix(a.s,b.s,t),a:mix(a.a,b.a,t)};
  }
  // Projection is local to the current station. On a cross street there can
  // be many points with the same s, so compare in actual metres, in both axes.
  function project(p){
    if(p.s>=routeStart)return p.s;
    let best=Infinity,d=start;
    for(let i=1;i<samples.length;i++){
      const u=samples[i-1],v=samples[i];
      if(v.s<p.s-110)continue;
      if(u.s>p.s+110)break;
      const dx=v.x-u.x,ds=v.s-u.s;
      const t=clamp(((p.x-u.x)*dx+(p.s-u.s)*ds)/(dx*dx+ds*ds));
      const dist=(p.x-u.x-dx*t)**2+(p.s-u.s-ds*t)**2;
      if(dist<best){best=dist;d=mix(u.d,v.d,t)}
    }
    return d;
  }
  function view(d){
    if(d>=routeStart)return track(d);
    const {x,s,a}=at(d),before=at(d-1.7),after=at(d+3.5);
    let yaw=Math.atan2(after.x-before.x,after.s-before.s),pitch=.035;
    const startLook=1-smooth(firstTown,firstTown+16,s);
    yaw-=.55*startLook;
    pitch+=.033*startLook;
    const street=smooth(.73,.19,Math.abs(yaw));
    if(street>0&&s< -220){
      // Turn the head slightly towards a landmark, release the glance before
      // entering the next corner. Player-controlled look is independent of it.
      for(const b of sites){
        const ds=b.s-s,dx=b.road+b.side*(b.kind==='market'||b.kind==='alley'?16:b.d+11)-a;
        if(ds<1||ds>57||Math.abs(dx)>42)continue;
        const q=smooth(55,29,ds)*smooth(2,18,ds)*street;
        yaw+=Math.sign(dx)*.39*q;
        pitch+=.076*q;
      }
      for(const b of avenueside){
        const ds=b.s-s,dx=b.front-a;
        if(ds<1||ds>47||Math.abs(a-b.road)>12)continue;
        const q=smooth(47,26,ds)*smooth(1.5,15,ds)*street;
        yaw+=Math.sign(dx)*(b.form==='shop'?.55:.348)*q;
        pitch+=(b.form==='public'?.14:.071)*q;
      }
      if(a>71&&s<hotel.s+hotel.entry){
        const ds=hotel.s+hotel.entry-s;
        const q=smooth(51,22,ds)*smooth(1,15,ds)*street;
        yaw+=.655*q;
        pitch+=.248*q;
      }
      if(a>20&&a<64){
        const q=smooth(74,36,Math.abs(s-bijin))*smooth(4,22,Math.abs(s-bijin))*street;
        yaw+=(a<42?.24:-.24)*q;
        pitch-=.044*q;
      }
    }
    // All four routes enter on the central axis. Take in the upper roofs
    // at walking height, then let the line of sight settle before the vault.
    const k=smooth(-211,-140,s);
    const tower=.238*smooth(-230,-194,s)*(1-smooth(-191,-177.6,s));
    return {x,s,y:mix(pavement(a,s)+1.58,2.46,k),yaw,pitch:mix(pitch,.058,k)+tower,fov:mix(65,62,k)};
  }
  return {at,view,start,project};
}
for(const r of Object.values(routes))Object.assign(r,rail(r.turns));
export function guideStep(p,aim,dt,speed,joining=false){
  const rate=joining?1:1-Math.exp(-dt*(6.8+speed*2.2));
  return {s:mix(p.s,aim.s,rate),x:mix(p.x,aim.x,rate),deck:aim.deck};
}
export function nearestRoute(p,preferred){
  if(p.s>=routeStart)return preferred;
  const a=lateral(p);
  const spur=branchAt(a,p.s);
  if(spur&&sideD(spur,a)>10.39)return spur.road?'east':'avenue';
  if(a>10.459&&a<25.08&&atRed(p.s))return 'avenue';
  if(a>10.47&&a<50&&inLanding(p.s))return 'avenue';
  if(a>10.51&&a<30&&p.s>=bazaar.lo-.87&&p.s<bazaar.hi+5.53){
    return p.s>bijin+62?'avenue':preferred==='river'?'river':'town';
  }
  // The guide nearest in a straight line may be on the other side of a
  // solid block. The east towpath meets the river guide at the bridge.
  if(a>53.5&&a<59&&p.s>bijin-163&&p.s<bijin+8){
    return preferred==='river'?'river':'town';
  }
  let closest=Infinity,name=preferred;
  for(const [id,r] of Object.entries(routes)){
    const point=r.view(r.project(p));
    const d=Math.hypot(p.x-point.x,p.s-point.s)+(id===preferred?0:3);
    if(d<closest){closest=d;name=id}
  }
  return name;
}
export function nearestLandmark(p){
  let dist=Infinity,index=0;
  for(const [i,q] of landmarks.entries()){
    if(q.deck&&p.deck!==q.deck)continue;
    const d=Math.hypot(p.s-q.s,p.x-q.x);
    if(d<dist){dist=d;index=i}
  }
  return index;
}
export function cityHeading(p){
  const a=lateral(p);
  if(byBridge(p.s)&&a>10.6&&a<73.4){
    const dir=p.s>=crossings[8].s-7?-1:Math.sign(Math.sin(p.yaw))||nearestBridge(p.s).dir||1;
    return dir*Math.PI/2;
  }
  return Math.atan2(bend(p.s+7)-bend(p.s),7);
}
