const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {once}=require('node:events');
const {gunzipSync}=require('node:zlib');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const preview=require(path.join(root,'tools','serve.cjs'));

(async()=>{
  const server=preview();
  server.listen(0,'127.0.0.1');
  try{
    await once(server,'listening');
    const origin='http://127.0.0.1:'+server.address().port+'/';
    const get=(name,headers,method='GET')=>fetch(origin+name,{headers,method});
    const bytes=async r=>Buffer.from(await r.arrayBuffer());
    const first=await get('?photo=1983'),index=await first.text();
    const fallback=index.match(/href="([^"]+\.mp4)" class="watch"/)[1];
    assert.equal(first.status,200);assert(index.includes('旧照机位'));
    let revalidated=0;
    for(const file of ['dayou/main.js','town/guide.css','bijin-1215.webp','town/street.bin.gz',
      'town/baked/bridge.bin.gz','town/baked/bridge.lamps.gz','dayou/maps/bounce.bin.gz']){
      const disk=fs.readFileSync(path.join(root,file)),r=await get(file);
      assert.equal(r.status,200,file);
      const body=await bytes(r);
      assert(body.equals(disk),file+' content changed');
      if(file.endsWith('.gz')){
        assert.equal(r.headers.get('content-encoding'),null);
        assert(gunzipSync(body).length>100);
      }
      const etag=r.headers.get('etag');
      assert(etag);
      const warm=await get(file,{'If-None-Match':etag});
      assert.equal(warm.status,304,file);
      assert.equal((await bytes(warm)).length,0);
      revalidated+=disk.length;
    }
    const clip=fs.readFileSync(path.resolve(root,fallback)),len=clip.length;
    const h=await get(fallback,{},'HEAD');
    assert.equal(h.status,200);assert.equal(h.headers.get('content-type'),'video/mp4');
    assert.equal(Number(h.headers.get('content-length')),len);assert.equal((await bytes(h)).length,0);
    for(const [range,start,end] of [['0-1',0,1],['65536-66047',65536,66047],['-232',len-232,len-1],
      [(len-210)+'-',len-210,len-1],[(len-5)+'-'+(len+38),len-5,len-1]]){
      const part=await get(fallback,{Range:'bytes='+range,'If-Range':h.headers.get('etag')});
      assert.equal(part.status,206,range);
      assert.equal(part.headers.get('content-range'),'bytes '+start+'-'+end+'/'+len);
      assert((await bytes(part)).equals(clip.subarray(start,end+1)),range);
    }
    const invalid=await get(fallback,{Range:'bytes='+len+'-'});
    assert.equal(invalid.status,416);assert.equal(invalid.headers.get('content-range'),'bytes */'+len);
    const changed=await get('town/guide.css',{Range:'bytes=0-3','If-Range':'"earlier"'});
    assert.equal(changed.status,200);await bytes(changed);
    assert.equal((await get('missing-preview-file')).status,404);
    console.log('PASS loopback, gzip integrity, 304 reuse of',revalidated,'bytes and 5 byte ranges in',fallback);
  }finally{server.close();server.closeAllConnections()}
})().catch(e=>{console.error(e);process.exitCode=1});
