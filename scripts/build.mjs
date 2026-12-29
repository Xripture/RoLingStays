import {cp, mkdir, rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = join(root, 'dist');
const server = join(dist, 'server');
const meta = join(dist, '.openai');

// GitHub Pages serves the repository root. Only deploy the API here.
await rm(dist, {recursive:true, force:true});
await Promise.all([server, meta].map(dir=>mkdir(dir,{recursive:true})));
await cp(join(root,'worker/feedback.mjs'),join(server,'index.js'));
await cp(join(root,'.openai/hosting.json'), join(meta,'hosting.json'));
await cp(join(root,'drizzle'), join(meta,'drizzle'), {recursive:true});
