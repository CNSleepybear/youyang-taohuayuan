// Local pedestrians stay on their own side of the carriageway. Both ends
// of the bridge lead into the adjacent pavements. The two returning files
// pass one another between columns, never inside the narrowest opening.
import {bijin,worldX} from './plan.js';
import {bijinPath} from './bijin-walk.js';
import {mix,smooth} from '../dayou/mesh.js';

const wrap=(n,m)=>n-Math.floor(n/m)*m;
function circuit(points,count,pace,offset,first,side=0,crowd=false){
  const {length,position}=bijinPath(points);
  const at=d=>position(wrap(d,length));
  function sample(d,viewer){
    let [a,u]=at(d);
    const [b,v]=at(d-.21),[c,w]=at(d+.21);
    let yaw=Math.atan2(worldX(c,bijin+w)-worldX(b,bijin+v),w-v);
    if(side<0&&viewer?.localWalk&&Math.abs(viewer.s-bijin+5.3)<2.35){
      // Step towards the curb as a visitor passes. Do not dodge from
      // the outside lane all the way across another pedestrian's path.
      const dx=a-viewer.a,delta=Math.abs(u)-5;
      const approach=1-smooth(.82,3.97,Math.abs(dx));
      const f=approach*smooth(-3.87,-4.88,viewer.s-bijin)*(1-smooth(.195,1.161,delta))*
        smooth(-7.65,-6.48,viewer.s-bijin);
      u=mix(u,-4.175,f);
      // A visitor can be level with the walker during the turn. Ease
      // through that point instead of flipping the shoulders in one frame.
      yaw-=(2*smooth(-.84,.84,dx)-1)*Math.sin(yaw)*.319*Math.sin(f*Math.PI);
    }
    return {a,s:bijin+u,yaw};
  }
  // Keep the order of the groups through the two hairpins. Unequal gaps
  // between people, with a minimum separation, survive wrapping the loop.
  const gaps=Array.from({length:count},(_,i)=>crowd?
    1.78+2.91*Math.pow(.5+.5*Math.sin((i+first)*1.667+3.12*Math.sin(i*1.771)),1.75):1);
  const total=gaps.reduce((a,b)=>a+b,0);
  let sum=0;
  const slots=gaps.map((gap,i)=>{
    const start=crowd?sum*length/total:i*length/count;
    sum+=gap;
    return start;
  });
  function visit(time,viewer,fn){
    for(let i=0;i<count;i++){
      const id=first+i;
      const {a,s,yaw}=sample(offset+time*pace+slots[i],viewer);
      if(!crowd){fn(a,s,yaw,id,pace);continue}
      // Gentle changes of line on the open deck. Neighbours follow the
      // same curve, with a small individual variation. Fade at both turns.
      const free=smooth(13,19,Math.min(a,84-a));
      const wave=a*.251+.32*Math.sin(time*.212);
      const k=id*4.041+.067*time;
      const z=free*(.374*Math.sin(wave)+.176*Math.sin(k)+.05*Math.sin(a*.323+id));
      const slope=free*(.094*Math.cos(wave)+.016*Math.cos(a*.323+id));
      fn(a,s+z,yaw-Math.atan(slope),id,pace);
    }
  }
  return {length,pace,count,visit,sample};
}

function bridgeCircuit(side,reach,pace,offset,first){
  const west=[[42,5.032],[8.287,5.032,1.998],[8.287,8.168,.7],[8.642,9.408,.65],[8.642,reach,.9],[10.098,reach,.9],
    [10.098,6.176,1.18],[27.934,6.176],[30.137,5.143],[39.978,5.143],[42,6.403,1.18]];
  const east=west.slice(0,-1).reverse().map(([a,u,r])=>[84-a,u,r]);
  const path=[...west,...east].map(([a,u,r])=>[a,side*u,r]);
  return circuit(side===1?path.reverse():path,8,pace,offset,first,side);
}

export const bridgeWalkers=[bridgeCircuit(-1,30.47,1.09,20.37,0),bridgeCircuit(1,34.38,1.16,5.71,8)];
// The umbrellas in the 1983 scene travel in both directions. Split the
// crowd into three loops so nobody jumps from one bank to the other.
export const oldWalkers=[[-5.938,-4.157],[-2.232,-.302],[1.881,4.156]].map(([u,v],i)=>{
  const x=11.707+.11*i,w=84-x;
  return circuit([[42,u],[x,u,1.042],[x,v,1.042],[w,v,1.042],[w,u,1.042],[42,u]],
    42,1.02+i*.071,1.93+.642*i,42*i,0,true);
});
export const plazaWalkers=circuit([[-32,-6.563],[-48.729,-6.563,.87],[-48.729,6.688,.87],
  [-22.41,6.688,.88],[-22.41,-6.563,.88],[-32,-6.563]],7,1.06,.56,9);
export const plazaVisitors=[[-9.65,14.42,2.39],[-10.69,13.39,-.58],[-6.32,20.87,1.72],
  [11.52,12.849,-.69],[12.74,14.075,2.35],[-5.371,35.21,-1.57],[8.61,42.5,.53],[7.834,43.41,-2.42]];
