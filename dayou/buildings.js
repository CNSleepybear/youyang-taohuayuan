import {TAU,PI,rng,add,sub,unit,scale,tone,white,mix,smooth,Y,X,Z} from './mesh.js';
import {bank,wall,floor,axis} from './route.js';
import {boulder} from './terrain.js';

const {cos,sin,abs}=Math;
const brown=[.38,.322,.284], charcoal=[.185,.178,.168],ash=[.48,.45,.416];
const woodColor=(n=1)=>tone(n,brown);
const post=(b,p,h,w,c,bevel=.012)=>b.beam(p,add(p,Y,h),w,w,c,Z,bevel);

function railing(b,p,q,c,detailed=true,h=1) {
  const high=add(p,Y,h), count=Math.round(Math.hypot(...sub(p,q))/.175);
  post(b,p,h+.21,.143,c);
  post(b,add(high,Y,.14),.172,.187,tone(1.16,c));
  b.beam(add(p,Y,h),add(q,Y,h),.104,.119,tone(1.14,c),Y,.012);
  b.beam(add(p,Y,.173),add(q,Y,.173),.103,.11,tone(.79,c));
  if(detailed) for(let j=1;j<count;j++) {
    const v=add(p,sub(q,p),j/count);
    post(b,add(v,Y,.19),h-.17,.049,tone(.93,c),0);
  }
  else b.beam(add(p,Y,.593),add(q,Y,.593),.07,.07,c);
}

function deck(yard,side,from,to,covered,rand) {
  const pl=(s,d,y=0)=>[bank(s,side)+side*d,floor(s)+y,s];
  for(let s=from;s<to;s+=2) {
    const w=yard.get('timber',s),iron=yard.get('iron',s);
    const c=woodColor(rand(.75,1.32));
    for(let j=0;j<12;j++) {
      const t=s+(j+.5)/6;
      const a=pl(t,-.134+rand(-.015,.015),-.043),b=pl(t,4.83,-.043);
      w.beam(a,b,.153,.09,woodColor(rand(.63,1.32)),Y,.008);
      for(let k=0;k<2;k++){
        const p=pl(t,.13+2.61*k,-.001);
        iron.beam(p,add(p,Y,.004),.017,.017,tone(.23),Z);
      }
    }
    for(const d of [.03,2.65,3.87]) {
      w.beam(pl(s,d,-.19),pl(s+2,d,-.19),.18,.22,woodColor(.58));
      post(w,pl(s,d,-1.71),1.57,.22,woodColor(.46),0);
    }
    w.beam(pl(s,-.13,-.36),pl(s,4.52,-.36),.17,.16,woodColor(.45));
    const rail=(!covered||s>=from+4&&s<to-2) && !(s>=90&&s<110);
    if(rail) railing(w,pl(s,.11),pl(s+2,.11),c,true,1.02);
    if(!covered||s<130)continue;
    const h=(s)=>2.66+.12*sin(s*.33);
    const top=(s,d)=>pl(s,d,h(s)+.215*d);
    post(w,pl(s,2.97),h(s)+.61,.215,woodColor(.82));
    w.beam(top(s,2.97),top(s,-.27),.163,.197,woodColor(.74),Y,.008);
    w.beam(pl(s,2.97,2.02),top(s,2.02),.145,.14,woodColor(.69));
    for(const d of [-.25,.79,1.92,3.14]) w.beam(top(s,d),top(s+2,d),.14,.175,c);
    const straw=yard.get('straw',s);
    for(let j=0;j<10;j++){
      const d=-.32+j*.43;
      w.beam(top(s,d),top(s+2,d),.44,.087,woodColor(rand(.35,.62)));
    }
    const edge=(t,d)=>add(top(t,d),Y,.17+.026*sin(8*t)+.06*sin(1.54*t));
    if(s===130){
      const front=d=>add(edge(s-.16,d),Y,-.312);
      w.beam(front(-.28),front(3.83),.211,.42,woodColor(1.14),Y,.014);
      post(w,pl(129.976,2.94),h(130)+.88,.282,woodColor(.95));
      w.beam(pl(130,2.96,2.01),pl(130,2.96,3.28),.278,.28,woodColor(.86));
      for(let j=0;j<80;j++) {
        const d=-.46+.056*j;
        const a=edge(s-.2,d),e=edge(s-.2,d+.058);
        straw.quad(add(a,Y,-.22),add(e,Y,-.22),e,a,tone(.84),.034,.13,d*.59,0);
        for(let k=0;k<4;k++){
          const p=edge(s-.23,rand(d,d+.058)),q=add(p,[rand(-.05,.05),rand(-.38,-.18),rand(-.09,.01)]);
          w.quad(q,add(q,X,.006),add(p,X,.012),p,woodColor(rand(.45,1.31)),.15,.03);
        }
      }
    }
    straw.quad(edge(s,-.44),edge(s+2,-.44),edge(s+2,4),edge(s,4),tone(.86),1,1.45,s*.5,0);
    for(let j=0;j<26;j++) {
      const a=s+j/13,b=a+1/13;
      const end=t=>add(edge(t,-.44),[side*.045,-.18-.09*(.5+.5*sin(t*17)),0]);
      straw.quad(end(a),end(b),edge(b,-.44),edge(a,-.44),ash,.052,.16,a*.676,0,white);
      for(let k=0;k<5;k++){
        const t=rand(a,b),p=edge(t,-.491);
        const q=add(p,[rand(-.042,.042),rand(-.47,-.22),rand(-.062,.062)]);
        w.quad(q,add(q,Z,.005),add(p,Z,.018),p,woodColor(rand(.4,1.58)),.12,.015);
      }
    }
  }
}

