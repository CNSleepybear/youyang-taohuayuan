// Metres. Faces +s. A ring is [height, width radius, depth radius,
// forward offset, lateral offset]. A single seam is on the back of the coat.
import {TAU,clamp,mix,smooth,white,tone,add,unit,cross,sub} from '../dayou/mesh.js';
import {auricle,comb} from './hair.js';
import {MAT,rgb,line,tint} from './mesh.js';

const clothes=[0x882f42,0x716d6a,0x3f3a3f,0x3e4b68,0xb9a183,0x596173,0x29413b,0xb69a7e,0x667689];
const shades=[0xc99a82,0xb88c73,0xbf9378,0xc4977f,0xc59880,0xaf876c,0xc48b70,0xc19480,0xae8065];
const faces=[0,1,2,3,4,5,6,7,8,3,4,0,7,8,6,1,2,5];
const jackets=[0,1,2,3,4,5,6,7,8,1,0,8,3,6,3,5,4,1];
export const looks=faces.length;
const offset=(i,u,v)=>[((i%3)+clamp(u,.006,.994))/3,(2-Math.floor(i/3)+clamp(v,.006,.994))/3];

function spindle(b,rings,color,n=12,shift=0){
  b.grid(n,rings.length-1,(u,v,i,j)=>{
    const [y,w,d,z=0,x=0,k=1]=rings[j],a=TAU*(u-.5);
    b.v([x+Math.sin(a)*w,y+shift,z+Math.cos(a)*d],u,v,tint(color,k));
  });
}
function oval(b,[x,y,z],w,h,d,c,n=9){
  spindle(b,[-1,-.7,0,.7,1].map(u=>{
    const f=Math.sqrt(1-u*u);
    return [y+h*u,w*f,d*f,z,x,.883+u*.114];
  }),c,n);
}

