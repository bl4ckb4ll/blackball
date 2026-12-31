// Check only the explicit department pages absent from the scoped crawl.
// Existing successful bytes and times remain paired. Never execute site scripts.
import {read,request,hash,cached,table} from '../../crawl.mjs'
import {join} from 'node:path'
import {readFileSync,mkdirSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'

const dir=process.argv[2],out=[]
mkdirSync(join(dir,'pages'),{recursive:true})
for(const [key,school,url] of read(new URL('supplement.tsv',import.meta.url))){
  assert(/^web-[a-z-]+$/.test(key) && url.startsWith('https://'))
  const path=join(dir,'pages',key+'.live')
  if(!existsSync(path)){
    try{
      const bytes=await request(url)
      assert(/<html\b/i.test(bytes.toString()))
      cached(path+'.time',new Date().toISOString())
      cached(path,bytes)
    }catch(error){
      console.error(key,error.message.slice(-130))
      out.push([key,school,url,new Date().toISOString(),'-','uncompared'])
      continue
    }
  }
  out.push([key,school,url,readFileSync(path+'.time','utf8'),hash(readFileSync(path)),'retrieved'])
}
table(join(dir,'supplement.tsv'),'page institution source_url fetched_utc html_sha256 status',out.sort())
