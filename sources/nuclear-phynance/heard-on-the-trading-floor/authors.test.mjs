import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { index, payload } from './authors.mjs'

const time = '2016-06-08 10:50'
const profile = '<a href="/User/Show%20User%20Details.aspx?UserIDKey=588">HitmanH</a>'
const reply = '<a href="/Create%20Post.aspx?PostIDKey=181274&amp;mode=flat">'
const html = '<tr class="PostRowAlternate"><td class="AuthorCell">' + profile +
  '</td><td class="PostCellAlternate"><tr class="PostHeaderRowAlternate"><span>' + time +
  '</span></tr><tr class="PostBodyRowAlternate">' +
  profile.replace('588', '2').replace('HitmanH', 'FDAXHunter') + reply.replace('181274', '176868') +
  '</tr></td></tr><tr class="PostActionsRowAlternate">' + reply + '</tr>'
const post = { post_id_key: '181274', handle: 'HitmanH', display_time: time, captures: 'C082', wayback_captures: 'IA042' }
const captures = [{ capture: 'C082', posts: '1' }, { capture: 'IA042', posts: '1' }]
const check = sample => index([post], captures, entry => entry.capture === 'C082' ? html : sample)

test('quote links in the body do not supply the profile or action', () => {
  assert.equal(check(html), 'post_id_key\tuser_id_key\thandle\toccurrences\n181274\t588\tHitmanH\t2\n')
})
for (const [label, mutant, error] of [
  ['reassigned account', html.replace('588', '2'), /conflicting profile/],
  ['renamed account', html.replace('HitmanH', 'FDAXHunter'), /handle/],
  ['two profiles', html.replace(profile, profile + profile), /one profile/],
  ['missing action', html.replace('PostActionsRow', 'OtherRow'), /unpaired/],
  ['wrong post', html.replace('181274', '176868'), /unexpected/],
  ['time changed', html.replace('10:50', '10:51'), /time/],
  ['extra row', html + html, /row count/]
]) {
  test(label, () => assert.throws(() => check(mutant), error))
}
test('missing capture', () => {
  assert.throws(() => index([post], captures.slice(0, 1), () => html), /missing evidence/)
})
test('repeated post in one capture', () => {
  assert.throws(() => index([post], [{ capture: 'C082', posts: '2' }], () => html + html), /repeated post/)
})
test('a copied and edited page of the right length fails its digest', () => {
  const bytes = Buffer.from(html)
  const entry = { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }
  assert.equal(payload(entry, bytes), html)
  bytes[0] ^= 1
  assert.throws(() => payload(entry, bytes), /file digest/)
})
