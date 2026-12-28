// Only the directory layouts observed in these captures. Empty means no
// extractable entries, never proof that a department has no research groups.
function decode(value) {
    const named = {amp: '&', quot: '"', apos: "'", nbsp: ' ', lt: '<', gt: '>', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', eacute: 'é'}
    return value.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (entity, key) => {
        if (!key.startsWith('#')) return named[key] ?? entity
        const n = Number(key.substring(1).replace(/^x/i, '0x'))
        return n <= 0x10ffff ? String.fromCodePoint(n) : entity
    })
}

export function plain(html) {
    return decode(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
}

export function link(tag, baseUrl) {
    const href = tag.match(/\shref\s*=\s*(["'])(.*?)\1/i)?.[2]
    if (!href || href.startsWith('#')) return '-'
    const url = new URL(decode(href), baseUrl)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '-'
}

export function groups(html, baseUrl) {
    const {hostname, pathname} = new URL(baseUrl)
    const path = pathname.replace(/\/$/, '')
    const rows = []
    if (hostname === 'psychology.northwestern.edu' && path === '/research/laboratories.html') {
        const list = html.match(/<h2\b[^>]*>\s*Laboratories\s*<\/h2>\s*<ul\b[^>]*>([\s\S]*?)<\/ul>/i)?.[1] ?? ''
        for (const [, tag, name] of list.matchAll(/<li\b[^>]*>\s*(<a\b[^>]*>)([\s\S]*?)<\/a>/gi)) {
            rows.push([plain(name), link(tag, baseUrl), '-'])
        }
    } else if (/^(?:prod\.)?lsa\.umich\.edu$/.test(hostname) && path.endsWith('/ccn-labs---research-groups.html')) {
        const section = html.split(/<h1\b[^>]*>\s*CCN Research Laboratories\s*<\/h1>/i)[1] ?? ''
        for (const [, prefix, tag, name] of section.matchAll(/<li\b[^>]*>([^<]+)(<a\b[^>]*>)([\s\S]*?)<\/a>/gi)) {
            const person = plain(prefix).match(/^(.+?)\s*[—–]$/)?.[1]
            if (person) rows.push([plain(name), link(tag, baseUrl), person])
        }
    } else if (hostname === 'psychiatry.med.wayne.edu' && path === '/labs') {
        // Neuro C.A.S.T. has a card but no link. Keep both of its listed directors.
        const cards = html.split(/(?=<(?:a|div)\b[^>]*\bclass=["']block bg-green-800\b)/i).slice(1)
        for (const card of cards) {
            const name = card.match(/<div\b[^>]*\sid=["']promo-\d+["'][^>]*>([\s\S]*?)<\/div>/i)?.[1]
            if (!name) continue
            const people = plain(card.match(/<p>\s*Directors?:\s*([\s\S]*?)<\/p>/i)?.[1] ?? '')
                .replace(/,\s*(?:M\.D\.|Ph\.D\.)/g, '').split(/,?\s+and\s+/).join(' | ')
            rows.push([plain(name), link(card.split('>', 1)[0], baseUrl), people || '-'])
        }
    }
    // Georgia Tech /research/laboratories returned an invalid vocabulary
    // notice and an empty listing. The other links belong to navigation.
    return rows
}
