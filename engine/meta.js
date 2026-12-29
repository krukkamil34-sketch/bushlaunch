/* Czyta informacje z plików: modów (Fabric, Quilt, Forge, NeoForge), resource packów i shaderów. Porównuje też wersje. */
const fs = require('fs');
const path = require('path');
const toml = require('smol-toml');
const zip = require('./zip');

/* ---------- wersje ---------- */
function parse(v) { const m = String(v).trim().replace(/^v/, '').match(/^(\d+(?:\.\d+)*)(-[^+]*)?(?:\+.*)?$/); return m ? { n: m[1].split('.').map(Number), pre: m[2] === undefined ? null : m[2].slice(1) } : null; }
function cmp(a, b) { for (let i = 0; i < Math.max(a.n.length, b.n.length); i++) { const d = (a.n[i] || 0) - (b.n[i] || 0); if (d) return d; } if (a.pre === b.pre) return 0; if (a.pre === null) return 1; if (b.pre === null) return -1; return a.pre.localeCompare(b.pre, 'en', { numeric: true }); }
/* Zapis Fabric i Quilt: ">=1.20 <1.21", "~1.20.1", "1.20.x". Gdy czegoś nie rozumie, nie zgłasza problemu. */
function semver(ver, pred) {
  if (Array.isArray(pred)) return pred.some((p) => semver(ver, p)); if (pred && typeof pred === 'object') { if (pred.any) return pred.any.some((p) => semver(ver, p)); if (pred.all) return pred.all.every((p) => semver(ver, p)); return true; }
  const v = parse(ver); if (!v || pred === undefined || pred === null) return true;
  return String(pred).split('||').some((alt) => alt.trim().replace(/(>=|<=|>|<|=|~|\^)\s+/g, '$1').split(/\s+/).every((t) => {
    if (!t || t === '*') return true; const m = t.match(/^(>=|<=|>|<|=|~|\^)?(.+)$/), op = m[1] || '=';
    if (/[.][x*X]/.test(m[2])) { const pre = m[2].split(/[.][x*X]/)[0].split('.').map(Number); return pre.every((n, i) => (v.n[i] || 0) === n); }
    const x = parse(m[2]); if (!x) return true; const c = cmp(v, x);
    if (op === '>=') return c >= 0; if (op === '<=') return c <= 0; if (op === '>') return c > 0; if (op === '<') return c < 0; if (op === '=') return c === 0;
    const up = op === '^' ? [x.n[0] + 1] : [x.n[0], (x.n[1] || 0) + 1]; return c >= 0 && cmp(v, { n: up, pre: '' }) < 0;
  }));
}
/* Zapis Forge i NeoForge: "[1.20.1,1.21)" */
function maven(ver, range) {
  const v = parse(ver), parts = [...String(range || '').matchAll(/([[(])([^[\]()]*)([\])])/g)]; if (!v || !parts.length) return true;
  return parts.some(([, a, body, b]) => { if (!body.includes(',')) { const x = parse(body); return !x || cmp(v, x) === 0; } const [lo, hi] = body.split(',').map((s) => s.trim()), l = lo && parse(lo), h = hi && parse(hi); if (l) { const c = cmp(v, l); if (c < 0 || (!c && a === '(')) return false; } if (h) { const c = cmp(v, h); if (c > 0 || (!c && b === ')')) return false; } return true; });
}
const fits = (ver, d) => (d.maven ? maven(ver, d.range) : semver(ver, d.range));

