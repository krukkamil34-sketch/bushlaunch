/* Modpacki z Modrinth (.mrpack): tworzą nowy profil albo aktualizują istniejący. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { json, download, valid } = require('./net');
const MR = require('./modrinth');
const zip = require('./zip');

const API = 'https://api.modrinth.com/v2';
const HOSTS = ['cdn.modrinth.com', 'github.com', 'raw.githubusercontent.com', 'gitlab.com']; // lista z oficjalnej specyfikacji mrpack
const DEPS = { 'fabric-loader': 'fabric', 'quilt-loader': 'quilt', forge: 'forge', neoforge: 'neoforge' };
async function versions(project, signal) {
  const l = await json(`${API}/project/${encodeURIComponent(project)}/version`, signal);
  return l.map((v) => ({ id: v.id, name: v.version_number, type: v.version_type, game: v.game_versions, loaders: v.loaders, date: v.date_published, file: v.files.filter((f) => f.filename.endsWith('.mrpack')).sort((a, b) => b.primary - a.primary)[0] })).filter((v) => v.file);
}
async function readIndex(file) {
  const z = await zip.open(file), ix = await z.json('modrinth.index.json').catch(() => null); if (!ix || ix.game !== 'minecraft' || !ix.dependencies || !ix.dependencies.minecraft) { z.close(); throw new Error('To nie jest prawidłowy modpack Modrinth.'); }
  const icon = z.has('icon.png') ? await z.read('icon.png') : null, k = Object.keys(DEPS).find((d) => ix.dependencies[d]); return { z, ix, icon: icon && icon.length < 1e6 ? `data:image/png;base64,${icon.toString('base64')}` : '', spec: { version: ix.dependencies.minecraft, loader: k ? DEPS[k] : 'vanilla', loaderVersion: k ? ix.dependencies[k] : '' } };
}
/* Wgrywa zawartość do folderu profilu i zwraca listę plików, żeby aktualizacja mogła usunąć stare */
async function apply(file, root, oldFiles, ctx) {
  const { z, ix } = await readIndex(file), rep = ctx.at('pack');
  try {
    const list = (ix.files || []).filter((f) => !f.env || f.env.client !== 'unsupported').map((f) => {
      const to = zip.inside(root, f.path), url = (f.downloads || []).filter((u) => { try { const x = new URL(u); return x.protocol === 'https:' && HOSTS.includes(x.hostname); } catch { return false; } });
      if (!to) throw new Error('Modpack zawiera niedozwolone ścieżki.'); if (!url.length) throw new Error(`Modpack pobiera ${path.basename(f.path)} z niedozwolonego miejsca.`);
      return { path: to, rel: f.path.replace(/\\/g, '/'), url, sha1: f.hashes && f.hashes.sha1, sha512: f.hashes && f.hashes.sha512, size: f.fileSize };
    });
    await download(list, { signal: ctx.signal, deep: true, report: rep });
    const keep = new Set(list.map((f) => f.rel)); for (const r of oldFiles || []) { const f = !keep.has(r) && zip.inside(root, r); if (f) { await fs.promises.rm(f, { force: true }); await fs.promises.rm(`${f}.disabled`, { force: true }); } }
    for (const o of ['overrides/', 'client-overrides/']) await z.extractAll(root, (n) => (n.startsWith(o) ? n.slice(o.length) : null), { signal: ctx.signal, report: rep });
    for (const f of list) if (!(await valid(f, true))) throw new Error(`Plik ${path.basename(f.path)} z modpacka jest niekompletny. Spróbuj ponownie.`);
    return [...keep];
  } finally { z.close(); }
}
async function fetchPack(v, ctx) { const f = path.join(os.tmpdir(), `bush-${Date.now().toString(36)}.mrpack`); await download([{ url: v.file.url, path: f, sha1: v.file.hashes.sha1, size: v.file.size, name: v.file.filename }], { signal: ctx.signal, report: ctx.at('files') }); return f; }
/* Własna paczka: pliki znane z Modrinth zapisuje jako adresy, resztę wkłada do środka */
const DIRS = { mods: 'mods', resourcepacks: 'resourcepacks', shaderpacks: 'shaderpacks', config: 'config' };
async function exportPack(p, dir, to, { number, parts }, hashOf, ctx) {
  const rep = ctx.at('pack'), files = [], over = [], known = [];
  for (const k of parts) { if (k === 'options') { over.push([path.join(dir, 'options.txt'), 'overrides/options.txt']); continue; } if (!DIRS[k]) continue; for (const [f, r] of await zip.walk(path.join(dir, DIRS[k]))) { if (/\.disabled$/i.test(r)) continue; const rel = `${DIRS[k]}/${r}`; if (k !== 'config' && !r.includes('/')) known.push([f, rel, await hashOf(f)]); else over.push([f, `overrides/${rel}`]); } }
  const found = known.length ? await MR.byHash([...new Set(known.map((x) => x[2]))]) : {};
  for (const [f, rel, sha1] of known) { const v = found[sha1], x = v && v.files.find((y) => y.hashes.sha1 === sha1); if (x && HOSTS.includes(new URL(x.url).hostname)) files.push({ path: rel, hashes: { sha1, sha512: x.hashes.sha512 }, env: { client: 'required', server: rel.startsWith('mods/') ? 'optional' : 'unsupported' }, downloads: [x.url], fileSize: x.size }); else over.push([f, `overrides/${rel}`]); }
  const dep = { minecraft: p.version }; if (p.loader !== 'vanilla') dep[Object.keys(DEPS).find((k) => DEPS[k] === p.loader)] = p.loaderVersion;
  const texts = { 'modrinth.index.json': JSON.stringify({ formatVersion: 1, game: 'minecraft', versionId: number, name: p.name, summary: p.desc || undefined, files, dependencies: dep }, null, 2) }; if (/^data:image\/png/.test(p.iconImg)) texts['icon.png'] = Buffer.from(p.iconImg.split(',')[1], 'base64');
  await zip.write(to, over.filter(([f]) => fs.existsSync(f)), texts, { signal: ctx.signal, report: rep }); return { linked: files.length, inside: over.length };
}
module.exports = { exportPack, versions, readIndex, apply, fetchPack };
