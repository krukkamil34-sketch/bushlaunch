/* Silnik instalatora: bez okien i bez wywołań Windows (te są w win.js), dzięki czemu da się go w całości przetestować. */
let fs; try { fs = require('original-fs'); } catch { fs = require('fs'); } // zwykły fs w Electronie traktuje app.asar jak folder
const path = require('path'), crypto = require('crypto'), fp = fs.promises;
const APP = 'Bush Client', EXE = 'Bush Client.exe', WORK = '.bush-setup', MARK = path.join('resources', 'install.json');

class SetupError extends Error { constructor(code, info = '', cause) { super(`${code}${info ? `: ${info}` : ''}`); this.code = code; this.info = info; this.cause = cause; } }
const LOCKED = ['EBUSY', 'EPERM', 'EACCES', 'ENOTEMPTY'], wait = (ms) => new Promise((r) => setTimeout(r, ms));
const wrap = (e, info) => (e instanceof SetupError ? e : new SetupError({ ENOSPC: 'SPACE', EPERM: 'ACCESS', EACCES: 'ACCESS', EROFS: 'ACCESS', EBUSY: 'BUSY' }[e.code] || 'UNKNOWN', info || e.message, e));
/* Antywirus lub indeksowanie potrafi na chwilę przytrzymać plik, więc próbujemy kilka razy */
async function patient(f, tries = 12) { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (!LOCKED.includes(e.code) || i >= tries - 1) throw e; await wait(80 * (i + 1)); } }
const exists = (f) => fp.access(f).then(() => true, () => false);
const readJson = async (f) => { try { return JSON.parse(await fp.readFile(f, 'utf8')); } catch { return null; } };
async function writeJson(f, d) { await fp.mkdir(path.dirname(f), { recursive: true }); await fp.writeFile(`${f}.tmp`, JSON.stringify(d)); await patient(() => fp.rename(`${f}.tmp`, f)); }
const sha = (f) => new Promise((ok, no) => { const h = crypto.createHash('sha256'); fs.createReadStream(f, { highWaterMark: 1 << 20 }).on('data', (d) => h.update(d)).on('error', no).on('end', () => ok(h.digest('hex'))); });
/* Ścieżka z opisu plików musi zostać w folderze instalacji */
function inside(dir, p) { const f = path.resolve(dir, p); if (typeof p !== 'string' || !p || path.isAbsolute(p) || !f.startsWith(path.resolve(dir) + path.sep)) throw new SetupError('DAMAGED', String(p)); return f; }
const newer = (a, b) => { const x = String(a).split(/[.-]/).map(Number), y = String(b).split(/[.-]/).map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) ? 1 : -1; return 0; };

async function walk(dir, base = dir) { const o = []; for (const e of await fp.readdir(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); if (e.isDirectory()) o.push(...await walk(f, base)); else o.push(path.relative(base, f).split(path.sep).join('/')); } return o; }
/* Opis plików powstaje przy budowaniu instalatora */
async function describe(dir, version) { const files = []; for (const p of (await walk(dir)).sort()) { if (/^resources\/(setup\/|install\.json)/.test(p)) continue; const f = path.join(dir, p); files.push({ p, size: (await fp.stat(f)).size, sha: await sha(f) }); } return { app: APP, version, total: files.reduce((s, f) => s + f.size, 0), files }; }

// ---------- folder ----------
const parentOf = async (d) => { let x = path.resolve(d); while (!(await exists(x))) { const u = path.dirname(x); if (u === x) return null; x = u; } return x; };
const installed = async (dir) => { const m = await readJson(path.join(dir, MARK)); return m && Array.isArray(m.files) ? m : null; };
/* Wybrany „D:\Gry” zamieniamy na „D:\Gry\Bush Client”, żeby nie mieszać plików launchera z cudzymi */
async function target(picked) { const d = path.resolve(picked); if (path.basename(d).toLowerCase() === APP.toLowerCase() || await installed(d)) return d; return path.join(d, APP); }
async function checkDir(dir, { need = 0, avoid = [], limit = 180 } = {}) {
  const d = path.resolve(dir), up = await parentOf(d); if (!up) throw new SetupError('FOLDER', d); if (path.dirname(d) === d || d.length > limit) throw new SetupError('FOLDER', d);
  for (const a of avoid.filter(Boolean)) { const r = path.relative(path.resolve(a), d); if (!r.startsWith('..') && !path.isAbsolute(r)) throw new SetupError('FOLDER', d); }
  if (up === d) { if (!(await fp.stat(d)).isDirectory()) throw new SetupError('FOLDER', d); if (!(await installed(d))) { const l = (await fp.readdir(d)).filter((n) => n !== WORK); if (l.length && !(await exists(path.join(d, WORK, 'state.json'))) && !l.includes(EXE)) throw new SetupError('NOTEMPTY', d); } }
  try { const t = await fp.mkdtemp(path.join(up, '.bush-test-')); await fp.rmdir(t); } catch (e) { throw new SetupError(e.code === 'ENOSPC' ? 'SPACE' : 'ACCESS', d, e); }
  const s = await fp.statfs(up), free = s.bavail * s.bsize; if (need && free < need) { const e = new SetupError('SPACE', d); e.free = free; e.need = need; throw e; } return { dir: d, free };
}

