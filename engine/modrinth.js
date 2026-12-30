/* Modrinth: wyszukiwanie, projekty, wersje i rozpoznawanie plików po sumie kontrolnej. */
const { json } = require('./net');
const API = 'https://api.modrinth.com/v2';
const TYPE = { mods: 'mod', resourcepacks: 'resourcepack', shaderpacks: 'shader', packs: 'modpack' };
const enc = encodeURIComponent, arr = (a) => enc(JSON.stringify(a));
const memo = new Map();
async function cached(url) { const c = memo.get(url); if (c && Date.now() - c[0] < 3e5) return c[1]; const v = await json(url); if (memo.size > 300) memo.clear(); memo.set(url, [Date.now(), v]); return v; }
const KIND = Object.fromEntries(Object.entries(TYPE).map(([k, v]) => [v, k]));
const hit = (h) => ({ id: h.project_id, slug: h.slug, kind: KIND[h.project_type] || 'mods', name: h.title, desc: h.description, author: h.author, icon: h.icon_url || '', image: h.featured_gallery || (h.gallery && h.gallery[0]) || '', downloads: h.downloads, follows: h.follows, updated: h.date_modified, created: h.date_created, cats: h.display_categories || [] });
/* o: { kind, q, author, sort, version, loader, cat, offset } */
async function search(o) {
  const f = [[`project_type:${TYPE[o.kind] || 'mod'}`]]; if (o.version) f.push([`versions:${o.version}`]); if (o.cat) f.push([`categories:${o.cat}`]);
  if (o.loader && o.kind !== 'resourcepacks') f.push(o.loader === 'quilt' && o.kind === 'mods' ? ['categories:quilt', 'categories:fabric'] : [`categories:${o.loader}`]);
  if (o.author) f.push([`author:${o.author}`]);
  const sort = ['relevance', 'downloads', 'follows', 'newest', 'updated'].includes(o.sort) ? o.sort : 'relevance';
  const d = await cached(`${API}/search?query=${enc(o.q || '')}&facets=${arr(f)}&index=${sort}&limit=24&offset=${Math.max(0, o.offset | 0)}`); return { hits: d.hits.map(hit), total: d.total_hits };
}
const members = async (id) => { try { return (await cached(`${API}/project/${enc(id)}/members`)).sort((a, b) => (b.role === 'Owner') - (a.role === 'Owner')).map((m) => m.user.username); } catch { return []; } };
async function project(id) {
  const [p, who] = await Promise.all([cached(`${API}/project/${enc(id)}`), members(id)]);
  return { id: p.id, slug: p.slug, kind: KIND[p.project_type] || 'mods', name: p.title, desc: p.description, body: p.body, icon: p.icon_url || '', authors: who, downloads: p.downloads, follows: p.followers, updated: p.updated, created: p.published, cats: p.categories, loaders: p.loaders, versions: p.game_versions, gallery: (p.gallery || []).sort((a, b) => b.featured - a.featured || a.ordering - b.ordering).map((g) => ({ url: g.url, title: g.title || '' })), license: (p.license && (p.license.name || p.license.id)) || '', links: { source: p.source_url, issues: p.issues_url, wiki: p.wiki_url, discord: p.discord_url }, url: `https://modrinth.com/${p.project_type}/${p.slug}` };
}
const slim = (v) => ({ id: v.id, project: v.project_id, number: v.version_number, name: v.name, type: v.version_type, loaders: v.loaders, game: v.game_versions, date: v.date_published, downloads: v.downloads, changelog: v.changelog || '', deps: (v.dependencies || []).map((d) => ({ project: d.project_id, version: d.version_id, type: d.dependency_type })), files: v.files });
const mainFile = (v, re) => { const f = v.files.filter((x) => re.test(x.filename)); return f.find((x) => x.primary) || f[0]; };
async function versions(id, { loaders, game } = {}) { const q = [...(loaders ? [`loaders=${arr(loaders)}`] : []), ...(game ? [`game_versions=${arr([game])}`] : [])].join('&'); return (await cached(`${API}/project/${enc(id)}/version${q ? `?${q}` : ''}`)).map(slim); }
const version = async (id) => slim(await cached(`${API}/version/${enc(id)}`));
async function many(path, key, ids) { const out = []; for (let i = 0; i < ids.length; i += 80) out.push(...(await cached(`${API}/${path}?${key}=${arr(ids.slice(i, i + 80))}`))); return out; }
const projects = async (ids) => new Map((ids.length ? await many('projects', 'ids', [...new Set(ids)]) : []).map((p) => [p.id, p]));
async function owners(teams) { const m = new Map(); if (teams.length) for (const t of await many('teams', 'ids', [...new Set(teams)])) if (t.length) m.set(t[0].team_id, (t.find((x) => x.role === 'Owner') || t[0]).user.username); return m; }
const byHash = async (hashes) => { const out = {}; for (let i = 0; i < hashes.length; i += 200) Object.assign(out, await json(`${API}/version_files`, undefined, { hashes: hashes.slice(i, i + 200), algorithm: 'sha1' })); return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, slim(v)])); };
const updates = async (hashes, loaders, game) => { const out = {}; for (let i = 0; i < hashes.length; i += 200) Object.assign(out, await json(`${API}/version_files/update`, undefined, { hashes: hashes.slice(i, i + 200), algorithm: 'sha1', loaders, game_versions: [game], version_types: ['release'] })); return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, slim(v)])); };
module.exports = { search, project, versions, version, projects, owners, byHash, updates, mainFile, TYPE, forget: () => memo.clear() };
