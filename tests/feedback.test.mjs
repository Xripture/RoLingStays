import test from 'node:test'
import assert from 'node:assert/strict'
import {memoryStore} from '../scripts/local-db.mjs'
import worker, {serve} from '../worker/feedback.mjs'
const hostname='https://api.example.test/feedback'
const origin='https://xripture.github.io'

test('Old links keep the listing and filters on GitHub Pages, never authentication parameters', async()=>{
  const request = (path,method='GET')=>worker.fetch(new Request(new URL(path,hostname),{method}),{})
  for (const path of ['/','/index.html']) {
    const r=await request(path+'?wohnung=ql-41892&insel=Malta&search=St%20Paul&priceMax=2000&token=private&next=https://example.com')
    assert.equal(r.status,302)
    assert.equal(r.headers.get('location'),origin+'/RoLingStays/?wohnung=ql-41892&insel=Malta&search=St+Paul&priceMax=2000')
    assert.equal(r.headers.get('referrer-policy'),'no-referrer')
    assert.equal((await request(path,'HEAD')).headers.get('location'),origin+'/RoLingStays/')
    assert.equal((await request(path,'POST')).status,405)
  }
  for (const path of ['/data/listings.json','/app.mjs','/assets/mark.svg','/feedback.mjs','/.openai/hosting.json']) {
    assert.equal((await request(path)).status,404)
  }
})

test('The Pages origin can reach the API. A login is required for comments.', async()=>{
  const {DB,sql}=memoryStore()
  try {
    const env={DB,PROFILE_PIN:crypto.randomUUID()}
    const send=(method,body)=>worker.fetch(new Request(hostname,{method,headers:{Origin:origin,'Content-Type':'text/plain'},body}),env)
    const status=await send('GET')
    assert.equal(status.headers.get('access-control-allow-origin'),origin)
    assert.deepEqual(await status.json(),{service:'RoLingStays',ready:true})
    assert.equal((await send('OPTIONS')).status,204)
    assert.equal((await send('POST',JSON.stringify({action:'state',home:'board'}))).status,401)
  } finally { sql.close() }
})

