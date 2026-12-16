// Serve this project on loopback. No package install or external services.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.ttf':'font/ttf','.svg':'image/svg+xml','.mp4':'video/mp4'};
types['.mp3']='audio/mpeg';
types['.wav']='audio/wav';

function preview(folder=root){
  const base=fs.realpathSync(folder);
  return http.createServer((req,res)=>{
    if(!['GET','HEAD'].includes(req.method)){
      res.writeHead(405,{Allow:'GET, HEAD'});res.end();return;
    }
    try{
      let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      if(name.endsWith('/'))name+='index.html';
      const p=fs.realpathSync(path.resolve(base,'.'+name));
      if(!p.startsWith(base+path.sep)||path.relative(base,p).split(path.sep).some(part=>part.startsWith('.')))throw Error();
      const info=fs.statSync(p,{bigint:true}),size=Number(info.size);
      if(!info.isFile())throw Error();
      // Revalidate changed files during development. A second visit can
      // reuse unmodified textures, shader modules and raw gzip payloads.
      const tag='"'+[size,info.mtimeNs,info.ctimeNs].map(x=>x.toString(16)).join('-')+'"';
      const headers={'Content-Type':types[path.extname(p)]||'application/octet-stream',
        'Cache-Control':'no-cache',ETag:tag,'Accept-Ranges':'bytes'};
      if(req.headers['if-none-match']?.split(',').some(t=>[tag,'W/'+tag,'*'].includes(t.trim()))){
        res.writeHead(304,headers);res.end();return;
      }
      let start=0,end=size-1,status=200;
      // Browsers issue single ranges for video metadata and seeking.
      const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
      if(m&&req.method==='GET'&&(!req.headers['if-range']||req.headers['if-range']===tag)){
        start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
        if(m[1]&&m[2])end=Math.min(end,Number(m[2]));
        if(start>end){
          res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return;
        }
        headers['Content-Range']='bytes '+start+'-'+end+'/'+size;status=206;
      }
      headers['Content-Length']=end-start+1;
      res.writeHead(status,headers);
      if(req.method==='HEAD'||!size){res.end();return}
      const stream=fs.createReadStream(p,{start,end});
      stream.on('error',()=>res.destroy());
      res.on('close',()=>stream.destroy());
      stream.pipe(res);
    }catch{res.writeHead(404);res.end('404')}
  });
}
module.exports=preview;
if(require.main===module){
  const port=Number(process.argv[2]||7187),open=process.argv.includes('--open');
  const server=preview();
  server.on('listening',()=>{
    const url='http://127.0.0.1:'+server.address().port+'/';
    console.log(url);
    if(open&&process.platform==='win32')require('node:child_process').spawn('explorer.exe',[url],{windowsHide:true});
  });
  server.on('error',e=>{
    if(e.code==='EADDRINUSE'&&open)server.listen(0,'127.0.0.1');
    else if(e.code==='EADDRINUSE'){
      console.error('Port in use. Check http://127.0.0.1:'+port+'/ or run node tools/serve.cjs 7188');
      process.exitCode=1;
    }else throw e;
  });
  server.listen(port,'127.0.0.1');
}
