/* Bush FPS Boost: dobiera mody optymalizacyjne do wersji gry, sprawdza ich zgodność przed instalacją i przygotowuje ustawienia grafiki. */
const fs = require('fs'), path = require('path'), fp = fs.promises;
const MR = require('./modrinth'), Meta = require('./meta'), zip = require('./zip');
/* Kolejność = ważność. Gdy dwa mody się gryzą, odpada ten niżej na liście. */
const MODS = [
  ['sodium', 'Sodium', 'Szybsze rysowanie świata', 'mc1.21.4-0.6.13-fabric'],
  ['lithium', 'Lithium', 'Szybsze działanie świata i mobów', 'mc1.21.4-0.15.3-fabric'],
  ['ferrite-core', 'FerriteCore', 'Mniejsze zużycie pamięci', '7.1.3-fabric'],
  ['immediatelyfast', 'ImmediatelyFast', 'Szybsze rysowanie interfejsu, napisów i obiektów', '1.8.8+1.21.4-fabric'],
  ['entityculling', 'Entity Culling', 'Pomija niewidoczne moby i skrzynie', '1.12.3'],
  ['modernfix', 'ModernFix', 'Szybszy start i poprawki pamięci', '5.20.3+mc1.21.4'],
  ['moreculling', 'More Culling', 'Pomija niewidoczne ściany bloków', '1.2.10'],
  ['badoptimizations', 'BadOptimizations', 'Mniej zbędnych obliczeń nieba, światła i mgły', '3.0.1'],
  ['ebe', 'Enhanced Block Entities', 'Szybsze skrzynie, łóżka i tabliczki', '0.11.3+1.21.4'],
  ['scalablelux', 'ScalableLux', 'Szybsze liczenie światła', '0.1.2+fabric.87468e8'],
  ['zfastnoise', 'Fast Noise', 'Szybsze tworzenie świata', '1.0.14+1.21'],
  ['threadtweak', 'ThreadTweak', 'Lepszy podział pracy procesora', '0.1.7'],
  ['krypton', 'Krypton', 'Lżejsza obsługa sieci'],
  ['dynamic-fps', 'Dynamic FPS', 'Oszczędza zasoby, gdy gra jest w tle'],
  ['noisium', 'Noisium', 'Szybsze tworzenie świata, gdy nie ma Fast Noise'],
  ['sodium-extra', 'Sodium Extra', 'Więcej opcji grafiki do wyłączenia', 'mc1.21.4-0.6.1+fabric'],
  ['reeses-sodium-options', 'Reese\'s Sodium Options', 'Wygodniejsze menu ustawień Sodium', 'mc1.21.4-1.8.3+fabric'],
  ['appleskin', 'AppleSkin', 'Pokazuje, ile głodu odnawia jedzenie', '3.0.6+mc1.21.3'],
  ['simple-voice-chat', 'Simple Voice Chat', 'Rozmowy głosowe na serwerach, które mają ten mod', 'fabric-1.21.4-2.6.22'],
  ['cloth-config', 'Cloth Config API', 'Biblioteka ustawień dla innych modów', '17.0.144+fabric'],
  ['zconfig', 'ZConfig', 'Biblioteka ustawień dla Fast Noise']
].map(([slug, name, why, pin]) => ({ slug, name, why, pin: pin || '' }));
/* Zestaw sprawdzony na tej wersji gry: tu bierzemy dokładnie podane wydania, na innych najnowsze zgodne. */
const PINNED = '1.21.4', INSTEAD = { noisium: 'zfastnoise' }, pinOf = (slug, version) => (version === PINNED && MODS.find((m) => m.slug === slug).pin) || '';
const ORDER = MODS.map((m) => m.slug), FIRST = '1.14', BASE = new Set(['minecraft', 'java', 'fabricloader', 'fabric-loader', 'mixinextras']);
const below = (a, b) => { const x = Meta.parse(a), y = Meta.parse(b); return !!x && !!y && Meta.cmp(x, y) < 0; };
const supported = (v) => v.type === 'release' && !!Meta.parse(v.id) && !below(v.id, FIRST);