// A hipped tile roof, split into curved eaves, rafters, ridge caps and individual tile rolls.
function canopy(yard,x,y,s,n,r,rise,start=PI/4){
  const w=yard.get('timber',s),b=yard.get('tiles',s);
  for(let i=0;i<n;i++) {
    const edge=(t,v)=>{
      const alpha=start+TAU*i/n;
      const a=alpha+TAU/n;
      const radius=r*(1-.91*v);
      const up=rise*(.31*v+.69*v*v)+.117*r*(1-v)*Math.pow(abs(2*t-1),3);
      return [x+radius*mix(cos(alpha),cos(a),t),y+up,s+radius*mix(sin(alpha),sin(a),t)];
    }
    const count=Math.ceil((r*sin(PI/n)*2)/.216);
    b.grid(count,9,(u,v)=>b.v(edge(u,v),(u-.5)*(1-.9*v)*r*.68,v*r*.77,tone(1.36)));
    for(let j=0;j<count;j++) {
      const t=j/count;
      for(let k=0;k<5;k++){
        const p=edge(t,k/5),q=edge(t,(k+1)/5);
        const thick=j===0?.081:.037;
        w.pole(p,q,thick*(1-k*.167),thick*(1-(k+1)*.167),j?charcoal:tone(1.7,charcoal),6);
        if(j===0&&k===0)w.pole(p,add(p,[-.1*cos(start+i*TAU/n),.26,-.1*sin(start+i*TAU/n)]),.08,.052,charcoal);
      }
      const p=edge(t,0),q=edge((j+1)/count,0);
      w.beam(add(p,Y,-.085),add(q,Y,-.085),.105,.17,woodColor(.54));
      if(j%3===0) w.beam(add(p,Y,-.16),[x,y+rise*.56,s],.085,.123,woodColor(.54));
    }
  }
  post(w,[x,y+rise-.26,s],.53,.21,charcoal);
  w.pole([x,y+rise+.17,s],[x,y+rise+.7,s],.16,.012,charcoal,12);
}
export function pavilion(yard,x,s,y,n,r,double=false) {
  const w=yard.get('timber',s);
  const corner=i=>[x+r*cos(PI/4+i*TAU/n),y,s+r*sin(PI/4+i*TAU/n)];
  for(let i=0;i<n;i++) {
    const a=corner(i),b=corner(i+1);
    w.pole(a,add(a,Y,double?4.95:3.05),.138,.122,woodColor(.52),11);
    w.beam(add(a,Y,2.66),add(b,Y,2.66),.2,.3,woodColor(.47));
    w.beam(add(a,Y,2.15),add(add(a,Y,2.66),unit(sub(b,a)),.58),.138,.146,brown);
    w.beam(add(b,Y,2.15),add(add(b,Y,2.66),unit(sub(a,b)),.58),.138,.146,brown);
    if(i!==1)railing(w,a,b,woodColor(.77),true,.78);
    w.quad([x,y,s],a,b,[x,y-.01,s],brown,2,2);
    if(double){
      w.beam(add(a,Y,4.45),add(b,Y,4.45),.17,.26,woodColor(.54));
      railing(w,add(a,Y,3.65),add(b,Y,3.65),woodColor(.61),true,.58);
    }
  }
  canopy(yard,x,y+2.78,s,n,r+1.37,double?1.28:1.83);
  if(double)canopy(yard,x,y+4.62,s,n,r+.92,1.92);
}
function hut(yard,x,s,y) {
  const w=yard.get('timber',s);
  for(const side of [-1,1]){
    for(let i=0;i<24;i++){
      const p=[x+side*2.25,y,s-2.9+i*.25];
      post(w,p,2.61,.246,woodColor(.62+.11*cos(i*91)),.004);
    }
    const z=s+side*3;
    for(let j=-9;j<=9;j++){
      const h=2.62+1.17*(1-abs(j)/10);
      post(w,[x+j*.24,y,z],h,.235,woodColor(.6+.13*sin(73*j)),.006);
    }
    for(let dx of [-2.31,2.31,-.78,.78])post(w,[x+dx,y,z+side*.11],2.65,.19,woodColor(.46));
    w.beam([x-2.5,y+2.46,z+side*.17],[x+2.5,y+2.46,z+side*.17],.23,.21,brown);
    w.beam([x-.8,y+1.18,z+side*.15],[x+.8,y+1.18,z+side*.15],.08,2.28,woodColor(.22));
    const e=x+side*2.93;
    yard.get('tiles',s).quad([e,y+2.47,s-3.65],[e,y+2.47,s+3.65],[x,y+3.94,s+3.65],[x,y+3.94,s-3.65],tone(1.2),2.7,2);
    for(let i=0;i<33;i++) w.pole([e,y+2.47,s-3.64+i*.227],[x,y+3.94,s-3.64+i*.227],.051,.051,charcoal);
  }
  w.pole([x,y+3.98,s-3.8],[x,y+3.98,s+3.8],.132,.132,charcoal);
}
function boat(yard,x,s,angle,size) {
  const w=yard.get('timber',s),straw=yard.get('straw',s);
  function pt(t,h,k){
    return [x+size*(cos(angle)*t-sin(angle)*k),h*size,s+size*(sin(angle)*t+cos(angle)*k)];
  }
  for(const side of [-1,1]) {
    for(let j=0;j<29;j++) {
      const rail=(u,a)=>pt(3.35*u,.15+.32*u**4+.06*a,side*(1-u**4)*.64*(1+.07*a));
      const a=j/14.5-1,b=(j+1)/14.5-1;
      w.beam(rail(a,1),rail(b,1),.055,.052,brown);
      w.quad(rail(a,-5),rail(b,-5),rail(b,1),rail(a,1),woodColor(.54));
      w.quad(rail(a,0),rail(b,0),pt(b*3.35,.07,0),pt(a*3.35,.07,0),woodColor(.25));
    }
  }
  const cover=(u,v)=>pt(-1.37+2.28*u,.21+.96*sin(PI*v),.624*cos(PI*v));
  straw.grid(4,18,(u,v)=>straw.v(cover(u,v),u,v*1.26,tone(1.14)));
  for(let i=0;i<=4;i++)for(let j=0;j<18;j++) w.pole(cover(i/4,j/18),cover(i/4,(j+1)/18),.024,.024,woodColor(.62),5);
  w.beam(pt(1.2,.24,-.6),pt(2.2,.12,1.95),.065,.045,brown);
}