// The eye-line, hairline, nose and jaw vary across the nine portraits.
// The UVs stop on the cheek in front of the ear. Nothing outside the
// silhouette of the face in the source photograph is projected here.
const eyes=[.465,.44,.458,.432,.442,.43,.453,.46,.423];
const jaw=[.928,.934,.952,.928,.936,.937,.946,.934,.95];
const centers=[.509,.5,.502,.513,.506,.508,.51,.502,.509];
const bridge=[.646,.615,.645,.623,.62,.622,.644,.636,.627];
export function head(b,id,near=true,cap=false,bronze=null){
  const female=[0,2,4,7].includes(id),elder=id===2||id===5;
  const shade=bronze||shades[id];
  const scale=female?.99:1.048,z0=.039+(elder?.018:0);
  b.use();
  spindle(b,[[1.313,.056,.04,.007,0,.491],[1.345,.055,.044,.008,0,.734],
    [1.373,.05,.052,.009,0,.937],[1.404,.044,.056,z0-.025,0,.873],
    [1.445,.05,.053,z0-.023,0,.611],[1.476,.047,.052,z0-.013,0,.81]],shade,near?20:8);
  // z-up through the horizontal sections of chin, cheekbone, temple and skull.
  const profile=[
    [1.418,.022,.041,.034],[1.425,.042,.056,.027],[1.443,.063,.073,.016],
    [1.463,.068,.084,.004],[1.478,.073,.089,0],[1.49,.076,.092,-.003],
    [1.496,.079,.093,-.005],[1.505,.08,.093,-.006],[1.518,.082,.094,-.008],
    [1.531,.082,.096,-.008],[1.541,.081,.097,-.006],[1.553,.081,.098,-.005],
    [1.57,.082,.099,-.006],[1.591,.081,.096,-.007],[1.615,.075,.09,-.009],
    [1.637,.061,.076,-.012],[1.651,.04,.052,-.012],[1.659,0,0,-.011]];
  // Extra samples on the nose and both sides of the nostrils. The same
  // three-dimensional relief is visible in silhouette from either side.
  const arc=near?[-180,-150,-120,-102,-91,-80,-68,-55,-43,-34,-27,-21,-16,-12,-8,-5,0,5,8,12,16,21,27,34,43,55,68,80,91,102,120,150,180]:
    [-180,-120,-90,-60,-40,-24,-11,0,11,24,40,60,90,120,180];
  const rows=near?profile:profile.filter((_,i)=>[0,2,4,6,7,9,11,13,15,17].includes(i));
  const bell=(u,w)=>Math.exp(-(u*u)/(w*w));
  if(!bronze)b.use(MAT.portrait);
  b.grid(arc.length-1,rows.length-1,(u,v,i,j)=>{
    const a=arc[i]*Math.PI/180,s=Math.sin(a),q=Math.cos(a);
    const [y,w,d,h]=rows[j],x=s*w*scale;
    const r=Math.abs(x),front=smooth(-.12,.6,q);
    const nose=(.016*bell(y-1.502,.011)+.011*bell(y-1.516,.022))*bell(x,.010)
        +.007*bell(y-1.497,.005)*bell(r-.012,.006);
    const cheek=.007*bell(r-.042,.021)*bell(y-1.504,.017);
    const mouth=.004*bell(r,.022)*(bell(y-1.467,.004)+bell(y-1.458,.005));
    const socket=-.007*bell(r-.032,.018)*bell(y-1.533,.009);
    const underHair=smooth(1.57,1.66,y);
    const z=z0+h+d*q+front*(nose+cheek+mouth+socket)-underHair*(.026*front+.007);
    const jawRise=.017*smooth(.986,-.456,q)*smooth(1.51,1.418,y);
    const tv=y<1.497?mix(jaw[id],bridge[id],clamp((y-1.419)/.078)):
             y<1.534?mix(bridge[id],eyes[id],(y-1.497)/.037):
             mix(eyes[id],.038,clamp((y-1.534)/.102));
    const side=smooth(.63,.165,q);
    // Bend the final strip of portrait texture towards the ear. Straight
    // projection smears the brow and side of the cheek across the temple.
    const uu=centers[id]-clamp(x*3.864,-.273,.273)-Math.sign(x)*side*.025;
    const [a0,a1]=offset(id,uu,1-tv);
    const k=front*(.66+.34*smooth(1.419,1.448,y));
    b.v([x*(1-.317*underHair),y+jawRise,z],a0,a1,bronze?tint(bronze,.73+.264*k):tone(.741+.342*k));
  });
  b.use();
  if(near)for(const side of [-1,1])auricle(b,side,scale,z0,shade,female&&!elder&&!bronze);
  comb(b,id,near,female,cap,bronze,scale,z0);
  if(cap){
    const c=bronze|| (elder?0x535251:0x384051);
    spindle(b,[[1.583,.103,.121,z0],[1.601,.103,.121,z0],[1.611,.101,.122,z0],[1.642,.098,.119,z0],[1.673,.078,.097,z0],[1.686,.044,.062,z0],[1.689,0,0,z0]],c,near?14:8);
    b.grid(near?10:6,1,(u,v)=>{
      const ang=(u-.5)*2.6;
      b.v([.103*Math.sin(ang),1.58+.022*Math.cos(ang)-v*.014,z0+(.104+v*.088)*Math.cos(ang)],u,v,tint(c,1.02-v*.08));
    });
  }
}

