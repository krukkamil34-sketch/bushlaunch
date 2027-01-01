/* Loadery modów: Fabric, Quilt, Forge, NeoForge. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process'), { plain } = require('./ascii');
const { json, download, hashFile, check, Cancelled } = require('./net');
const zip = require('./zip');
const I = require('./install');

const META = { fabric: 'https://meta.fabricmc.net/v2', quilt: 'https://meta.quiltmc.org/v3' };
const FORGE = 'https://maven.minecraftforge.net/net/minecraftforge/forge';
const NEO = 'https://maven.neoforged.net/releases/net/neoforged';
const NAMES = { vanilla: 'Vanilla', fabric: 'Fabric', quilt: 'Quilt', forge: 'Forge', neoforge: 'NeoForge' };
const memo = new Map();
const cached = async (url, signal) => { const c = memo.get(url); if (c && Date.now() - c[0] < 6e5) return c[1]; const v = await json(url, signal); memo.set(url, [Date.now(), v]); return v; };
const nums = (v) => v.split(/[^0-9]+/).filter(Boolean).map(Number);
const unstable = (v) => /beta|alpha|rc|pre|snapshot/i.test(v);
function newer(a, b) { const x = nums(a.split(/[-+]/)[0]), y = nums(b.split(/[-+]/)[0]); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (y[i] || 0) - (x[i] || 0); if (d) return d; } return unstable(a) - unstable(b) || b.localeCompare(a, 'en', { numeric: true }); }

const neoPrefix = (mc) => { let m = mc.match(/^1\.(\d+)(?:\.(\d+))?$/); if (m) return `${m[1]}.${m[2] || 0}.`; m = mc.match(/^(\d{2})\.(\d+)(?:\.(\d+))?$/); return m ? `${m[1]}.${m[2]}.${m[3] || 0}.` : null; };
/* Wersje loadera pasujące do danej wersji gry, najnowsze na górze. Pusta lista = brak zgodności. */
async function list(loader, mc, signal) {
  if (loader === 'vanilla') return [];
  if (META[loader]) {
    let d; try { d = await cached(`${META[loader]}/versions/loader/${encodeURIComponent(mc)}`, signal); } catch (e) { if (e.status >= 400 && e.status < 500) return []; throw e; }
    const v = d.map((x) => ({ version: x.loader.version, stable: x.loader.stable ?? !unstable(x.loader.version) })).sort((a, b) => newer(a.version, b.version));
    return mark(v);
  }
  if (loader === 'forge') {
    const [all, promo] = await Promise.all([cached('https://files.minecraftforge.net/net/minecraftforge/forge/maven-metadata.json', signal), cached('https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json', signal)]);
    const n = nums(mc); if (n[0] === 1 && n[1] < 6) return []; // dawne wersje nie mają instalatora
    const rec = promo.promos[`${mc}-recommended`];
    return mark((all[mc] || []).map((full) => ({ version: full.slice(mc.length + 1).replace(new RegExp(`-${mc.replace(/\./g, '\\.')}$`), ''), full, stable: true })).sort((a, b) => newer(a.version, b.version)), rec);
  }
  if (loader === 'neoforge') {
    const api = 'https://maven.neoforged.net/api/maven/versions/releases/net/neoforged';
    if (mc === '1.20.1') { const d = await cached(`${api}/forge`, signal); return mark(d.versions.filter((v) => v.startsWith('1.20.1-')).map((v) => ({ version: v.slice(7), full: v, stable: true })).sort((a, b) => newer(a.version, b.version))); }
    const pre = neoPrefix(mc); if (!pre) return [];
    const d = await cached(`${api}/neoforge`, signal);
    return mark(d.versions.filter((v) => v.startsWith(pre) && !v.includes('+')).map((v) => ({ version: v, full: v, stable: !unstable(v) })).sort((a, b) => newer(a.version, b.version)));
  }
  throw new Error('Nieznany loader.');
}
function mark(v, rec) { const best = v.find((x) => x.version === rec) || v.find((x) => x.stable) || v[0]; return v.map((x) => ({ ...x, recommended: x === best })); }
const pick = async (loader, mc, signal) => { const l = await list(loader, mc, signal), b = l.find((x) => x.recommended); if (!b) throw new Error(`${NAMES[loader]} nie obsługuje Minecrafta ${mc}. Wybierz inną wersję gry albo inny loader.`); return b.version; };
const idOf = (loader, ver, mc) => (loader === 'vanilla' || !loader ? mc : `${loader}-${ver}-${mc}`);