// ---------- instalacja ----------
/* Cofa przerwaną podmianę plików: po zaniku prądu launcher wraca do poprzedniej wersji */
async function recover(dir) {
  const w = path.join(dir, WORK), s = await readJson(path.join(w, 'state.json')); let undone = false;
  if (s && s.phase === 'swap') { undone = true; for (const m of [...s.moves].reverse()) { const t = inside(dir, m.p), old = path.join(w, 'old', m.p); if (await exists(old)) { await patient(() => fp.rm(t, { force: true })); await fp.mkdir(path.dirname(t), { recursive: true }); await patient(() => fp.rename(old, t)); } else if (!m.had && !(await exists(path.join(w, 'new', m.p)))) await patient(() => fp.rm(t, { force: true })); } }
  await patient(() => fp.rm(w, { recursive: true, force: true })); return undone;
}
async function prune(dir) { let l; try { l = await fp.readdir(dir, { withFileTypes: true }); } catch { return; } for (const e of l) if (e.isDirectory()) await prune(path.join(dir, e.name)); await fp.rmdir(dir).catch(() => {}); }

const CORE = /^(resources\/|Bush Client\.exe$)/;
async function install({ src, dir, manifest: M, on = () => {}, signal = { aborted: false }, ready = async () => {} }) {
  const w = path.join(dir, WORK), stop = () => { if (signal.aborted) throw new SetupError('CANCEL'); }, fresh = !(await exists(dir)); let swapped = false, state = null;
  try {
    on({ stage: 'prepare', at: 0 }); if (!M || !Array.isArray(M.files) || !M.files.length) throw new SetupError('DAMAGED', 'manifest'); await recover(dir); const prev = await installed(dir), todo = []; let done = 0;
    for (const f of M.files) { stop(); const t = inside(dir, f.p), st = await fp.stat(t).catch(() => null); if (!(st && st.isFile() && st.size === f.size && (await sha(t)) === f.sha)) todo.push(f); done += f.size; on({ stage: 'prepare', at: done / M.total, file: f.p }); }
    const stale = (prev ? prev.files : []).map((f) => f.p || f).filter((p) => !M.files.some((f) => f.p === p)), size = todo.reduce((s, f) => s + f.size, 0);
    on({ stage: 'folders', at: 0 }); const s = await fp.statfs(await parentOf(dir)); if (s.bavail * s.bsize < size + (50 << 20)) { const e = new SetupError('SPACE', dir); e.free = s.bavail * s.bsize; e.need = size + (50 << 20); throw e; }
    for (const d of new Set([path.join(w, 'new'), path.join(w, 'old'), ...todo.map((f) => path.dirname(path.join(w, 'new', f.p)))])) await fp.mkdir(d, { recursive: true }); await writeJson(path.join(w, 'state.json'), { phase: 'copy' });
    // kopiujemy obok i sprawdzamy sumę każdego pliku, zanim cokolwiek podmienimy
    const parts = [['files', todo.filter((f) => CORE.test(f.p))], ['parts', todo.filter((f) => !CORE.test(f.p))]]; let bytes = 0; const t0 = Date.now();
    for (const [stage, L] of parts) for (const f of L) {
      stop(); const h = crypto.createHash('sha256'), a = await fp.open(inside(src, f.p)).catch((e) => { throw new SetupError('DAMAGED', f.p, e); }); let b;
      try { b = await fp.open(path.join(w, 'new', f.p), 'w'); const buf = Buffer.allocUnsafe(4 << 20); for (;;) { stop(); const { bytesRead: n } = await a.read(buf, 0, buf.length, null); if (!n) break; const c = buf.subarray(0, n); h.update(c); await b.write(c); bytes += n; const sec = (Date.now() - t0) / 1000; on({ stage, at: bytes / size, file: f.p, bytes, size, left: sec > 1.5 && bytes / size > 0.08 ? Math.ceil((size - bytes) / (bytes / sec)) : 0 }); } await b.sync().catch(() => {}); } finally { await a.close(); if (b) await b.close(); }
      if (h.digest('hex') !== f.sha) throw new SetupError('DAMAGED', f.p);
    }
    await writeJson(path.join(w, 'new', MARK), { app: APP, version: M.version, at: new Date().toISOString(), files: M.files.map(({ p, sha: x }) => ({ p, sha: x })) });
    on({ stage: 'swap', at: 0 }); stop(); await ready(); stop();
    const moves = []; for (const p of [...todo.map((f) => f.p), MARK.split(path.sep).join('/')]) moves.push({ p, had: await exists(inside(dir, p)) }); for (const p of stale) if (await exists(inside(dir, p))) moves.push({ p, had: true, gone: true });
    state = { phase: 'swap', moves }; await writeJson(path.join(w, 'state.json'), state); swapped = true;
    for (const [i, m] of moves.entries()) { const t = inside(dir, m.p), old = path.join(w, 'old', m.p); if (m.had) { await fp.mkdir(path.dirname(old), { recursive: true }); await patient(() => fp.rename(t, old)); } if (!m.gone) { await fp.mkdir(path.dirname(t), { recursive: true }); await patient(() => fp.rename(path.join(w, 'new', m.p), t)); } on({ stage: 'swap', at: (i + 1) / moves.length, file: m.p }); }
    await writeJson(path.join(w, 'state.json'), { phase: 'done' }); swapped = false; await patient(() => fp.rm(w, { recursive: true, force: true })).catch(() => {});
    return { changed: todo.length, removed: stale.length, from: prev ? prev.version : '' };
  } catch (e) {
    await recover(dir).catch((x) => { e.rollback = x; }); if (fresh) await prune(dir); throw swapped && LOCKED.includes(e.code) ? new SetupError('BUSY', e.path || '', e) : wrap(e);
  }
}

