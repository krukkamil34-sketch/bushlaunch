/* Wersje Minecrafta: lista Mojang, pliki gry, biblioteki, zasoby i Java. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process'), { plain } = require('./ascii');
const { net, json, download, valid, check } = require('./net');
const zip = require('./zip');

const MANIFEST = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
const RES = 'https://resources.download.minecraft.net';
const OS = { win32: 'windows', darwin: 'osx' }[process.platform] || 'linux';
const readJson = async (f) => { try { return JSON.parse(await fs.promises.readFile(f, 'utf8')); } catch { return null; } };
const exists = (f) => fs.promises.access(f).then(() => true, () => false);
const safeId = (id) => { if (!/^[\w.+() -]{1,120}$/.test(id) || id.includes('..')) throw new Error('Nieprawidłowa nazwa wersji.'); return id; };

let manifest = null, manifestAt = 0;
async function getManifest(root, signal) {
  if (manifest && Date.now() - manifestAt < 6e5) return manifest;
  const cache = path.join(root, 'versions', 'manifest.json');
  try {
    manifest = await json(MANIFEST, signal); manifestAt = Date.now();
    await fs.promises.mkdir(path.dirname(cache), { recursive: true }); await fs.promises.writeFile(cache, JSON.stringify(manifest));
    return manifest;
  } catch (e) { if (e.cancelled) throw e; const old = manifest || (await readJson(cache)); if (old) return Object.assign(old, { stale: true }); throw e; }
}
const paths = (root, id) => { const d = path.join(root, 'versions', safeId(id)); return { dir: d, json: path.join(d, `${id}.json`), jar: path.join(d, `${id}.jar`), mark: path.join(d, 'bush.json'), natives: path.join(d, 'natives') }; };

/* ---------- maven i reguły ---------- */
function coord(name) { const [n, ext = 'jar'] = name.split('@'), [g, a, v, c] = n.split(':'); return { key: `${g}:${a}:${c || ''}`, path: `${g.replace(/\./g, '/')}/${a}/${v}/${a}-${v}${c ? `-${c}` : ''}.${ext}` }; }
function allowed(rules, features = {}) {
  if (!rules || !rules.length) return true; let ok = false;
  for (const r of rules) {
    let m = true;
    if (r.os) { if (r.os.name && r.os.name !== OS) m = false; if (r.os.arch && r.os.arch !== { ia32: 'x86', x64: 'x86_64' }[process.arch] && r.os.arch !== process.arch) m = false; if (r.os.version) { try { if (!new RegExp(r.os.version).test(os.release())) m = false; } catch { m = false; } } }
    if (r.features) for (const k in r.features) if (!!features[k] !== r.features[k]) m = false;
    if (m) ok = r.action === 'allow';
  }
  return ok;
}
const REPOS = ['https://libraries.minecraft.net/', 'https://maven.minecraftforge.net/', 'https://repo1.maven.org/maven2/'];
/* Zamienia wpisy "libraries" na listę plików; rozdziela biblioteki i natywne */
function libraries(root, list) {
  const out = [], natives = [];
  for (const l of list || []) {
    if (l.clientreq === false || !allowed(l.rules)) continue;
    const c = coord(l.name), base = path.join(root, 'libraries'), to = (p) => { const f = zip.inside(base, p); if (!f) throw new Error('Nieprawidłowa ścieżka biblioteki.'); return f; };
    const art = l.downloads && l.downloads.artifact;
    if (l.natives) {
      const cls = l.natives[OS] && l.natives[OS].replace('${arch}', process.arch === 'ia32' ? '32' : '64');
      const n = cls && l.downloads && l.downloads.classifiers && l.downloads.classifiers[cls];
      if (n) natives.push({ url: n.url, path: to(n.path || coord(`${l.name}:${cls}`).path), sha1: n.sha1, size: n.size, exclude: (l.extract && l.extract.exclude) || [] });
      else if (cls && !l.downloads) { const p = coord(`${l.name}:${cls}`).path; natives.push({ url: REPOS.map((r) => r + p), path: to(p), exclude: (l.extract && l.extract.exclude) || [] }); }
      if (!art) continue;
    }
    if (art) out.push({ key: c.key, url: art.url || null, path: to(art.path || c.path), sha1: art.sha1, size: art.size });
    else if (!l.downloads) { const repo = l.url && l.url.replace(/^http:\/\/files\.minecraftforge\.net\/maven/, 'https://maven.minecraftforge.net').replace(/^http:/, 'https:').replace(/\/?$/, '/'); out.push({ key: c.key, url: [...new Set([...(repo ? [repo] : []), ...REPOS])].map((r) => r + c.path), path: to(c.path), sha1: l.sha1, size: l.size }); }
  }
  return { libs: out, natives };
}
/* Łączy wersję loadera z wersją bazową (inheritsFrom) */
async function resolve(root, id) {
  const v = await readJson(paths(root, id).json); if (!v) throw new Error(`Brak plików wersji ${id}. Zainstaluj ją ponownie.`);
  const own = libraries(root, v.libraries);
  if (!v.inheritsFrom) return { ...v, base: id, libs: own.libs, natives: own.natives, jvm: (v.arguments && v.arguments.jvm) || null, game: (v.arguments && v.arguments.game) || null };
  const p = await resolve(root, v.inheritsFrom), keys = new Set(own.libs.map((l) => l.key)), a = v.arguments || {};
  return { ...p, id: v.id, mainClass: v.mainClass || p.mainClass, minecraftArguments: v.minecraftArguments || p.minecraftArguments, libs: [...own.libs, ...p.libs.filter((l) => !keys.has(l.key))], natives: [...own.natives, ...p.natives], jvm: p.jvm || a.jvm ? [...(p.jvm || []), ...(a.jvm || [])] : null, game: p.game || a.game ? [...(p.game || []), ...(a.game || [])] : null };
}

