import {clamp,mix} from './mesh.js';
import {moveOnPath,ground} from './route.js';
import {climb,deckHeight} from '../town/overpass.js';

// Input deltas are relative to the player, not the panorama. Keep the
// simulation independent of rendering so it can be tested at low frame rates.
export class Walker {
  constructor(pose){this.reset(pose)}
  reset(pose){
    this.yaw=pose.yaw;this.pitch=pose.pitch;
    this.vx=this.vs=0;
    this.walking=false;
  }
  look(dx,dy){
    this.yaw+=dx;
    this.pitch=clamp(this.pitch-dy,-1.39,1.39);
  }
  step(p,dt,right,forward,fast){
    const amount=Math.hypot(right,forward);
    if(amount>.02)this.walking=true;
    const turns=1-Math.exp(-32*dt);
    p.yaw=mix(p.yaw,this.yaw,turns);
    p.pitch=mix(p.pitch,this.pitch,turns);
    if(!this.walking)return 0;
    const speed=(fast?3.62:1.76)/Math.max(1,amount);
    const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
    const k=amount>.02?12:23;
    const decay=Math.exp(-k*dt),integral=(1-decay)/k;
    const vx=(sin*forward+cos*right)*speed,vs=(cos*forward-sin*right)*speed;
    const dx=vx*dt+(this.vx-vx)*integral,ds=vs*dt+(this.vs-vs)*integral;
    this.vx=mix(vx,this.vx,decay);this.vs=mix(vs,this.vs,decay);
    const x=p.x,s=p.s;
    if(!climb(p,dx,ds))[p.x,p.s]=moveOnPath(x,s,dx,ds,p.past);
    if(!p.deck&&this.canStand&&p.s< -198&&!this.canStand(p.x,p.s)&&this.canStand(x,s)){
      if(this.canStand(x,p.s))p.x=x;
      else if(this.canStand(p.x,s))p.s=s;
      else {p.x=x;p.s=s}
    }
    const level=p.deck?deckHeight(p.s,p.deck):ground(p.s,p.x,p.past);
    p.y=mix(p.y,level+1.58,1-Math.exp(-dt*13));
    return Math.hypot(p.x-x,p.s-s);
  }
}
