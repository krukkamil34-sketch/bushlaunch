/* Dodatki w profilu: rozpoznawanie, zgodność, zależności, konflikty, instalacja i aktualizacje. */
const fs = require('fs');
const path = require('path');
const { download, hashFile } = require('./net');
const zip = require('./zip');
const Meta = require('./meta');
const MR = require('./modrinth');
const { KINDS } = require('./profiles');

const NAME = { vanilla: 'Vanilla', fabric: 'Fabric', quilt: 'Quilt', forge: 'Forge', neoforge: 'NeoForge' };
const BASE = new Set(['minecraft', 'java', 'fabricloader', 'fabric-loader', 'quilt_loader', 'forge', 'neoforge', 'fml', 'mixinextras', 'mcp', 'quilt_base']);
const older = (a, b) => { const x = Meta.parse(a), y = Meta.parse(b); return !!x && !!y && Meta.cmp(x, y) < 0; };
const SHADER_MODS = ['iris', 'oculus', 'optifine', 'optifabric'];
/* Które loadery z Modrinth pasują do profilu */
const loadersFor = (p) => ({ fabric: ['fabric'], quilt: ['quilt', 'fabric'], forge: ['forge'], neoforge: p.version === '1.20.1' ? ['neoforge', 'forge'] : ['neoforge'] }[p.loader] || []);
const metaOrder = (p) => ({ fabric: ['fabric'], quilt: ['quilt', 'fabric'], forge: ['forge', 'legacy'], neoforge: ['neoforge', ...(/^1\.20\.[1-4]$/.test(p.version) ? ['forge'] : [])] }[p.loader] || []);
const FORMATS = [['1.6.1', 1], ['1.9', 2], ['1.11', 3], ['1.13', 4], ['1.15', 5], ['1.16.2', 6], ['1.17', 7], ['1.18', 8], ['1.19', 9], ['1.19.3', 12], ['1.19.4', 13], ['1.20', 15], ['1.20.2', 18], ['1.20.3', 22], ['1.20.5', 32], ['1.21', 34], ['1.21.2', 42], ['1.21.4', 46], ['1.21.5', 55], ['1.21.6', 63], ['1.21.7', 64], ['1.21.9', 69], ['1.21.11', 75]];
const tableFormat = (mc) => { if (!Meta.parse(mc) || older('1.21.11', mc)) return 0; let f = 0; for (const [v, n] of FORMATS) if (!older(mc, v)) f = n; return f; };

