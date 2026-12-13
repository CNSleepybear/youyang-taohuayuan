import {smooth} from './mesh.js';
import {bridge} from './route.js';

// Synthesized creek, filtered air, impulse tail, drips and two footfall materials.
// The audio graph is created only after a gesture on the sound control.
export class Ambience {
  active=false;
  build(context=new AudioContext()){
    const ctx=this.ctx=context,master=this.master=ctx.createGain();
    master.gain.value=0;
    master.connect(ctx.destination);
    const work=ctx.createBuffer(1,ctx.sampleRate*7,ctx.sampleRate);
    const data=work.getChannelData(0);
    for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*.78;
    this.noise=work;
    const tail=ctx.createBuffer(2,ctx.sampleRate*2,ctx.sampleRate);
    for(let j=0;j<2;j++) {
      const a=tail.getChannelData(j);
      for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.exp(-i/(ctx.sampleRate*.34));
    }
    const convolver=ctx.createConvolver();
    convolver.buffer=tail;
    this.cave=ctx.createGain();
    this.cave.connect(convolver).connect(master);
    const layer=(hz,q,gain,pan)=>{
      const source=ctx.createBufferSource(),b=ctx.createBiquadFilter(),g=ctx.createGain(),p=ctx.createStereoPanner();
      source.buffer=work;source.loop=true;
      p.pan.value=pan;
      b.type='bandpass';b.frequency.value=hz;b.Q.value=q;g.gain.value=gain;
      source.connect(b).connect(g).connect(p).connect(master);
      source.start(0,Math.random()*4);
      return g.gain;
    };
    this.water=layer(1600,.79,.065,.42);
    this.wind=layer(265,.61,.166,-.21);
    layer(4910,1.66,.029,.31);
    layer(615,.54,.08,-.43);
    this.dripAt=0;
    this.stepAt=0;
  }
  async toggle(){
    if(!this.ctx)this.build();
    await this.ctx.resume();
    this.active=!this.active;
    this.mute(document.hidden);
    return this.active;
  }
  mute(muted){
    if(this.ctx)this.master.gain.setTargetAtTime(this.active&&!muted?.41:0,this.ctx.currentTime,.14);
  }
  pulse(freq,to,volume,duration,noise=false,pan=0,at=this.ctx.currentTime){
    const c=this.ctx,t=at,node=noise?c.createBufferSource():c.createOscillator();
    const g=c.createGain(),p=c.createStereoPanner();
    if(noise){
      node.buffer=this.noise;
      const b=c.createBiquadFilter();
      b.type='lowpass';b.frequency.value=freq;node.connect(b).connect(g);
      node.start(t,Math.random()*4);
    }else{
      node.frequency.value=freq;node.frequency.exponentialRampToValueAtTime(to,t+duration);
      node.connect(g);node.start();
    }
    p.pan.value=pan;
    g.gain.value=0;g.gain.linearRampToValueAtTime(volume,t+.008);
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    g.connect(p);p.connect(this.master);p.connect(this.cave);
    node.stop(t+duration);
  }
  update(pos,speed){
    if(!this.active)return;
    const inside=smooth(-8,18,pos)*smooth(192,165,pos),t=this.ctx.currentTime;
    this.cave.gain.setTargetAtTime(.08+inside*.87,t,.17);
    this.water.setTargetAtTime(.047+.025*Math.sin(.6*t)+inside*.039,t,.13);
    this.wind.setTargetAtTime(.131+.046*Math.sin(.38*t)+.074*inside,t,.2);
    if(inside>.25&&t>this.dripAt){
      this.pulse(620+Math.random()*600,1690,.023,.162,false,Math.random()*1.7-.85);
      this.dripAt=t+1.12+Math.random()*4.17;
    }
    if(speed>.35&&t>this.stepAt){
      this.stepAt=t+Math.max(.32,.89/speed);
      const wood=bridge(pos);
      this.pulse(wood?379:763,0,.18,.23,true);
      this.pulse(wood?139:95,54,wood?.055:.021,.167);
    }
  }
}
