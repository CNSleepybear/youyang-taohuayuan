// Optional offline generator. The two WebP outputs ship with the walkthrough.
// Run from the project root with @napi-rs/canvas and sharp installed.
const {createCanvas} = require('@napi-rs/canvas');
const sharp = require('sharp');
const W=2048,H=2048;
const canvas=createCanvas(W,H), ctx=canvas.getContext('2d');
const {sin,cos,PI}=Math;
let seed=941;
function random(a=0,b=1){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
function ink(r,g,b,light=1){
  ctx.fillStyle=ctx.strokeStyle='rgb('+[r,g,b].map(x=>Math.max(0,Math.min(255,Math.round(x*light)))).join(',')+')';
}
function line(x,y,a,b,w){
  ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();
}
function leaf(x,y,a,l,w,lum,variant=0){
  const px=cos(a)*l,py=sin(a)*l,wx=-sin(a)*w,wy=cos(a)*w;
  for(let s of [-1,1]){
    const g=variant===1?[158,163,72]:variant===2?[84,135,54]:[112,150,63];
    ink(...g,lum*(s===1?.8:1.12));
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.bezierCurveTo(x+.23*px+s*wx,y+.23*py+s*wy,x+.55*px+s*wx,y+.55*py+s*wy,x+px,y+py);
    ctx.closePath();ctx.fill();
  }
}
function cluster(x,y,rx,ry,n,size,brightness,type){
  const shade=random(.73,1.12);
  for(let i=0;i<n;i++){
    let t=random(0,PI*2),r=Math.sqrt(random()),dx=r*cos(t),dy=r*sin(t);
    const l=size*random(.33,1.17);
    leaf(x+rx*dx,y+dy*ry,random(0,PI),l,l*random(.21,.46),
      shade*brightness*(.92-dy*.33)*random(.53,1.48),type);
  }
}
function tree(w,h,t){
  const center=w*.5;
  const trunk=y=>center+sin(y*.015)*w*.017+y*.051;
  for(let j=0;j<55;j++){
    let y=h*.93*j/55;
    ink(90,73,48,random(.69,1.04));
    line(trunk(y),h-y,trunk(y+14),h-y-14,1+w*.029*(1-j/55));
  }
  for(let j=0;j<72;j++){
    const z=.21+.72*j/72, y=h*(1-z), x=trunk(z*h);
    const r=.36*w*Math.pow(sin((z-.16)*3.67),.51),dx=(j%2?1:-1)*random(.28,1.13)*r;
    const dy=-h*random(.02,.115);
    ink(71,59,39,.98);
    line(x,y,x+dx*.45,y+dy*.44,4.3*(1-z)+.7);
    line(x+dx*.45,y+dy*.44,x+dx,y+dy,2);
    for(let i=0;i<5;i++){
      const f=random(.3,1.08), px=x+f*dx,py=y+dy*f+random(-26,17);
      cluster(px,py,random(.051,.093)*w,random(17,42),58,random(9,17),(.75+.31*z),t);
    }
  }
}
function grass(w,h){
  for(let i=0;i<615;i++){
    const x=random(.04,.96)*w,dx=random(-.23,.23)*w;
    const y=h*(1-random(.14,.84)*(.72+.28*sin(12*x/w)));
    ink(128,161,66,random(.46,1.46));
    ctx.beginPath();ctx.moveTo(x,h);
    ctx.quadraticCurveTo(x+dx*.21,y-34,x+dx,y);
    ctx.quadraticCurveTo(x+dx*.21+random(4,12),y-28,x+random(2,11),h);
    ctx.fill();
  }
}
function branch(w,h,t){
  const ivy=t===9;
  for(let i=0;i<(ivy?12:12);i++){
    const x=ivy?random(.13,.87)*w:w*.47+random(-85,85);
    const y=ivy?random(27,85):h*.91,dx=ivy?random(-84,84):random(-.42,.45)*w;
    const dy=ivy?random(.14,.9)*h:random(-.75,-.15)*h;
    for(let j=1;j<=8;j++){
      let f=j/8,px=x+dx*f,py=y+dy*f-22*sin(3.14*f);
      ink(83,84,32,random(.76,1.37));
      line(px,py,x+dx*(f-.125),y+dy*(f-.125)-22*sin(3.14*(f-.125)),4.8-3.5*f);
      let a=ivy?random(.32,2.82):random(-2.97,-.15);
      let sx=px+cos(a)*random(15,51),sy=py+sin(a)*random(17,52);
      line(px,py,sx,sy,2);
      for(let k=0;k<6;k++){
        const q=random(.17,1.22);
        const l=random(12,ivy?43:36),v=a+(k%2?1:-1)*random(.35,1.65);
        leaf(px+(sx-px)*q,py+(sy-py)*q,v,l,l*random(.24,.54),random(.58,1.54)*(1.16-.24*py/h),ivy?2:t===7?0:1);
      }
    }
  }
}
async function generate(){
  const {noise,smooth,fit}=await import('../dayou/mesh.js');
  const rects=[[.009,.67,.218,.326],[.24,.669,.381,.329],[.628,.669,.366,.329],
    [.005,.507,.486,.15],[.506,.504,.488,.158],[.006,.342,.487,.149],
    [.51,.34,.48,.153],[.006,.174,.451,.155],[.468,.174,.53,.155],
    [.005,.004,.448,.167],[.487,.004,.504,.166]];
  for(const [t,[u,v,w,h]] of rects.entries()){
    ctx.save();ctx.translate(u*W,(1-v-h)*H);
    ctx.beginPath();ctx.rect(4,4,w*W-8,h*H-8);ctx.clip();
    if(t<3)tree(w*W,h*H,t===0?2:t===1?0:1);
    else if(t<7)grass(w*W,h*H);
    else branch(w*W,h*H,t);
    ctx.restore();
  }
  await sharp(canvas.toBuffer('image/png')).webp({quality:91,alphaQuality:95}).toFile('dayou/maps/foliage.webp');
  // Fractal landscape with sloped limestone bands and a second, wooded ridge.
  const width=2880,height=960,buf=Buffer.alloc(width*height*3);
  const profile=[[0,.28],[.16,.36],[.27,.50],[.32,.34],[.39,.29],[.46,.39],[.498,.45],[.55,.29],[.633,.19],[.69,.34],[.79,.23],[1,.45]];
  function fbm(x,y){
    let amp=.63,s=0;
    for(let k=0;k<7;k++){s+=amp*noise(x,y);x=x*2.13+12.84;y=y*2.075-4.3;amp*=.55}
    return s;
  }
  for(let x=0;x<width;x++){
    const u=x/width;
    const ridge=fit(profile,u)+.062*fbm(x/170,52)+.009*fbm(x/9,7);
    const near=.68+.081*sin(25*u)+.099*fbm(x/250,14)+.014*noise(x*.37,7.);
    for(let y=0;y<height;y++){
      const v=y/height;
      let l=fbm(x/411,y/71)*19+random(-1.3,1.3),r=159+104*v+l,g=180+79*v+l,b=199+56*v+l;
      if(v>ridge){
        const face=fbm(x/119,y/76),growth=fbm(x/6,y/7),grain=fbm(x/21,y/14);
        const crag=fbm(x/34,y/89);
        const layer=.57+face*.063+grain*.017+.033*sin(x/88);
        const cliff=smooth(.01,.15,crag)*smooth( .067,.012,Math.abs(v-layer))*(1+fbm(x/4,y/28)*.51);
        const mist=smooth(.32,.85,v)*31;
        let s=face*23+grain*12+growth*14+cliff*55+random(-4,4)+mist;
        r=39+s;g=70+s+.5*mist;b=86+s+.32*mist;
        if(v>near){
          const green=fbm(x/51,y/28)*13;
          s=grain*35+growth*22+random(-5,5)+.89*mist;
          r=26+s+green;g=59+s+green;b=49+s;
        }
      }
      const i=3*(x+y*width);
      buf[i]=Math.min(255,Math.max(0,r));buf[i+1]=Math.min(255,Math.max(0,g));buf[i+2]=Math.min(255,Math.max(0,b));
    }
  }
  await sharp(buf,{raw:{width,height,channels:3}}).webp({quality:95}).toFile('dayou/maps/ridge.webp');
}
generate().catch(e=>{console.error(e);process.exitCode=1});
