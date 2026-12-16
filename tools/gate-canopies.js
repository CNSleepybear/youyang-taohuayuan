// Transform feedback is shared with rail-test.cjs. Test moving umbrella
// rims and poles in the straight portion of each of the four files, plus
// the stationary customers closest to the stalls, at both detail levels.
import {looks} from '../town/tailor.js';
import {MovingModel,pedestrian} from '../town/people.js';
import {gate,gateVisitors,archways,gateStands,gateShops,teaStation} from '../town/gate-plan.js';
import {MAT} from '../town/mesh.js';
import {gateFile} from '../town/walkers.js';
import {pavement} from '../town/plan.js';

// Capture the animated metal bowl at both avatar detail levels. Inside the
// flared pot the limiting radius varies with height along the measured lip.
function checkLadle({gl,output,bind,hz}){
  const result={count:0,clear:1,min:1,max:-1};
  for(const close of [false,true]){
    const model=new MovingModel(),pos=[],limbs=[];
    pedestrian(model,8,false,'cook',true,close);
    for(let i=0;i<model.pos.length;i+=3){
      if(model.skin[i]!==10||model.detail[i]!==MAT.metal)continue;
      pos.push(...model.pos.slice(i,i+3));
      limbs.push(...model.skin.slice(i,i+3));
    }
    if(pos.length!==117)throw Error('Review the ladle mesh');
    const n=Math.ceil(hz*2*Math.PI/1.984)+1,times=new Float32Array(n),matrices=new Float32Array(16*n);
    for(let j=0;j<n;j++){
      matrices.set([-1,0,0,0,0,1,0,1,0,0,-1,8*.035,teaStation.cook,.903,-teaStation.depth,1],j*16);
      times[j]=j/hz;
    }
    bind('position',new Float32Array(pos),3);bind('limb',new Float32Array(limbs),3);
    bind('instanceMatrix',matrices,16,true);bind('time',times,1,true);
    const out=new Float32Array(n*pos.length);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,output);
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,out.byteLength,gl.STREAM_READ);
    gl.beginTransformFeedback(gl.POINTS);
    gl.drawArraysInstanced(gl.POINTS,0,pos.length/3,n);
    gl.endTransformFeedback();
    gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,out);
    if(gl.getError()||gl.isContextLost())throw Error('Cannot read ladle');
    for(let j=0;j<n;j++){
      let low=Infinity;
      for(let i=j*pos.length;i<(j+1)*pos.length;i+=3){
        const r=Math.hypot(out[i]-teaStation.x,-out[i+2]-teaStation.d);
        const inner=.209+.101*Math.min(1,(out[i+1]-teaStation.base-.971)/.145);
        result.clear=Math.min(result.clear,inner*Math.cos(Math.PI/16)-r-.002);
        low=Math.min(low,out[i+1]-teaStation.fill);
      }
      result.min=Math.min(result.min,low);result.max=Math.max(result.max,low);
      result.count++;
    }
  }
  return result;
}

export function checkUmbrellas({gl,output,bind,hz}){
  const booths=[];
  for(const {x,d,w,l} of gateStands){
    // Posts, counter, projecting sign and the loose edge of the canopy.
    booths.push([x,d,w,l,0,2.44],[x,d-l+.117,.742,.175,2.84,3.329],
      [x,d,w+.43,l+.314,3.102,3.9]);
    for(const k of [-1,1])for(const i of [-1,1])booths.push([x+k*(w-.084),d+i*(l-.117),.046,.046,.896,3.321]);
  }
  for(const {x,d,w,l} of gateShops)booths.push([x,d,w+.28,l,0,3.25]);
  const report={variants:0,files:4,poses:0,samples:0,gap:100,stall:100};
  const files=[];
  for(const side of [-1,1])for(const dir of [-1,1]){
    files.push([gateFile(side,dir,gate.s)-gate.a,0,dir>0?0:Math.PI]);
  }
  function sample(id,close,standing){
    const b=new MovingModel();
    pedestrian(b,id%looks,false,!!standing,false,close);
    if(!b.rainCover)return;
    const {start,count}=b.rainCover,idx=Array.from(new Set(b.indices.slice(start,start+count)));
    const xyz=new Float32Array(idx.length*3),limbs=new Float32Array(xyz.length);
    for(let i=0;i<idx.length;i++){
      const n=3*idx[i];
      xyz.set(b.pos.slice(n,n+3),3*i);limbs.set(b.skin.slice(n,n+3),3*i);
    }
    if(!standing)report.variants++;
    bind('position',xyz,3);bind('limb',limbs,3);
    const batch=128,matrices=new Float32Array(batch*16),times=new Float32Array(batch);
    const out=new Float32Array(xyz.length*batch);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,output);
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,out.byteLength,gl.STREAM_READ);
    const entries=standing?[standing]:files;
    for(const [a,d,yaw] of entries){
      // A complete traversal at both ends of the observed walking pace
      // range. Four size classes map to the same wardrobe every 18 ids.
      for(const pace of (standing?[0]:[1.02,1.237])){
        const total=Math.ceil(hz*(standing?9:30/pace));
        const [,r]=archways[Math.abs(a)<2?1:a>0?2:0];
        const list=booths.filter(([x,,w])=>Math.abs(a-x)<w+1.29);
        for(let s=0;s<total;s+=batch){
          const n=Math.min(total-s,batch);
          for(let j=0;j<n;j++){
            const k=j+s;
            const person=id+(standing?0:k%4*looks);
            const h=(.932+(person%8)*.016)*(id%looks===5||id%looks===2?.977:1);
            const sn=Math.sin(yaw)*h,cs=Math.cos(yaw)*h;
            const u=standing?d:yaw>0?22-k*pace/hz:-8+k*pace/hz;
            const floor=pavement(gate.a+a,gate.s+u);
            matrices.set([cs,0,sn,pace,0,h,0,1/h,-sn,0,cs,person*.032286,a,floor,-u,1],16*j);
            times[j]=k/hz;
          }
          bind('time',times,1,true);bind('instanceMatrix',matrices,16,true);
          gl.beginTransformFeedback(gl.POINTS);
          gl.drawArraysInstanced(gl.POINTS,0,idx.length,n);
          gl.endTransformFeedback();
          gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,out,0,n*xyz.length);
          if(gl.getError()||gl.isContextLost())throw Error('Cannot read animated umbrella');
          report.poses+=n;report.samples+=n*idx.length;
          for(let i=0;i<n*xyz.length;i+=3){
            const x=out[i],y=out[i+1],z=-out[i+2];
            if(Math.abs(z)<gate.z+.322){
              const gap=r-Math.abs(x-(Math.abs(a)<2?0:a));
              if(gap<report.gap){
                report.gap=gap;report.nearest=[id,close,a,x,y,z];
              }
            }else if(z>7){
              for(let k=0;k<list.length;k++){
                const q=list[k];
                const gap=Math.max(Math.abs(x-q[0])-q[2],Math.abs(z-q[1])-q[3],q[4]-y,y-q[5]);
                if(gap<report.stall){
                  report.stall=gap;report.nearStall=[id,close,a,x,y,z,q];
                }
              }
            }
          }
        }
      }
    }
  }
  for(const close of [false,true]){
    for(let i=0;i<looks;i++)sample(i,close,null);
    for(const v of gateVisitors)if(v[4]===true)sample(v[3],close,v);
  }
  report.ladle=checkLadle({gl,output,bind,hz});
  return report;
}
