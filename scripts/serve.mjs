import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname,extname,sep} from 'node:path';
import {serve} from '../worker/feedback.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const port=Number(process.env.PORT||4173);
const origin='http://127.0.0.1:'+port;
const fixture=process.argv.includes('--fixture');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const files=new Set(['/index.html','/styles.css','/app.mjs','/model.mjs','/ui.mjs',
  '/feedback.mjs','/filters.mjs','/photos.mjs','/data/listings.json']);
const env=process.env.PROFILE_PIN ? {PROFILE_PIN:process.env.PROFILE_PIN,
  DB:(await import('./local-db.mjs')).memoryStore().DB} : {};

http.createServer(async(req,res)=>{
  try {
    let pathname=decodeURIComponent(new URL(req.url,origin).pathname);
    const deny=code=>{res.writeHead(code);res.end()};
    if(req.headers.host!=='127.0.0.1:'+port && req.headers.host!=='localhost:'+port) return deny(403);
    if(pathname==='/feedback'){
      let body='';
      req.setEncoding('utf8');
      for await(const text of req){
        body+=text;
        if(body.length>12500) return deny(413);
      }
      const headers=new Headers(req.headers);
      headers.delete('CF-Connecting-IP');
      const request=new Request(origin+pathname, {method:req.method,headers,
        body:['GET','HEAD'].includes(req.method)?undefined:body});
      const response=await serve(request,env);
      res.writeHead(response.status,Object.fromEntries(response.headers));
      res.end(await response.text());
      return;
    }
    if(!['GET','HEAD'].includes(req.method)) return deny(405);
    if(pathname==='/')pathname='/index.html';
    if(!files.has(pathname) && !/^\/assets\/[a-zA-Z0-9_.\/-]+$/.test(pathname)) return deny(404);
    if(fixture&&pathname==='/data/listings.json')pathname='/tests/fixtures/listings.json';
    const path=resolve(root,'.'+pathname);
    if(!path.startsWith(root+sep)||pathname.split('/').some(p=>p.startsWith('.'))) return deny(403);
    const contents=await readFile(path);
    res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(contents);
  } catch {res.writeHead(404);res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log(origin,fixture?'(Testdaten)':'',env.DB?'(lokales Feedback im Arbeitsspeicher)':''));
