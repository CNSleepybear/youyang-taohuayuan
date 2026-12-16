// Convert the sky hemisphere of an unclipped Poly Haven Radiance map to
// a compact log-encoded texture. The mountains and buildings are local.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');

function readSky(file){
  const buf=fs.readFileSync(file),header=buf.subarray(0,2048).toString('ascii');
  const m=header.match(/-Y +(\d+) +\+X +(\d+)\r?\n/);
  if(!m||!header.includes('FORMAT=32-bit_rle_rgbe'))throw Error('Unsupported Radiance format '+file);
  const width=+m[2],height=+m[1]/2;
  if(width!==height*4)throw Error('Expected an equirectangular map');
  const data=new Float32Array(width*height*3),row=Buffer.alloc(4*width);
  let offset=m.index+m[0].length;
  for(let y=0;y<height;y++){
    if(buf[offset]!==2||buf[offset+1]!==2||buf.readUInt16BE(offset+2)!==width)throw Error('Bad scanline '+y);
    offset+=4;
    for(let i=0;i<4;i++){
      let x=i*width;
      const stop=x+width;
      while(x<stop){
        const count=buf[offset++];
        if(!count)throw Error('Truncated Radiance image '+file);
        if(count>128){
          row.fill(buf[offset++],x,x+count-128);
          x+=count-128;
        }else{
          buf.copy(row,x,offset,offset+count);offset+=count;x+=count;
        }
      }
      if(x!==stop)throw Error('Invalid scanline');
    }
    for(let x=0;x<width;x++){
      const e=row[width*3+x],s=e?2**(e-136):0;
      for(let i=0;i<3;i++)data[(y*width+x)*3+i]=s*(row[i*width+x]+.5);
    }
  }
  return {width,height,data};
}

function texture(name,preview){
  const {width,height,data}=readSky(name),samples=[];
  let peak=0,point=0;
  // Exclude the horizon and the sun disc from the exposure reference.
  for(let i=0;i<width*height;i++){
    const lum=.2126*data[i*3]+.7152*data[i*3+1]+.0722*data[i*3+2];
    if(lum>peak){peak=lum;point=i}
    if(i%17===0&&i>width*height*.26&&i<width*height*.9)samples.push(lum);
  }
  samples.sort((a,b)=>a-b);
  const q=p=>samples[Math.floor(samples.length*p)];
  const gain=1/Math.max(.0001,q(.5));
  const alt=90*(1-(.5+Math.floor(point/width))/height);
  console.log(path.basename(name),'bright azimuth',((point%width+.5)/width).toFixed(4),'alt',alt.toFixed(1),'median',q(.5).toFixed(3),'95%',(q(.95)*gain).toFixed(2),'peak',(peak*gain).toFixed(2));
  const rgb=Buffer.alloc(data.length);
  for(let i=0;i<data.length;i++){
    const v=data[i]*gain;
    const value=preview?Math.pow(v/(v+.78),1/2.2):Math.log2(1+3*v)/5;
    rgb[i]=Math.round(255*Math.max(0,Math.min(1,value)));
  }
  return sharp(rgb,{raw:{width,height,channels:3}});
}
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../../tools/youyang-study/refs'));
async function main(){
  if(process.argv.includes('--preview')){
    for(const name of fs.readdirSync(dir).filter(n=>n.endsWith('_1k.hdr'))){
      await texture(path.join(dir,name),true).resize(786).jpeg({quality:94}).toFile(path.join(dir,name+'.jpg'));
    }
    return;
  }
  const names=process.argv.slice(3);
  if(names.length!==3)throw Error('Expected separate day, rain and evening panoramas');
  for(const [i,name] of names.entries()){
    const out=path.join(__dirname,'../town/textures/scans/sky-'+['day','rain','blue'][i]+'.webp');
    const size=await texture(path.join(dir,name)).webp({quality:94,smartSubsample:true}).toFile(out);
    console.log(out,size.size);
  }
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={readSky};
