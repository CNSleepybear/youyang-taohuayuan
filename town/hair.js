// The hair cap and its boundary locks use the same surface. Local angle
// runs round the temple from the forehead. The part moves around the crown
// with age and cut; the crown, ear and nape retain their own landmarks.
import {TAU,clamp,mix,rng,smooth} from '../dayou/mesh.js';
import {MAT,tint} from './mesh.js';

const type=[0,2,2,0,1,3,0,1,2];
const part=[-.427,.396,-.326,.611,-.56,-.382,.122,.331,.326];
const forehead=[1.607,1.612,1.617,1.604,1.609,1.616,1.587,1.606,1.613];
const height=[1.679,1.666,1.676,1.672,1.674,1.665,1.68,1.675,1.664];
const level=[.927,.793,.971,.823,.893,.869,.837,.901,.784];

function sample(n,u,v){
  return [n%2*.5+.009+.481*clamp(u),n<2?.506+.485*clamp(v):.008+.481*clamp(v)];
}

export function auricle(b,side,scale,z0,c,earring){
  // Recessed concha, raised helix and antitragus. The upper rim tilts
  // backward, and the taper below the lobe blends into the jaw.
  const rings=[
    [.035,.81,.69],[.244,.841,.608],[.408,.915,.791],[.591,.929,.913],
    [.731,.878,.842],[.816,.957,.981],[.936,.959,.943],[1,.903,.804],[.977,.717,.714]
  ];
  b.use().grid(13,rings.length-1,(u,v,i,j)=>{
    const [r,k,shade]=rings[j];
    const a=u*TAU,sa=Math.sin(a),ca=Math.cos(a);
    const x=side*(.093*k*scale-ca*r*.0023+sa*.0018*r);
    const y=1.51+sa*.029*r;
    const z=z0+.004+ca*r*(.0157+.0023*sa)-sa*r*.0061;
    b.v([x,y,z],u,v,tint(c,shade+.053*ca));
  });
  const lobe=[.085*side*scale,1.48,z0+.009];
  b.use().turn(lobe[0],lobe[2],[[1.477,.002],[1.48,.006],[1.486,.007],[1.495,.004]],tint(c,.874),8);
  if(earring){
    b.use(MAT.metal).turn(lobe[0]+side*.0049,lobe[2]+.003,[[1.473,.002],[1.477,.004],[1.481,.002]],0xe3be76,8);
  }
}
export function comb(b,id,near,female,cap,bronze,scale,z0){
  const n=type[id],r=rng(id*41719+717);
  const peak=cap?1.649:height[id],split=part[id];
  const color=bronze||0xece9e5;
  const pulled=female&&id!==2;
  const salt=id===5||id===2;
  const front=cap?1.594:forehead[id];
  function scalp(a,t,over=0){
    const l=Math.abs(a),c=Math.cos(a);
    const receding=salt||id===1||id===8;
    let y0=front+.0047*Math.sin(a*6.26+id)+.0028*Math.sin(17*a-id);
    y0+=receding?.0047*smooth(.067,.543,l):-.0028*Math.cos(a*8-.09);
    y0=mix(y0,1.562,smooth(.537,1.104,l));
    y0=mix(y0,1.532,smooth(1.005,1.273,l));
    y0+=.008*smooth(1.295,1.439,l);
    y0=mix(y0,pulled?1.462:1.461,smooth(1.594,2.204,l));
    y0-=.006*smooth(2.367,3.04,l);
    y0+=.0017*Math.sin(31*a+1.088*id);
    const lift=1-(1-t)*(1-t);
    const h=mix(y0,peak,lift);
    const sweep=c>-.912?smooth(-.912,.258,c):0;
    const wrap=(a-split)*sweep;
    const d=Math.sin(3.79*t)*Math.min(1,l*1.17);
    const twist=(pulled?-.23:.164)*d*Math.sin(wrap*1.233);
    const sa=Math.sin(a+twist),ca=Math.cos(a+twist);
    const rim=Math.sqrt(Math.max(.00002,1-Math.pow(Math.max(0,(h-1.546)/(peak-1.546)),2.27)));
    const gap=Math.min(.83,Math.abs(wrap)*7);
    const short=cap||!female&&id!==6;
    const grow=(short?.0031:id===2?.0081:.0061)*smooth(.009,.34,t)*(.58+.42*gap);
    const neck=1-(short?.363:.267)*smooth(1.516,1.427,h);
    const crown=grow+.0023*Math.sin(13*a+4.7*t+id)*Math.sin(3.142*t);
    const wide=((short?.085:.0878)*scale+over+crown)*neck;
    const depth=(short?.1127:.1161)+crown+over;
    const center=z0-.008-.0155*lift;
    const x=wide*sa*rim-.019*split*lift;
    const y=h+over*(.09+.89*lift);
    const z=center+depth*rim*ca*(ca>0?1:neck)+(ca>0?Math.max(0,ca)*.021*t*(1-t):-.005*lift*(1-t));
    return [x,y,z];
  }
  const emit=(v,u,t,k)=>{
    const [s,l]=sample(n,u,t);
    b.v(v,s,l,tint(color,bronze?k:(k*level[id])));
  };
  b.use(bronze?MAT.paint:MAT.hair);
  const sectors=near?6:3;
  for(let i=0;i<sectors;i++){
    const offset=i*(TAU/sectors)-Math.PI;
    b.grid(near?11:5,near?10:5,(u,v)=>{
      const a=offset+u*TAU/sectors;
      const t=v;
      const level=.641+.412*smooth(.003,.273,t)+.037*Math.cos(a*21+4*v);
      emit(scalp(a,t),i%2?1-u:u,t,level);
    });
  }
  if(near&&!cap){
    // Each edge lock follows its root instead of jutting out of the face.
    // The taper varies with the portrait. Short flyaways sit above the cap.
    const count=female?84:65;
    for(let i=0;i<count;i++){
      const a=(i/(count-1)-.5)*3.869+r(-.013,.013);
      const width=r(.014,.062),d=r(.146,.392),tip=r(.002,.009);
      const shade=r(.72,1.18);
      const m=r(.041,.81);
      b.grid(1,4,(u,v)=>{
        const along=a+(u-.5)*width*(.039+.96*v)+.074*(1-v)*Math.sin(a*4+id);
        const p=scalp(along,v*d,.0005+.0025*Math.sin(v*3.141));
        p[1]-=tip*Math.pow(1-v,2.5);
        p[2]-=.0013*(1-v);
        emit(p,m+u*.167,v*.69,shade*(.786+.217*v));
      });
    }
    for(const side of [-1,1]){
      for(let i=0;i<7;i++){
        const x=side*(1.179+.022*i),end=1.497+r(.002,.032)+(female?.008:0);
        b.grid(1,3,(u,v)=>{
          const a=x+(u-.5)*.097*v;
          const p=scalp(a,.192*v,.001);
          p[1]=mix(end,p[1],v);
          p[0]-=side*.006*(1-v);
          emit(p,(i+.79*u)/7,v*.57,.793);
        });
      }
    }
  }

  if(pulled){
    // A gathered bun or a hanging ponytail. The three sections turn from
    // behind the cranium into a single narrowing bundle below the tie.
    const tail=id===0;
    const bands=tail?[
      [1.554,.029,.018,z0-.109],[1.538,.049,.032,z0-.121],[1.498,.051,.026,z0-.143],
      [1.469,.022,.018,z0-.159],[1.442,.031,.022,z0-.176],[1.379,.039,.027,z0-.181],
      [1.329,.037,.021,z0-.19,.019],[1.251,.023,.015,z0-.179,.031],[1.214,.004,.006,z0-.184,.042]
    ]:[
      [1.418,.011,.015,z0-.136],[1.431,.039,.035,z0-.129],[1.457,.053,.047,z0-.134],
      [1.479,.056,.049,z0-.136],[1.51,.041,.039,z0-.138],[1.535,.013,.016,z0-.13]
    ];
    for(let j=0;j<2;j++)b.grid(near?12:5,bands.length-1,(u,v,i,k)=>{
      const [y,w,d,z,x=0]=bands[k];
      const a=(u+j)*Math.PI+v*(tail?.346:2.38);
      const scallop=.0028*Math.sin(14*a+.73*v);
      emit([x+(w+scallop)*Math.sin(a),y,z+(d+scallop)*Math.cos(a)],j?1-u:u,v,1-.179*v);
    });
    if(tail)b.use().turn(0,z0-.157,[[1.462,.027],[1.469,.028],[1.474,.027]],bronze||0x693746,10,.844);
  }
  b.use();
}

