/* Profile: każdy ma własny folder z modami, konfiguracją, światami, resource packami i shaderami. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const zip = require('./zip');

const GB = 1024, TOTAL = Math.round(os.totalmem() / 1048576);
const KINDS = { mods: ['mods', /\.jar(\.disabled)?$/i], resourcepacks: ['resourcepacks', /\.zip(\.disabled)?$/i], shaderpacks: ['shaderpacks', /\.zip(\.disabled)?$/i] };
const LOADERS = ['vanilla', 'fabric', 'quilt', 'forge', 'neoforge'];
/* Rozsądna pamięć na start: mody potrzebują więcej, ale zostawiamy miejsce dla systemu */
const defaultRam = (loader) => Math.max(1 * GB, Math.min(loader && loader !== 'vanilla' ? 6 * GB : 4 * GB, Math.floor(TOTAL / 2 / 512) * 512));
const launchDefaults = (loader) => ({ ramMin: Math.min(1 * GB, defaultRam(loader)), ramMax: defaultRam(loader), java: '', width: 1280, height: 720, fullscreen: false, jvm: '', args: '', dir: '' });
const str = (v, n) => String(v ?? '').slice(0, n);
const int = (v, a, b, d) => (Number.isFinite(+v) ? Math.min(b, Math.max(a, Math.round(+v))) : d);
const image = (v) => (/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(v || '') && v.length < 3e6 ? v : '');
/* Dane FPS Boost: tryb, zainstalowane mody i to, co gracz sam wyłączył */
const fpsInfo = (f) => { if (!f || typeof f !== 'object' || !['boost', 'extreme', 'balanced'].includes(f.mode)) return null; const l = (a) => (Array.isArray(a) ? a.slice(0, 60) : []), row = (m) => ({ slug: str(m.slug, 40), project: str(m.project, 20), name: str(m.name, 80), number: str(m.number, 80), version: str(m.version, 20), file: path.basename(str(m.file, 200)) }); return { mode: f.mode, latest: !!f.latest, at: +f.at || 0, mods: l(f.mods).map(row), libs: l(f.libs).map(row), off: l(f.off).map((x) => str(x, 40)), skipped: l(f.skipped).map((m) => ({ slug: str(m.slug, 40), name: str(m.name, 80), reason: str(m.reason, 200), tried: str(m.tried, 20) })), version: str(f.version, 80), checked: +f.checked || 0, held: Object.fromEntries(Object.entries(f.held || {}).slice(0, 60).map(([k, h]) => [str(k, 40), { version: str(h.version, 20), number: str(h.number, 80), reason: str(h.reason, 200) }])) }; };
function clean(p) {
  const loader = LOADERS.includes(p.loader) ? p.loader : 'vanilla', d = launchDefaults(loader), max = Math.max(1 * GB, TOTAL);
  const ramMax = int(p.ramMax, 512, max, d.ramMax);
  return {
    id: /^[a-z0-9]{6,32}$/.test(p.id) ? p.id : crypto.randomBytes(8).toString('hex'), name: str(p.name, 40).trim() || 'Nowy profil', desc: str(p.desc, 200), icon: str(p.icon || 'grass', 20), iconImg: image(p.iconImg), scene: str(p.scene || 'dawn', 20), bgImg: image(p.bgImg),
    version: str(p.version, 80), loader, loaderVersion: loader === 'vanilla' ? '' : str(p.loaderVersion, 80), skin: str(p.skin, 40), fav: !!p.fav, auto: p.auto === undefined ? !!p.fps : !!p.auto, tuned: p.tuned === undefined ? !!p.fps : !!p.tuned, tried: +p.tried || 0, client: p.client !== false,
    ramMin: int(p.ramMin, 256, ramMax, Math.min(d.ramMin, ramMax)), ramMax, java: str(p.java, 500), width: int(p.width, 320, 7680, 1280), height: int(p.height, 240, 4320, 720), fullscreen: !!p.fullscreen, jvm: str(p.jvm, 2000), args: str(p.args, 2000), dir: str(p.dir, 500),
    created: +p.created || Date.now(), lastPlayed: +p.lastPlayed || 0, playtime: +p.playtime || 0, pack: p.pack && typeof p.pack === 'object' ? { project: str(p.pack.project, 40), version: str(p.pack.version, 40), number: str(p.pack.number, 60), name: str(p.pack.name, 80), files: Array.isArray(p.pack.files) ? p.pack.files.map(String) : [] } : null,
    fps: fpsInfo(p.fps), own: p.own && typeof p.own === 'object' ? { number: str(p.own.number, 40) || '1.0.0' } : null
  };
}
class Profiles {
  constructor(file, home) { this.file = file; this.home = home; try { this.list = JSON.parse(fs.readFileSync(file, 'utf8')).map(clean); } catch { this.list = null; } }
  get fresh() { return !this.list; }
  save() { fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(`${this.file}.tmp`, JSON.stringify(this.list)); fs.renameSync(`${this.file}.tmp`, this.file); }
  get(id) { const p = this.list.find((x) => x.id === id); if (!p) throw new Error('Nie ma takiego profilu.'); return p; }
  dir(p) { return p.dir || path.join(this.home, p.id); }
  create(data) { let name = str(data.name, 40).trim() || 'Nowy profil'; const base = name; for (let i = 2; this.list.some((x) => x.name === name); i++) name = `${base.slice(0, 35)} ${i}`; const p = clean({ ...launchDefaults(data.loader), ...data, name, id: '' }); this.list.push(p); this.prepare(p); this.save(); return p; }
  prepare(p) { for (const d of ['mods', 'config', 'resourcepacks', 'shaderpacks', 'saves']) fs.mkdirSync(path.join(this.dir(p), d), { recursive: true }); }
  update(id, patch) { const old = this.get(id), p = clean({ ...old, ...patch, id }); if (patch.ramMin && p.ramMin > old.ramMax && !patch.ramMax) p.ramMax = p.ramMin; this.list[this.list.indexOf(old)] = p; this.save(); return p; }
  async count(p, kind) { const [d, re] = KINDS[kind]; try { return (await fs.promises.readdir(path.join(this.dir(p), d))).filter((f) => re.test(f) && !/\.disabled$/i.test(f)).length; } catch { return 0; } }
  async view() { return Promise.all(this.list.map(async (p) => ({ ...p, pack: p.pack && { ...p.pack, files: undefined }, folder: this.dir(p), mods: await this.count(p, 'mods') }))); }
  at(p, kind, name) { if (!KINDS[kind]) throw new Error('Nieznany rodzaj pliku.'); return path.join(this.dir(p), KINDS[kind][0], path.basename(String(name))); }
  async duplicate(id, { saves = true } = {}) {
    const o = this.get(id), n = this.create({ ...o, name: `${o.name} kopia`, dir: '', fav: false, created: 0, lastPlayed: 0, playtime: 0 }), from = this.dir(o);
    const skip = new Set(['logs', 'crash-reports', 'versions', 'libraries', 'assets', ...(saves ? [] : ['saves'])]);
    try { for (const e of await fs.promises.readdir(from).catch(() => [])) if (!skip.has(e)) await fs.promises.cp(path.join(from, e), path.join(this.dir(n), e), { recursive: true }); } catch (e) { this.list = this.list.filter((x) => x !== n); this.save(); await fs.promises.rm(this.dir(n), { recursive: true, force: true }); throw e; }
    return n;
  }
  copySettings(from, to) { const o = this.get(from), d = {}; for (const k of ['ramMin', 'ramMax', 'java', 'width', 'height', 'fullscreen', 'jvm', 'args']) d[k] = o[k]; return this.update(to, d); }
  reset(id) { const p = this.get(id); return this.update(id, { ...launchDefaults(p.loader), dir: p.dir }); }
  /* Usuwa wpis; zwraca folder do kosza, ale tylko gdy to folder launchera, a nie wskazany przez gracza */
  remove(id) { const p = this.get(id); if (this.list.length === 1) throw new Error('To jedyny profil. Najpierw utwórz inny.'); this.list = this.list.filter((x) => x !== p); this.save(); return path.join(this.home, p.id); }
}