async function linkJar(root, from, to) { const a = I.paths(root, from).jar, b = I.paths(root, to).jar; await fs.promises.rm(b, { force: true }); try { await fs.promises.link(a, b); } catch { await fs.promises.copyFile(a, b); } }

async function install(root, { loader, loaderVersion: ver, version: mc }, exe, ctx, deep) {
  const id = I.safeId(idOf(loader, ver, mc)), p = I.paths(root, id), rep = ctx.at('loader'), label = `${NAMES[loader]} ${ver}`; rep({ file: label });
  const ready = !deep && (await I.exists(p.mark)) && (await I.exists(p.jar));
  if (!ready) {
    await fs.promises.mkdir(p.dir, { recursive: true }); await fs.promises.rm(p.mark, { force: true });
    if (META[loader]) { const v = await json(`${META[loader]}/versions/loader/${encodeURIComponent(mc)}/${encodeURIComponent(ver)}/profile/json`, ctx.signal); v.id = id; v.inheritsFrom = mc; await fs.promises.writeFile(p.json, JSON.stringify(v)); } else await forge(root, { loader, ver, mc, id }, exe, ctx, label);
    await linkJar(root, mc, id);
  }
  const own = I.libraries(root, (await I.readJson(p.json)).libraries).libs, local = [];
  for (const l of own) if (!l.url) { if (!(await I.exists(l.path))) local.push(l); } // pliki wytworzone przez instalator
  if (local.length) { if (deep || !ready) throw new Error(`Instalator ${label} nie utworzył wszystkich plików. Spróbuj ponownie.`); await fs.promises.rm(p.mark, { force: true }); return install(root, { loader, loaderVersion: ver, version: mc }, exe, ctx, true); }
  await download(own.filter((l) => l.url), { signal: ctx.signal, deep, report: rep });
  if (!ready) await fs.promises.writeFile(p.mark, JSON.stringify({ loader, loaderVersion: ver, type: 'release', installed: Date.now() }));
  return id;
}

