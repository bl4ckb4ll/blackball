// Account links on the archived Nuclear Phynance pages for thread 6082.
// Deliberately recognizes only the recorded layout. replay.py checks body text.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'

const local = name => readFileSync(new URL(name, import.meta.url), 'utf8')
const digest = bytes => createHash('sha256').update(bytes).digest('hex')

function table(name) {
  const [header, ...lines] = local(name).trimEnd().split(/\r?\n/)
  const columns = header.split('\t')
  return lines.map(line => {
    const cells = line.split('\t')
    assert.equal(cells.length, columns.length, name)
    return Object.fromEntries(columns.map((column, i) => [column, cells[i]]))
  })
}

export function payload(entry, bytes) {
  const id = entry.capture
  assert.equal(bytes.length, Number(entry.bytes), id + ' length')
  assert.equal(digest(bytes), entry.sha256, id + ' file digest')
  if (!entry.record_sha256) return bytes.toString('utf8')
  const record = gunzipSync(bytes)
  assert.equal(digest(record), entry.record_sha256, id + ' WARC digest')
  const boundary = '\r\n\r\n'
  const warc_end = record.indexOf(boundary)
  const http_end = record.indexOf(boundary, warc_end + 4)
  assert.ok(warc_end > 0 && http_end > warc_end && record.subarray(-4).equals(Buffer.from(boundary)), id)
  const body = record.subarray(http_end + 4, -4)
  assert.equal(digest(body), entry.payload_sha256, id + ' payload digest')
  return body.toString('utf8')
}

function one(text, pattern, field) {
  const matches = [...text.matchAll(pattern)]
  assert.equal(matches.length, 1, 'expected one ' + field)
  return matches[0]
}

export function bindings(html) {
  return html.split(/<tr class="PostRow(?:Alternate)?">/).slice(1).map(row => {
    const [message, actions, ...extra] = row.split(/<tr class="PostActionsRow(?:Alternate)?">/)
    assert.ok(actions && !extra.length, 'unpaired action row')
    const [author, post] = message.split(/<td class="PostCell(?:Alternate)?"/)
    assert.ok(post && author.includes('<td class="AuthorCell"'), 'missing author cell')
    const [, account, handle] = one(author,
      /<a [^>]*href="\/User\/Show%20User%20Details\.aspx\?UserIDKey=(\d+)">([^<>\t\r\n]+)<\/a>/g, 'profile')
    const header = post.split(/<tr class="PostBodyRow(?:Alternate)?">/)[0]
    const [, time] = one(header, />(\d{4}-\d\d-\d\d \d\d:\d\d)<\/span>/g, 'time')
    const [, id] = one(actions, /href="\/Create%20Post\.aspx\?PostIDKey=(\d+)&amp;mode=flat"/g, 'reply')
    return { id, account, handle, time }
  })
}

export function index(posts, captures, read) {
  const records = new Map(posts.map(post => [post.post_id_key, {
    post, expected: new Set([post.captures, post.wayback_captures]
      .flatMap(value => value.split(',')).filter(value => value !== '-')),
    account: undefined, count: 0
  }]))
  assert.equal(records.size, posts.length, 'duplicate post')
  const by_capture = new Set()
  for (const entry of captures) {
    const key = entry.capture
    assert.ok(!by_capture.has(key), 'duplicate capture ' + key)
    by_capture.add(key)
    const found = bindings(read(entry))
    assert.equal(found.length, Number(entry.posts), key + ' row count')
    for (const { id, account, handle, time } of found) {
      const record = records.get(id)
      assert.ok(record?.expected.delete(key), key + ' unexpected or repeated post ' + id)
      assert.equal(handle, record.post.handle, id + ' handle')
      assert.equal(time, record.post.display_time, id + ' time')
      record.account ??= account
      assert.equal(record.account, account, id + ' conflicting profile')
      record.count++
    }
  }
  const lines = ['post_id_key\tuser_id_key\thandle\toccurrences']
  for (const [id, { post, expected, account, count }] of records) {
    assert.ok(account && !expected.size, id + ' missing evidence ' + [...expected].join(','))
    lines.push([id, account, post.handle, count].join('\t'))
  }
  return lines.join('\n') + '\n'
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [, , cache, option, ...extra] = process.argv
  assert.ok(cache && [undefined, '--print'].includes(option) && !extra.length,
    'usage: node authors.mjs CACHE [--print]')
  const captures = table('warcs.tsv').filter(row => row.role === 'thread').concat(table('wayback.tsv'))
  const result = index(table('posts.tsv'), captures, row => {
    assert.equal(basename(row.file), row.file)
    return payload(row, readFileSync(join(cache, row.file)))
  })
  if (option) process.stdout.write(result)
  else {
    assert.equal(result, local('post-authors.tsv').replaceAll('\r\n', '\n'), 'account index changed')
    console.log('Verified %d post links across %d captures.', result.trimEnd().split('\n').length - 1, captures.length)
  }
}
