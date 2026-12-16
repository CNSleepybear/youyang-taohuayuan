// Bake a single optional snapshot of street life, in its own Blender
// collections. Transform feedback runs the same walking and umbrella
// shader as the player. No skeleton or animation is needed to reopen it.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

export async function freezeLife(page,old,views,folder,south=false){
  const file=old?'old-crowd.bin':'street-life.bin';
  const result=await page.evaluate(async ({old,views,south})=>{
    const T=await import('/dayou/engine.js');
    const {Life}=await import('/town/life.js');
    const {decodeKit}=await import('/town/kit.js');
    const {worldX,bijin,inTown,gate}=await import('/town/plan.js');
    const station=south?gate.s:bijin,axis=south?gate.a:27;
    const {rig}=await import('/town/people.js');
    const gz=await fetch('/town/street.bin.gz');
    const kit=decodeKit(await new Response(gz.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const gl=document.createElement('canvas').getContext('webgl2');
    if(!gl)throw Error('WebGL 2 needed for posed figures');
    const program=gl.createProgram();
    function shader(type,text){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+text);
      gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);
    }
    shader(gl.VERTEX_SHADER,'uniform mat4 instanceMatrix;\nin vec3 position;\nout vec3 posed;\n'+rig+
      '\nvoid main(){vec3 axis=vec3(0.,1.,0.);posed=(instanceMatrix*vec4(animate(position,axis),1.)).xyz;gl_Position=vec4(0.,0.,0.,1.);}');
    shader(gl.FRAGMENT_SHADER,'out vec4 color;void main(){ color=vec4(0.); }');
    gl.transformFeedbackVaryings(program,['posed'],gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const instant=2.76;
    gl.uniform1f(gl.getUniformLocation(program,'time'),instant);
    const actors=[],occupied=[];
    const life=new Life(new T.Scene(),{kit,uni:{},prop:{uniforms:{cloudDay:{value:old?0:1},
      blueHour:{value:0},gardenDrive:{value:new T.Vector2()}}}});
    const put=life.put.bind(life);
    life.put=(model,a,y,s,...values)=>{
      const label=model.name.split(' / ').pop(),vehicle=/^(car|panes)/.test(label);
      const x=worldX(a,s);
      if(Math.abs(s-station)>(south?75:69)||a< -58||a>99)return;
      if(old&&(Math.abs(s-bijin)>12||a<7||a>77))return;
      if(vehicle&&Math.abs(a)<6.5&&Math.abs(s-bijin)<12)return;
      // Keep the static snapshot out of every inspection camera. Visitors
      // are placed once and keep their relative positions between views.
      const margin=vehicle?6.1:south&&/^(cook|prep)/.test(label)?.98:3.09;
      if(views.some(p=>!!p.past===old&&Math.hypot(p.x-x,p.s-s)<margin))return;
      if(!vehicle){
        if(!old&&label.startsWith('walker')&&!inTown(a,s)&&!(south&&s>gate.s+17))return;
        if(occupied.some(p=>Math.hypot(p.x-x,p.s-s)<(old?1.138:.68)))return;
        occupied.push({x,s});
      }
      model.count=0;
      put(model,a,y,s,...values);
      actors.push({g:model.geometry,label,matrix:model.instanceMatrix.array.slice(0,16),vehicle});
    };
    const p={x:worldX(axis,station),s:station,y:2.48};
    life.detail=28;life.range=-100;
    if(!old)for(let j=0;j<instant*30;j++){
      life.traffic({x:-9999,s:0},Math.min(1/30,instant-j/30),j/30);
    }
    life.range=147;
    life.light.start(p.s,axis);
    if(!old){life.traffic(p,0,instant);life.parked(p)}
    life.pedestrians(p,instant,old);
    const n=actors.reduce((sum,item)=>sum+item.g.attributes.position.count,0);
    const m=actors.reduce((sum,item)=>sum+item.g.index.count/3,0);
    const data=new ArrayBuffer((11*n+3*m)*4);
    const coords=new Float32Array(data,0,3*n),uv=new Float32Array(data,12*n,2*n);
    const tint=new Float32Array(data,20*n,3*n),tag=new Float32Array(data,32*n,3*n);
    const tri=new Uint32Array(data,44*n,3*m),ranges=[];
    let start=0,head=0;
    const location=gl.getUniformLocation(program,'instanceMatrix');
    const feedback=gl.createBuffer();
    const inputs=['position','limb'].map(key=>({key,buffer:gl.createBuffer(),index:gl.getAttribLocation(program,key)}));
    gl.enable(gl.RASTERIZER_DISCARD);
    for(const [id,{g,label,matrix,vehicle}] of actors.entries()){
      const size=g.attributes.position.count;
      for(const {key,buffer,index} of inputs){
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,g.attributes[key].array,gl.STREAM_DRAW);
        gl.enableVertexAttribArray(index);
        gl.vertexAttribPointer(index,3,gl.FLOAT,false,0,0);
      }
      gl.uniformMatrix4fv(location,false,matrix);
      gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,feedback);
      gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,size*12,gl.STREAM_READ);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,feedback);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS,0,size);
      gl.endTransformFeedback();
      gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,coords,head*3,size*3);
      if(gl.getError())throw Error('Vertex capture failed '+label);
      uv.set(g.attributes.uv.array,head*2);
      tint.set(g.attributes.tint.array,head*3);
      tag.set(g.attributes.detail.array,head*3);
      const end=start+g.index.count/3;
      ranges.push({object:id,kind:vehicle?'vehicle':'person',item:{id,label},first:start,last:end});
      for(let j=0;j<g.index.count;j++)tri[start*3+j]=g.index.array[j]+head;
      start=end;head+=size;
    }
    if(!coords.every(Number.isFinite)||!coords.every((v,i)=>i%3!==2||Math.abs(v+station)<88))throw Error('Invalid pose');
    window.bakedFigures=new Uint8Array(data);
    return {n,m,ranges,length:data.byteLength};
  },{old,views,south});
  const fd=fs.openSync(path.join(folder,file),'w');
  try{
    for(let start=0;start<result.length;start+=1048576){
      const chunk=await page.evaluate(i=>{
        const end=Math.min(i+1048576,bakedFigures.length);
        let text='';
        for(let k=i;k<end;k+=16384)text+=String.fromCharCode(...bakedFigures.subarray(k,Math.min(k+16384,end)));
        return btoa(text);
      },start);
      fs.writeSync(fd,Buffer.from(chunk,'base64'));
    }
  }finally{fs.closeSync(fd)}
  assert.equal(fs.statSync(path.join(folder,file)).size,result.length);
  console.log(file,result.ranges.length,'posed instances',result.m,'triangles');
  return {file,kind:0,i:0,old,...result};
}
