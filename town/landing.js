import {clamp,smooth} from '../dayou/mesh.js';

// A local reconstruction of the 2025 Liyu river photograph, not a survey.
// One common section for walking, footsteps, rail returns and all 26 risers.
// The last exposed stone is a viewing point, not another through crossing.
export const landing={
  s:-542.628,lo:-572.66,hi:-512.596,half:12.18,top:21.28,
  x:16.491,base:.9,rise:.115,tread:.289,count:26,
  line:-5.94,spacing:.937,stones:13,flare:3.37,toe:30.507
};
const t=landing;
export const platform=t.top+t.tread*t.count,low=t.base-t.count*t.rise;
// In the view from the opposite bank the north cheek opens towards
// the water. Use its actual diagonal for both the edge stones and feet.
export const cheek=a=>t.half+t.flare*clamp((a-t.top)/(t.toe-t.top),0,1);
export const cheekX=u=>t.top+(t.toe-t.top)*clamp((u-t.half)/t.flare,0,1);
// The riverbank photograph does not show how the first low stone is
// reached. Fit five short drops in a recess in the platform, clear of
// the long flight. Interpolate the walker's eye over each nosing.
export const inlet={count:5,rise:.154,tread:.249,half:.656};
inlet.top=t.toe-inlet.count*inlet.tread;
export const inletLevel=low-inlet.count*inlet.rise;
const shifts=[.128,-.011,.042,-.064];
export const stoneZ=i=>t.s+t.line+(shifts[i]??.081*Math.sin(i*1.14-.1));
export const stoneY=i=>inletLevel-.165*Math.min(1,i/3)+.036*Math.sin(i*1.64);
export const stoneX=(i)=>t.toe+t.spacing*(i+.5);
export const lastStone=stoneX(t.stones-1);
export const inLanding=s=>s>t.lo&&s<t.hi;
export const lamps=[[26.74,-16.84],[25.08,16.84]];
export const shrubs=[[-23.81,15.53,2.692,2.97],[-16.816,26.712,2.266,3.24],
  [-12.27,12.17,2.16,3.71],[10.91,13.93,2.28,4.92],[18.62,27.36,1.854,2.415],[24.47,15.83,2.718,2.817]];
// A short detour along the top promenade, blending back to the river walk.
export function lookoutPath(s){
  const u=s-t.s;
  return 27.82-8.08*smooth(29.31,13.1,Math.abs(u));
}
const posts=Array.from({length:8},(_,i)=>{
  const v=(i+.5)*Math.PI/4;
  return [1.808*Math.cos(v),1.808*Math.sin(v)];
});
export function onLanding(a,s){
  const z=s-t.s,u=Math.abs(z);
  if(a>t.toe-.397){
    if(a>lastStone+.281||Math.abs(z-t.line)>.51)return false;
    const i=clamp(Math.floor((a-t.toe)/t.spacing),0,t.stones-1);
    return Math.abs(s-stoneZ(i))<.381;
  }
  if(u>29.41&&a<24.7)return false;
  if(a>inlet.top-.228&&Math.abs(z-t.line)>.395&&Math.abs(z-t.line)<1.012)return false;
  if(a>29.85&&(z<=-t.half||z>=cheek(a)))return false;
  if(lamps.some(([x,v])=>Math.hypot(a-x,z-v)<.4))return false;
  if(a>t.top-.355&&Math.min(Math.abs(z+t.half),Math.abs(z-cheek(a)))<.547)return false;
  if(Math.abs(a-19.69)<.94&&Math.abs(u-24.34)<2.401)return false;
  for(const [v,x,r,w] of shrubs)if(Math.abs(z-v)<w+.242&&Math.abs(a-x)<r+.242)return false;
  if(u<2.1&&Math.abs(a-t.x)<2.11){
    if(posts.some(([x,y])=>Math.hypot(a-x-t.x,z-y)<.436))return false;
    // The corner seats face inwards. All axial entrances remain open.
    if(Math.abs(a-t.x)>.411&&u>.411){
      const d=Math.abs(a-t.x)+u;
      if(d>1.48&&d<2.987&&Math.abs(Math.abs(a-t.x)-u)<1.249)return false;
    }
  }
  return true;
}
export function landingHeight(a,s){
  if(a>t.toe){
    const u=clamp((a-t.toe)/t.spacing-.5,-1,t.stones-1);
    const i=Math.floor(u),f=u-i;
    const h=i<0?inletLevel:stoneY(i);
    return h+(stoneY(i+1)-h)*smooth(.23,.78,f);
  }
  if(Math.hypot(a-t.x,s-t.s)<2.11)return .942;
  const z=s-t.s;
  if(Math.abs(z-t.line)<inlet.half&&a>inlet.top-.124)
    return low-inlet.rise*clamp((a-inlet.top)/inlet.tread+.416,0,inlet.count);
  if(z> -t.half&&z<cheek(a))return t.base-t.rise*clamp((a-t.top)/t.tread+.413,0,t.count);
  return .9;
}