/* ---------- instalacja czystej wersji ---------- */
async function vanilla(root, id, ctx, deep) {
  const p = paths(root, id), rep = ctx.at('files'); rep({ file: `${id}.json` });
  let v = await readJson(p.json);
  if (!v || deep || !(await exists(p.mark))) {
    let entry; try { entry = (await getManifest(root, ctx.signal)).versions.find((x) => x.id === id); } catch (e) { if (!v || e.cancelled) throw e; }
    if (entry) { await download([{ url: entry.url, path: p.json, sha1: entry.sha1 }], { signal: ctx.signal, deep: true }); v = await readJson(p.json); } else if (!v) throw new Error(`Nie ma wersji ${id} na liście Mojang.`);
  }
  const c = v.downloads && v.downloads.client; if (!c) throw new Error(`Wersja ${id} nie ma plików do pobrania.`);
  await fs.promises.rm(p.mark, { force: true }); // do końca instalacji wersja jest "niekompletna"
  await download([{ url: c.url, path: p.jar, sha1: c.sha1, size: c.size, name: `Minecraft ${id}` }], { signal: ctx.signal, deep, report: rep });
  const { libs, natives } = libraries(root, v.libraries);
  const log = v.logging && v.logging.client && v.logging.client.file, files = [...libs, ...natives];
  if (log) files.push({ url: log.url, path: path.join(root, 'assets', 'log_configs', path.basename(log.id)), sha1: log.sha1, size: log.size });
  await download(files, { signal: ctx.signal, deep, report: ctx.at('libs') });
  await assets(root, v, ctx, deep);
  await fs.promises.writeFile(p.mark, JSON.stringify({ type: v.type || 'release', time: v.releaseTime || '', installed: Date.now() }));
  return v;
}
async function assets(root, v, ctx, deep) {
  const rep = ctx.at('assets'), ai = v.assetIndex; if (!ai) return;
  const f = path.join(root, 'assets', 'indexes', `${safeId(ai.id)}.json`);
  await download([{ url: ai.url, path: f, sha1: ai.sha1, size: ai.size }], { signal: ctx.signal, deep: true });
  const idx = await readJson(f), files = [];
  for (const [name, o] of Object.entries(idx.objects)) { if (!/^[0-9a-f]{40}$/.test(o.hash)) throw new Error('Uszkodzona lista zasobów gry.'); const r = `${o.hash.slice(0, 2)}/${o.hash}`; files.push({ url: `${RES}/${r}`, path: path.join(root, 'assets', 'objects', r), sha1: o.hash, size: o.size, name: path.basename(name) }); }
  await download(files, { signal: ctx.signal, deep, workers: net.workers * 2, report: rep });
}
/* Najstarsze wersje potrzebują zasobów pod prawdziwymi nazwami */
async function legacyAssets(root, v, gameDir) {
  const base = path.join(root, 'assets'); if (!v.assetIndex) return base;
  const idx = await readJson(path.join(base, 'indexes', `${v.assetIndex.id}.json`)); if (!idx || !(idx.virtual || idx.map_to_resources)) return base;
  const out = idx.map_to_resources ? path.join(gameDir, 'resources') : path.join(base, 'virtual', v.assetIndex.id);
  for (const [n, o] of Object.entries(idx.objects)) { const to = zip.inside(out, n); if (to && !(await valid({ path: to, size: o.size }))) { await fs.promises.mkdir(path.dirname(to), { recursive: true }); await fs.promises.copyFile(path.join(base, 'objects', o.hash.slice(0, 2), o.hash), to); } }
  return out;
}
async function unpackNatives(root, v, id) {
  const dir = paths(root, id).natives; await fs.promises.mkdir(dir, { recursive: true });
  for (const n of v.natives) { const z = await zip.open(n.path); try { for (const name of z.names) if (!name.endsWith('/') && !name.startsWith('META-INF/') && !n.exclude.some((x) => name.startsWith(x))) { const to = zip.inside(dir, name); if (to && !(await exists(to))) await z.extract(name, to); } } finally { z.close(); } }
  return dir;
}
/* Pełne sprawdzenie bez pobierania: ile plików brakuje lub jest uszkodzonych */
async function verify(root, id, ctx) {
  const rep = ctx.at('files'), v = await resolve(root, id), base = await readJson(paths(root, v.base).json), c = base.downloads.client;
  const files = [{ path: paths(root, v.base).jar, sha1: c.sha1, size: c.size }, ...v.libs, ...v.natives], idx = v.assetIndex && (await readJson(path.join(root, 'assets', 'indexes', `${v.assetIndex.id}.json`)));
  let bad = 0, i = 0; if (idx) for (const o of Object.values(idx.objects)) files.push({ path: path.join(root, 'assets', 'objects', o.hash.slice(0, 2), o.hash), sha1: o.hash, size: o.size }); else if (v.assetIndex) bad++;
  for (const f of files) { check(ctx.signal); if (!(await valid(f, true))) bad++; if (++i % 20 === 0) rep({ percent: (i / files.length) * 100, file: path.basename(f.path) }); }
  return { bad, total: files.length };
}
async function installed(root) {
  const dir = path.join(root, 'versions'), out = []; let ls; try { ls = await fs.promises.readdir(dir); } catch { return out; }
  for (const id of ls) {
    let p; try { p = paths(root, id); } catch { continue; } const v = await readJson(p.json); if (!v) continue; const m = await readJson(p.mark);
    out.push({ id, base: v.inheritsFrom || id, type: v.type || 'release', releaseTime: v.releaseTime || '', loader: (m && m.loader) || '', loaderVersion: (m && m.loaderVersion) || '', state: m ? 'ok' : 'partial' });
  }
  return out;
}

