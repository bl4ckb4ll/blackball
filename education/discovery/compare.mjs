// Use the original keys. Never treat a matching URL as proof of offering identity.
import { resolve } from 'node:path'
import { read, tsv } from './tables.mjs'

const [mode, file] = process.argv.slice(2)
if (!['works','documents'].includes(mode) || !file)
  throw Error('Usage: node compare.mjs works|documents INPUT.tsv')
const external = read(resolve(file), '/')
const collections = ['gender-studies','liberal-arts','marxism']
const text = s => ' ' + s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'')
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim() + ' '
const keys = new Set()
function validate(key, required) {
  if (!key || keys.has(key) || required.some(s => !s?.trim() || s === '-'))
    throw Error('missing data or duplicate key ' + key)
  keys.add(key)
}

if (mode === 'works') {
  const readings = collections.flatMap(collection =>
    read('../teaching/' + collection + '/readings.tsv').map(r => ({
      collection, reading:r.reading, course:r.course,
      title:text(r.title || r.work_and_extent || ''), author:text(r.author_or_editor)
    })))
  const rows = external.flatMap(({id,title,author}) => {
    validate(id,[title,author])
    const main = text(title.split(':')[0])
    const surname = text(author).trim().split(' ').pop()
    if (!surname || !main.trim()) throw Error('empty search terms for ' + id)
    const matches = readings.filter(r => r.title.includes(main) && r.author.includes(' ' + surname + ' '))
    if (!matches.length) return [{id,result:'no candidate',collection:'-',reading:'-',course:'-'}]
    return matches.map(({collection,reading,course}) => ({id,result:'inspect',collection,reading,course}))
  })
  process.stdout.write(tsv(rows))
} else {
  const sources = [
    ['../philosophy/syllabi.tsv','url'],['../majors/courses.tsv','source'],
    ...collections.map(c => ['../teaching/' + c + '/courses.tsv','syllabus'])
  ]
  const docs = new Map()
  const base = s => {
    const url = new URL(s)
    if (!['http:','https:'].includes(url.protocol)) throw Error('unexpected URL ' + s)
    url.hash = ''
    return url.href
  }
  for (const [name,col] of sources) {
    for (const [i,r] of read(name).entries()) {
      if (!r[col] || r[col] === '-') continue
      const key = base(r[col])
      if (!docs.has(key)) docs.set(key, [])
      docs.get(key).push(name + '#L' + (i+2))
    }
  }
  const rows = external.map(({id,url}) => {
    validate(id,[url])
    const references = docs.get(base(url))
    return {id,url,result:references ? 'URL seen' : 'no URL match',references:references?.join('|') || '-'}
  })
  process.stdout.write(tsv(rows))
}
