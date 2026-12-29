import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,stat} from 'node:fs/promises'

const root = new URL('../',import.meta.url)
const pages = new URL('https://xripture.github.io/RoLingStays/')
const read = name => readFile(new URL(name,root),'utf8')

test('All entry points, browser imports and images work from the Pages project subdirectory', async()=>{
  assert.ok((await stat(new URL('.nojekyll',root))).isFile())
  const paths=new Set()
  function include(path, ref=pages) {
    const url=new URL(path,ref)
    assert.ok(url.href.startsWith(pages.href),path)
    paths.add(url.pathname.slice(pages.pathname.length))
  }
  for(const [,path] of (await read('index.html')).matchAll(/(?:src|href)="([^"]+)"/g)) {
    if(path!=='./' && !path.startsWith('#') && !path.startsWith('https://')) include(path)
  }
  assert.ok(paths.has('app.mjs'))
  for(const path of paths) {
    if(!path.endsWith('.mjs')) continue
    for(const [,src] of (await read(path)).matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) {
      include(src,new URL(path,pages))
    }
  }
  assert.ok(paths.has('feedback.mjs'))
  const {listings}=JSON.parse(await read('data/listings.json'))
  for(const l of listings) {
    for(const photo of [...l.photos,...(l.neighborhood.photos||[])]) {
      if(!photo.src.startsWith('https://')) include(photo.src)
    }
  }
  await Promise.all(Array.from(paths,async name=>{
    assert.ok((await stat(new URL(name,root))).isFile(),name)
  }))
})
