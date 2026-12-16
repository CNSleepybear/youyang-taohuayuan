// South of the west abutment a line of oblique parking stalls and trees
// leaves an open view between the avenue and the river. The photographs
// establish the arrangement, not individual cars, stall counts or sizes.
// Offsets are measured from Bijin Bridge in the current street model.
export const quayLo=-115.83,quayHi=-7;
export const atQuay=u=>u>quayLo&&u<quayHi;
export const bayAngle=-1.079;
const types=[1,5,3,-1,4,1,3, 1,2,-1,3,1,5,1];
export const bays=types.map((k,i)=>{
  const u=-14.808-i*3.17-(i>=7?3.88:0);
  const x=20.61;
  const yaw=bayAngle+.018*Math.sin(i*2.17);
  return {u,x,k,angle:bayAngle,yaw,shift:.108*Math.cos(i*4.67)};
});
// A low tree well closes the row at the bridge. Pairs of shade trees
// flank the two clear passages beyond the foot of the overpass.
export const beds=[
  [21.48,-10.147,1.41,1.179,5.71],
  [13.75,-70.33,1.382,3.76,7.91],[21.35,-70.14,1.643,4.15,9.71],
  [13.66,-87.36,1.474,4.11,8.34],[21.49,-87.79,1.565,4.56,10.28],
  [13.79,-105.58,1.569,4.28,8.75],[21.527,-105.22,1.53,4.32,7.98]
];
export function quayCars(bijin,bend){
  return bays.filter(t=>t.k>=0).map(({u,x,k,yaw,shift})=>{
    const s=bijin+u;
    const a=x+shift*Math.sin(yaw),station=s+shift*Math.cos(yaw);
    return {a:a+bend(s)-bend(station),s:station,k,yaw,
      x:a+bend(s),along:Math.sin(yaw),across:Math.cos(yaw),half:k===2||k===4?2.57:2.423};
  });
}
// Test the car in world coordinates. A normal to the bay is generally
// different from the local normal to the curving street.
export function quayClear(a,s,u,x,cars,margin=0){
  for(const [p,z,r,h] of beds){
    if(Math.abs(u-z)<h+.36+margin&&Math.abs(a-p)<r+.414+margin)return false;
  }
  if(a<16.86||a>24.21||u< -64.2)return true;
  for(const t of cars){
    const ds=s-t.s;
    if(Math.abs(ds)>3.69)continue;
    const dx=x-t.x,l=Math.abs(dx*t.along+ds*t.across),w=Math.abs(dx*t.across-ds*t.along);
    if(Math.hypot(Math.max(0,l-t.half),Math.max(0,w-1.076))<.317+margin)return false;
  }
  return true;
}
