// Modern Bijin, viewed from the south. The low horizontal line, sloping
// ends and dark slender support are visible in the winter photograph.
// The construction of the underside and the return elevation are estimates.
import {mix} from '../dayou/mesh.js';
import {MAT,line,tint} from './mesh.js';
import {bijin,river,waterY} from './plan.js';
import {bridgePillars,bridgeSide} from './bijin-plan.js';
import {coping} from './revetment.js';

const rock=0x999382,sill=0xb8b3a6,lead=0x4a5d5b,slate=0x525651;
export const haunch=[[0,-.273],[6.12,-.338],[6.841,-.486],[10.41,-2.811],[11.785,-3.28]];

export function bridgeFoot(b,far,side){
  const edge=bijin+side*7;
  const at=(x,y,d=0)=>[river+x,y,edge+side*d];
  const course=(x1,x2,y,d,w,h,col,k=MAT.grain,chamfer=0)=>
    b.use(k).beam(at(x1,y,d),at(x2,y,d),w,h,col,undefined,far?0:chamfer);
  course(-11.966,11.966,.251,-.284,.604,.929,rock,MAT.rail);
  course(-12.12,12.12,.71,-.04,.468,.297,sill,MAT.coping,.037);
  course(-11.926,11.926,.456,.019,.132,.086,0x645f55);
  course(-11.973,11.973,.497,.058,.132,.052,0xada18c);
  coping(b,at(-11.67,.9),at(11.67,.9),far);

  for(const sign of [-1,1]){
    // End faces, soffits and inner returns. All three follow one section,
    // so looking diagonally through the two openings shows no sky slits.
    for(let i=1;i<haunch.length;i++){
      const [x0,y0]=haunch[i-1],[x1,y1]=haunch[i];
      const p=(x,y,d)=>at(sign*x,y,d);
      for(const z of [-.041,-.645]){
        b.use(MAT.rail).quad(p(x0,y0,z),p(x1,y1,z),p(x1,.324,z),p(x0,.324,z),rock,(x1-x0)*.59,2);
      }
      b.use(MAT.grain).quad(p(x0,y0,-.041),p(x1,y1,-.041),p(x1,y1,-.645),p(x0,y0,-.645),0x736c5d);
      b.use(MAT.rail).beam(p(x0,y0,-.227),p(x1,y1,-.227),.568,.264,0xa49a89,undefined,far?0:.026);
      if(!far&&i===3){
        // The haunch has a second diagonal edge set back in shadow.
        b.use(MAT.rail).beam(p(x0+.422,y0+.017,-.913),p(x1+.476,y1+.208,-.913),.494,.489,0x766f65);
        for(const t of [.18,.49,.8]){
          const x=mix(x0,x1,t),y=mix(y0,y1,t)+.344;
          const q=p(x,y,-.022);
          b.use(MAT.metal).disk(...q,.046,0x45473e,side,7,2);
        }
      }
    }
    const x=sign*11.191;
    b.use(MAT.rail).box(...at(x,-1.294,-.29),.847,4.15,.849,0x928877);
    b.use(MAT.coping).box(...at(x,.475,-.26),1.224,.431,1.01,rock);
    if(far)continue;
    // Iron shoe and overhanging lip where the bank service pipe ends.
    const stub=sign*(11.5-.26);
    for(const [a,y,d,r] of [[stub,-.022,.135,.136],[sign*11.27,.198,.132,.054]]){
      b.use(MAT.metal).pole(at(a,y,-.209),at(a,y,d+.081),r,r,lead,10);
    }
    for(const z of [-.006,.083])b.use(MAT.metal).disk(...at(stub,-.022,z+.124),.171,lead,side,10,2);
    for(let j=0;j<7;j++){
      const a=sign*(.079+j*1.677);
      b.use(MAT.grain).box(...at(a,.129,.021),.014,.549,.012,0x575549);
      for(const y of [-.019,.302])b.use(MAT.metal).disk(...at(a+sign*.091,y,.034),.023,lead,side,7,2);
    }
  }
  // Low cross-pipe visible against the opening. Keep the pedestal behind
  // the pipe, the connection collars outboard of it and the crown exposed.
  const h=-1.765,d=-.74;
  const pipe=(x,z,r,c)=>b.use(MAT.metal).pole(at(x,h,d),at(z,h,d),r,r,c,far?6:12);
  b.use(MAT.rail).post(river,edge-side*1.321,waterY-.21,3.182,.339,0x8e8879,.27,far?7:14);
  course(-.76,.76,-.533,-1.315,1.321,.291,rock,MAT.rail,.032);
  if(side<0)pipe(-9.296,9.296,.117,lead);
  if(!far){
    course(-.51,.51,-.763,-1.315,.904,.171,rock,MAT.rail,.021);
    if(side<0)for(let i=-3;i<=3;i++){
      const x=i*2.412;
      pipe(x-.062,x+.062,.135,i%2?0x808581:0x515f5d);
      if(i%2===0){
        for(const v of [-.083,.083])pipe(x+v-.016,x+v+.016,.161,0x464943);
        line(b,at(x,h-.104,d-.012),at(x,-.306,d+.17),.021,lead,5);
        b.box(...at(x,h-.125,d),.131,.043,.372,0x7b7363);
      }
    }
    // Spandrel drains sit outside the two pedestrian lanes.
    for(const x of [-8.874,-4.492,4.492,8.874]){
      const q=at(x,.087,.148),tip=at(x,-.092,.249);
      b.use(MAT.metal).pole(at(x,.163,-.186),q,.067,.067,lead,8);
      b.pole(q,tip,.073,.074,lead,8);
      b.pole(tip,at(x,-.104,.256),.05,.05,0x25231e,8);
      b.use(MAT.metal).flat(...at(x,.906,-.24),.393,.167,0x373a38);
      for(let j=-3;j<=3;j++)b.flat(...at(x+j*.048,.907,-.24),.019,.126,0x79756b);
    }
  }
  if(side<0){
    // The centre pier joins the two shallow caps. Leave the water line and
    // the outside faces round even when the far geometry is selected.
    b.use(MAT.rail).box(river,-1.889,bijin,.524,3.196,11.347,0x736d5c);
    for(const x of [-8.139,8.139]){
      for(const z of [-3.881,0,3.881]){
        b.use(MAT.rail).beam([river+x*.783,-.345,bijin+z],[river+x*1.397,-3.161,bijin+z],.523,.531,rock);
      }
    }
  }
}

