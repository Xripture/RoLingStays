import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

test('Area photographs stay separate, credited and consistent for every use',async()=>{
  const data=JSON.parse(await readFile(new URL('../data/listings.json',import.meta.url),'utf8'));
  const catalog=await readFile(new URL('../docs/ORTSFOTOS.md',import.meta.url),'utf8');
  const areas=new Map();
  const listings=new Set(data.listings.flatMap(l=>l.photos.map(p=>p.src)));
  for (const l of data.listings) {
    const views=l.neighborhood.photos.filter(p=>p.src.startsWith('assets/orte/'));
    assert.equal(new Set(views.map(p=>p.src)).size,views.length,l.id);
    for(const p of views) {
      assert(!listings.has(p.src));
      if(areas.has(p.src)) {assert.deepEqual(areas.get(p.src),p);continue;}
      assert.match(p.src,/^assets\/orte\/[a-z\d-]+\.jpg$/);
      assert.equal(new URL(p.sourceUrl).origin,'https://commons.wikimedia.org');
      assert.equal(new URL(p.licenseUrl).origin,'https://creativecommons.org');
      assert(p.workTitle && p.credit && p.rights);
      assert(p.caption.includes(p.takenAt.slice(0,4)));
      assert(catalog.includes('](../'+p.src+')') && catalog.includes(p.licenseUrl));
      const image=await readFile(new URL('../'+p.src,import.meta.url));
      assert.equal(createHash('sha256').update(image).digest('hex'),p.originalSha256,p.src);
      areas.set(p.src,p);
    }
  }
  assert(areas.size>0);
});
