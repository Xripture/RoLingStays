const USERS = ['Jameel', 'Sophia']
const MOODS = ['love', 'maybe', 'no']
const SYMBOLS = ['heart', 'like', 'think', 'fire']
const allowedOrigin = 'https://xripture.github.io'
const collection = new URL('/RoLingStays/', allowedOrigin)
const linkFields = new Set([
  'wohnung','search','vergleich','auswahl','bilder','land','insel','city','district',
  'portal','jameel','sophia','untervermietung','alternatives','status','type',
  'currency','mood','features','sort','priceMin','priceMax','areaMin','areaMax',
  'bedroomsMin','bedroomsMax','roomsMin','roomsMax'
])

// Keep bookmarks from the original host working without copying unrelated
// query parameters (for example, login credentials) onto the public URL.
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/feedback') return serve(request, env)
    if (url.pathname !== '/' && url.pathname !== '/index.html') {
      return new Response(null, {status:404})
    }
    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response(null, {status:405, headers:{Allow:'GET, HEAD'}})
    }
    const target = new URL(collection)
    for (const [k,v] of url.searchParams) {
      if (linkFields.has(k)) target.searchParams.append(k,v)
    }
    return new Response(null, {status:302, headers:{
      Location:target.href, 'Referrer-Policy':'no-referrer',
      'Cache-Control':'no-store', 'X-Robots-Tag':'noindex, nofollow'
    }})
  }
}

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const homeId = /^(?:board|[a-z0-9]+(?:-[a-z0-9]+)+)$/
const member = (list, s) => typeof s === 'string' && list.includes(s)
const isHome = id => typeof id === 'string' && id.length <= 160 && homeId.test(id)
const hex = a => Array.from(a, x => x.toString(16).padStart(2,'0')).join('')
const digest = async s => hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))))