/* ---------- kopie zapasowe oraz eksport i import ---------- */
const PARTS = { settings: [], mods: ['mods'], config: ['config'], resourcepacks: ['resourcepacks'], shaderpacks: ['shaderpacks'], saves: ['saves'], options: ['options.txt', 'optionsof.txt', 'optionsshaders.txt', 'servers.dat'] };
const partsOf = (list) => Object.keys(PARTS).filter((k) => list.includes(k));
async function pack(profiles, p, parts, to, extra, opt) {
  parts = partsOf(parts); if (!parts.length) throw new Error('Wybierz przynajmniej jeden element.'); const files = [], root = profiles.dir(p);
  for (const k of parts) for (const n of PARTS[k]) { const f = path.join(root, n), st = await fs.promises.stat(f).catch(() => null); if (!st) continue; if (st.isDirectory()) for (const [a, b] of await zip.walk(f)) files.push([a, `files/${n}/${b}`]); else files.push([f, `files/${n}`]); }
  const { dir, java, lastPlayed, playtime, fav, id, ...safe } = p;
  await zip.write(to, files.filter(([f]) => !/session\.lock$/.test(f)), { 'bush.json': JSON.stringify({ bushProfile: 1, created: Date.now(), parts, profile: safe, ...extra }) }, opt);
}
async function readPack(file) { const z = await zip.open(file); let m; try { m = await z.json('bush.json'); } catch { m = null; } if (!m || m.bushProfile !== 1 || !m.profile || !Array.isArray(m.parts)) { z.close(); throw new Error('To nie jest profil ani kopia Bush Client.'); } m.parts = partsOf(m.parts); return { z, meta: m }; }
const picker = (parts) => { const ok = parts.flatMap((k) => PARTS[k]); return (n) => { if (!n.startsWith('files/')) return null; const r = n.slice(6); return ok.includes(r.split('/')[0]) ? r : null; }; };
class Backups {
  constructor(home, profiles) { this.home = home; this.p = profiles; }
  at(id, file) { this.p.get(id); if (file !== undefined && !/^[\w-]+\.zip$/.test(file)) throw new Error('Nieprawidłowa nazwa kopii.'); return path.join(this.home, id, file || ''); }
  async list(id) { const d = this.at(id), out = []; for (const f of await fs.promises.readdir(d).catch(() => [])) { if (!f.endsWith('.zip')) continue; try { const { z, meta } = await readPack(path.join(d, f)); z.close(); out.push({ file: f, created: meta.created, parts: meta.parts, note: str(meta.note, 80), version: str(meta.profile.version, 80), loader: str(meta.profile.loader, 20), size: (await fs.promises.stat(path.join(d, f))).size }); } catch { out.push({ file: f, broken: true, created: 0, parts: [], size: 0 }); } } return out.sort((a, b) => b.created - a.created); }
  async create(id, parts, note, opt) { const file = `${new Date().toISOString().replace(/[:.]/g, '-')}.zip`; await pack(this.p, this.p.get(id), parts, this.at(id, file), { note: str(note, 80) }, opt); return file; }
  /* Najpierw rozpakowuje obok, potem podmienia. Przy błędzie wszystko wraca na miejsce. */
  async restore(id, file, parts, opt) {
    const { z, meta } = await readPack(this.at(id, file)), p = this.p.get(id), root = this.p.dir(p), stamp = Date.now().toString(36), fresh = path.join(root, `.bush-new-${stamp}`), old = path.join(root, `.bush-old-${stamp}`), use = partsOf(parts).filter((k) => meta.parts.includes(k)), moved = [];
    try {
      await fs.promises.mkdir(fresh, { recursive: true }); await fs.promises.mkdir(old, { recursive: true }); await z.extractAll(fresh, picker(use), opt);
      for (const n of use.flatMap((k) => PARTS[k])) { const a = path.join(root, n), has = fs.existsSync(a); if (has) await fs.promises.rename(a, path.join(old, n)); moved.push([n, has]); if (fs.existsSync(path.join(fresh, n))) await fs.promises.rename(path.join(fresh, n), a); }
      if (use.includes('settings')) { const { name, id: _i, dir, java, pack: _p, ...s } = meta.profile; this.p.update(id, s); }
    } catch (e) { for (const [n, has] of moved.reverse()) { await fs.promises.rm(path.join(root, n), { recursive: true, force: true }); if (has) await fs.promises.rename(path.join(old, n), path.join(root, n)); } throw e; } finally { z.close(); await fs.promises.rm(fresh, { recursive: true, force: true }); await fs.promises.rm(old, { recursive: true, force: true }); }
    this.p.prepare(this.p.get(id));
  }
  async bring(id, src) { const { z } = await readPack(src); z.close(); const f = `import-${Date.now().toString(36)}.zip`; await fs.promises.mkdir(this.at(id), { recursive: true }); await fs.promises.copyFile(src, this.at(id, f)); return f; }
}
async function importProfile(profiles, file, opt) {
  const { z, meta } = await readPack(file); let p;
  try {
    const { jvm, args, java, dir, skin, ...data } = meta.profile; // argumenty z cudzego pliku mogłyby uruchamiać polecenia
    p = profiles.create({ ...data, fav: false, created: 0, lastPlayed: 0, playtime: 0 }); await z.extractAll(profiles.dir(p), picker(meta.parts), opt); return { profile: p, dropped: !!(jvm || args) };
  } catch (e) { if (p) { profiles.list = profiles.list.filter((x) => x !== p); profiles.save(); await fs.promises.rm(profiles.dir(p), { recursive: true, force: true }); } throw e; } finally { z.close(); }
}
module.exports = { Profiles, Backups, pack, importProfile, launchDefaults, KINDS, PARTS, TOTAL };