// ---------- ustawienia grafiki ----------
const MODES = {
  boost: { name: 'Bush FPS Boost', icon: 'bolt', scene: 'end', o: { render: 10, sim: 6, graphics: 'fast', ao: true, clouds: 'off', particles: 1, entity: 0.75, vsync: false, fps: 260, mip: 2, blend: 1, shadows: false } },
  extreme: { name: 'Bush Extreme FPS', icon: 'fire', scene: 'nether', o: { render: 6, sim: 5, graphics: 'fast', ao: false, clouds: 'off', particles: 2, entity: 0.5, vsync: false, fps: 260, mip: 0, blend: 0, shadows: false } },
  balanced: { name: 'Bush Balanced', icon: 'gem', scene: 'cherry', o: { render: 14, sim: 8, graphics: 'fancy', ao: true, clouds: 'fast', particles: 0, entity: 1, vsync: false, fps: 260, mip: 4, blend: 2, shadows: true } }
};
const num = (v, a, b, step = 1) => Math.min(b, Math.max(a, Math.round(Number(v) / step) * step || 0));
const RULE = { render: (v) => num(v, 2, 32), sim: (v) => num(v, 5, 32), graphics: (v) => (['fast', 'fancy', 'fabulous'].includes(v) ? v : 'fancy'), ao: Boolean, clouds: (v) => (['off', 'fast', 'fancy'].includes(v) ? v : 'fancy'), particles: (v) => num(v, 0, 2), entity: (v) => num(v, 0.5, 5, 0.25), vsync: Boolean, fps: (v) => num(v, 10, 260, 10), mip: (v) => num(v, 0, 4), blend: (v) => num(v, 0, 7), shadows: Boolean };
/* Od 1.21.11 jakość grafiki to kilka osobnych opcji zamiast jednej */
function lines(o, version) {
  const s = {}, split = !below(version, '1.21.11'), old = (v) => below(version, v), put = (k, v) => { s[k] = String(v); };
  if ('render' in o) put('renderDistance', o.render); if ('sim' in o && !old('1.18')) put('simulationDistance', o.sim); if ('ao' in o) put('ao', o.ao); if ('clouds' in o) { const c = { off: 'false', fast: 'fast', fancy: 'true' }[o.clouds]; put('renderClouds', old('1.19') ? c : `"${c}"`); } if ('particles' in o) put('particles', o.particles); if ('entity' in o && !old('1.16')) put('entityDistanceScaling', o.entity.toFixed(2).replace(/0$/, '')); if ('vsync' in o) put('enableVsync', o.vsync); if ('fps' in o) put('maxFps', o.fps); if ('mip' in o) put('mipmapLevels', o.mip); if ('blend' in o && !old('1.13')) put('biomeBlendRadius', o.blend); if ('shadows' in o) put('entityShadows', o.shadows);
  if ('graphics' in o) { const f = o.graphics === 'fast'; if (old('1.16')) put('fancyGraphics', !f); else if (!split) put('graphicsMode', { fast: 0, fancy: 1, fabulous: 2 }[o.graphics]); else { put('graphicsPreset', '"custom"'); put('cutoutLeaves', !f); put('improvedTransparency', o.graphics === 'fabulous'); put('vignette', !f); put('weatherRadius', f ? 5 : 10); put('chunkSectionFadeInTime', f ? '0.0' : 0.75); } }
  if (old('1.13') && 'graphics' in o) { put('fboEnable', true); put('useVbo', true); } return s;
}
const optFile = (dir) => path.join(dir, 'options.txt');
async function writeLines(dir, s, data) { let t = ''; try { t = await fp.readFile(optFile(dir), 'utf8'); } catch { /* nowy profil */ } if (!/^version:/m.test(t) && data) t = `version:${data}\n${t}`; for (const [k, v] of Object.entries(s)) { const re = new RegExp(`^${k}:.*$`, 'm'); t = re.test(t) ? t.replace(re, () => `${k}:${v}`) : `${t}${t && !t.endsWith('\n') ? '\n' : ''}${k}:${v}\n`; } await fp.mkdir(dir, { recursive: true }); await fp.writeFile(optFile(dir), t); }
const tidy = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => RULE[k]).map(([k, v]) => [k, RULE[k](v)]));
const setOptions = (dir, version, o, data) => writeLines(dir, lines(tidy(o), version), data);
async function getOptions(dir) {
  let t = ''; try { t = await fp.readFile(optFile(dir), 'utf8'); } catch { return null; } const g = (k) => { const m = t.match(new RegExp(`^${k}:(.*)$`, 'm')); return m ? m[1].trim().replace(/^"|"$/g, '') : undefined; }, n = (k, d) => (g(k) === undefined || Number.isNaN(+g(k)) ? d : +g(k)), b = (k) => g(k) !== 'false' && g(k) !== '0', gm = g('graphicsMode'), fg = g('fancyGraphics');
  return { render: n('renderDistance', 12), sim: n('simulationDistance', 12), graphics: gm === undefined && fg !== undefined && g('graphicsPreset') === undefined ? (fg === 'false' ? 'fast' : 'fancy') : g('graphicsPreset') !== undefined || gm === undefined ? (g('improvedTransparency') === 'true' ? 'fabulous' : g('cutoutLeaves') === 'false' ? 'fast' : 'fancy') : ['fast', 'fancy', 'fabulous'][+gm] || 'fancy', ao: b('ao'), clouds: { false: 'off', fast: 'fast' }[g('renderClouds')] || 'fancy', particles: n('particles', 0), entity: n('entityDistanceScaling', 1), vsync: b('enableVsync'), fps: n('maxFps', 120), mip: n('mipmapLevels', 4), blend: n('biomeBlendRadius', 2), shadows: b('entityShadows') };
}
/* Numer danych gry: bez niego Minecraft uznałby plik ustawień za bardzo stary i próbował go przerabiać */
async function dataVersion(jar) { try { const z = await zip.open(jar); try { return (await z.json('version.json')).world_version || 0; } finally { z.close(); } } catch { return 0; } }

