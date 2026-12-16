// Capture positions from the very same GLSL animation used in the viewer.
// Sample the full sleeves and bags against handrails, pickets and newels.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const url='http://127.0.0.1:'+(process.env.PORT||7187)+'/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage();
    await require('./offline.cjs')(page,url);
    // Only modules and a separate transform feedback context are required.
    await page.goto(url+'town/stairwalk.js');
    const gate=process.argv.includes('--gate'),plaza=process.argv.includes('--plaza');
    const report=await page.evaluate(async({hz,gate,plaza})=>{
      const {MovingModel,pedestrian,rig}=await import('/town/people.js');
      const {stairPaths,sampleStair}=await import('/town/stairwalk.js');
      const {flyover}=await import('/town/footbridge.js');
      const {Blocks}=await import('/town/mesh.js');
      const {bend}=await import('/town/plan.js');
      const gl=document.createElement('canvas').getContext('webgl2');
      const program=gl.createProgram();
      function add(kind,source){
        const sh=gl.createShader(kind);
        gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+source);
        gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
        gl.attachShader(program,sh);
      }
      add(gl.VERTEX_SHADER,'in vec3 position; in mat4 instanceMatrix; out vec3 result;\n'+
        rig.replace('uniform float time;','in float time;')+
        '\nvoid main(){vec3 n=vec3(0.,1.,0.);result=(instanceMatrix*vec4(animate(position,n),1.)).xyz;gl_Position=vec4(0.,0.,0.,1.);}');
      add(gl.FRAGMENT_SHADER,'out vec4 col; void main(){col=vec4(1.);}');
      gl.transformFeedbackVaryings(program,['result'],gl.INTERLEAVED_ATTRIBS);
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.enable(gl.RASTERIZER_DISCARD);
      const output=gl.createBuffer(),inputs={};
      function bind(name,data,n,instance=false){
        const location=gl.getAttribLocation(program,name);
        gl.bindBuffer(gl.ARRAY_BUFFER,inputs[name]??=gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW);
        for(let i=0;i<(n===16?4:1);i++){
          const id=location+i;
          gl.enableVertexAttribArray(id);
          gl.vertexAttribPointer(id,Math.min(n,4),gl.FLOAT,false,n*4,i*16);
          gl.vertexAttribDivisor(id,+instance);
        }
      }
      if(plaza){
        const {checkPlaza}=await import('/tools/plaza-passage.js');
        return checkPlaza({gl,output,bind,hz});
      }
      if(gate){
        const {checkUmbrellas}=await import('/tools/gate-canopies.js');
        return checkUmbrellas({gl,output,bind,hz});
      }
      const result=[];
      for(const path of stairPaths()){
        const {plan}=path,f=plan.s,origin=plan.road+bend(f),parts=[];
        function segment(a,b,radius){
          const x=a[0]+bend(a[2])-origin,y=a[1],z=f-a[2];
          const dx=b[0]+bend(b[2])-origin-x,dy=b[1]-y,dz=f-b[2]-z;
          const inv=1/(dx*dx+dy*dy+dz*dz);
          parts.push({x,y,z,dx,dy,dz,inv,radius});
        }
        class Structure extends Blocks{
          pole(a,b,r){if(r<.07)segment(a,b,r)}
          beam(a,b,w,h){
            if(w<.084&&h<.084)segment(a,b,.5*Math.hypot(w,h));
          }
        }
        flyover({b:new Structure(),far:false},f);
        if(parts.length<500)throw Error('Missing rails');
        function distance(list,x,y,z,limit=Infinity){
          for(let i=0;i<list.length;i++){
            const p=list[i],dx=x-p.x,dy=y-p.y,dz=z-p.z;
            const k=Math.min(1,Math.max(0,(dx*p.dx+dy*p.dy+dz*p.dz)*p.inv));
            const u=dx-k*p.dx,v=dy-k*p.dy,w=dz-k*p.dz;
            limit=Math.min(limit,Math.sqrt(u*u+v*v+w*w)-p.radius);
          }
          return limit;
        }
        const temporary=[null],nearby=[];
        for(const close of [true,false]){
          const b=new MovingModel(),pos=[],limb=[];
          pedestrian(b,path.id,false,'stairs',true,close);
          for(let i=0;i<b.pos.length;i+=3)if(Math.abs(b.skin[i])===4){
            pos.push(...b.pos.slice(i,i+3));
            limb.push(...b.skin.slice(i,i+3));
          }
          if(pos.length<30)throw Error('No arm vertices');
          bind('position',new Float32Array(pos),3);
          bind('limb',new Float32Array(limb),3);
          const frames=Math.ceil(path.period*hz),batch=128;
          const times=new Float32Array(batch),matrices=new Float32Array(batch*16);
          const out=new Float32Array(batch*pos.length);
          gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,output);
          gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,out.byteLength,gl.STREAM_READ);
          let gap=Infinity,at=0;
          for(let start=0;start<frames;start+=batch){
            const n=Math.min(batch,frames-start);
            for(let j=0;j<n;j++){
              const p=sampleStair(path,times[j]=(start+j)/hz);
              const sn=Math.sin(p.yaw)*p.scale,cs=Math.cos(p.yaw)*p.scale;
              matrices.set([cs,0,sn,p.right.y, 0,p.scale,0,p.right.z, -sn,0,cs,p.left.y,
                p.a+bend(p.s)-origin,p.y,f-p.s,p.left.z],16*j);
            }
            bind('time',times,1,true);bind('instanceMatrix',matrices,16,true);
            gl.beginTransformFeedback(gl.POINTS);
            gl.drawArraysInstanced(gl.POINTS,0,pos.length/3,n);
            gl.endTransformFeedback();
            gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,out,0,n*pos.length);
            if(gl.getError()||gl.isContextLost())throw Error('WebGL transform feedback');
            for(let j=0;j<n;j++){
              const k=j*16+12;
              nearby.length=0;
              for(const part of parts){
                temporary[0]=part;
                if(distance(temporary,matrices[k],matrices[k+1]+1,matrices[k+2])<1.32)nearby.push(part);
              }
              for(let i=j*pos.length;i<(j+1)*pos.length;i+=3){
                const d=distance(nearby,out[i],out[i+1],out[i+2],gap);
                if(d<gap){gap=d;at=times[j]}
              }
            }
          }
          result.push({name:plan.name,id:path.id,close,frames,vertices:frames*pos.length/3,gap,at});
        }
      }
      return result;
    },{hz:Number(process.env.HZ||24),gate,plaza});
    if(plaza){
      console.log(report);
      assert(report.variants>=36&&report.umbrellas>=14&&report.paths>=288);
      assert(Object.values(report.gaps).every(d=>Number.isFinite(d)&&d>.006),'Pose too close to a plaza fixture');
      return;
    }
    if(gate){
      console.log(report);
      assert(report.variants>=14&&report.files===4&&report.gap>.012&&report.stall>.012,'Umbrella clearance');
      assert(report.ladle.clear>.005&&report.ladle.min<-.005&&report.ladle.max>.005,'Ladle motion');
      return;
    }
    for(const row of report)console.log(row.name,row.id,row.close?'near':'far',(row.gap*1e3).toFixed(1)+' mm',row.at.toFixed(3)+' s');
    const total=key=>report.reduce((n,q)=>n+q[key],0);
    assert(report.length===20&&report.every(r=>r.gap>.005&&Number.isFinite(r.gap)),'Arm or bag too close to rail');
    console.log('PASS',total('frames'),'poses',total('vertices'),'vertex samples');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