class Content {
  constructor(file, profiles, jarOf) { this.file = file; this.p = profiles; this.jarOf = jarOf; this.busy = Promise.resolve(); try { this.db = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { this.db = {}; } this.recentFile = path.join(path.dirname(file), 'recent.json'); try { this.recent = JSON.parse(fs.readFileSync(this.recentFile, 'utf8')); } catch { this.recent = []; } }
  save() { fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(`${this.file}.tmp`, JSON.stringify(this.db)); fs.renameSync(`${this.file}.tmp`, this.file); }
  remember(x) { this.recent = [{ ...x, at: Date.now() }, ...this.recent.filter((r) => r.id !== x.id)].slice(0, 40); fs.writeFileSync(this.recentFile, JSON.stringify(this.recent)); }
  dir(p, kind) { return path.join(this.p.dir(p), KINDS[kind][0]); }
  key(p, kind, name, st) { return `${p.id}/${kind}/${name.replace(/\.disabled$/i, '')}|${st.isDirectory() ? 'd' : st.size}|${Math.round(st.mtimeMs)}`; }

  /* ---------- opcje gry: włączone resource packi i ich kolejność ---------- */
  options(p) { return path.join(this.p.dir(p), 'options.txt'); }
  prefix(p) { return older(p.version, '1.13') ? '' : 'file/'; }
  async enabled(p) { let t = ''; try { t = await fs.promises.readFile(this.options(p), 'utf8'); } catch { return []; } const m = t.match(/^resourcePacks:(.*)$/m); try { return m ? JSON.parse(m[1]) : []; } catch { return []; } }
  names(p, list) { const x = this.prefix(p); return list.filter((n) => (x ? n.startsWith(x) : n !== 'vanilla')).map((n) => n.slice(x.length)); }
  /* top: nazwy plików od najważniejszej (na górze) */
  async setEnabled(p, top, wrong = []) {
    const x = this.prefix(p), cur = await this.enabled(p), rest = cur.filter((n) => (x ? !n.startsWith(x) : n === 'vanilla')), f = this.options(p), ls = [['resourcePacks', [...rest, ...[...top].reverse().map((n) => x + n)]], ['incompatibleResourcePacks', wrong.map((n) => x + n)]];
    let t = ''; try { t = await fs.promises.readFile(f, 'utf8'); } catch { /* gra jeszcze nie była uruchomiona */ }
    for (const [k, v] of ls) { const line = `${k}:${JSON.stringify(v)}`, re = new RegExp(`^${k}:.*$`, 'm'); t = re.test(t) ? t.replace(re, () => line) : `${t}${t && !t.endsWith('\n') ? '\n' : ''}${line}\n`; }
    await fs.promises.mkdir(path.dirname(f), { recursive: true }); await fs.promises.writeFile(f, t);
  }
  async packFormat(p) { try { const z = await zip.open(this.jarOf(p.version)); try { const v = (await z.json('version.json')).pack_version, r = typeof v === 'number' ? v : v.resource_major ?? v.resource; if (r) return Math.floor(r); } finally { z.close(); } } catch { /* wersja jeszcze niepobrana */ } return tableFormat(p.version); }
  shaderConf(p) { return path.join(this.p.dir(p), ...(p.loader === 'forge' ? ['config', 'oculus.properties'] : ['config', 'iris.properties'])); }
  async activeShader(p) { try { const t = await fs.promises.readFile(this.shaderConf(p), 'utf8'); if (/^enableShaders\s*=\s*false/m.test(t)) return ''; return ((t.match(/^shaderPack\s*=\s*(.*)$/m) || [])[1] || '').trim(); } catch { return ''; } }
  async setShader(p, name) { const f = this.shaderConf(p); let t = ''; try { t = await fs.promises.readFile(f, 'utf8'); } catch { /* pierwszy raz */ } for (const [k, v] of [['shaderPack', name], ['enableShaders', String(!!name)]]) { const re = new RegExp(`^${k}\\s*=.*$`, 'm'); t = re.test(t) ? t.replace(re, () => `${k}=${v}`) : `${t}${t && !t.endsWith('\n') ? '\n' : ''}${k}=${v}\n`; } await fs.promises.mkdir(path.dirname(f), { recursive: true }); await fs.promises.writeFile(f, t); }

  /* ---------- przegląd zainstalowanych ---------- */
  async files(p, kind) { const re = KINDS[kind][1], out = []; for (const e of await fs.promises.readdir(this.dir(p, kind), { withFileTypes: true }).catch(() => [])) if (re.test(e.name) || (e.isDirectory() && kind === 'resourcepacks')) out.push(e.name); return out; }
  scan(p, kind) { const r = this.busy.then(() => this._scan(p, kind)); this.busy = r.catch(() => {}); return r; }
  async _scan(p, kind) {
    const list = [], seen = new Set(); let dirty = false; const on = kind === 'resourcepacks' ? this.names(p, await this.enabled(p)) : null, shader = kind === 'shaderpacks' ? await this.activeShader(p) : '';
    for (const file of await this.files(p, kind)) {
      const full = path.join(this.dir(p, kind), file), st = await fs.promises.stat(full).catch(() => null); if (!st) continue; const k = this.key(p, kind, file, st); seen.add(k);
      let e = this.db[k]; if (!e) { e = this.db[k] = { added: Date.now(), ...(await Meta.read(full, kind)) }; if (!st.isDirectory()) e.sha1 = await hashFile(full, 'sha1'); dirty = true; }
      list.push({ k, file, e, folder: st.isDirectory(), size: st.isDirectory() ? 0 : st.size, on: on ? on.includes(file) : kind === 'shaderpacks' ? file === shader : !/\.disabled$/i.test(file) });
    }
    for (const k of Object.keys(this.db)) if (k.startsWith(`${p.id}/${kind}/`) && !seen.has(k)) { delete this.db[k]; dirty = true; } if (dirty) this.save();
    const order = metaOrder(p), items = list.map(({ k, file, e, folder, size, on: act }) => { const m = order.map((l) => e.metas.find((x) => x.loader === l)).find(Boolean) || e.metas[0] || {}, r = e.mr || {}; return { k, file, folder, size, on: act, added: e.added, name: r.title || m.name || file.replace(/\.(jar|zip)(\.disabled)?$/i, ''), version: r.number || m.version || '', author: r.author || m.authors || '', desc: m.desc || e.desc || r.desc || '', icon: m.icon || e.icon || r.icon || '', project: r.project || '', versionId: r.version || '', asked: !!e.asked, meta: m, metas: e.metas, bad: e.bad || '', formats: e.formats, mrDeps: r.deps || [], issues: [] }; });
    await this.judge(p, kind, items);
    if (on) items.sort((a, b) => b.on - a.on || (a.on ? on.indexOf(b.file) - on.indexOf(a.file) : a.name.localeCompare(b.name))); else items.sort((a, b) => a.name.localeCompare(b.name));
    return items;
  }
  /* Szuka problemów: zły loader lub wersja gry, brakujące biblioteki, konflikty, duplikaty */
  async judge(p, kind, items) {
    const add = (i, level, text, fix) => i.issues.push({ level, text, fix });
    for (const i of items) if (i.bad) add(i, 'error', i.bad);
    if (kind === 'resourcepacks') { const f = await this.packFormat(p); for (const i of items) if (f && i.formats && (f < i.formats[0] || f > i.formats[1])) add(i, 'warn', `Paczka jest ${i.formats[1] < f ? 'dla starszej' : 'dla nowszej'} wersji gry niż ${p.version}. Część tekstur może nie działać.`); return; }
    if (kind === 'shaderpacks') return;
    const live = items.filter((i) => i.on && !i.bad), order = metaOrder(p), have = new Map(), own = new Map();
    for (const i of live) { for (const id of i.meta.ids || []) { if (own.has(id) && own.get(id) !== i) add(i, 'error', `Ten sam mod jest już w pliku ${own.get(id).file}. Usuń jeden z nich.`); else own.set(id, i); have.set(id, i.meta.version); } }
    for (const i of live) for (const [id, v] of i.meta.inner || []) if (!have.has(id)) have.set(id, v);
    for (const i of live) {
      if (p.loader === 'vanilla') { add(i, 'error', 'Profil nie ma loadera, więc mod się nie wczyta.', 'loader'); continue; } if (!i.metas.length) continue;
      if (!order.includes(i.meta.loader) || (i.meta.loader === 'legacy' && !older(p.version, '1.13'))) { add(i, 'error', `Ten mod jest dla ${[...new Set(i.metas.map((m) => NAME[m.loader] || 'starego Forge'))].join(' i ')}, a profil używa ${NAME[p.loader]}.`); continue; }
      for (const d of i.meta.deps) {
        const id = d.id;
        if (id === 'minecraft') { const ok = Meta.fits(p.version, d); if (d.type === 'need' ? !ok : ok) add(i, 'error', `Ten mod nie działa z Minecraftem ${p.version}.`, 'update'); continue; }
        if (['fabricloader', 'quilt_loader', 'forge', 'neoforge'].includes(id)) { if (d.type === 'need' && p.loaderVersion && ((id === 'fabricloader' && p.loader === 'fabric') || id === p.loader || (id === 'quilt_loader' && p.loader === 'quilt')) && !Meta.fits(p.loaderVersion, d)) add(i, 'error', `Potrzebna jest inna wersja ${NAME[p.loader]} niż ${p.loaderVersion}. Zmień ją w ustawieniach profilu.`, 'loader'); continue; }
        if (BASE.has(id)) continue; const v = have.get(id);
        if (d.type === 'need') { if (!have.has(id)) add(i, 'error', `Brakuje wymaganego moda: ${id}.`, 'missing'); else if (v && !Meta.fits(v, d)) add(i, 'warn', `Wymaga innej wersji moda ${id} niż ${v}.`, 'update'); } else if (own.has(id) && own.get(id) !== i && v && Meta.fits(v, d)) add(i, 'error', `Nie działa razem z modem ${own.get(id).name}.`);
      }
      for (const d of i.mrDeps) if (d.type === 'incompatible' && d.project) { const o = live.find((x) => x.project === d.project); if (o && !i.issues.some((s) => s.text.includes(o.name))) add(i, 'error', `Autor oznaczył go jako niezgodny z modem ${o.name}.`); }
    }
  }
  /* Rozpoznaje pliki na Modrinth po sumie kontrolnej, żeby znać autora, stronę i aktualizacje */
  async identify(p, kind) {
    const items = await this.scan(p, kind), todo = items.filter((i) => !i.folder && this.db[i.k] && !this.db[i.k].mr && !(Date.now() - (this.db[i.k].asked || 0) < 864e5)); if (!todo.length) return items;
    const found = await MR.byHash([...new Set(todo.map((i) => this.db[i.k].sha1))]), ps = await MR.projects(Object.values(found).map((v) => v.project)), own = await MR.owners([...ps.values()].map((x) => x.team).filter(Boolean)).catch(() => new Map());
    for (const i of todo) { const e = this.db[i.k]; if (!e) continue; e.asked = Date.now(); const v = found[e.sha1]; if (v) e.mr = this.record(v, ps.get(v.project), own); } this.save(); return this.scan(p, kind);
  }
  record(v, pr, own) { return { project: v.project, version: v.id, number: v.number, date: v.date, deps: v.deps, title: pr ? pr.title : '', desc: pr ? pr.description : '', icon: pr ? pr.icon_url || '' : '', author: (pr && own.get(pr.team)) || '' }; }
  sum(items) { return items.map(({ meta, metas, mrDeps, k, formats, asked, ...i }) => i); }

  /* ---------- plan instalacji ---------- */
  async plan(p, kind, project, { version, optional = [], helper = false } = {}) {
    const re = KINDS[kind][1], mods = kind === 'mods', ls = mods ? loadersFor(p) : null, items = await this.identify(p, kind).catch(() => this.scan(p, kind)), warn = [], out = [], already = [], conflicts = [], opt = [], seen = new Set();
    const info = (await MR.projects([project])).get(project) || (await MR.project(project)), title = info.title || info.name, id = info.id;
    if (mods && p.loader === 'vanilla') { const v = await MR.versions(id, { game: p.version }), l = ['fabric', 'neoforge', 'forge', 'quilt'].filter((x) => v.some((y) => y.loaders.includes(x))); return { title, blocked: l.length ? `Profil ${p.name} używa czystej gry, a mody potrzebują loadera.` : await this.why(id, p, title), loaders: l }; }
    const best = async (pid) => { const v = await MR.versions(pid, { ...(ls ? { loaders: ls } : {}), game: p.version }), f = v.filter((x) => MR.mainFile(x, re)); return f.find((x) => x.type === 'release') || f[0]; };
    let first = version ? await MR.version(version) : await best(id);
    if (version && first.project !== id) throw new Error('Ta wersja należy do innego projektu.');
    if (!first && !mods) { const v = (await MR.versions(id)).filter((x) => MR.mainFile(x, re)); first = v.find((x) => x.type === 'release') || v[0]; }
    if (!first) return { title, blocked: await this.why(id, p, title), loaders: [] };
    const badGame = !first.game.includes(p.version), badLoader = mods && !first.loaders.some((x) => ls.includes(x));
    if (badLoader) return { title, blocked: `Ta wersja jest dla ${first.loaders.map((x) => NAME[x] || x).join(', ')}, a profil używa ${NAME[p.loader]}.`, loaders: [] };
    if (badGame) warn.push(mods ? `Autor nie podał, że ta wersja działa z Minecraftem ${p.version}. Gra może się nie uruchomić.` : `Autor nie podał zgodności z Minecraftem ${p.version}. Może działać częściowo.`);
    const have = new Map(items.filter((i) => i.project).map((i) => [i.project, i])), ids = new Set(items.filter((i) => i.on).flatMap((i) => [...(i.meta.ids || []), ...(i.meta.inner || []).map((x) => x[0])])), queue = [[first, id, false]]; seen.add(id);
    while (queue.length && out.length < 80) {
      const [v, pid, dep] = queue.shift(), f = MR.mainFile(v, re); if (!f) throw new Error(`${title}: brak pliku do pobrania.`); out.push({ v, pid, f, dep, old: have.get(pid) }); if (!mods) continue;
      for (const d of v.deps) {
        let dp = d.project, dv = null; if (!dp && d.version) { dv = await MR.version(d.version).catch(() => null); dp = dv && dv.project; } if (!dp) continue;
        if (d.type === 'incompatible') { const o = have.get(dp); if (o && o.on) conflicts.push({ file: o.file, name: o.name, project: dp }); continue; } if (d.type !== 'required' && d.type !== 'optional') continue;
        if (seen.has(dp)) continue; const o = have.get(dp); if (o && o.on) { if (d.type === 'required') already.push(o.name); continue; }
        if (d.type === 'optional' && !optional.includes(dp)) { if (!dep) opt.push(dp); continue; } seen.add(dp);
        if (d.version) { dv ||= await MR.version(d.version).catch(() => null); if (dv && !(dv.loaders.some((x) => ls.includes(x)) && dv.game.includes(p.version))) dv = null; } dv ||= await best(dp);
        if (!dv) { warn.push(`missing:${dp}`); continue; } queue.push([dv, dp, true]);
      }
    }
    for (const i of items) if (i.on && i.mrDeps.some((d) => d.type === 'incompatible' && seen.has(d.project)) && !conflicts.some((c) => c.file === i.file)) conflicts.push({ file: i.file, name: i.name, project: i.project });
    const ps = await MR.projects([...out.map((o) => o.pid), ...opt, ...warn.filter((w) => w.startsWith('missing:')).map((w) => w.slice(8))]), nm = (x) => (ps.get(x) ? ps.get(x).title : x);
    // biblioteka dodana ręcznie: rozpoznaj po identyfikatorze moda
    const real = out.filter((o) => { const s = ps.get(o.pid); if (o.dep && !o.old && s && (ids.has(s.slug) || ids.has(s.slug.replace(/-/g, '_')))) { already.push(s.title); return false; } return true; });
    let need = null;
    if (kind === 'shaderpacks') { const m = await this.scan(p, 'mods'); if (!m.some((i) => i.on && [...(i.meta.ids || []), i.file.toLowerCase()].some((x) => SHADER_MODS.some((s) => String(x).startsWith(s))))) { if (p.loader === 'vanilla') need = { loader: true, text: 'Shadery potrzebują moda Iris, a ten działa na loaderze.' }; else { const slug = p.loader === 'forge' ? 'oculus' : 'iris', hp = await this.plan(p, 'mods', slug); need = hp.blocked ? { text: `Shadery potrzebują moda ${slug === 'iris' ? 'Iris' : 'Oculus'}. ${hp.blocked}` } : { text: `Shadery potrzebują moda ${hp.title}.`, project: hp.project, title: hp.title }; if (helper && !hp.blocked) real.push(...hp.raw.map((o) => ({ ...o, kind: 'mods' }))); } } }
    return { title, project: id, blocked: '', loaders: [], raw: real, items: real.map((o) => ({ kind: o.kind || kind, project: o.pid, title: o.title || nm(o.pid), number: o.v.number, size: o.f.size, dep: !!(o.dep || o.kind), replace: o.old ? o.old.version || o.old.file : '' })), already: [...new Set(already)], conflicts, optional: [...new Set(opt)].filter((x) => !seen.has(x)).map((x) => ({ project: x, title: nm(x) })), warnings: warn.map((w) => (w.startsWith('missing:') ? `Wymagany mod ${nm(w.slice(8))} nie ma wersji dla ${NAME[p.loader]} ${p.version}.` : w)), need, projects: ps };
  }
  /* Wyjaśnia, dlaczego czegoś nie da się zainstalować */
  async why(id, p, title) {
    const here = await MR.versions(id, { game: p.version }), l = [...new Set(here.flatMap((v) => v.loaders))].filter((x) => NAME[x]);
    if (l.length) return `${title} nie działa z ${NAME[p.loader]}. Dla Minecrafta ${p.version} jest na: ${l.map((x) => NAME[x]).join(', ')}.`;
    const all = (await MR.versions(id)).filter((v) => p.loader === 'vanilla' || v.loaders.some((x) => loadersFor(p).includes(x))), g = [...new Set(all.flatMap((v) => v.game))].filter((v) => Meta.parse(v)).sort((a, b) => Meta.cmp(Meta.parse(b), Meta.parse(a)));
    return g.length ? `${title} nie ma wersji dla Minecrafta ${p.version}. Najnowsza obsługiwana to ${g[0]}.` : `${title} nie ma żadnej wersji dla ${NAME[p.loader]}.`;
  }
  async install(p, kind, project, opt, ctx) {
    const plan = await this.plan(p, kind, project, opt); if (plan.blocked) throw new Error(plan.blocked); if (plan.conflicts.length && !opt.force) throw new Error(`Konflikt z: ${plan.conflicts.map((c) => c.name).join(', ')}.`);
    await this.fetch(p, kind, plan.raw, ctx); const pr = plan.projects.get(plan.project); this.remember({ id: plan.project, kind, name: plan.title, desc: pr ? pr.description : '', icon: pr ? pr.icon_url || '' : '', profile: p.name }); return plan.raw.length;
  }
  /* Najpierw pobiera wszystko, dopiero potem usuwa stare wersje */
  async fetch(p, kind, raw, ctx) {
    const jobs = raw.map((o) => { const k = o.kind || kind, name = path.basename(o.f.filename), to = zip.inside(this.dir(p, k), name); if (!to || !KINDS[k][1].test(name)) throw new Error('Nieprawidłowa nazwa pliku.'); return { o, k, name, to, url: o.f.url, path: `${to}.new`, sha1: o.f.hashes.sha1, size: o.f.size }; });
    try { await download(jobs.map((j) => ({ url: j.url, path: j.path, sha1: j.sha1, size: j.size, name: j.name })), { signal: ctx.signal, deep: true, report: ctx.at('pack') }); } catch (e) { for (const j of jobs) await fs.promises.rm(j.path, { force: true }); throw e; }
    const ps = await MR.projects(jobs.map((j) => j.o.pid)).catch(() => new Map()), own = await MR.owners([...ps.values()].map((x) => x.team).filter(Boolean)).catch(() => new Map());
    for (const j of jobs) {
      const old = j.o.old, off = old && j.k === 'mods' && !old.on && !j.o.enable, to = off ? `${j.to}.disabled` : j.to;
      if (old) await fs.promises.rm(path.join(this.dir(p, j.k), old.file), { force: true }); await fs.promises.rm(to, { force: true }); await fs.promises.rename(j.path, to);
      if (old && old.on && j.k === 'resourcepacks') await this.setEnabled(p, this.names(p, await this.enabled(p)).reverse().map((n) => (n === old.file ? j.name : n))); if (old && old.on && j.k === 'shaderpacks') await this.setShader(p, j.name);
      const st = await fs.promises.stat(to); this.db[this.key(p, j.k, j.name, st)] = { added: Date.now(), sha1: j.sha1, asked: Date.now(), ...(await Meta.read(to, j.k)), mr: this.record(j.o.v, ps.get(j.o.pid), own) };
      if (old && p.pack && p.pack.files) { const d = KINDS[j.k][0], a = `${d}/${old.file.replace(/\.disabled$/i, '')}`, i = p.pack.files.indexOf(a); if (i >= 0) { const files = [...p.pack.files]; files[i] = `${d}/${j.name}`; p = this.p.update(p.id, { pack: { ...p.pack, files } }); } }
      if (old && p.fps && j.k === 'mods') { const was = old.file.replace(/\.disabled$/i, ''), swap = (l) => l.map((m) => (m.file === was ? { ...m, file: j.name, number: j.o.v.number, version: j.o.v.id } : m)); if ([...p.fps.mods, ...p.fps.libs].some((m) => m.file === was)) p = this.p.update(p.id, { fps: { ...p.fps, mods: swap(p.fps.mods), libs: swap(p.fps.libs) } }); }
    }
    this.save();
  }
  async updates(p, kind) {
    const items = (await this.identify(p, kind)).filter((i) => i.project), h = (i) => this.db[i.k].sha1; if (!items.length || (kind === 'mods' && p.loader === 'vanilla')) return [];
    const r = await MR.updates([...new Set(items.map(h))], kind === 'mods' ? loadersFor(p) : kind === 'resourcepacks' ? ['minecraft'] : ['iris', 'optifine', 'canvas', 'vanilla'], p.version);
    return items.filter((i) => { const v = r[h(i)]; return v && v.id !== i.versionId && new Date(v.date) > new Date(this.db[i.k].mr.date) && MR.mainFile(v, KINDS[kind][1]); }).map((i) => ({ file: i.file, name: i.name, from: i.version, to: r[h(i)].number, raw: { v: r[h(i)], pid: i.project, f: MR.mainFile(r[h(i)], KINDS[kind][1]), old: i } }));
  }
  async update(p, kind, files, ctx) {
    const u = (await this.updates(p, kind)).filter((x) => files.includes(x.file)); if (!u.length) return 0; const raw = u.map((x) => x.raw), have = new Set((await this.scan(p, kind)).filter((i) => i.project).map((i) => i.project));
    if (kind === 'mods') for (const r of [...raw]) for (const d of r.v.deps) if (d.type === 'required' && d.project && !have.has(d.project)) { have.add(d.project); const pl = await this.plan(p, 'mods', d.project); if (!pl.blocked) for (const o of pl.raw) if (!raw.some((x) => x.pid === o.pid)) raw.push(o); }
    await this.fetch(p, kind, raw, ctx); return u.length;
  }
  /* Dociąga brakujące biblioteki modów znanych z Modrinth */
  async fixMissing(p, ctx) {
    const items = await this.identify(p, 'mods'), raw = [], left = new Set(); for (const i of items.filter((x) => x.on)) for (const s of i.issues) if (s.fix === 'missing') left.add(s.text.match(/: (.+)\.$/)[1]);
    const have = new Set(items.filter((i) => i.on && i.project).map((i) => i.project)), want = new Set(items.filter((i) => i.on && i.issues.some((s) => s.fix === 'missing')).flatMap((i) => i.mrDeps.filter((d) => d.type === 'required' && d.project && !have.has(d.project)).map((d) => d.project)));
    for (const w of want) { const pl = await this.plan(p, 'mods', w); if (!pl.blocked) for (const o of pl.raw) if (!raw.some((x) => x.pid === o.pid)) raw.push({ ...o, enable: true }); }
    // mody spoza Modrinth: spróbuj znaleźć bibliotekę po identyfikatorze
    if (!want.size) for (const id of left) { try { const pl = await this.plan(p, 'mods', id); if (!pl.blocked) raw.push(...pl.raw.filter((o) => !raw.some((x) => x.pid === o.pid))); } catch (e) { if (e.cancelled || e.offline) throw e; } }
    if (!raw.length) throw new Error(`Nie udało się znaleźć na Modrinth: ${[...left].join(', ')}. Dodaj te mody ręcznie.`); await this.fetch(p, 'mods', raw, ctx); return raw.length;
  }

  /* ---------- pliki ---------- */
  async add(p, kind, files) {
    const added = [], refused = []; await fs.promises.mkdir(this.dir(p, kind), { recursive: true });
    for (const f of files) { const name = path.basename(f); if (!KINDS[kind][1].test(name) || /\.disabled$/i.test(name)) { refused.push(`${name}: zły rodzaj pliku.`); continue; } const m = await Meta.read(f, kind); if (m.bad) { refused.push(`${name}: ${m.bad}`); continue; } await fs.promises.copyFile(f, path.join(this.dir(p, kind), name)); added.push(name); }
    if (!added.length && refused.length) throw new Error(refused.join(' ')); return { added, refused };
  }
  async toggle(p, kind, file) {
    const f = this.p.at(p, kind, file); await fs.promises.access(f);
    if (kind === 'resourcepacks') { let n = path.basename(file); if (/\.disabled$/i.test(n)) { await fs.promises.rename(f, f.replace(/\.disabled$/i, '')); n = n.replace(/\.disabled$/i, ''); } const top = this.names(p, await this.enabled(p)).reverse(); return this.order(p, top.includes(n) ? top.filter((x) => x !== n) : [n, ...top]); }
    if (kind === 'shaderpacks' && /\.disabled$/i.test(file)) { const n = path.basename(file).replace(/\.disabled$/i, ''); await fs.promises.rename(f, this.p.at(p, kind, n)); return this.setShader(p, n); }
    if (kind === 'shaderpacks') return this.setShader(p, (await this.activeShader(p)) === file ? '' : path.basename(file));
    if (KINDS[kind][1].test(f)) await fs.promises.rename(f, /\.disabled$/i.test(f) ? f.replace(/\.disabled$/i, '') : `${f}.disabled`);
  }
  async order(p, top) { const items = await this.scan(p, 'resourcepacks'), ok = top.filter((n) => items.some((i) => i.file === n)); await this.setEnabled(p, ok, items.filter((i) => ok.includes(i.file) && i.issues.length).map((i) => i.file)); }
  async forget(p, kind, file) { if (kind === 'resourcepacks') { const top = this.names(p, await this.enabled(p)).reverse(); if (top.includes(file)) await this.setEnabled(p, top.filter((x) => x !== file)); } if (kind === 'shaderpacks' && (await this.activeShader(p)) === file) await this.setShader(p, ''); }
  async copy(p, kind, file, to) { const src = this.p.at(p, kind, file); for (const t of to) { const q = this.p.get(t), dst = this.p.at(q, kind, path.basename(file).replace(/\.disabled$/i, '')); await fs.promises.mkdir(path.dirname(dst), { recursive: true }); await fs.promises.cp(src, dst, { recursive: true }); } }
  async library() { const out = []; for (const p of this.p.list) for (const kind of Object.keys(KINDS)) for (const i of await this.scan(p, kind)) out.push({ kind, profile: p.id, file: i.file, name: i.name, version: i.version, author: i.author, icon: i.icon, project: i.project, on: i.on, issues: i.issues.length }); return out; }
}
module.exports = { Content, loadersFor, tableFormat, NAME };
