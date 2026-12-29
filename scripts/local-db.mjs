import {readFileSync,readdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'

// The local preview and tests use the production migrations in memory only.
export function memoryStore() {
  const directory=new URL('../drizzle/', import.meta.url)
  const sql=new DatabaseSync(':memory:')
  for (let f of readdirSync(directory).filter(n=>n.endsWith('.sql')).sort()) sql.exec(readFileSync(new URL(f,directory),'utf8'))
  const DB={
    prepare(q){
      const stmt=sql.prepare(q)
      let vals=[]
      return { bind(...a){vals=a;return this},first(){return stmt.get(...vals)},run(){
        if(stmt.columns().length)return {results:stmt.all(...vals)}
        return {meta:{changes:stmt.run(...vals).changes}}
      }}
    },
    batch(items){
      sql.exec('BEGIN')
      try {
        const results=items.map(s=>s.run())
        sql.exec('COMMIT')
        return results
      } catch(error) {
        sql.exec('ROLLBACK')
        throw error
      }
    }
  }
  return {DB,sql}
}