function isolate() {
  const {DB,sql}=memoryStore()
  const pin=String(crypto.getRandomValues(new Uint32Array(1))[0]).slice(-4)
  const req=async (p,code=200,from=origin)=>{
    const request=new Request(hostname,{headers:{Origin:from,'Content-Type':'text/plain'},method:'POST',body:JSON.stringify({ratingMode:'individual',...p})})
    const r=await serve(request,{DB,PROFILE_PIN:pin})
    const v=await r.json()
    assert.equal(r.status,code, v.error)
    assert.equal(r.headers.get('Access-Control-Allow-Origin'),from===origin?from:null)
    return v
  }
  return {req,sql,pin,login: async name=>(await req({action:'login',name,pin})).token}
}
test('Two independent votes with shared feedback, per-author edit and reaction permissions',async()=>{
  const {req,login,sql}=isolate()
  const a=await login('Jameel'),b=await login('Sophia')
  assert.notEqual(a,b)
  const home='malta-test-100',id=crypto.randomUUID()
  const send=(token,action,args={},code=200)=>req({token,action,home,...args},code)
  assert.equal((await send(a,'state')).ratings.length,0)
  await send(a,'rate',{rating:'love'})
  assert.deepEqual((await send(b,'state')).ratings,[{home,author:'Jameel',withheld:true}])
  const votes=state=>state.ratings.map(r=>[r.author,r.rating])
  assert.deepEqual(votes(await send(b,'rate',{rating:'maybe'})),[['Jameel','love'],['Sophia','maybe']])
  assert.deepEqual(votes(await send(a,'state')),[['Jameel','love'],['Sophia','maybe']])
  assert.deepEqual(votes(await send(a,'rate',{rating:'no'})),[['Jameel','no'],['Sophia','maybe']])
  await send(b,'rate',{author:'Jameel',rating:'love'},403)
  await send(b,'rate',{author:'Jameel',rating:null},403)
  assert.deepEqual(votes(await send(a,'state',{ratingMode:undefined})),[['Jameel','no']])
  const body='Ein Test mit Umlauten & <Text> 💡'
  await send(a,'comment',{id,body})
  await send(a,'comment',{id,body})
  assert.equal((await send(b,'state')).counts[0].count,1)
  assert.equal((await send(b,'state')).comments[0].body,body)
  assert.equal((await send(b,'state',{home:'board'})).comments.length,0)
  await send(b,'edit',{id,body:'Geändert'},403)
  await send(b,'delete',{id},403)
  await send(a,'edit',{id,body:'Zweite Fassung'})
  assert.equal((await send(b,'state')).comments[0].body,'Zweite Fassung')
  for (const token of [a,b,b]) await send(token,'react',{target:id,symbol:'like',active:true})
  assert.equal((await send(a,'state')).reactions.length,2)
  await send(a,'react',{symbol:'heart',active:true})
  assert.equal((await send(b,'state',{home:''})).reactions.length,1)
  await send(b,'react',{target:id,symbol:'like',active:false})
  await send(a,'delete',{id})
  assert.equal((await send(b,'state')).reactions.length,1)
  await send(a,'react',{symbol:'heart',active:false})
  assert.deepEqual((await send(b,'rate',{rating:null})).ratings,[{home,author:'Jameel',withheld:true}])
  assert.deepEqual((await send(b,'rate',{rating:null})).ratings,[{home,author:'Jameel',withheld:true}])
  assert.deepEqual(votes(await send(a,'state')),[['Jameel','no']])
  assert.equal((await send(a,'rate',{rating:null})).ratings.length,0)
  assert.equal((await send(b,'state')).reactions.length,0)
  await send(a,'logout')
  await send(a,'state',{},401)
  sql.exec('UPDATE sessions SET expires=0')
  await send(b,'state',{},401)
  sql.close()
})
test('A second device sees both votes and can reset only its active profile', async()=>{
  const {sql,login,req}=isolate()
  const home='sliema-test-1'
  const first=await login('Sophia')
  const partner=await login('Jameel')
  const second=await login('Sophia')
  await req({token:first,home,action:'rate',rating:'maybe'})
  await req({token:partner,home,action:'rate',rating:'love'})
  const before=await req({token:second,home,action:'state'})
  assert.deepEqual(before.ratings.map(r=>r.rating),['love','maybe'])
  await req({token:second,home,action:'rate',rating:null})
  const after=await req({token:first,home,action:'state'})
  assert.deepEqual(after.ratings,[{home,author:'Jameel',withheld:true}])
  sql.close()
})
test('Sophia’s rating stays masked in collection, board and mutation responses until Jameel rates the same home',async()=>{
  const {sql,login,req}=isolate()
  try {
    const sophia=await login('Sophia'), jameel=await login('Jameel')
    const home='malta-test-one', elsewhere='malta-test-two'
    await req({token:jameel,action:'rate',home:elsewhere,rating:'love'})
    const hidden={home,author:'Sophia',withheld:true}
    for (const rating of ['love','maybe','no']) {
      await req({token:sophia,action:'rate',home,rating})
      for(const context of ['',home,elsewhere,'board']){
        const state=await req({token:jameel,home:context,action:'state',name:'Sophia'})
        assert.deepEqual(state.ratings.find(row=>row.home===home),hidden)
      }
    }
    const response=await req({token:jameel,action:'react',home,symbol:'like',target:'',active:true})
    assert.deepEqual(response.ratings.find(row=>row.home===home),hidden)
    const revealed=await req({token:jameel,action:'rate',home,rating:'maybe'})
    assert.deepEqual(revealed.ratings.filter(row=>row.home===home).map(row=>row.rating),['maybe','no'])
    assert.deepEqual((await req({token:jameel,action:'rate',home,rating:null})).ratings.find(row=>row.home===home),hidden)
  } finally {sql.close()}
})
test('Origin constraints, empty input, expired or missing sessions, and rate limiting',async()=>{
  const {req,sql,pin,login}=isolate()
  await req({action:'state'},401)
  await req({action:'state'},403,'https://else.example')
  const token=await login('Sophia')
  await req({action:'comment',token,id:crypto.randomUUID(),home:'board',body:'   '},400)
  await req({action:'rate',token,home:'board',rating:'love'},400)
  await req({action:'rate',token,home:'test-2',rating:'whatever'},400)
  await req({action:'login',pin,name:'Unbekannt'},401)
  for(let i=0;i<9;i++)await req({action:'login',pin:'',name:'Jameel'},401)
  await req({action:'login',pin,name:'Jameel'},429)
  const opt=await serve(new Request(hostname,{method:'OPTIONS',headers:{Origin:origin}}),{})
  assert.equal(opt.status,204)
  sql.close()
})