async function forge(root, { loader, ver, mc, id }, exe, ctx, label) {
  const full = ((await list(loader, mc, ctx.signal)).find((x) => x.version === ver) || {}).full; if (!full) throw new Error(`${label} nie pasuje do Minecrafta ${mc}.`);
  const [base, art] = loader === 'forge' ? [FORGE, 'forge'] : [`${NEO}/${mc === '1.20.1' ? 'forge' : 'neoforge'}`, mc === '1.20.1' ? 'forge' : 'neoforge'];
  const tmp = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'bush-')), jar = path.join(tmp, 'installer.jar'), url = `${base}/${full}/${art}-${full}-installer.jar`, rep = ctx.at('loader');
  let z;
  try {
    let sha1; try { sha1 = (await text(`${url}.sha1`, ctx.signal)).trim().slice(0, 40); } catch (e) { if (e.cancelled) throw e; }
    await download([{ url, path: jar, name: `Instalator ${label}`, sha1: /^[0-9a-f]{40}$/.test(sha1) ? sha1 : undefined }], { signal: ctx.signal, report: rep });
    z = await zip.open(jar); const prof = await z.json('install_profile.json'); if (!prof) throw new Error(`Instalator ${label} ma nieznany format.`);
    const lib = (c) => { const f = zip.inside(path.join(root, 'libraries'), I.coord(c).path); if (!f) throw new Error('Nieprawidłowa ścieżka biblioteki.'); return f; };
    if (prof.versionInfo) { // stary format: do 1.12.2
      const v = prof.versionInfo; v.id = id; v.inheritsFrom = mc; const to = lib(prof.install.path); await z.extract(prof.install.filePath, to);
      v.libraries = v.libraries.map((l) => (l.name === prof.install.path ? { name: l.name, downloads: { artifact: { path: I.coord(l.name).path, url: '' } } } : l));
      await fs.promises.writeFile(I.paths(root, id).json, JSON.stringify(v)); return;
    }
    const v = await z.json((prof.json || '/version.json').replace(/^\//, '')); v.id = id; v.inheritsFrom = mc;
    await z.extractAll(path.join(root, 'libraries'), (n) => (n.startsWith('maven/') ? n.slice(6) : null), { signal: ctx.signal });
    const need = I.libraries(root, prof.libraries).libs.filter((l) => l.url), all = [...need, ...I.libraries(root, v.libraries).libs.filter((l) => l.url)];
    await download(all, { signal: ctx.signal, report: rep });
    const data = { SIDE: 'client', MINECRAFT_JAR: I.paths(root, mc).jar, MINECRAFT_VERSION: mc, ROOT: root, INSTALLER: jar, LIBRARY_DIR: path.join(root, 'libraries') };
    for (const [k, o] of Object.entries(prof.data || {})) { const c = o.client; if (/^\[.*\]$/.test(c)) data[k] = lib(c.slice(1, -1)); else if (/^'.*'$/.test(c)) data[k] = c.slice(1, -1); else { const n = c.replace(/^\//, ''), to = zip.inside(tmp, `data/${n}`); if (!to || !z.has(n)) throw new Error(`Instalator ${label} jest niekompletny.`); await z.extract(n, to); data[k] = to; } }
    const fill = (s) => (/^\[.*\]$/.test(s) ? lib(s.slice(1, -1)) : s.replace(/\{(\w+)\}/g, (m, k) => (k in data ? data[k] : m)).replace(/^'(.*)'$/, '$1'));
    const procs = (prof.processors || []).filter((x) => !x.sides || x.sides.includes('client'));
    for (let i = 0; i < procs.length; i++) {
      check(ctx.signal); rep({ percent: (i / procs.length) * 100, file: `Przygotowanie ${label}, krok ${i + 1} z ${procs.length}` });
      const pr = procs[i], outs = Object.entries(pr.outputs || {}).map(([f, h]) => [fill(f), fill(h)]);
      const good = async () => { for (const [f, h] of outs) if (!(await I.exists(f)) || (await hashFile(f, 'sha1')) !== h) return false; return true; };
      if (outs.length && (await good())) continue;
      const main = lib(pr.jar), mz = await zip.open(main); let mf; try { mf = (await mz.read('META-INF/MANIFEST.MF')).toString().replace(/\r?\n /g, ''); } finally { mz.close(); }
      const cls = (mf.match(/^Main-Class:\s*(\S+)/m) || [])[1]; if (!cls) throw new Error(`Instalator ${label} jest uszkodzony.`);
      await run(I.consoleJava(exe), ['-cp', [main, ...(pr.classpath || []).map(lib)].join(path.delimiter), cls, ...(pr.args || []).map(fill)], tmp, ctx.signal, label);
      if (!(await good())) throw new Error(`Instalacja ${label} dała nieprawidłowy wynik. Spróbuj ponownie.`);
    }
    await fs.promises.writeFile(I.paths(root, id).json, JSON.stringify(v));
  } finally { if (z) z.close(); await fs.promises.rm(tmp, { recursive: true, force: true }).catch(() => {}); }
}
const { net, HttpError } = require('./net');
async function text(url, signal) { const r = await fetch(net.rewrite(url), { signal, headers: { 'User-Agent': net.agent } }); if (!r.ok) throw new HttpError(r.status, url); return r.text(); }
async function run(exe0, args0, cwd0, signal, label) {
  const { exe, args, cwd } = await plain({ exe: exe0, args: args0, cwd: cwd0 }); return new Promise((ok, no) => {
    const p = spawn(exe, args, { cwd, windowsHide: true }); let log = ''; const add = (d) => { log = (log + d).slice(-3000); }; p.stdout.on('data', add); p.stderr.on('data', add);
    const stop = () => p.kill(); signal.addEventListener('abort', stop, { once: true });
    p.on('error', () => no(new Error('Nie udało się uruchomić Javy potrzebnej do instalacji loadera.')));
    p.on('close', (c) => { signal.removeEventListener('abort', stop); if (signal.aborted) no(new Cancelled()); else if (c) no(Object.assign(new Error(`Instalacja ${label} nie powiodła się.`), { log })); else ok(); });
  });
}
module.exports = { list, pick, install, idOf, NAMES };
