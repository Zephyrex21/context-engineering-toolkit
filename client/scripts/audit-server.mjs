import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('dist'),port=Number(process.env.AUDIT_PORT)||4173;
const cfg=JSON.parse(await readFile('vercel.json','utf8'));
const headers=Object.fromEntries(cfg.headers[0].headers.map(h=>[h.key,h.value]));
const auditOrigin=process.env.AUDIT_API_ORIGIN;
if(auditOrigin&&/^http:\/\/(localhost|127\.0\.0\.1):[0-9]+$/.test(auditOrigin))headers['Content-Security-Policy']=headers['Content-Security-Policy'].replace("connect-src 'self'", "connect-src 'self' "+auditOrigin);
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.txt':'text/plain','.json':'application/json','.woff2':'font/woff2'};
createServer(async(req,res)=>{
 try{const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=resolve(root,'.'+path);if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);return res.end();}
 if((await stat(file)).isDirectory())file=resolve(file,'index.html');const body=await readFile(file);res.writeHead(200,{...headers,'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':path.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache'});res.end(body);
 }catch{res.writeHead(404,headers);res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log('Audit server on '+port));