// The password and session digests stay on the service. The browser only gets
// a random, revocable session of its own, never a database or hosting key.
export async function serve(request, env) {
  const url = new URL(request.url)
  const origin = request.headers.get('Origin')
  const dev = ['127.0.0.1','localhost'].includes(url.hostname)
  const allowed = !origin || origin === allowedOrigin || origin === url.origin ||
    (dev && /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/.test(origin))
  const headers = new Headers({
    'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
    'X-Robots-Tag':'noindex, nofollow','Vary':'Origin'
  })
  const send = (data,status=200) => new Response(status===204?null:JSON.stringify(data), {status,headers})
  const fail = (error,status=400) => send({error},status)
  if (!allowed) return fail('origin',403)
  if (origin) headers.set('Access-Control-Allow-Origin',origin)
  if (request.method==='OPTIONS') {
    headers.set('Access-Control-Allow-Methods','GET, POST, OPTIONS')
    headers.set('Access-Control-Allow-Headers','Content-Type')
    return send(null,204)
  }
  const db = env.DB
  if (!db || !env.PROFILE_PIN) return fail('offline',503)
  if (request.method==='GET') return send({service:'RoLingStays', ready:true})
  if (request.method!=='POST') return fail('method',405)
  if (!/^(?:text\/plain|application\/json)(?:;|$)/i.test(request.headers.get('Content-Type')||'')) return fail('type',415)
  if (Number(request.headers.get('Content-Length'))>12500) return fail('length',413)
  let input
  try {
    const bytes = await request.text()
    if (bytes.length>12500) return fail('length',413)
    input=JSON.parse(bytes)
  } catch { return fail('json') }
  if (!input || Array.isArray(input) || typeof input!=='object') return fail('json')
  const now=Date.now()
  const stmt = (sql,...params) => params.length ? db.prepare(sql).bind(...params) : db.prepare(sql)
  const {action,home='',target='',symbol,rating,id}=input
  try {
    if (action==='login') {
      // Per visitor, short-lived. Never store network addresses in the database.
      const ip=request.headers.get('CF-Connecting-IP') || 'default'
      const key=await digest('login:'+Math.floor(now/86400000)+':'+ip)
      const attempt=await stmt('INSERT INTO limits (key,attempts,until) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN until <= ? THEN 1 ELSE attempts+1 END, until=CASE WHEN until <= ? THEN excluded.until ELSE until END RETURNING attempts,until',key,now+60000,now,now).first()
      if (attempt.attempts>10) return send({error:'limit',seconds:Math.ceil((attempt.until-now)/1000)},429)
      if (!member(USERS,input.name) || typeof input.pin!=='string' || input.pin!==env.PROFILE_PIN) return fail('login',401)
      const token=hex(crypto.getRandomValues(new Uint8Array(32)))
      const expires=now+30*24*3600*1000
      await db.batch([
        stmt('DELETE FROM limits WHERE key=? OR until<=?',key,now),
        stmt('DELETE FROM sessions WHERE expires<=?',now),
        stmt('INSERT INTO sessions(digest,name,expires) VALUES(?,?,?)',await digest(token),input.name,expires)
      ])
      return send({token,name:input.name,expires})
    }
    if (typeof input.token!=='string'||!/^[0-9a-f]{64}$/.test(input.token)) return fail('session',401)
    const hash=await digest(input.token)
    const session=await stmt('SELECT name,expires FROM sessions WHERE digest=? AND expires>?',hash,now).first()
    if (!session || !member(USERS,session.name)) return fail('session',401)
    const user=session.name
    if (action==='logout') {
      await stmt('DELETE FROM sessions WHERE digest=?',hash).run()
      return send({ok:true})
    }
    if (home!=='' && !isHome(home)) return fail('home')
    if (action!=='state' && !home) return fail('home')
    if (action==='rate') {
      if (home==='board' || !(rating===null||member(MOODS,rating))) return fail('rating')
      if (input.author!==undefined && input.author!==user) return fail('denied',403)
      // Only the authenticated profile can change or reset its own vote.
      if (rating===null) {
        await stmt('DELETE FROM profile_ratings WHERE home=? AND author=?',home,user).run()
      } else {
        await stmt('INSERT INTO profile_ratings(home,author,rating,updated) VALUES(?,?,?,?) ON CONFLICT(home,author) DO UPDATE SET rating=excluded.rating,updated=excluded.updated',home,user,rating,now).run()
      }
    } else if (action==='react') {
      if (!member(SYMBOLS,symbol)||typeof input.active!=='boolean'||typeof target!=='string'||(target!==''&&!uuid.test(target))) return fail('reaction')
      if (!input.active) await stmt('DELETE FROM reactions WHERE home=? AND target=? AND author=? AND symbol=?',home,target,user,symbol).run()
      else {
        const res=await stmt("INSERT OR IGNORE INTO reactions(home,target,author,symbol) SELECT ?,?,?,? WHERE ?='' OR EXISTS(SELECT 1 FROM comments WHERE id=? AND home=?)",home,target,user,symbol,target,target,home).run()
        if (!res.meta.changes && target && !await stmt('SELECT id FROM comments WHERE id=? AND home=?',target,home).first()) return fail('missing',404)
      }
    } else if (action==='comment'||action==='edit'||action==='delete') {
      if (typeof id!=='string'||!uuid.test(id)) return fail('id')
      const body=typeof input.body==='string'?input.body.trim():''
      if (action!=='delete'&&(!body||body.length>2000||body.includes('\0'))) return fail('length')
      if (action==='comment') {
        const res=await stmt('INSERT OR IGNORE INTO comments(id,home,author,body,created) VALUES(?,?,?,?,?)',id,home,user,body,now).run()
        if (!res.meta.changes && !await stmt('SELECT id FROM comments WHERE id=? AND home=? AND author=? AND body=?',id,home,user,body).first()) return fail('duplicate',409)
      } else if (action==='edit') {
        const res=await stmt('UPDATE comments SET body=?,edited=? WHERE id=? AND home=? AND author=?',body,now,id,home,user).run()
        if (!res.meta.changes) return fail('denied',403)
      } else {
        const batch=await db.batch([
          stmt('DELETE FROM reactions WHERE home=? AND target=? AND EXISTS (SELECT 1 FROM comments WHERE id=? AND author=? AND home=?)',home,id,id,user,home),
          stmt('DELETE FROM comments WHERE id=? AND home=? AND author=?',id,home,user)
        ])
        if (!batch[1].meta.changes) return fail('denied',403)
      }
    } else if (action!=='state') return fail('action')
    const [rs,counts,reactions,comments]=await db.batch([
      stmt('SELECT home,rating,author,updated FROM profile_ratings ORDER BY home,author'),
      stmt('SELECT home,count(*) AS count FROM comments GROUP BY home'),
      stmt("SELECT home,target,author,symbol FROM reactions WHERE target='' OR home=? ORDER BY home,author,symbol",home),
      stmt('SELECT id,author,body,created,edited FROM comments WHERE home=? ORDER BY created,id',home)
    ])
    // Requests without individual mode receive just the caller’s own votes.
    const ownRatings = rs.results.filter(row => row.author === user)
    let ratings = ownRatings
    if (input.ratingMode === 'individual') {
      const ratedHomes = new Set(ownRatings.map(row => row.home))
      ratings = rs.results.map(row => ratedHomes.has(row.home)
        ? row
        : {home:row.home, author:row.author, withheld:true})
    }
    return send({name:user,home,ratingMode:'individual',ratings,counts:counts.results,reactions:reactions.results,comments:comments.results})
  } catch { return fail('service',503) }
}
