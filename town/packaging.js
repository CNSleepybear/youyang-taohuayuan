import {MAT,tint} from './mesh.js';

// Original painted labels. No real company, price or registration number.
const food=[
  ['山茶油','#d4a324','#264424',0x89501b],['油辣子','#a2110d','#fee6a9',0x67321a],
  ['米醋','#68402d','#f0d49b',0x3c2116],['酱油','#e2aa42','#71210e',0x35211b],
  ['藤椒油','#36654e','#e8de9d',0x675018],['香菇','#4b392c','#ebd4a7',0x6e533b],
  ['荞麦茶','#998039','#ffe9ba',0xb2883a],['绿豆粉','#447944','#ffefbc',0xcfc192],
  ['宜居茶','#bec68b','#2d4431',0x6b8263],['花田米','#ede2c8','#8d2b14',0xdecda6]
];
export function packageRow(ctx,set){
  for(let i=0;i<5;i++){
    const [word,bg,fg]=food[i+set*5];
    ctx.save();ctx.translate(i*102,0);
    ctx.fillStyle=bg;ctx.fillRect(0,0,103,128);
    ctx.strokeStyle=fg;ctx.lineWidth=2;ctx.strokeRect(4,5,94,118);
    ctx.strokeStyle='rgba(255,235,175,.62)';ctx.lineWidth=1;ctx.strokeRect(7,8,88,112);
    ctx.fillStyle=fg;ctx.font='bold 11px "Microsoft YaHei",sans-serif';
    ctx.fillText('酉　阳',51,22);
    ctx.font='bold 29px KaiTi,serif';ctx.fillText(word,51,48,78);
    ctx.save();ctx.beginPath();ctx.rect(10,68,82,40);ctx.clip();
    for(let k=0;k<4;k++){
      ctx.globalAlpha=.28+k*.091;
      ctx.beginPath();ctx.moveTo(0,116);
      for(let u=0;u<106;u+=4)ctx.lineTo(u,78+6*k+6*Math.sin(u*.142+k*3+i)+3*Math.sin(u*.56+i*k+1));
      ctx.lineTo(104,116);ctx.fill();
    }
    ctx.restore();ctx.fillStyle=bg;ctx.fillRect(25,98,52,15);
    ctx.fillStyle=fg;ctx.font='bold 10px "Microsoft YaHei", sans-serif';
    ctx.fillText('武 陵 山',51,106,48);ctx.restore();
  }
}
export function pack(b,tile,x,y,z,k,side=1){
  const [u,v,w,h]=tile(k<5?'瓶贴':'袋贴'),i=k%5;
  const left=u+w*i/5,du=w*.194,col=food[k][3];
  if(k<5){
    const short=k===1,top=short?.155:.249,scale=short?.76:1,r=short?.056:.043;
    const cap=short?.051:.022;
    b.use(MAT.shine,.066).turn(x,z,[[y+.002,.79*r],[y+.014,r],[y+top*.686,r],[y+top*.83,cap],
      [y+top*.931,cap*.77],[y+top,cap*.91]],col,10);
    b.use().turn(x,z,[[y+top*.891,cap],[y+top,cap],[y+top+.002,0]],i===4?0x235c17:i===3?0xd8b648:0xa8341d,10);
    b.use(MAT.sign,.103).grid(6,1,(a,t)=>{
      const angle=(a-.5)*2.4,rad=side*(r+.002);
      b.v([x-Math.cos(angle)*rad,y+.026+t*(.14*scale-.027),z-Math.sin(angle)*rad],left+a*du,v+t*h,tint(0xffffff,.8+.2*Math.cos(angle)));
    });
  }else{
    const width=.137+.007*Math.cos(z*6),height=.193+.012*i;
    b.use(MAT.grain).box(x,y+height*.5,z,.081,height,width,col);
    b.use().box(x,y+height-.006,z,.096,.016,width+.008,0xd3c2a4);
    b.use(MAT.sign,.163).panel(x-side*.042,y+.006,z,width-.003,height-.02,0xf6e8d1,side,du,h,left,v);
  }
}

