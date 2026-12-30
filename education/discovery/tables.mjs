import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

export const here = fileURLToPath(new URL('.', import.meta.url))

export function read(name, root = here) {
  const lines = readFileSync(join(root, name), 'utf8').replace(/\r?\n$/, '').split(/\r?\n/)
  const keys = lines.shift().split('\t')
  if (new Set(keys).size !== keys.length) throw Error(name + ': duplicate column')
  return lines.map((line, i) => {
    const fields = line.split('\t')
    if (fields.length !== keys.length) throw Error(name + ':' + (i + 2) + ' column count')
    return Object.fromEntries(keys.map((k,j) => [k, fields[j]]))
  })
}

export function tsv(rows) {
  if (!rows.length) throw Error('empty table')
  const keys = Object.keys(rows[0])
  return [keys, ...rows.map(r => keys.map(k => {
    if (r[k] == null || /[\r\n\t]/.test(r[k])) throw Error('invalid field ' + k)
    return r[k]
  }))].map(a => a.join('\t') + '\n').join('')
}
