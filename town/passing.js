// Small local offsets for moving pedestrians. Preserve each stream's route
// and traffic phase. The closest point on the *relative* trajectory lets a
// walker pass behind a person crossing the pavement, or alongside a person
// on the same path. Keep the side already chosen through the encounter.
import {clamp,smooth} from '../dayou/mesh.js';
import {bend,inTown,bijin,gate,postalTurn} from './plan.js';

const radius=.922;
export class Passing{
  slots=new Map();
  begin(p,t){
    this.eye=p;
    this.t=t;
    for(const [id,q] of this.slots)if(t-q.t>.16||q.t>t)this.slots.delete(id);
  }
  move(id,a,s,yaw,pace,life){
    const {t,eye}=this;
    const dx=a+bend(s)-eye.x,dz=s-eye.s,d=Math.hypot(dx,dz);
    if(d>4)return null;
    const prev=this.slots.get(id),dt=prev?t-prev.t:0;
    let x=0,z=0,turn=0,stride=0,passing=0;
    const valid=(x,z)=>inTown(eye.x+dx+x-bend(s+z),s+z)&&life.clear(eye.x+dx+x,s+z);
    const tracked=prev&&Math.hypot(dx-prev.dx,dz-prev.dz)<1.6;
    if(tracked){
      x=prev.x;z=prev.z;
      if(dt>0){
        const u=dx-prev.dx,v=dz-prev.dz,len=Math.hypot(u,v);
        let tx=0,tz=0;
        if(len>dt*.08 && dx*u+dz*v<0){
          const nx=v/len,nz=-u/len;
          const side=dx*nx+dz*nz;
          // Keep the lamp and parapet clear while someone looks over
          // the south railing. Walk around that person on the road side.
          const edge=eye.s<bijin-5.7&&eye.s>bijin-6.65&&a>30&&a<54&&Math.abs(nz)>.53;
          const bias=.116+.82*smooth(1.66,.82,d);
          // At the western end of the postal crossing the guide turns
          // along the kerb. Pass between the guide and the shop windows.
          const west=id.startsWith('west')&&s>postalTurn.stripes-4&&s<gate.s-39
            &&eye.x-bend(eye.s)>gate.a-.16&&Math.abs(nx)>.27;
          const sign=west?-Math.sign(nx):edge?Math.sign(nz):side+(x*nx+z*nz)*bias<0?-1:1;
          const pass=sign*Math.max(0,radius-sign*side)*smooth(3.47,1.12,d);
          tx=pass*nx;tz=pass*nz;
        }
        // The guide briefly stops at the outer railing in the middle bay.
        // Leave space in front or behind before that last outward step.
        // Continue around the person, without trying to pass on the water side.
        if(eye.localWalk&&id.startsWith('bridge')&&eye.s<bijin-4.98&&eye.s>bijin-6.49&&d<2.27){
          const q=eye.x-bend(eye.s);
          if(q>38.62&&q<44.58&&dz<.85){
            passing=prev.passing||Math.sign(dx+x)||1;
            const f=smooth(38.62,40.84,q)*smooth(44.58,42.48,q)*smooth(2.27,1.31,d);
            const room=.91*smooth(.85,.22,dz);
            tx+=(passing*Math.max(0,room-passing*dx)-tx)*f;
            tz+=(Math.max(0,.94-dz)*smooth(41.14,41.93,q)-tz)*f;
          }
        }
        const follow=Math.min(1,dt*7.4,1.21*dt/Math.max(.001,Math.hypot(tx-x,tz-z)));
        x+=(tx-x)*follow;z+=(tz-z)*follow;
      }
    }
    const r=Math.hypot(dx+x,dz+z);
    if(r<.807){
      const angle=r>.002?Math.atan2(dz+z,dx+x):-yaw;
      x=.807*Math.cos(angle)-dx;
      z=.807*Math.sin(angle)-dz;
    }
    if((x||z)&&!valid(x,z)){
      // If a column or a tree blocks the preferred line, fan out on both
      // sides of the viewer. Never place a pedestrian through a shopfront.
      let cost=Infinity,bx=0,bz=0;
      const angle=Math.atan2(dz+z,dx+x);
      // Prefer a small slide along an obstacle to a switch of sides.
      for(let i=0;i<160;i++){
        const theta=angle+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/80;
        const u=Math.max(r,.807)*Math.cos(theta)-dx;
        const v=Math.max(r,.807)*Math.sin(theta)-dz;
        const step=Math.hypot(u-x,v-z);
        if(step>cost)break;
        const c=step+Math.hypot(u,v)*.096;
        if(c<cost&&Math.hypot(u,v)<1.63&&valid(u,v)){cost=c;bx=u;bz=v}
      }
      x=bx;z=bz;
    }
    // The approach to the railing has two simultaneous turns. Limit the
    // resulting speed in world coordinates rather than limiting each offset
    // independently. Keep the original clearance when projecting the step.
    if(tracked&&dt>0){
      const fromX=prev.worldX-eye.x-dx,fromZ=prev.s-s;
      const dist=Math.hypot(x-fromX,z-fromZ);
      const cap=2.18*dt;
      if(dist>cap){
        let u=fromX+(x-fromX)*cap/dist,v=fromZ+(z-fromZ)*cap/dist;
        const gap=Math.hypot(dx+u,dz+v);
        if(gap<.807&&gap>.001){
          u=(dx+u)*.807/gap-dx;
          v=(dz+v)*.807/gap-dz;
        }
        if(gap>.001&&valid(u,v)){x=u;z=v}
      }
    }
    // Measure only the change caused by sidestepping. A change to the
    // animation speed itself would rescale the entire global clock, popping
    // the foot pose. Accumulate extra stride distance and ease back to phase
    // once the pedestrian has passed the camera.
    if(tracked){
      turn=prev.turn;stride=prev.stride;
      if(dt>0){
        const u=(x-prev.x)/dt,v=(z-prev.z)/dt,c=Math.cos(yaw),w=Math.sin(yaw);
        const forward=pace+w*u+c*v,side=c*u-w*v;
        const target=clamp(Math.atan2(side,Math.max(.24,forward)),-.81,.81);
        turn+=clamp((target-turn)*(1-Math.exp(-dt*9.3)),-dt*2.64,dt*2.64);
        stride=clamp(stride+dt*clamp(Math.hypot(forward,side)-pace,-.81,1.12),-.47,.47);
      }
    }
    this.slots.set(id,{x,z,t,dx,dz,turn,stride,passing,worldX:eye.x+dx+x,s:s+z});
    const retain=1-smooth(2.42,4,d);
    return x||z||turn||stride?{a:eye.x+dx+x-bend(s+z),s:s+z,yaw:yaw+turn*retain,stride:stride*retain}:null;
  }
}