/* ---------- mody ---------- */
const loose = (t) => JSON.parse(t.replace(/^\uFEFF/, '').replace(/[\u0000-\u001f]+/g, ' ').replace(/,\s*([\]}])/g, '$1'));
const names = (a) => [].concat(a || []).map((x) => (typeof x === 'string' ? x : x && x.name) || '').filter(Boolean).join(', ').slice(0, 120);
const text = (c) => (c == null ? '' : typeof c === 'string' ? c : Array.isArray(c) ? c.map(text).join('') : `${c.text || c.fallback || ''}${text(c.extra)}`).replace(/§./g, '').trim();
const cut = (s, n = 300) => String(s || '').trim().slice(0, n);
async function picture(z, name) { const n = name && String(name).replace(/^(\.?\/)+/, ''); if (!n || !/\.png$/i.test(n) || !z.has(n)) return ''; const b = await z.read(n).catch(() => null); return b && b.length < 80000 ? `data:image/png;base64,${b.toString('base64')}` : ''; }
async function readMods(z, depth = 0) {
  const out = [], nested = [], get = async (n) => (z.has(n) ? (await z.read(n)).toString('utf8') : null); let t;
  const quiet = (fn) => { try { return fn(); } catch { return null; } };
  if ((t = await get('fabric.mod.json'))) { const m = quiet(() => loose(t)); if (m && m.id) out.push({ loader: 'fabric', id: m.id, ids: [m.id, ...(m.provides || [])], name: cut(m.name || m.id, 80), version: cut(m.version, 60), authors: names(m.authors), desc: cut(m.description), icon: depth ? '' : await picture(z, typeof m.icon === 'object' && m.icon ? Object.values(m.icon).pop() : m.icon), deps: [...Object.entries(m.depends || {}).map(([id, range]) => ({ id, range, type: 'need' })), ...Object.entries(m.breaks || {}).map(([id, range]) => ({ id, range, type: 'break' }))], client: m.environment !== 'server' }); }
  if ((t = await get('quilt.mod.json'))) {
    const q = quiet(() => loose(t)), l = q && q.quilt_loader; if (l && l.id) { const md = l.metadata || {}, map = (a, type) => [].concat(a || []).filter((d) => typeof d === 'string' || (d.id && !d.optional)).map((d) => (typeof d === 'string' ? { id: d, range: '*', type } : { id: d.id, range: d.versions ?? '*', type })); out.push({ loader: 'quilt', id: l.id, ids: [l.id, ...(l.provides || []).map((p) => p.id || p)], name: cut(md.name || l.id, 80), version: cut(l.version, 60), authors: cut(Object.keys(md.contributors || {}).join(', '), 120), desc: cut(md.description), icon: depth ? '' : await picture(z, typeof md.icon === 'object' && md.icon ? Object.values(md.icon).pop() : md.icon), deps: [...map(l.depends, 'need'), ...map(l.breaks, 'break')].map((d) => ({ ...d, id: d.id.split(':').pop() })), client: true }); }
  }
  for (const [file, loader] of [['META-INF/neoforge.mods.toml', 'neoforge'], ['META-INF/mods.toml', 'forge']]) if ((t = await get(file))) {
    const m = quiet(() => toml.parse(t.replace(/^\uFEFF/, ''))); if (!m || !Array.isArray(m.mods) || !m.mods.length) continue; const a = m.mods[0]; let v = String(a.version || '');
    if (v.includes('${')) { const mf = (await get('META-INF/MANIFEST.MF')) || ''; v = (mf.match(/^Implementation-Version:\s*(.+)$/m) || [, ''])[1].trim(); }
    const deps = m.mods.flatMap((x) => (m.dependencies && m.dependencies[x.modId]) || []).filter((d) => d && d.modId && d.side !== 'SERVER').map((d) => ({ id: d.modId, range: d.versionRange, maven: true, type: d.type ? { required: 'need', incompatible: 'break' }[String(d.type).toLowerCase()] : d.mandatory ? 'need' : null })).filter((d) => d.type);
    out.push({ loader, id: a.modId, ids: m.mods.map((x) => x.modId), name: cut(a.displayName || a.modId, 80), version: cut(v, 60), authors: cut(names(a.authors || m.authors), 120), desc: cut(a.description), icon: depth ? '' : await picture(z, a.logoFile || m.logoFile), deps, client: true });
  }
  if ((t = await get('mcmod.info'))) { const j = quiet(() => loose(t)), l = j && (Array.isArray(j) ? j : j.modList), m = l && l[0]; if (m && m.modid) out.push({ loader: 'legacy', id: m.modid, ids: l.map((x) => x.modid), name: cut(m.name || m.modid, 80), version: /\$\{/.test(m.version) ? '' : cut(m.version, 60), authors: names(m.authorList || m.authors), desc: cut(m.description), icon: depth ? '' : await picture(z, m.logoFile), deps: [], client: true }); }
  if (depth < 3) for (const n of z.names) if (/^META-INF\/(jars|jarjar)\/[^/]+\.jar$/.test(n)) { try { const b = await zip.open(await z.read(n)); try { nested.push(...(await readMods(b, depth + 1))); } finally { b.close(); } } catch { /* uszkodzony dodatek w środku nie blokuje całości */ } }
  for (const o of out) { o.ids = [...new Set(o.ids)]; o.inner = [...new Map(nested.flatMap((x) => x.ids.concat(x.inner ? x.inner.map((i) => i[0]) : []).map((id) => [id, x.version])))]; }
  if (!out.length && nested.length) return nested.slice(0, 1).map((x) => ({ ...x, inner: [] })); return out;
}
/* ---------- resource packi i shadery ---------- */
const major = (v) => (Array.isArray(v) ? v[0] : v);
function formats(p) { if (!p) return null; const lo = major(p.min_format), hi = major(p.max_format); if (lo != null && hi != null) return [lo, hi]; const s = p.supported_formats; if (Array.isArray(s)) return [s[0], s[1]]; if (s && typeof s === 'object') return [s.min_inclusive, s.max_inclusive]; const f = s ?? p.pack_format; return f == null ? null : [major(f), major(f)]; }
async function read(file, kind) {
  const st = await fs.promises.stat(file);
  if (st.isDirectory()) { if (kind !== 'resourcepacks') return { metas: [] }; let m = null; try { m = loose(await fs.promises.readFile(path.join(file, 'pack.mcmeta'), 'utf8')); } catch { /* brak opisu */ } const png = await fs.promises.readFile(path.join(file, 'pack.png')).catch(() => null); return { metas: [], desc: cut(text(m && m.pack && m.pack.description)), formats: formats(m && m.pack), icon: png && png.length < 150000 ? `data:image/png;base64,${png.toString('base64')}` : '', bad: m ? '' : 'Folder nie zawiera resource packa.' }; }
  let z; try { z = await zip.open(file); } catch { return { metas: [], bad: 'Plik jest uszkodzony.' }; }
  try {
    if (kind === 'mods') { const metas = await readMods(z); return { metas, bad: '' }; }
    if (kind === 'resourcepacks') { if (!z.has('pack.mcmeta')) return { metas: [], bad: z.names.some((n) => /^[^/]+\/pack\.mcmeta$/.test(n)) ? 'Paczka jest spakowana w dodatkowym folderze. Rozpakuj ją i spakuj samą zawartość.' : 'To nie jest resource pack.' }; let m = null; try { m = loose((await z.read('pack.mcmeta')).toString('utf8')); } catch { /* zły opis nie blokuje gry */ } const b = z.has('pack.png') ? await z.read('pack.png') : null; return { metas: [], desc: cut(text(m && m.pack && m.pack.description)), formats: formats(m && m.pack), icon: b && b.length < 150000 ? `data:image/png;base64,${b.toString('base64')}` : '', bad: '' }; }
    return { metas: [], bad: z.names.some((n) => /^(?:[^/]+\/)?shaders\//.test(n)) ? '' : 'To nie jest shader.' };
  } catch { return { metas: [], bad: 'Pliku nie da się odczytać.' }; } finally { z.close(); }
}
module.exports = { read, semver, maven, fits, formats, parse, cmp };