function gallery(yard) {
  // High-level cliff path to the library. Stair stringers run behind the balustrades.
  for(let t=37;t<122;t+=1.5) {
    const w=yard.get('timber',t);
    const edge=(s,d)=>[wall(s,-1)+3.05-d,11.7+.63*sin(s*.06)-6.6*smooth(97,122,s),s];
    const a=edge(t,0),b=edge(t+1.5,0);
    w.beam(add(a,Y,-.16),add(b,Y,-.16),.17,.26,woodColor(.48));
    w.beam(add(a,Y,-.22),add(edge(t,4),Y,-.28),.17,.184,woodColor(.62));
    w.beam(add(a,Y,-.25),add(edge(t,3),Y,-2.32),.135,.136,brown);
    railing(w,a,b,woodColor(.88));
    for(let j=0;j<7;j++)w.beam(edge(t+j*1.5/7,0),edge(t+j*1.5/7,4),.212,.098,woodColor(.72));
  }
  const t=88, x=wall(t,-1)+2.56;
  pavilion(yard,x,t,10.08,4,1.62);
  yard.get('library',t).quad([x-1.48,12,t-1.42],[x+1.48,12,t-1.42],[x+1.48,12.74,t-1.42],[x-1.48,12.74,t-1.42]);
}
function terrace(yard) {
  const rand=rng(9139);
  for(let i=0;i<7;i++){
    const b=yard.get('wall',118);
    const point=(t)=>[wall(t,-1)+5.87-i*.59-2.52*smooth(120,127,t),.93+(i+1)*.56,t];
    for(let s=111+i;s<127-i;s+=.5) {
      const p=point(s),q=point(s+.5);
      b.quad(add(p,Y,-.86),add(q,Y,-.86),q,p,tone(.81),.2,.345,s*.4,0);
      b.quad(p,q,add(q,X,-5),add(p,X,-5),tone(.71),.2,2,s*.4,0);
      if(i===6&&s%2===1)railing(yard.get('timber',s),p,point(s+2),brown,false);
      if(rand()<.66) boulder(yard.get('stone',s),rand,add(p,X,-.18),[.26,.13,.4],7,4,[.46,.68,.25]);
    }
  }
  pavilion(yard,wall(119,-1)+1.27,119,4.82,4,1.61);
}
function pail(yard,x,s){
  const w=yard.get('timber',s),iron=yard.get('iron',s);
  const h=floor(s);
  const pt=(angle,y,offset=0)=>[x+cos(angle)*(.181+.063*y+offset),h+y,s+sin(angle)*(.181+.063*y+offset)];
  for(let i=0;i<18;i++){
    const a=TAU*i/18,b=TAU*(i+.985)/18;
    w.quad(pt(a,0),pt(b,0),pt(b,.59),pt(a,.59),tone(.46+.08*sin(i*2.3)),.07,.42,i*.067,.2);
    for(const y of [.092,.46,.574])iron.quad(pt(a,y,.007),pt(b,y,.007),pt(b,y+.032,.007),pt(a,y+.032,.007),tone(.62),.15,.04);
  }
  const a=pt(.12,.78),b=pt(.12+PI,.78);
  for(const p of [a,b])iron.pole(add(p,Y,-.31),p,.017);
  w.beam(a,b,.037,.041,brown);
}
export function structures(yard) {
  const rand=rng(4281);
  deck(yard,-1,128,176,true,rand);
  deck(yard,1,32,124,false,rand);
  gallery(yard);
  pail(yard,bank(106)-.36,106);
  pail(yard,bank(106.56)-.36,106.56);
  pail(yard,bank(136)-2.48,136);
  const crate=yard.get('timber',137);
  const at=[bank(137)-2.51,floor(137),137];
  for(let i=-3;i<=3;i++)post(crate,add(at,Z,i*.087),.63,.083,woodColor(.78),.006);
  for(let h of [.06,.6])crate.beam(add(at,[.057,h,-.3]),add(at,[.057,h,.3]),.056,.058,brown);
  terrace(yard);
  hut(yard,bank(111,1)+4.13,111,floor(111));
  hut(yard,bank(54,1)+5.63,54,floor(54));
  pavilion(yard,bank(13,-1)-6.14,13,floor(13),4,2.57);
  pavilion(yard,6.4,237,.98,8,3.03,true);
  for(let i=-27;i<4;i+=2){
    const w=yard.get('timber',237),r=yard.get('tiles',237);
    for(const side of [-1,1]){
      const z=237+side*1.38;
      post(w,[i,-.4,z],4.25,.18,brown);
      w.beam([i,.92,z],[i+2,.92,z],.273,.19,woodColor(.73));
      railing(w,[i,.99,z],[i+2,.99,z],woodColor(.67));
      r.quad([i,3.62,z+side*.42],[i+2,3.62,z+side*.42],[i+2,4.46,237],[i,4.46,237],tone(1.35),.8,1.23);
      w.beam([i,3.54,z+side*.42],[i+2,3.54,z+side*.42],.153,.2,brown);
    }
    w.beam([i,.92,237],[i+2,.92,237],2.87,.132,brown);
  }
  hut(yard,26,223,1.21);
  hut(yard,-23,218,1.18);
  boat(yard,-3.32,-22.5,.061,.89);
  boat(yard,3.33,-23.5,-.13,.96);
  boat(yard,10.5,230,.16,.94);
  // Stone forecourt and rail posts at the outer pond, continuing onto the path.
  const plaza=yard.get('paving',-41),w=yard.get('wall',-41);
  plaza.quad([-33,.9,-45.5],[23,.9,-45.5],[23,.9,-39],[-33,.9,-39],white,19,2.22);
  w.quad([-33,-1,-45.5],[23,-1,-45.5],[23,.9,-45.5],[-33,.9,-45.5],tone(.68),19,.6);
  for(const s of [-45.38,-39.13]){
    for(let i=-12;i<10;i+=2)railing(yard.get('timber',s),[i,.9,s],[i+2,.9,s],brown,false,.73);
  }
  pavilion(yard,7.9,-42.23,.91,6,2.3);
  w.quad([-33,-1,-39],[23,-1,-39],[23,.9,-39],[-33,.9,-39],tone(.8),19,.6);
  for(const side of [-1,1])
    for(let s=-18;s<-2;s+=2){
      const a=t=>[bank(t,-1)-(side<0?3.77:.07),floor(t),t];
      const b=yard.get('limestone',s);
      post(b,a(s),1.12,.19,tone(1.14));
      for(let j=0;j<3;j++)b.beam(add(a(s),Y,.24+j*.29),add(a(s+2),Y,.24+j*.29),.115,.113,tone(.96));
    }
  for(let s=132;s<177;s+=2){
    const b=yard.get('stone',s);
    const ledge=yard.get('wall',s);
    const rim=t=>[bank(t,1)+3.25,floor(t)+.192,t];
    for(let j=0;j<10;j++){
      const t=s+j/5;
      boulder(b,rand,rim(t),[rand(.105,.175),rand(.11,.17),.154],7,4,tone(rand(.56,.83)));
    }
    ledge.beam(add(rim(s),Y,-.13),add(rim(s+2),Y,-.13),.32,.25,tone(.71));
  }
  for(let s=25;s<126;s+=2) {
    const b=yard.get('stone',s);
    for(let i=0;i<10;i++){
      const t=s+i/5;
      boulder(b,rand,[bank(t,-1)-3.86,floor(t),t],[.19,.18,.18],6,3,tone(rand(.46,.74)));
    }
  }
  yard.flush();
}
