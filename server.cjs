const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const root=__dirname,port=Number(process.env.PORT||4173),host='127.0.0.1';
const files=new Set(['/index.html','/core.js','/club-app.js','/grail.css','/club.css','/design.css']);
const server=http.createServer(async(req,res)=>{
  try{
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});return res.end()}
    const url=new URL(req.url,'http://localhost'),route=decodeURIComponent(url.pathname)==='/'?'/index.html':decodeURIComponent(url.pathname);
    const publicAsset=/^\/public\/assets\/[^/\\]+\.(png|jpe?g|webp|svg|ico)$/i.test(route);
    if(!files.has(route)&&!publicAsset){res.writeHead(404);return res.end('Not found')}
    const file=path.resolve(root,'.'+route);if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
    const body=await fs.readFile(file),ext=path.extname(file),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon'};
    res.writeHead(200,{'Content-Type':mime[ext]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(req.method==='HEAD'?undefined:body);
  }catch{res.writeHead(404);res.end('Not found')}
});
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?`Port ${port} is already in use.`:error.message);process.exitCode=1});
server.listen(port,host,()=>console.log(`GRAIL: http://${host}:${port}`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