const wool=(i,u,v)=>offset(i,u,v);
// Side and rear panels sample the back-compatible cloth between a pocket
// and placket. This keeps embroidery and buttons on the front.
function fold(i,u,v){
  const t=Math.abs(u);
  if([1,5,7,8].includes(i))return wool(i,.315+.11*t,.061+v*.398);
  if(i===4||i===2)return wool(i,.074+.344*t,.021+.818*v);
  return wool(i,.166+.251*t,.031+.858*v);
}
function coat(b,j,old,near,female,size,colour){
  const bottom=j===7?.673:old?.841:j===0?.776:.81;
  const shoulder=female?.173:.193;
  const set=[[bottom-.008,.17,.14,-.004,.65],[bottom+.003,.19,.145,-.002,.87],
    [bottom+.032,.195,.144,-.003,1],[.89,.184,.136,-.006,.96],[.95,.165,.117,-.004,1],
    [1.023,.164,.122,-.004,.96],[1.112,.176,.126,-.003,1.02],[1.194,shoulder,.132,-.001,1.02],
    [1.256,shoulder+.01,.118,.001,1.05],[1.306,shoulder+.007,.091,-.001,.93],
    [1.338,.153,.077,.003,.96],[1.353,.093,.069,.005,.86],[1.362,.063,.054,.005,.7]];
  const rows=near?set:set.filter((_,i)=>![2,4,6,8,11].includes(i));
  b.use(MAT.coat);
  const front=(a,v,jj)=>{
    const [y,w,d,z,k]=rows[jj],s=Math.sin(a),q=Math.cos(a);
    const lower=(1.-smooth(.842,1.246,y));
    const small=.006*Math.sin(a*5.7+j+v*16)*Math.cos(a*3-v*23)*lower;
    const cinch=(female&&j!==0?-.018:0)*Math.exp(-Math.pow((y-1.026)*9,2));
    const zip=.006*Math.exp(-s*s*171)*smooth(.4,.88,q);
    const pleats=j===0?.012*Math.sin(7*v*Math.PI):.004*Math.cos(5*a+v*4);
    return [s*((w+cinch+small+pleats)*size),y+small,z+q*(d+cinch+zip+pleats+small)*size+.008*lower];
  };
  for(const side of [0,1])b.grid(near?14:7,rows.length-1,(u,v,i,r)=>{
    const a=(u-.5+side)*Math.PI,pos=front(a,v,r);
    const vv=clamp((rows[r][0]-bottom)/(1.345-bottom));
    const uv=side?fold(j,Math.sin(a),vv):wool(j,.5-.479*Math.sin(a),vv);
    b.v(pos,...uv,tone(rows[r][4]*(1.-.23*Math.pow(Math.abs(Math.sin(a)),5)),colour));
  });
  const c=rgb(clothes[j]).map((v,i)=>v*colour[i]);
  const high=j===0||j===3||j===6||old,lapel=[1,5,7,8].includes(j);
  const h=high?.081:j===4?.062:.037;
  const collar=[
    [1.319,.105,.085,.003,.737],[1.337,.093,.079,.003,.873],
    [1.36,.077,.073,.004,.964],[1.348+h*.421,.071,.07,.007,.914],
    [1.329+h,.068,.066,.009,1.009],[1.333+h,.059,.059,.011,.76],
    [1.329+h,.044,.046,.013,.493]
  ];
  for(const side of [0,1])b.use(MAT.coat).grid(near?16:6,collar.length-1,(u,v,i,r)=>{
    const [y,w,d,z,f]=collar[r],a=(side+u-.5)*Math.PI;
    const foldLine=lapel?.009*Math.cos(a*5+1)*v:.0015*Math.sin(a*7+u);
    const q=Math.cos(a),g=lapel?.036*Math.max(0,q)**4*(1-v):.008*v*Math.cos(a*2);
    const uv=wool(j,.094+.241*u,.567+v*.131);
    b.v([(w+foldLine)*Math.sin(a),y-g+.004*v*Math.sin(a+1),z+d*q],...uv,tone(f,colour));
  });
  if(near){
    if(lapel)for(const d of [-1,1]){
      const p=[[.011*d,1.35,.096],[d*.076,1.242,.132],[d*.103,1.302,.104],[d*.063,1.364,.056]];
      b.use(MAT.coat).decal(...p,colour,[...wool(j,.132,.362),.062,.083]);
      b.use();
      line(b,p[0],p[1],.0016,tint(c,.756),4);
      line(b,p[1],p[2],.0016,tint(c,.753),4);
    }
    b.use();
    if(j===0||j===3||j===6){
      line(b,[0,1.343,.102],[.008,1.284,.142],.0038,0x8a8582,4);
      b.box(.009,1.297,.147,.015,.029,.005,0xa2998c);
    }
    if(j===7)spindle(b,[[.912,.18,.128,.009],[.938,.18,.13,.007]],tint(c,.83),16);
  }
  return c;
}
// A continuous tapered sweep over shoulder, elbow and wrist. Multiple rings
// at breast, elbow and wrist give folds a silhouette in rim light.
function sleeve(b,id,side,style,j,c,near,female,toneColor){
  const raised=style>0,shirt=female?.94:1;
  const p=[side*(female?.151:.169),1.277,.008];
  const mid=[side*(female?.209:.227),1.034,raised?.028:-.032];
  const wrist=[side*(raised?style===2?.061:.207:.223),raised?1.148:.818,raised?style===2?.223:.197:.056];
  // A seated diner leans from the hips. These wrist coordinates are in
  // the standing rest skeleton and paired with the bend in seated().
  if(style===12){
    mid.splice(0,3,side*.199,1.092,.073);
    wrist.splice(0,3,side*.103,1.191,.316);
  }else if(style===9||style===10||style===11){
    const wheel=style===10;
    mid.splice(0,3,side*(wheel?.254:.211),wheel?1.128:style===11?1.189:1.041,wheel?.227:style===11?.119:.138);
    wrist.splice(0,3,side*(wheel?.129:.152),wheel?1.394:style===11?1.186:1.054,wheel?.415:style===11?.341:.397);
  }else if(style===7){
    mid.splice(0,3,side*.208,1.214,.259);
    wrist.splice(0,3,side*.065,1.394-.034*side,.416);
  }else if(style===8){
    mid.splice(0,3,.273,1.043,-.063);
    wrist.splice(0,3,.356,.869,-.038);
  }else if(style===3||style===4){
    mid.splice(0,3,side*.228,1.128,.206);
    wrist.splice(0,3,side*(style===4?.126:.177),style===4?1.327:1.251,style===4?.393:.414);
  }else if(style===5||style===6){
    mid.splice(0,3,side*.243,1.052,.135);
    wrist.splice(0,3,side*.158,style===5?1.192:1.112,style===5?.401:.328);
  }
  const samples=near?[-.26,-.184,-.065,.102,.43,.697,.744,.892,.968,1.058,1.18,1.26,1.43,1.691,1.772,1.879,1.907,1.942]:[-.28,-.12,.38,.87,1.1,1.6,1.917,1.98];
  const center=v=>add(add(p,sub(mid,p),Math.min(1,v)),sub(wrist,mid),Math.max(0,v-1));
  b.use(MAT.coat).grid(near?9:6,samples.length-1,(u,v,i,r)=>{
    const t=samples[r],e=Math.cos(TAU*u),k=Math.sin(TAU*u);
    const centerline=unit(sub(center(t+.249),center(t-.249)));
    const Y=unit(cross(centerline,[1,0,0])),X=cross(Y,centerline);
    let w=(.084-.016*(t+.24))*shirt;
    if(t<0)w*=Math.sqrt(Math.max(.01,1-t*t/.078));
    w+=.0048*Math.sin(t*14+4*k+id);
    if(t>1.78)w-=.008;
    if(t>1.925)w-=.012;
    const at=add(add(center(t),Y,e*w),X,k*w*.904);
    const uv=fold(j,.468+.48*k,1.-clamp((t+.24)*.48));
    b.v(at,...uv,tone(.924+.07*Math.cos(t*17+id)-(t>1.78?.1:0),toneColor));
  });
  const skin=shades[faces[id]];
  b.use();
  const hand=add(wrist,unit(sub(wrist,mid)),.031);
  b.pole(center(1.84),hand,.032,.029,tint(skin,.86),near?8:5);
  oval(b,hand,.029,raised?.035:.051,.039,skin,near?8:5);
  if(near){
    oval(b,[hand[0]-side*.018,hand[1]-.002,hand[2]+.028],.013,.028,.011,tint(skin,.92),6);
    if(style===12){
      for(let i=-1;i<=2;i++){
        const x=hand[0]+(i-.5)*.014;
        line(b,[x,hand[1]+.002,hand[2]+.023],[x,hand[1]-.018,hand[2]+.058],.0074,skin,6);
        line(b,[x,hand[1]-.018,hand[2]+.058],[x,hand[1]-.052,hand[2]+.072],.0067,skin,6);
      }
    }else if(style>=3){
      const c=tint(skin,.948);
      for(let k=0;k<4;k++){
        const m=hand[0]+side*.01,y=hand[1]+.011-.011*k,z=hand[2]-.007+k*.006;
        const tip=[m-side*.034,y+.001,z+.023];
        line(b,[m,y,z+.014],[m-.004*side,y,z+.036],.008,skin,6);
        line(b,[m-.004*side,y,z+.036],tip,.0075,c,6);
        oval(b,tip,.006,.007,.007,c,5);
      }
    }
    if(!raised)for(let i=0;i<4;i++){
      const z=hand[2]+(i-1.5)*.013;
      line(b,[hand[0],hand[1]-.019,z],[hand[0]-.014*side,hand[1]-.071+.006*Math.abs(i-2),z+.012],.0087,tint(skin,.85),5);
    }
  }
  if(style===7&&side>0){
    const y=1.445,z=.454;
    b.use(MAT.metal).box(0,y,z,.081,.163,.012,0x522e2c);
    b.use(MAT.shine,.128).box(0,y,z-.007,.074,.151,.003,0x1a272e);
    b.use().box(-.017,y+.052,z+.009,.033,.044,.008,0x1f2126);
    if(near){
      for(const h of [.042,.062]){
        b.use(MAT.metal).disk(-.019,y+h,z+.014,.009,0x525560,1,9,2);
        b.use().disk(-.019,y+h,z+.015,.0067,0x121316,1,9,2);
      }
      b.use().box(.04,y+.022,z,.003,.029,.009,0x252326);
      b.use(MAT.lit,.36).box(0,1.385,z-.01,.014,.013,.002,0xf1eeea);
    }
  }
  if(style===4){
    for(const k of [-1,1])line(b,[hand[0]+k*.009+.052,hand[1]+.062,hand[2]-.084],
      [hand[0]+k*.003-.113,hand[1]-.088,hand[2]+.187],.0038,0x683319,5);
  }
  if(style===5){
    line(b,[hand[0],hand[1]+.018,hand[2]-.077],[hand[0],1.151,.559],.017,0x622e15,8);
    line(b,[hand[0],1.154,.541],[hand[0],1.08,.775],.008,0xb0ae9f,7);
    b.use(MAT.metal).turn(hand[0],.79,[[1.052,.012],[1.063,.048],[1.083,.066]],0xc8c7c3,12);
  }
  if(style===2){
    b.beam([hand[0],hand[1]-.043,hand[2]+.036],[hand[0],hand[1]+.114,hand[2]+.078],.082,.012,0x242423,[0,0,1],.003);
    b.box(hand[0]+.016,hand[1]+.083,hand[2]+.08,.023,.019,.01,0x101517);
  }
  return hand;
}
function trouser(b,side,c,ratio,old,near,id){
  const x=.091*side;
  b.use();
  const rings=[
    [.45,.068,.068,.001],[.483,.074,.074,.002],[.517,.071,.078,-.002],
    [.562,.077,.084,-.002],[.67,.084,.09,-.001],[.811,.078,.093,-.003],[.89,.062,.071,-.003],
    [.908,.049,.038,-.003]];
  const low=[
    [.069,.056,.061,-.005],[.096,.061,.072,-.004],[.125,.059,.07,-.008],
    [.154,.06,.065,0],[.165,.056,.065,.003],[.237,.058,.063,0],[.337,.067,.078,-.011],
    [.394,.071,.074,.002],[.425,.067,.068,-.006],[.453,.069,.069,.001],[.474,.067,.062,0]];
  for(const [j,part] of [rings,low].entries()){
    b.joint=side*(2+j);
    const rows=near?part:part.filter((_,i)=>i%2===0||i===part.length-1);
    b.grid(near?10:6,rows.length-1,(u,v,i,q)=>{
      const [y,w,d,z]=rows[q],a=TAU*u,s=Math.sin(a),e=Math.cos(a);
      const wr=.004*Math.sin(33*y+id+3*a)+.003*Math.sin(y*49-4*a);
      b.v([x+(w*ratio+wr)*s,y+wr,z+(d+wr)*e],u,v,tint(c,(.97+wr*9)*(.92+.13*s*side)));
    });
  }
  // The upper and lower trouser legs rotate about the same knee. Cover
  // their open rings with cloth when the seated pose bends past 90 degrees.
  b.joint=side*2;
  oval(b,[x,.453,.002],.071*ratio,.075,.073,c,near?11:7);
  b.joint=side*6;
  const upper=old?0x28272a:[0x2b2926,0xb1afa3,0x373231,0x594036,0x2d343b][id%5];
  const sole=old?0x493932:id%3===0?0x252522:0x998d7b;
  const toe=x+side*.009;
  const shoe=[[.024,.055,.128,.039,x],[.043,.057,.127,.039,x],[.069,.052,.114,.028,toe],[.085,.049,.081,.001,x],[.127,.043,.055,-.009,x],[.133,0,0,0,x]];
  spindle(b,near?shoe:shoe.filter((_,i)=>i!==1&&i!==3),upper,near?11:7);
  spindle(b,[[.002,.051,.122,.042,x, .53],[.011,.056,.13,.042,x],[.035,.056,.13,.042,x]],sole,near?11:7);
  if(near&&id%4!==2){
    for(let i=0;i<4;i++){
      const y=.074+i*.006,z=.099-i*.013;
      line(b,[x-.027,y,z],[x+.027,y,z+.007],.0029,tint(upper,1.34),4);
    }
  }
}
function pack(b,j,shade){
  b.use();
  spindle(b,[[.877,.068,.021,-.178],[.901,.126,.065,-.17],[.976,.144,.081,-.164],[1.235,.123,.066,-.152],[1.299,.097,.046,-.142],[1.324,0,.004,-.142]],shade,10);
  for(const side of [-1,1]){
    const strip=[[.118,1.014,-.136],[.168,1.056,.002],[.162,1.114,.072],[.146,1.237,.101],[.131,1.296,.095],
      [.12,1.335,.083],[.114,1.358,.037],[.114,1.361,-.006],[.114,1.358,-.048],[.112,1.329,-.098],
      [.112,1.267,-.141],[.112,1.184,-.159]];
    const path=(i,w)=>{
      const [x,y,z]=strip[i];
      const a=strip[Math.max(0,i-1)],c=strip[Math.min(i+1,strip.length-1)];
      const d=Math.hypot(c[1]-a[1],c[2]-a[2])||1;
      return [side*(x+w*.02),y+.006*(a[2]-c[2])*(1-w*w)/d,z+.006*(c[1]-a[1])*(1-w*w)/d];
    };
    b.use().grid(4,strip.length-1,(u,v,i,j)=>b.v(path(j,2*u-1),u,v,tint(shade,1.124-.366*Math.pow(2*u-1,2))));
    for(let j=0;j+1<strip.length;j++)for(const w of [-1,1])line(b,path(j,w),path(j+1,w),.00186,tint(shade,1.379),4);
    b.use(MAT.brushed).box(side*.152,1.217,.115,.043,.014,.009,0x786e5d);
    b.use();
  }
  spindle(b,[[.933,.096,.024,-.216],[.954,.115,.043,-.226],[1.08,.104,.033,-.229],[1.103,.096,.012,-.222]],tint(shade,1.28),9);
  b.box(0,1.058,-.262,.07,.025,.01,j===6?0xa66543:0x908372);
}
function bag(b,[x,y,z],colour,near){
  x-=.03;
  spindle(b,[[-.364,.063,.089,z,x,.65],[-.348,.081,.114,z,x],[-.162,.063,.12,z,x],[-.137,.056,.113,z,x,.81],[-.14,0,0,z,x,.55]],colour,near?11:6,y);
  for(const side of [-1,1]){
    const xx=x+side*.045;
    line(b,[xx,y-.15,z+.079],[x+.021,y+.015,z],.009,0x514231,5);
    line(b,[xx,y-.15,z-.079],[x+.021,y+.015,z],.009,0x514231,5);
  }
}
function apron(b,near){
  const cloth=0x3c424a;
  b.use();
  const shape=(u,v)=>{
    const r=2*u-1,top=smooth(.59,.91,v);
    const x=r*(.219-.085*top);
    const z=.195-.037*v-.055*r*r+.009*sinFold(r,v);
    return [x,.595+v*.69,z];
  };
  const sinFold=(r,v)=>Math.sin(r*11+Math.sin(v*4))*(1.-v);
  b.grid(near?16:7,near?10:5,(u,v)=>{
    const pt=shape(u,v);
    b.v(pt,u,v,tint(cloth,1.12+.16*sinFold(2*u-1,v)));
  });
  for(const k of [-1,1]){
    const p=shape(k<0?.145:.855,.979);
    b.beam(p,[k*.108,1.361,.047],.019,.008,cloth);
    b.beam([k*.108,1.361,.047],[k*.099,1.302,-.089],.018,.008,cloth);
    b.beam([.199*k,.987,.11],[.19*k,.971,-.082],.024,.029,cloth);
    b.beam([.19*k,.971,-.082],[0,.979,-.156],.027,.031,cloth);
  }
  b.box(0,.882,.187,.305,.163,.009,0x45494e);
  b.box(0,.961,.192,.307,.01,.007,0x96958a);
}
export function dress(b,id,old,rest,rain,near,r,cover){
  const f=faces[id],j=old?[1,5,1,5,5,1,5,1,5][f]:jackets[id];
  const female=[0,2,4,7].includes(f),elder=f===2||f===5;
  const dance=rest==='dance',photo=rest==='photo',caseGrip=rest==='travel'||rest==='wait';
  const toneColor=dance?[[1.38,.738,.82],[.77,.787,1.46],[.873,1.241,.91],[1.142,1.019,.978]][id%4]:old?[.63,.692,.736]:id<9?white:[[1.15,.951,.84],[.78,.846,1.18],[1.08,1.04,.88],[.83,1.16,1.3]][id%4];
  const pants=dance?([0,11,12].includes(id)?0x7f274b:id===7?0x24397e:0x34353b):[0x3d4148,0x343942,0x504946,0x2f3336,0x252529,0x444953,0x4a535c][id%7];
  const size=r(.938,1.091)*(female?.946:1.052);
  b.joint=1;
  b.use().turn(0,-.006,[[.763,.117],[.83,.151],[.896,.141]],tint(pants,.79),10,.684);
  const color=coat(b,j,old,near,female,size,toneColor);
  const cook=rest==='cook'||rest==='prep',diner=rest==='dining';
  if(cook)apron(b,near);
  if(!dance&&!cook&&!diner&&rest!=='sit'&&!old&&[3,6,11,13].includes(id))pack(b,j,id===3?0x4b3427:0x333337);
  if(rest==='desk'){
    b.use(MAT.metal).box(-.094,1.247,.124,.078,.033,.008,0xc7b98b);
    b.use().box(-.099,1.246,.131,.046,.006,.002,0x604630);
  }
  b.joint=rest==='desk'?18:cook?11:5;
  const headStart=b.pos.length;
  head(b,f,near,old?(!female&&id%3!==0):[8,9,15].includes(id));
  for(let i=headStart+1;i<b.pos.length;i+=3)b.pos[i]-=.021*smooth(1.337,1.456,b.pos[i]);
  for(const side of [-1,1]){
    trouser(b,side,pants,elder?1.084:female?.88:1,old,near,id);
    const style=rest==='desk'?12:rest==='twist'?9:rest==='wheel'?10:rest==='chess'?11:rest==='stairs'?0:photo?7:caseGrip?(side===1?8:0):dance?0:diner?(side===1?4:3):cook?(side===1&&rest==='cook'?5:6):side===1?(rain?1:rest&&!old&&[0,3,8,10,11,12].includes(id)?2:0):0;
    b.joint=style===12?side*17:style===10?side*15:style===11?side*16:style===8?13:style===7?14:style===5?10:style===4?9:style?1:side*4;
    const hand=sleeve(b,id,side,style,j,color,near,female,toneColor);
    if(style===1)cover(hand);
    if(style<7&&!photo&&!caseGrip&&!dance&&!cook&&!diner&&rest!=='sit'&&side===-1&&(female&&id%2===0||id===15))bag(b,hand,old?0x5a5851:[0x835239,0xb19a71,0x683732,0x4f382b][f%4],near);
  }
  b.joint=0;
}