/* ---------- Java ---------- */
const needJava = (v) => (v && v.javaVersion && v.javaVersion.majorVersion) || 8;
const mapJava = (m) => (m <= 8 ? 8 : m < 17 ? 17 : m);
const BIN = process.platform === 'win32' ? 'javaw.exe' : 'java';
async function findJava(dir) { for (const d of ['', ...(await fs.promises.readdir(dir).catch(() => []))]) { const p = path.join(dir, d, 'bin', BIN); if (await exists(p)) return p; } return null; }
async function java(runtime, major, ctx) {
  const m = mapJava(major), dir = path.join(runtime, `java-${m}`), rep = ctx.at('java'), found = await findJava(dir); if (found) return found;
  if (process.platform !== 'win32') return 'java';
  const pack = path.join(runtime, `java-${m}.zip`), tmp = `${dir}.tmp`;
  await download([{ url: `https://api.adoptium.net/v3/binary/latest/${m}/ga/windows/x64/jre/hotspot/normal/eclipse`, path: pack, name: `Java ${m}` }], { signal: ctx.signal, report: rep });
  try { await fs.promises.rm(tmp, { recursive: true, force: true }); const z = await zip.open(pack); try { await z.extractAll(tmp, undefined, { signal: ctx.signal }); } finally { z.close(); } await fs.promises.rm(dir, { recursive: true, force: true }); await fs.promises.rename(tmp, dir); } finally { await fs.promises.rm(pack, { force: true }); }
  const exe = await findJava(dir); if (!exe) throw new Error('Pobrana Java jest niekompletna. Spróbuj ponownie.'); return exe;
}
const consoleJava = (exe) => exe.replace(/javaw\.exe$/i, 'java.exe');
/* Pyta wskazany plik o wersję. Zwraca { version, major } albo null */
async function inspectJava(file) {
  const { exe } = await plain({ exe: consoleJava(file), args: [] }); return new Promise((ok) => {
    let out = '', p; try { p = spawn(exe, ['-version'], { windowsHide: true }); } catch { return ok(null); }
    const t = setTimeout(() => p.kill(), 8000); p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d)); p.on('error', () => { clearTimeout(t); ok(null); });
    p.on('close', () => { clearTimeout(t); const m = out.match(/version "([^"]+)"/); if (!m) return ok(null); const n = m[1].split(/[._+-]/); ok({ version: m[1], major: +(n[0] === '1' ? n[1] : n[0]) }); });
  });
}
/* Stare wersje z modami potrzebują dokładnie Javy 8, nowe – co najmniej wymaganej */
const javaFits = (have, need, loader) => (need <= 8 && loader && loader !== 'vanilla' ? have === 8 : have >= need);

module.exports = { getManifest, paths, coord, libraries, resolve, vanilla, legacyAssets, unpackNatives, verify, installed, needJava, mapJava, java, inspectJava, javaFits, consoleJava, readJson, exists, allowed, safeId };
