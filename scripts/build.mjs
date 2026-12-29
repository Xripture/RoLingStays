import {cp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const client = join(dist, 'client');
const server = join(dist, 'server');
const meta = join(dist, '.openai');

// Only browser resources belong in the public asset directory.
await rm(dist, {recursive:true, force:true});
await Promise.all([client, server, meta].map(dir=>mkdir(dir,{recursive:true})));
const files = ['index.html','styles.css','app.mjs','model.mjs','photos.mjs',
  'ui.mjs','filters.mjs','feedback.mjs','assets','data'];
for (const file of files) await cp(join(root,file),join(client,file),{recursive:true});
await cp(join(root,'.openai/hosting.json'), join(meta,'hosting.json'));
await cp(join(root,'drizzle'), join(meta,'drizzle'), {recursive:true});

const feedback = await readFile(join(root,'worker/feedback.mjs'),'utf8');
const html = await readFile(join(root,'index.html'),'utf8');
// The same frontend works under the Pages project prefix and at the Site root.
const worker = `${feedback}
export default {
  async fetch(request, env) {
    const {pathname} = new URL(request.url);
    if (pathname === '/feedback') return serve(request,env);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, {status:405});
    }
    if (pathname === '/' || pathname === '/index.html') {
      return new Response(request.method === 'HEAD' ? null : ${JSON.stringify(html)}, {
        headers:{'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-cache',
          'X-Robots-Tag':'noindex, nofollow'}
      });
    }
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Nicht gefunden', {status:404});
  }
};
`;
await writeFile(join(server,'index.js'),worker);
