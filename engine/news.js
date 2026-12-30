/* Aktualności z oficjalnych źródeł. Wynik trzymamy godzinę, żeby nie pytać serwerów bez potrzeby. */
const fs = require('fs');
const path = require('path');
const { json, net } = require('./net');
const MR = require('./modrinth');
const HOST = 'https://launchercontent.mojang.com', TTL = 3600000;
const txt = (s) => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const img = (i) => (i && i.url ? new URL(i.url, HOST).href : ''), https = (u) => (/^https:\/\//.test(u || '') ? u : '');
const time = (d) => { const t = new Date(d).getTime(); return Number.isFinite(t) ? t : 0; };
/* Każde źródło osobno: awaria jednego nie zabiera pozostałych */
const SRC = {
  async patches() { const d = await json(`${HOST}/v2/javaPatchNotes.json`); return d.entries.slice(0, 40).map((e) => ({ id: `p-${e.id}`, cat: e.type === 'release' ? 'release' : 'snapshot', title: e.title, text: txt(e.shortText), image: img(e.image), at: time(e.date), note: String(e.contentPath || '') })); },
  async minecraft() { const d = await json(`${HOST}/v2/news.json`); return d.entries.filter((e) => /java/i.test(`${e.category} ${(e.newsType || []).join(' ')}`)).slice(0, 25).map((e) => ({ id: `n-${e.id}`, cat: 'minecraft', title: txt(e.title), text: txt(e.text), image: img(e.newsPageImage || e.playPageImage), at: time(e.date), url: https(e.readMoreLink) })); },
  async modrinth() { const r = await fetch(net.rewrite('https://modrinth.com/news/feed/rss.xml'), { headers: { 'User-Agent': net.agent }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); const x = await r.text(), g = (s, k) => txt((s.match(new RegExp(`<${k}[^>]*>([\\s\\S]*?)</${k}>`)) || [])[1]); return [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 12).map(([, s]) => ({ id: `m-${g(s, 'link')}`, cat: 'modrinth', title: g(s, 'title'), text: g(s, 'description').slice(0, 300), image: https((s.match(/https:\/\/[^"'\s<>&]+\.(?:webp|png|jpe?g)/) || [])[0]), at: time(g(s, 'pubDate')), url: https(g(s, 'link')) })); },
  async packs() { return (await MR.search({ kind: 'packs', sort: 'newest' })).hits.slice(0, 8).map((h) => ({ id: `k-${h.id}`, cat: 'packs', title: h.name, text: h.desc, image: h.image || h.icon, at: time(h.created), project: h })); },
  async mods() { return (await MR.search({ kind: 'mods', sort: 'updated' })).hits.sort((a, b) => b.downloads - a.downloads).slice(0, 8).map((h) => ({ id: `o-${h.id}`, cat: 'mods', title: h.name, text: h.desc, image: h.image || h.icon, at: time(h.updated), project: h })); }
};
class News {
  constructor(file) { this.file = file; try { this.c = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { this.c = {}; } }
  async get(force) { let dirty = false, failed = 0; await Promise.all(Object.entries(SRC).map(async ([k, f]) => { const c = this.c[k]; if (!force && c && Date.now() - c.at < TTL) return; try { this.c[k] = { at: Date.now(), items: await f() }; dirty = true; } catch { failed++; } })); if (dirty) { fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(this.file, JSON.stringify(this.c)); } return { items: Object.values(this.c).flatMap((c) => c.items || []).sort((a, b) => b.at - a.at), failed }; }
  async note(p) { if (!/^javaPatchNotes\/[\w.-]+\.json$/.test(p)) throw new Error('Nieznany artykuł.'); const d = await json(`${HOST}/v2/${p}`); return { title: d.title, body: String(d.body || '').replace(/(src|href)="\//g, `$1="${HOST}/`) }; }
}
module.exports = { News };