// ---------- dobór modów ----------
const JAR = /\.jar$/i;
async function catalog() { const m = [...(await MR.projects(ORDER)).values()]; return MODS.map((x) => { const p = m.find((y) => y.slug === x.slug); return { ...x, id: p ? p.id : '', icon: (p && p.icon_url) || '', versions: p && p.loaders.includes('fabric') ? p.game_versions : [] }; }); }
/* Wydania od najnowszego, a wersje beta tylko wtedy, gdy nie ma wydań. Wersji alpha nie bierzemy. */
async function candidates(project, version, pin = '') { const all = (await MR.versions(project, { loaders: ['fabric'], game: version })).filter((x) => MR.mainFile(x, JAR)), first = pin && all.find((x) => x.number.replace(/^v/, '') === pin), v = all.filter((x) => x.type !== 'alpha' && x !== first).sort((a, b) => (a.type === 'beta') - (b.type === 'beta') || new Date(b.date) - new Date(a.date)); return (first ? [first, ...v] : v).slice(0, 4); }

class Boost {
  constructor(content, profiles) { this.c = content; this.p = profiles; }
  stage(p) { return { ...p, id: `${p.id}-fps`, dir: path.join(this.p.dir(p), '.bush-fps'), pack: null }; }
  drop(st) { for (const k of Object.keys(this.c.db)) if (k.startsWith(`${st.id}/`)) delete this.c.db[k]; }
  /* Znajduje pierwszy problem w zestawie na podstawie opisów w plikach modów */
  clash(items, p) {
    const have = new Map(), own = new Map(); for (const i of items) for (const id of i.meta.ids || []) { if (own.has(id) && own.get(id) !== i) return { a: i, b: own.get(id), text: 'to ten sam mod' }; own.set(id, i); have.set(id, i.meta.version); } for (const i of items) for (const [id, v] of i.meta.inner || []) if (!have.has(id)) have.set(id, v);
    for (const i of items) {
      if (i.bad || !i.metas.some((m) => m.loader === 'fabric')) return { a: i, text: 'plik nie jest modem Fabric' };
      for (const d of i.meta.deps || []) {
        if (d.id === 'minecraft') { const ok = Meta.fits(p.version, d); if (d.type === 'need' ? !ok : ok) return { a: i, text: `nie działa z Minecraftem ${p.version}` }; continue; } if (d.id === 'fabricloader') { if (d.type === 'need' && p.loaderVersion && !Meta.fits(p.loaderVersion, d)) return { a: i, text: 'potrzebuje nowszego Fabric' }; continue; } if (BASE.has(d.id)) continue;
        const v = have.get(d.id), o = own.get(d.id); if (d.type === 'need') { if (!have.has(d.id)) return { a: i, text: `brakuje biblioteki ${d.id}` }; if (v && !Meta.fits(v, d)) return { a: i, b: o, text: `wymaga innej wersji ${o ? o.name : d.id}` }; } else if (o && o !== i && v && Meta.fits(v, d)) return { a: i, b: o, text: `nie działa razem z ${o.name}` };
      }
      for (const d of i.mrDeps) if (d.type === 'incompatible' && d.project) { const o = items.find((x) => x.project === d.project && x !== i); if (o && (!d.version || d.version === o.versionId)) return { a: i, b: o, text: `nie działa razem z ${o.name}` }; }
    }
    return null;
  }
  /* Układa zgodny zestaw w folderze obok. Prawdziwy folder modów zmienia się dopiero, gdy wszystko do siebie pasuje. */
  async solve(p, ctx, { off = [] } = {}) {
    const st = this.stage(p), dir = path.join(st.dir, 'mods'), re = JAR, at = ctx.at('fpsfind'), stop = () => { if (ctx.signal && ctx.signal.aborted) throw Object.assign(new Error('Anulowano'), { cancelled: true }); }; await fp.rm(st.dir, { recursive: true, force: true }); this.drop(st);
    const mine = new Set((p.fps ? [...p.fps.mods, ...p.fps.libs] : []).map((m) => m.file)), users = (await this.c.identify(p, 'mods').catch(() => this.c.scan(p, 'mods'))).filter((i) => i.on && !mine.has(i.file)), theirs = new Map(users.filter((i) => i.project).map((i) => [i.project, i]));
    const pick = new Map(), skipped = [], held = {}, ids = {}, cat = await catalog(); const skip = (slug, reason) => { const x = pick.get(slug); skipped.push({ slug, name: MODS.find((m) => m.slug === slug).name, reason, tried: x ? x.c[0].id : '' }); pick.delete(slug); };
    for (const [n, m] of cat.entries()) { stop(); at({ percent: Math.round((n / cat.length) * 100), file: m.name }); if (off.includes(m.slug)) continue; if (!m.id) { skip(m.slug, 'brak na Modrinth'); continue; } ids[m.id] = m.slug; if (theirs.has(m.id)) { skipped.push({ slug: m.slug, name: m.name, reason: 'masz już swoją wersję' }); continue; } const c = await candidates(m.id, p.version, pinOf(m.slug, p.version)); if (!c.length) skip(m.slug, `brak wersji dla Minecrafta ${p.version}`); else pick.set(m.slug, { c, i: 0 }); }
    for (const [slug, by] of Object.entries(INSTEAD)) if (pick.has(slug) && pick.has(by)) skip(slug, `zastępuje go ${MODS.find((m) => m.slug === by).name}`);
    const next = (slug, why) => { const x = pick.get(slug); held[slug] ||= { version: x.c[0].id, number: x.c[0].number, reason: why }; if (++x.i >= x.c.length) { skip(slug, why); delete held[slug]; } };
    for (let round = 0; round < 60; round++) {
      stop(); const raw = new Map(), roots = new Map(), root = (pid, s) => { if (!roots.has(pid)) roots.set(pid, new Set()); roots.get(pid).add(s); }; let redo = false;
      const need = async (v, pid, slug, dep) => {
        root(pid, slug); const old = raw.get(pid); if (old && (!dep || !old.dep || new Date(old.v.date) >= new Date(v.date))) return true; raw.set(pid, { v, pid, f: MR.mainFile(v, re), dep });
        for (const d of v.deps) { if (d.type !== 'required') continue; let dv = d.version ? await MR.version(d.version).catch(() => null) : null; const dp = d.project || (dv && dv.project); if (!dp || theirs.has(dp)) continue; if (ids[dp] && pick.has(ids[dp])) { root(dp, slug); continue; } if (dv && !(dv.loaders.includes('fabric') && dv.game.includes(p.version) && MR.mainFile(dv, re))) dv = null; dv ||= (await candidates(dp, p.version))[0]; if (!dv) return false; if (!(await need(dv, dp, slug, true))) return false; } return true;
      };
      for (const slug of ORDER) if (pick.has(slug)) { const x = pick.get(slug), m = cat.find((y) => y.slug === slug); if (!(await need(x.c[x.i], m.id, slug, false))) { next(slug, 'brakuje wymaganej biblioteki'); redo = true; break; } } if (redo) continue;
      const names = new Set([...raw.values()].map((o) => o.f.filename)); for (const f of await fp.readdir(dir).catch(() => [])) if (!names.has(f)) await fp.rm(path.join(dir, f), { force: true }); const here = new Set(await fp.readdir(dir).catch(() => [])), miss = [...raw.values()].filter((o) => !here.has(path.basename(o.f.filename)));
      if (miss.length) await this.c.fetch(st, 'mods', miss, { signal: ctx.signal, at: () => ctx.at('fpsmods') }); ctx.at('fpscheck')({ percent: 50 });
      const items = await this.c.scan(st, 'mods'), bad = this.clash([...items, ...users], p); if (!bad) { ctx.at('fpscheck')({ percent: 100 }); return { st, items, raw: [...raw.values()], pick, skipped, held, ids, roots }; }
      const own = (i) => (i && i.project && roots.has(i.project) ? [...(ids[i.project] && pick.has(ids[i.project]) ? [ids[i.project]] : roots.get(i.project))] : []), who = [...new Set([...own(bad.a), ...own(bad.b)])].filter((s) => pick.has(s)).sort((a, b) => ORDER.indexOf(b) - ORDER.indexOf(a));
      if (!who.length) { if (!users.includes(bad.a)) throw new Error(`Nie udało się ułożyć zgodnego zestawu: ${bad.a.name} ${bad.text}.`); users.splice(users.indexOf(bad.a), 1); continue; } // problem był już wcześniej między modami gracza
      const meant = bad.a.project && ids[bad.a.project] === who[0]; next(who[0], meant ? bad.text : `nie pasuje do reszty: ${bad.a.name} ${bad.text}`);
    }
    throw new Error('Nie udało się ułożyć zgodnego zestawu modów.');
  }
  /* Podmienia tylko mody należące do FPS Boost. Własne mody i konfiguracje gracza zostają. */
  async apply(p, r) {
    const to = path.join(this.p.dir(p), 'mods'); await fp.mkdir(to, { recursive: true }); const old = p.fps ? [...p.fps.mods, ...p.fps.libs].map((m) => m.file) : [], keep = new Set((await fp.readdir(to)).filter((f) => !old.includes(f))), out = { mods: [], libs: [] };
    for (const i of r.items) if (keep.has(i.file)) throw new Error(`W profilu jest już plik ${i.file}. Usuń go i spróbuj ponownie.`);
    const aside = path.join(r.st.dir, 'old'); await fp.mkdir(aside, { recursive: true }); const moved = [], put = [];
    try { for (const f of old) if (fs.existsSync(path.join(to, f))) { await fp.rename(path.join(to, f), path.join(aside, f)); moved.push(f); } for (const i of r.items) { await fp.rename(path.join(r.st.dir, 'mods', i.file), path.join(to, i.file)); put.push(i.file); } } catch (e) { for (const f of put) await fp.rm(path.join(to, f), { force: true }).catch(() => {}); for (const f of moved) await fp.rename(path.join(aside, f), path.join(to, f)).catch(() => {}); throw e; }
    for (const [k, v] of Object.entries(this.c.db)) if (k.startsWith(`${r.st.id}/`)) this.c.db[k.replace(r.st.id, p.id)] = v; this.drop(r.st); this.c.save(); await fp.rm(r.st.dir, { recursive: true, force: true });
    for (const i of r.items) { const slug = r.ids[i.project], e = { slug: r.pick.has(slug) ? slug : '', project: i.project, name: i.name, number: i.version, version: i.versionId, file: i.file }; (e.slug ? out.mods : out.libs).push(e); } out.mods.sort((a, b) => ORDER.indexOf(a.slug) - ORDER.indexOf(b.slug)); return { ...out, skipped: r.skipped, held: r.held, at: Date.now() };
  }
  /* Mody, które gracz sam wyłączył albo usunął, takie zostają */
  async off(p) { const f = new Set(await fp.readdir(path.join(this.p.dir(p), 'mods')).catch(() => [])); return [...new Set([...p.fps.off, ...p.fps.mods.filter((m) => m.slug && !f.has(m.file)).map((m) => m.slug)])]; }
  async check(p) {
    const off = await this.off(p), cat = await catalog(), changes = [], held = []; for (const m of cat) { if (!m.id || off.includes(m.slug) || p.fps.skipped.some((s) => s.slug === m.slug && s.reason === 'masz już swoją wersję')) continue; const pin = pinOf(m.slug, p.version), c = await candidates(m.id, p.version, pin), cur = p.fps.mods.find((x) => x.slug === m.slug), h = p.fps.held[m.slug]; if (!c.length) continue; if (h && h.version === c[0].id) { held.push({ name: m.name, number: h.number, reason: h.reason }); continue; } const refused = p.fps.skipped.find((s) => s.slug === m.slug); if (!cur && refused && refused.tried === c[0].id) continue; if (!cur || (cur.version !== c[0].id && !(!pin && c.find((x) => x.id === cur.version) && new Date(c.find((x) => x.id === cur.version).date) > new Date(c[0].date)))) changes.push({ slug: m.slug, name: m.name, from: cur ? cur.number : '', to: c[0].number }); }
    return { changes, held, off };
  }
}
module.exports = { MODS, PINNED, MODES, FIRST, Boost, supported, catalog, candidates, setOptions, getOptions, writeLines, dataVersion, lines, tidy, below };
