// Serve the viewer to a private Playwright context using only local assets.
// No listener or HTTP requests, no user browser profile and no external URLs.
const path=require('node:path'),fs=require('node:fs/promises');
const allowed={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
  '.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png',
  '.ttf':'font/ttf','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav',
  '.bin':'application/octet-stream','.gz':'application/octet-stream'};
module.exports=async(page,url,folder=path.resolve(__dirname,'..'))=>{
  if(process.env.LOCAL_ASSETS!=='1')return;
  const root=await fs.realpath(folder)+path.sep;
  const context=page.context(),origin=new URL(url).origin;
  await context.setOffline(true);
  await context.route('**/*',async route=>{
    try{
      const req=route.request(),u=new URL(req.url());
      if(u.origin!==origin||req.method()!=='GET')return route.abort('blockedbyclient');
      const name=decodeURIComponent(u.pathname);
      const file=path.resolve(root,'.'+(name==='/'?'/index.html':name));
      const type=allowed[path.extname(file)];
      if(!type||!file.startsWith(root)||!(await fs.realpath(file)).startsWith(root)){
        return route.abort('blockedbyclient');
      }
      await route.fulfill({status:200,contentType:type,body:await fs.readFile(file)});
    }catch{
      await route.fulfill({status:404,body:'Missing local asset'}).catch(()=>{});
    }
  });
};