// A shallow tiled return above the first loggia follows the setback of
// the upper floor. It is independent of the swept main ridge in the kit.
export function galleryEaves(b,far){
  for(const sign of [-1,1]){
    for(const cross of [false,true]){
      const half=cross?6.882:11.835,depth=cross?11.835:6.882;
      const at=(x,d,y)=>cross?[river+sign*d,y,bijin+x]:[river+x,y,bijin+sign*d];
      const edge=(t,v=0)=>{
        const x=(t*2-1)*(half-v*1.232),d=depth-v*1.232;
        const lift=.218*Math.pow(Math.abs(t*2-1),8)*(1-v);
        return at(x,d,10.311+v*(.398+.121*v)+lift);
      };
      const n=far?6:cross?42:74;
      for(let i=0;i<n;i++){
        const a=i/n,c=(i+1)/n;
        const dark=tint(slate,.9+.096*Math.sin(411.32*i));
        b.use(MAT.roof).quad(edge(a),edge(c),edge(c,1),edge(a,1),dark,.36,1.079,i*.36,.12);
        const bottom=t=>{const [x,y,z]=edge(t);return [x,y-.113,z]};
        b.use(MAT.timber).quad(bottom(a),bottom(c),edge(c),edge(a),0x543626);
        b.quad(bottom(a),bottom(c),edge(c,1),edge(a,1),0x664231);
        if(!far){
          b.use(MAT.grain).pole(edge(a),edge(a,1),.047,.041,slate,5);
          if(i%2===0)b.use(MAT.timber).beam(bottom(a),edge(a,1),.089,.125,0x80422b);
        }
      }
      if(!cross)for(const t of [0,1])line(b.use(MAT.grain),edge(t),edge(t,1),.093,slate,6);
    }
    if(far)continue;
    for(const x of bridgePillars){
      const z=bijin+sign*bridgeSide,a=river+x;
      // A thin lead flashing around the bases, above the walking surface.
      b.use(MAT.coping).turn(a,z,[[.901,.414],[.953,.414],[.981,.389],[.981,.34]],0x8e8879,16);
      b.use(MAT.metal).post(a,z,1.329,.027,.279,0x98805c,.277,16);
      for(const y of [5.469,5.635]){
        b.use(MAT.metal).disk(a,y,z+sign*.268,.025,0xad8350,sign,7,2);
      }
    }
    for(const x of [bridgePillars[0],bridgePillars.at(-1)]){
      const s=bijin+sign*(bridgeSide+.32),a=river+x+Math.sign(x)*.257;
      b.use(MAT.metal).post(a,s,1.216,5.506,.051,0x62443a,.05,7);
      for(const y of [1.349,3.073,5.302,6.283]){
        b.post(a,s,y,.044,.067,0x674e43,.067,8);
        line(b,[a,y,s],[river+x,y,bijin+sign*bridgeSide],.022,lead,5);
      }
      b.pole([a,1.237,s],[a,.978,s+sign*.21],.056,.072,0x574137,7);
    }
  }
}
