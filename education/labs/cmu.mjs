// Carnegie Mellon Robotics Institute, Labs & Groups. Preserve the directory's
// names and associations. A card may also describe a collaborating lab.
function cmuText(value) {
  const entities = {amp:'&', quot:'"', apos:"'", lt:'<', gt:'>', nbsp:' ', ndash:'–', mdash:'—', rsquo:'’', lsquo:'‘'};
  return value.replace(/<[^>]*>/g, ' ').replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (_, key) => {
    if (key.startsWith('#')) return String.fromCodePoint(Number(key.slice(1).replace(/^x/i, '0x')));
    if (!Object.hasOwn(entities, key)) throw new Error('Unknown CMU character entity ' + key);
    return entities[key];
  }).replace(/\s+/g, ' ').trim();
}

export function groups(html, baseUrl) {
  const cards = String(html).split(/<div\s+class=["']info-card["']\s*>/i).slice(1);
  if (!cards.length || cards.length !== (String(html).match(/class=["']info-card__title["']/gi) || []).length)
    throw new Error('CMU Robotics Institute directory missing or card structure changed');
  const names = new Set(), urls = new Set();
  return cards.map((card, index) => {
    const link = card.match(/^\s*<a\b([^>]*)>([\s\S]*?)<\/a>/i);
    const href = link?.[1].match(/\bhref=["']([^"']+)["']/i)?.[1];
    const title = link?.[2].match(/<div\s+class=["']info-card__title["']\s*>([\s\S]*?)<\/div>/i)?.[1];
    if (!href || !title) throw new Error('Missing CMU group link or title at card ' + (index + 1));
    const url = new URL(cmuText(href), baseUrl);
    const name = cmuText(title);
    if (!name || !/^https?:$/.test(url.protocol) || names.has(name) || urls.has(url.href))
      throw new Error('Invalid or duplicate CMU group at card ' + (index + 1));
    names.add(name);
    urls.add(url.href);
    const listed = [...link[2].matchAll(/<div\s+class=["']info-card__head["']\s*>([\s\S]*?)<\/div>/gi)];
    if (!listed.length && link[2].includes('info-card__head')) throw new Error('Unparsed CMU names for ' + name);
    const people = listed.flatMap(match => cmuText(match[1]).split(/\s*,\s*/)).filter(Boolean);
    return [name, url.href, [...new Set(people)].join(' | ') || '-', card.includes('>Collaborating Lab<') ? 'collaborating lab' : 'directory listing'];
  });
}
