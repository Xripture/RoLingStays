import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateData,selectListings,PROFILES,safeGoogleMapsEmbedUrl} from '../model.mjs';
const ex=(JSON.parse(await readFile(new URL('./fixtures/listings.json',import.meta.url),'utf8'))).listings[0];
const listing=(props={})=>({...ex,country:'Malta',island:'Malta',city:'Valletta',title:'Wohnung',features:[],...props});

test('Both profiles have individual names and shared listing IDs',()=>{
  assert.deepEqual(PROFILES,['Jameel','Sophia']);
});
test('Promoted short lets, permission, negotiation and a portal tag stay distinct',()=>{
  const rows=['unknown','negotiable','allowed','feature','tourist'].map((subletting,i)=>
    listing({id:'home-'+i,subletting,evidence:subletting==='unknown'?null:'Hinweis des Anbieters'}));
  assert.deepEqual(selectListings(rows,{sort:'recommended'}),rows);
  assert.deepEqual(selectListings(rows,{sort:'permissions'}).map(l=>l.subletting),
    ['tourist','allowed','negotiable','feature','unknown']);
  assert.deepEqual(selectListings(rows,{subletting:'known'}),rows.slice(1));
  assert.deepEqual(selectListings(rows,{subletting:'tourist'}),[rows[4]]);
  for (const subletting of ['tourist','allowed','negotiable','feature','false']) {
    const errors=validateData({version:1,listings:[listing({subletting})]});
    assert.ok(errors.some(s=>s.includes('Untervermietung')));
  }
});
test('The bedroom range includes studios and never treats unknowns as zero',()=>{
  const rows=[0,1,2,3,null].map(bedrooms=>listing({bedrooms,rooms:null}));
  assert.deepEqual(selectListings(rows,{bedroomsMax:'0'}),[rows[0]]);
  assert.deepEqual(selectListings(rows,{bedroomsMin:'1',bedroomsMax:'2'}),rows.slice(1,3));
  assert.deepEqual(selectListings(rows,{roomsMin:1}),[]);
});
test('Maltese diacritics, alternative names and islands in shareable filters',()=>{
  const rows=[listing({city:'Mellieħa'}),listing({city:'St. Julian’s'}),
    listing({city:'Buġibba'}),listing({city:'Marsalforn',island:'Gozo'})];
  assert.deepEqual(selectListings(rows,{query:'Mellieha'}),[rows[0]]);
  assert.deepEqual(selectListings(rows,{query:'san giljan'}),[rows[1]]);
  assert.deepEqual(selectListings(rows,{query:'St Julians'}),[rows[1]]);
  assert.deepEqual(selectListings(rows,{query:'bugibba'}),[rows[2]]);
  assert.deepEqual(selectListings(rows,{query:'st pauls bay'}),[rows[2]]);
  assert.deepEqual(selectListings(rows,{island:'Gozo'}),[rows[3]]);
  assert.deepEqual(selectListings(rows,{island:'Malta'}),rows.slice(0,3));
  assert.equal(safeGoogleMapsEmbedUrl('https://www.google.com.evil.invalid/maps/embed?pb=abc'),'');
});