// ---------- dane użytkownika ----------
/* Co należy do której grupy. Światy i profile są osobno i trafiają do Kosza. */
async function dataPlan({ root, userData }) {
  const s = (await readJson(path.join(root, 'settings.json'))) || {}, c = (...k) => k.map((x) => path.join(root, 'client', `${x}.json`)), own = path.join(root, 'minecraft'), gd = path.resolve(s.gameDir || own), mine = gd === path.resolve(own); // cudzego folderu gry nie ruszamy
  return {
    settings: { remove: [path.join(root, 'settings.json'), ...c('ui', 'backgrounds', 'notes'), path.join(root, 'client', 'przed-aktualizacja')], trash: [] },
    cache: { remove: [...(mine ? ['versions', 'libraries', 'assets'].map((d) => path.join(own, d)) : []), path.join(root, 'runtime'), path.join(root, 'logs'), ...c('news-cache', 'recent'), ...['Cache', 'Code Cache', 'GPUCache', 'DawnGraphiteCache', 'DawnWebGPUCache'].map((d) => path.join(userData, d))], trash: [] },
    data: { remove: [...c('accounts', 'skins', 'servers', 'history'), userData], trash: [] },
    worlds: { remove: c('profiles', 'addons'), trash: [path.join(root, 'instances'), path.join(root, 'backups'), ...(mine ? [own] : [])] }
  };
}
async function removeData({ root, userData, groups, trash, on = () => {} }) {
  const P = await dataPlan({ root, userData }), bad = []; const L = groups.filter((g) => P[g]).flatMap((g) => [...P[g].trash.map((f) => [f, true]), ...P[g].remove.map((f) => [f, false])]);
  for (const [i, [f, bin]] of L.entries()) { on((i + 1) / L.length, f); if (!(await exists(f))) continue; try { if (bin) await trash(f); else await patient(() => fp.rm(f, { recursive: true, force: true })); } catch { bad.push(f); } }
  for (const d of [path.join(root, 'client'), root]) await fp.rmdir(d).catch(() => {}); return bad;
}

// ---------- usuwanie programu ----------
/* Działający program nie może skasować sam siebie, więc resztę kończy krótki skrypt po zamknięciu okna. Kasuje tylko pliki z listy instalatora i puste foldery. */
async function removal(dir) { const m = await installed(dir); if (!m) throw new SetupError('NOTFOUND', dir); const files = [...new Set([...m.files.map((f) => inside(dir, f.p)), path.join(dir, MARK)])], dirs = new Set([path.resolve(dir)]); for (const f of files) for (let d = path.dirname(f); d.startsWith(path.resolve(dir)); d = path.dirname(d)) dirs.add(d); return { mark: path.join(dir, MARK), files, dirs: [...dirs].sort((a, b) => b.length - a.length) }; }
const CLEANER = `param([int]$P, [string]$L)
$ErrorActionPreference = 'SilentlyContinue'
$end = (Get-Date).AddMinutes(10)
while ((Get-Process -Id $P) -and ((Get-Date) -lt $end)) { Start-Sleep -Milliseconds 300 }
$n = Get-Content -LiteralPath $L -Encoding UTF8 -Raw | ConvertFrom-Json
if (-not (Test-Path -LiteralPath $n.mark)) {
  $end = (Get-Date).AddSeconds(90)
  foreach ($f in $n.files) {
    while (Test-Path -LiteralPath $f) {
      Remove-Item -LiteralPath $f -Force
      if (-not (Test-Path -LiteralPath $f)) { break }
      if ((Get-Date) -gt $end) { break }
      Start-Sleep -Milliseconds 250
    }
  }
  foreach ($d in $n.dirs) {
    if ((Test-Path -LiteralPath $d) -and -not (Get-ChildItem -LiteralPath $d -Force | Select-Object -First 1)) { Remove-Item -LiteralPath $d -Force }
  }
}
Remove-Item -LiteralPath $L -Force
Remove-Item -LiteralPath $PSCommandPath -Force
`;
module.exports = { APP, EXE, WORK, MARK, SetupError, CLEANER, describe, installed, target, checkDir, recover, install, dataPlan, removeData, removal, newer, readJson, writeJson, exists, sha, fs };
