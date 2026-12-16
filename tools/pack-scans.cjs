// Convert local Poly Haven 2k diffuse + 1k OpenGL normal/roughness scans.
const fs=require('node:fs');
const path=require('node:path');
const sharp=require('sharp');
const dir=path.resolve(process.argv[2]||path.join(__dirname,'../../tools/youyang-study/refs'));
const target=path.resolve(__dirname,'../town/textures/scans');
fs.mkdirSync(target,{recursive:true});
const ids=['asphalt_02','concrete_floor_02','grey_plaster_03','large_sandstone_blocks',
           'weathered_peeling_timber','cobblestone_floor_09','old_stone_wall_02','bark_willow','asphalt_01','marble_rock_02','cracked_concrete_wall',
           'rectangular_facade_tiles','rectangular_facade_tiles_02','red_brick','rough_linen'];
(async()=>{
  for(const id of ids){
    if(process.argv.length>3&&!process.argv.slice(3).includes(id))continue;
    const src=k=>{
      const base=id+'_'+k;
      const list=[base+'.jpg',base+'_'+(k==='diff'?2:1)+'k.jpg'];
      if(id==='asphalt_02'&&k==='diff')list.push('asphalt-diff.jpg');
      for(const file of list)if(fs.existsSync(path.join(dir,file)))return sharp(path.join(dir,file));
      throw Error('Missing '+base);
    };
    const name=path.join(target,id);
    await src('diff').resize(1024,1024,{fit:'fill'}).webp({quality:86,smartSubsample:true}).toFile(name+'.webp');
    const size=768;
    const normal=await src('nor_gl').removeAlpha().toColourspace('srgb').resize(size,size,{fit:'fill'}).raw().toBuffer();
    const rough=await src('rough').greyscale().resize(size,size,{fit:'fill'}).raw().toBuffer();
    if(normal.length!==size*size*3||rough.length!==size*size)throw Error('Unexpected pixels in '+id);
    for(let i=0;i<rough.length;i++)normal[i*3+2]=rough[i];
    await sharp(normal,{raw:{width:size,height:size,channels:3}})
        .webp({quality:90,smartSubsample:true}).toFile(name+'-nr.webp');
    console.log(id,fs.statSync(name+'.webp').size,fs.statSync(name+'-nr.webp').size);
  }
})().catch(e=>{console.error(e);process.exitCode=1});

