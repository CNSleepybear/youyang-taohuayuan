// A small free-walk stress test for places a through route never enters.
// Steer the actual Walker with the same input axes and vehicle checks as
// dayou/main.js. Do not teleport between samples or skip the step damping.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),sharp=require('sharp');
const url='http://127.0.0.1:'+(Number(process.env.PORT)||7187)+'/';
const mobile=process.argv.includes('--mobile');
const selected=process.argv.slice(2).filter(s=>!s.startsWith('-'));
const out=path.resolve(process.env.OUT||'stills',mobile?'footpaths-mobile':'footpaths');
const width=mobile?390:848,height=mobile?844:477;

(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
  try{
    const errors=[];
    const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
    await require('./offline.cjs')(page,url);
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.url())});
    await page.goto(url+'?test&q='+(mobile?'low':'high'));
    await page.waitForFunction(()=>window.ready,null,{timeout:60000});
    const routes=await page.evaluate(async()=>{
      const {red}=await import('/town/hongjun-plan.js');
      const {inn,hostel}=await import('/town/inn-plan.js');
      const {entryPoint,store,comfort}=await import('/town/trading-plan.js');
      const {avenueside}=await import('/town/avenue-plan.js');
      const {parcelOffset,bijin,spring,griddle,gate,archways}=await import('/town/plan.js');
      const {landing,lastStone,stoneX,stoneZ}=await import('/town/landing.js');
      const relative=(s,P)=>P.map(([x,u])=>[x,s+u]);
      const rigid=(t,P)=>P.map(([x,u])=>[x+parcelOffset(t,u),t.s+u]);
      const stairs=Array.from({length:13},(_,i)=>[stoneX(i),stoneZ(i)]);
      const terminal=(s,side,road)=>relative(s,[
        [9.69,-27.523],[13.762,-23.638],[13.745,-13.87],[14.227,-9.838],[19.713,-8.618],[21.978,-8.651],
        [22.161,-6.193],[22.427,.139],[22.407,5.153],[21.536,9.553],[18.91,11.54],[18.86,18.961],
        [18.883,23.458],[14.565,23.997],[10.012,21.956]
      ].map(([d,u])=>[road+side*(d+(side>0&&d>20?.95:0)),-side*u]));
      const out={
        southGate:relative(gate.s,[
          [-8.16,-20.24],[gate.a+archways[0][0],-11.21],[gate.a+archways[0][0],-5.87],[gate.a+archways[0][0],1.15],
          [gate.a+archways[0][0],8.14],[gate.a,8.11],[gate.a,4.41],[gate.a,0],[gate.a,-7.62],[gate.a,-10.38],
          [gate.a+archways[2][0],-10.43],[gate.a+archways[2][0],-6.77],[gate.a+archways[2][0],4.11],
          [gate.a+archways[2][0],8.661],[gate.a,9.76],[gate.a,18.971]]),
        plaza:relative(bijin,[[-7.386,2.381],[-11.776,2.445],[-21.872,2.41],[-28.174,2.423],[-31.386,2.496],[-31.414,-1.367],
          [-35.48,-1.307],[-39.282,-1.783],[-39.32,-6.233],[-35.262,-6.881],[-34.633,-3.963],[-36.577,-1.553],[-52.028,-1.384],
          [-58.317,-1.363],[-58.611,2.76],[-48.045,2.737],[-34.726,2.194],[-22.739,2.245],[-10.973,2.171],[-7.41,2.221]]),
        comfort:rigid(comfort,[[-9.814,-11.844],[-10.137,-5.313],[-10.264,5.457],[-10.278,10.972],[-10.786,14.717],[-15.864,14.93],[-21.217,14.414],[-23.114,15.924],[-28.279,14.181],[-32.441,14.527],[-32.721,16.874],[-23.581,17.261],[-14.171,16.739],[-9.357,15.272]]),
        jiahui:rigid(store,[[9.354,-7.842],[10.217,-11.876],
          ...[-9.582,-7.622,-6.511,-5.437,-3.213,-.682,2.104,.671,-3.417,-5.423,-7.388,-9.462]
            .map(f=>entryPoint(f,0)),[9.264,-13.961],[9.197,-8.876],[9.182,-2.441],[9.416,6.924]]),
        hostel:rigid(hostel,[[-9.21,-4.493],[-9.682,-.721],[-15.136,-.749],[-20.686,-.673],[-24.484,-.712],[-29.872,.181],[-31.061,3.942],[-32.543,.149],[-34.227,-1.386],[-34.091,1.357],[-30.522,.381],[-25.396,-.946],[-20.413,-.914],[-14.094,-.371],[-9.233,-.258]]),
        foyer:rigid(inn,[[9.377,-16.992],[10.92,-17.142],[12.777,-16.962],[16.166,-16.758],[15.441,-9.448],[15.571,-5.234],[15.587,-3.912],[15.576,-2.777],[15.571,-1.006],[15.67,1.968],[15.83,3.06],[16.266,1.051],[16.032,-1.737],[15.613,-2.641],[15.587,-4.187],[14.101,-5.521],[12.241,-5.297],[10.282,-5.356],[9.36,-6.234]]),
        southBus:terminal(-2885,-1,0),northBus:terminal(-681,1,84),
        dancers:relative(red.s,[[9.42,-21.372],[12.98,-21.361],[17.681,-21.404],[18.335,-14.821],[17.639,-9.278],[11.823,-9.24],[11.827,-6.085],[11.831,-1.276],[17.491,-1.31],[23.403,-1.346],[23.407,-6.731],[23.392,-9.616],[25.079,-9.728],[28.29,-10.317]]),
        primary:relative(-1109,[[91.38,18.7],[91.38,15.057],[91.38,9],[91.38,6],[91.38,1.73],[91.38,.017],[84,.01],[76.621,0],[76.621,-2.94],[76.621,-9],[76.621,-14.77],[76.621,-16.776],[74.612,-19.577]]),
        flying:relative(-2805.58,[[7.365,-16.891],[7.38,-11.102],[7.38,-8.61],[7.38,-1.011],[7.38,-.021],[-1.741,-.021],[-7.39,-.051],[-7.39,1.615],[-7.39,7.74],[-7.39,13.14],[-7.39,16.541],[-9.113,17.621]]),
        yudu:relative(bijin,[[26,5.034],[37,5.034],[47,5.034],[57,5.034],[73.33,5.034],[78,5.167],[85,5.128],[90.3,5.37],[94.63,6.4],[97.66,6.44],[93.694,6.45],[93.3,17.52]]),
        breakfast:rigid(griddle,[[22.94,-11.06],[22.79,-.223],[25.784,-.206],[27.78,-.203],[27.819,-3.359],[27.784,-.204],[29.678,-.214],[27.82,-.228],[24.412,-.2],[22.768,-.24]]),
        well:rigid(spring,[[93.565,.268],[97.68,.036],[102.37,-.11],[104.83,-2.27],[109.97,-2.321],[111.31,-1.34],[111.42,1.243],[110.24,2.081],[105.31,2.087],[104.78,1.19],[102.67,.287],[94.411,.02]]),
        steps:[...relative(landing.s,[[10.74,0],[16.49,0],[19.761,0],[19.84,landing.line],[22.18,landing.line],[28.91,landing.line]]),
          ...stairs,...stairs.slice(0,-1).reverse(),[29.21,stoneZ(0)],[18.13,stoneZ(0)]],
        terrace:rigid(avenueside.find(t=>t.name==='土家八千'),[[93,26.72],[93.15,3.854],[95,3.21],[99.412,1.893],[100.229,-14.241],[100.414,-21.65],[99.911,.047],[93.739,-.89]]),
        minzu:relative(-2782,[[-9.422,-40.98],[-9.51,-32.153],[-9.485,-23.582],[-9.547,-10.232],[-9.578,-6.359],[-9.688,-.745],[-13.933,.113],[-13.862,4.667],[-11.732,4.451],[-9.391,3.469],[-9.315,-3.31],[-9.487,-6.726],[-8.138,-6.941],[-7.579,-7.793],[-7.387,-9.63],[-7.38,-15.16],[-7.381,-18.27],[-7.378,-23.593],[.127,-23.554],[7.378,-23.579],[7.383,-20.572],[7.386,-12.492],[7.393,-7.554],[9.245,-6.501]]),
        arbour:relative(-535,[[-9.463,-25.143],[-9.321,-19.552],[-14.26,-19.533],[-17.541,-19.361],[-19.707,-20.687],[-21.296,-18.789],[-23.336,-17.482],[-23.427,-15.586],[-21.517,-14.274],[-21.522,-12.057],[-18.795,-10.374],[-15.829,-10.191],[-12.568,-10.26],[-9.63,-10.257]]),
        fitness:relative(-535,[[-9.582,-5.767],[-12.464,-4.3],[-13.113,4.443],[-12.07,8.932],[-17.647,9.058],[-19.386,13.927],[-19.598,18.337],[-19.617,20.929],[-21.636,21.034],[-23.502,21.317],[-23.536,24.542],[-18.285,24.702],[-17.68,22.029],[-9.3,21.932]]),
        garden:relative(-2717.05,[[-9.626,21.13],[-9.391,-.039],[-12.819,-.129],[-9.739,-.038],[-9.236,-14.53]]),
      };
      return out;
    });
    const record={};
    for(const name of selected.length?selected:Object.keys(routes)){
      assert(routes[name],name);
      const run=await page.evaluate(async([name,points])=>{
        const {Walker}=await import('/dayou/walk.js');
        const {flyovers,rampBottom,deckHeight}=await import('/town/overpass-plan.js');
        const {inTown,cityPose,lateral}=await import('/town/plan.js');
        const {reconnect,passable}=await import('/town/rejoin.js');
        const {routes,nearestRoute}=await import('/town/journey.js');
        const list=points.map(([a,s])=>{
          const p=cityPose(a,s);
          if(name==='primary'||name==='flying'||name==='minzu'&&a> -8.149){
            const f=flyovers.find(f=>Math.abs(s-f)<rampBottom);
            if(f)Object.assign(p,{y:deckHeight(s,f)+1.58,deck:f});
          }
          return p;
        });
        const eye={...list[0],fov:62,pitch:-.036,town:true};
        const summary=()=>[lateral(eye).toFixed(2),eye.s.toFixed(2),eye.y.toFixed(2)].join(',');
        const samples=[],frames=[];
        const yaw=(a,b)=>Math.atan2(b.x-a.x,b.s-a.s);
        eye.yaw=yaw(eye,list[1]);
        const keys=new Walker(eye);
        keys.canStand=(x,s)=>scene.town.life.clear(x,s);
        const dt=1/18,canvas=document.getElementById('world');
        let frame=0,stalls=0,maxStep=0,maxSlope=0,distance=0;
        const snap=()=>frames.push(canvas.toDataURL('image/jpeg',.911).split(',')[1]);
        await scene.town.lights.ready(eye);
        scene.first=true;scene.draw(eye,0);snap();
        if(!passable(eye))return {error:'invalid start '+summary(),frames};
        for(const [idx,target] of list.slice(1).entries()){
          let prev=1e9,wait=0;
          const fail=message=>{snap();return {error:message+' '+name+' at '+summary()+' -> '+points[idx+1],frames}};
          if(!passable(target))return fail('invalid goal');
          for(let i=0;i<1484;i++){
            const h=eye.y;
            const remain=Math.hypot(target.x-eye.x,target.s-eye.s);
            if(remain<.082)break;
            const want=yaw(eye,target);
            const delta=want-keys.yaw;
            const angle=Math.atan2(Math.sin(delta),Math.cos(delta));
            keys.look(Math.max(-.18,Math.min(.18,angle)),0);
            const heading=want-eye.yaw;
            const thrust=Math.min(1,remain*2.355)*Math.max(.21,Math.cos(angle));
            const moved=keys.step(eye,dt,thrust*Math.sin(heading),thrust*Math.cos(heading),false);
            maxStep=Math.max(moved,maxStep);maxSlope=Math.max(Math.abs(eye.y-h),maxSlope);
            distance+=moved;frame++;
            if(!passable(eye)||(!eye.deck&&!inTown(lateral(eye),eye.s)))return fail('collision');
            if(Math.abs(prev-remain)<.001)wait++;else wait=0;
            if(wait>7)stalls++;
            prev=remain;
            if(wait>18*48||i===1483)return fail('stalled');
            scene.draw(eye,dt);
          }
          if(list.length<16||idx%4===0||idx===list.length-2)snap();
          samples.push(summary());
        }
        const join=reconnect(eye,routes[nearestRoute(eye,'town')]);
        if(join===false)return {frames,error:'no guided exit at '+summary()};
        if(join)for(let d=0;d<join.length;d+=.05){
          if(!passable(join.view(d)))return {frames,error:'invalid exit at '+summary()};
        }
        return {frames,samples,frame,distance,stalls,maxStep,maxSlope};
      },[name,routes[name]]);
      const {frames,...info}=run;
      const count=mobile?4:2,w=mobile?158:368,h=Math.round(w*height/width);
      const layers=await Promise.all(frames.map(async(s,i)=>{
        const data=Buffer.from(s,'base64');
        fs.writeFileSync(path.join(out,name+'-'+i+'.jpg'),data);
        return {input:await sharp(data).resize(w,h).toBuffer(),left:w*(i%count),top:h*Math.floor(i/count)};
      }));
      await sharp({create:{width:count*w,height:h*Math.ceil(frames.length/count),channels:3,background:'#141720'}})
        .composite(layers).jpeg({quality:89}).toFile(path.join(out,name+'.jpg'));
      record[name]=info;
      console.log(name,info.error||[info.frame+' frames',info.distance.toFixed(1)+'m',info.stalls+' held frames','max step '+info.maxStep.toFixed(3)].join(' '));
    }
    fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(record,null,2));
    for(const info of Object.values(record)){
      assert(!info.error,info.error);assert(info.maxStep<.113&&info.maxSlope<.089,'motion discontinuity');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS free walk and return');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

