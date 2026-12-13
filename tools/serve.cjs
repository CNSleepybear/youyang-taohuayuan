// Serve this project on loopback. No package install or external services.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.ttf':'font/ttf','.svg':'image/svg+xml','.mp4':'video/mp4'};
const port=Number(process.argv[2]||7187);
const open=process.argv.includes('--open');
const server=http.createServer((req,res)=>{
  try{
    let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(name.endsWith('/'))name+='index.html';
    const p=path.resolve(root,'.'+name);
    if(!p.startsWith(root+path.sep)||!fs.statSync(p).isFile())throw Error();
    res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream','Cache-Control':'no-cache'});
    fs.createReadStream(p).pipe(res);
  }catch{res.writeHead(404);res.end('404')}
});
server.on('listening',()=>{
  const url='http://127.0.0.1:'+server.address().port+'/';
  console.log(url);
  if(open&&process.platform==='win32')require('node:child_process').spawn('explorer.exe',[url],{windowsHide:true});
});
server.on('error',e=>{
  if(e.code==='EADDRINUSE'&&open)server.listen(0,'127.0.0.1');
  else if(e.code==='EADDRINUSE')console.error('Port in use. Check http://127.0.0.1:'+port+'/ or run node tools/serve.cjs 7188');
  else throw e;
});
server.listen(port,'127.0.0.1');
