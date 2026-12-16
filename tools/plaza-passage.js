// Use the runtime rig. Distances in the parcel plane are conservative
// signed bounds, guarding whole lamp shafts, rail panels and plinths.
import {looks} from '../town/tailor.js';
import {MovingModel,pedestrian} from '../town/people.js';
import {plazaFile} from '../town/walkers.js';
import {pavement,bijin,bend,plaza,worldX} from '../town/plan.js';
import {plazaLamps,flagBase,frontRails,blocks} from '../town/bijin-plan.js';

export function checkPlaza({gl,output,bind,hz}){
  const origin=bend(bijin),slope=(bend(bijin+plaza.w)-bend(bijin-plaza.w))/(2*plaza.w);
  const lamps=plazaLamps.slice(0,2).map(([u,d])=>({x:slope*u-d,u}));
  const {min,max,abs}=Math;
  const report={variants:0,umbrellas:0,poses:0,vertices:0,paths:0,gaps:{},where:{}};
  const plinth=flagBase.d-flagBase.l/2;
  const pole=6.63,rail=frontRails[0][0]-.058,end=blocks[0][0];
  const batch=48,matrices=new Float32Array(batch*16),times=new Float32Array(batch);
  const coverage=1+abs(slope);
  for(const close of [false,true])for(let id=0;id<looks;id++){
    const b=new MovingModel();
    pedestrian(b,id,false,false,false,close);
    report.variants++;
    if(b.rainCover)report.umbrellas++;
    const m=b.pos.length;
    bind('position',new Float32Array(b.pos),3);
    bind('limb',new Float32Array(b.skin),3);
    const out=new Float32Array(m*batch);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,output);
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,out.byteLength,gl.STREAM_READ);
    for(const dir of [-1,1])for(let group=0;group<4;group++){
      const person=id+group*looks;
      const a=-9.35+(dir>0?.396:-.33)+person%4*.054;
      const h=(.932+(person%8)*.016)*(id===5||id===2?.977:1);
      const speed=1.02+((dir+5)%5)*.059;
      const frames=Math.ceil(25*hz/speed);
      report.paths++;
      for(let start=0;start<frames;start+=batch){
        const n=min(frames-start,batch);
        for(let j=0;j<n;j++){
          const k=start+j,t=k/hz;
          const p=plazaFile(a,bijin+dir*(-12.5+t*speed),dir);
          const sn=Math.sin(p.yaw)*h,cs=Math.cos(p.yaw)*h;
          matrices.set([cs,0,sn,speed,0,h,0,1/h,-sn,0,cs,person*.032286,
            worldX(p.a,p.s)-origin,pavement(p.a,p.s),bijin-p.s,1],16*j);
          times[j]=t;
        }
        bind('time',times,1,true);bind('instanceMatrix',matrices,16,true);
        gl.beginTransformFeedback(gl.POINTS);
        gl.drawArraysInstanced(gl.POINTS,0,m/3,n);
        gl.endTransformFeedback();
        gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,out,0,n*m);
        if(gl.getError()||gl.isContextLost())throw Error('Cannot read plaza poses');
        report.poses+=n;report.vertices+=n*m/3;
        let lamp=8,barrier=8,guard=8,flag=8;
        for(let i=0;i<n*m;i+=3){
          const u=-out[i+2],x=out[i],y=out[i+1],d=u*slope-x;
          if(abs(u)<3.2){
            // The full bounding box includes the rounded toe of the divider.
            barrier=min(barrier,max(abs(u-.46)-.294,end-d,y-1.478));
          }else{
            const light=lamps[Number(u>0)];
            const r=y<1.834?.243:.099;
            const dx=x-light.x,du=u-light.u;
            lamp=min(lamp,Math.sqrt(dx*dx+du*du)-r);
            guard=min(guard,max(rail-abs(u),abs(d-pole)-.058,y-2.028));
            flag=min(flag,max(abs(u-flagBase.u)-flagBase.w*.5,plinth-d,y-1.36));
          }
        }
        for(const [name,d] of Object.entries({lamp,barrier:barrier/coverage,guard:guard/coverage,flag:flag/coverage})){
          if(d>=(report.gaps[name]??Infinity))continue;
          report.gaps[name]=d;report.where[name]=[person,dir,close,start/hz];
        }
      }
    }
  }
  return report;
}
