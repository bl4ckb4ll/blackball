// Replay one reviewed source without downloading a complete campus index.
import {read,request,hash} from './crawl.mjs'
import {verify} from './capture.mjs'
import {plain} from './psych.mjs'
import {clean} from './directories.mjs'
import assert from 'node:assert/strict'

const [key,phrase]=process.argv.slice(2)
const rows=['./captures.tsv','./chemistry/captures.tsv','./chemistry/expansion/captures.tsv','./chemistry/discovery/captures.tsv']
  .flatMap(file=>read(new URL(file,import.meta.url))).filter(row=>row[0]===key)
assert.equal(rows.length,1,'Expected a page key from captures.tsv')
const [,url,utc,collection,warc,start,size,gzipHash,sha1,htmlHash]=rows[0]
assert(warc.startsWith('https://data.commoncrawl.org/crawl-data/'+collection+'/segments/'))
const bytes=await request(warc,Number(start),Number(size))
assert.equal(hash(bytes),gzipHash)
const body=verify(bytes,url,utc,sha1)
assert.equal(hash(body),htmlHash)
console.log(utc,url,htmlHash)
if(phrase){
  const content=plain(clean(body.toString()))
  const pos=content.toLowerCase().indexOf(phrase.toLowerCase())
  assert(pos>=0,'Phrase missing from normalized text')
  console.log(content.slice(Math.max(0,pos-70),pos+phrase.length+90).replace(/\p{Cc}/gu,' '))
}
