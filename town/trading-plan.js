// Dimensions are estimated in street metres. The lift and the inner drum
// share a chord even where the main street curves past the bridge.
export const store={s:-2093.81,w:16.78,x:19.322,z:-8.509,h:.967,door:-6.114,south:-17.66};
export const comfort={s:-2055.98,w:19.898};
export const urns=[14.317,18.496,22.755,26.638];
export function atComfort(d,u){
  if(u>11.342){
    if(d>=37.031||d>25.346&&u>18.704||d>34.739&&(u<12.405||u>17.643))return false;
    return urns.every(x=>Math.hypot(x-d,u-12.614)>.793);
  }
  if(u< -14.191)return d<11.469;
  if(u<7.217)return d<11.876;
  return d<15.378&&Math.hypot(Math.min(0,d-15.962),Math.min(3.849,u-7.217))>3.849;
}
export const axis=Math.SQRT1_2;
export function entryPoint(f,r){
  return [store.x+(f+r)*axis,store.z+(f-r)*axis];
}
export function hallPosition(x,u){
  return [(x-store.x+u-store.z)*axis,(x-store.x-u+store.z)*axis];
}
export function insideStore(x,u){
  const [f,r]=hallPosition(x,u);
  return f>=store.door&&f<3.507&&Math.abs(r)<3.868;
}
export function storeWalk(x,u){
  const [f,r]=hallPosition(x,u);
  if(f>store.door-.363&&Math.abs(r)<3.866){
    if(f<store.door+.396)return Math.abs(r)<.731;
    if(f>2.783||Math.abs(r)>3.279)return false;
    if(f> -3.02&&Math.abs(r)>1.104)return false;
    return true;
  }
  if(Math.abs(r)<.77&&f<store.door)return true;
  if(u<store.south||u>16.167)return false;
  if(u< -16.48)return x<18.374;
  if(u> -5.829&&u<.327)return x<10.117;
  if(x<10.608)return true;
  if(u> -2.22&&u<.738)return x<10.798;
  if(u>store.z){
    if(u>4.676&&Math.abs(u-8.819)<2.726&&x>10.867)return false;
    return x<11.493;
  }
  if(x>18.81)return false;
  return Math.hypot(x-store.x,u-store.z)>6.953;
}
export const liftStops=[0,4.448,8.723,12.948,17.19,21.24];
export function liftHeight(time,phase){
  // A six-stop shuttle with a pause at each landing, alternating cars.
  const leg=(time/5.8+phase)%10;
  const n=Math.floor(leg),a=Math.min(n,10-n),b=Math.min(n+1,9-n);
  const t=Math.min(1,Math.max(0,(leg-n-.197)/.624));
  return liftStops[a]+(liftStops[b]-liftStops[a])*t*t*(3-2*t);
}
