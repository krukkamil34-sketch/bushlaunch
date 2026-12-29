/* Okno instalatora i deinstalatora. Parametry: --updated (z aktualizacji), --force-run, /S (bez okna), --dir=ŚCIEŻKA, --uninstall. */
const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const C = require('./core'), { fs } = C, W = require('./win')({ shell, app });
const has = (a) => process.argv.includes(a), arg = (n) => { const a = process.argv.find((x) => x.startsWith(`${n}=`)); return a ? a.slice(n.length + 1).replace(/^"|"$/g, '') : ''; };
const MODE = has('--uninstall') ? 'uninstall' : has('--updated') ? 'update' : 'install', HIDDEN = has('/S') && !has('--force-run');
const DATA = path.join(app.getPath('appData'), '.bushlauncher'), USER = path.join(app.getPath('appData'), app.getName()), PIDF = path.join(DATA, 'launcher.pid'), LOG = path.join(os.tmpdir(), 'BushClient-Setup.log');
app.setPath('userData', path.join(os.tmpdir(), MODE === 'uninstall' ? 'BushClient-Uninstall' : 'BushClient-Setup'));
const log = (...a) => { try { if (fs.existsSync(LOG) && fs.statSync(LOG).size > 1e6) fs.rmSync(LOG); fs.appendFileSync(LOG, `${new Date().toISOString()} [${MODE}] ${a.map((x) => (x instanceof Error ? `${x.stack}${x.cause ? `\n  przyczyna: ${x.cause.stack || x.cause}` : ''}` : typeof x === 'string' ? x : JSON.stringify(x))).join(' ')}\n`); } catch { /* dziennik nie może przerwać instalacji */ } };
process.on('uncaughtException', (e) => log('nieobsłużony błąd', e)); process.on('unhandledRejection', (e) => log('nieobsłużona obietnica', e));

let win, busy = '', job = null, done = null, code = 0; const send = (c, d) => { if (win && !win.isDestroyed()) win.webContents.send(c, d); };
const errOf = (e) => { log('BŁĄD', e); return { ok: false, code: e.code && /^[A-Z]+$/.test(e.code) && !/^E[A-Z]+$/.test(e.code) ? e.code : 'UNKNOWN', info: String(e.info || e.message || ''), free: e.free, need: e.need }; };
const ipc = (c, f) => ipcMain.handle(c, async (_e, ...a) => { try { return { ok: true, ...(await f(...a)) }; } catch (e) { return errOf(e); } });
/* Launcher uruchomiony przez instalator nie może odziedziczyć zmiennych wersji przenośnej */
function start(exe, args = []) { const env = { ...process.env }; for (const k of Object.keys(env)) if (/^PORTABLE_EXECUTABLE|^ELECTRON_/.test(k)) delete env[k]; const c = spawn(exe, args, { detached: true, stdio: 'ignore', cwd: path.dirname(exe), env }); c.on('error', (e) => log('uruchamianie', e)); c.unref(); }

let M = null, old = null; const defDir = () => path.join(W.local(), 'Programs', C.APP);
async function info() {
  const auto = (await C.readJson(path.join(DATA, 'settings.json'))) || {}, sys = W.system(), free = async (d) => { try { return (await C.checkDir(d)).free; } catch { return 0; } };
  if (MODE === 'uninstall') { const dir = W.self(), m = await C.installed(dir); return { mode: MODE, lang: app.getLocale(), dir, version: m ? m.version : app.getVersion(), found: !!m, data: DATA }; }
  M = await C.readJson(W.manifest()); if (!M) throw new C.SetupError('DAMAGED', 'manifest'); const f = await W.found();
  if (f && (await C.exists(f.dir))) { const m = await C.installed(f.dir); old = { dir: f.dir, version: (m && m.version) || f.version, whole: !!m }; }
  const mem = await W.remembered(), dir = arg('--dir') || (old && old.dir) || mem || defDir();
  return { mode: MODE, lang: app.getLocale(), version: M.version, size: M.total, dir, def: defDir(), old: old && { ...old, cmp: C.newer(M.version, old.version) }, sys: { ...sys, ramOk: sys.ram > 3.5e9, free: await free(dir) }, opts: { desktop: old ? W.hasLink('desktop') : true, menu: old ? W.hasLink('menu') : true, launch: true, autoUpdate: auto.autoUpdate !== false } };
}
async function closed(patience) { const t = Date.now(); let told = false; while (await W.running(PIDF)) { if (job && job.aborted) throw new C.SetupError('CANCEL'); if (Date.now() - t > patience) { if (HIDDEN) throw new C.SetupError('BUSY', 'launcher'); if (!told) { told = true; send('setup:busy', true); } } await new Promise((r) => setTimeout(r, 500)); } if (told) send('setup:busy', false); }

async function install({ dir: want, opts }) {
  if (busy) throw new C.SetupError('RUNNING'); busy = 'install'; job = { aborted: false }; let last = 0;
  try {
    if (!W.system().ok) throw new C.SetupError('SYSTEM', W.system().name); const dir = old && path.resolve(want) === path.resolve(old.dir) ? old.dir : await C.target(want); log('start', { wersja: M.version, dir, poprzednia: old, opts });
    await C.checkDir(dir, { avoid: [DATA, W.self(), process.env.SystemRoot] });
    const r = await C.install({ src: W.self(), dir, manifest: M, signal: job, ready: () => closed(MODE === 'update' ? 15000 : 0), on: (p) => { const n = Date.now(); if (n - last > 40 || p.at === 1 || p.at === 0) { last = n; send('setup:progress', p); } } });
    job.locked = true; const exe = path.join(dir, C.EXE), warn = [], soft = async (k, f) => { try { await f(); } catch (e) { log('ostrzeżenie', k, e); warn.push(k); } };
    send('setup:progress', { stage: 'links', at: 0 }); for (const k of ['desktop', 'menu']) await soft('links', async () => { if (opts[k]) await W.link(k, exe); else if (W.hasLink(k)) W.unlink(k); });
    send('setup:progress', { stage: 'config', at: 0 }); await soft('registry', () => W.register({ dir, exe, version: M.version, kb: Math.round(M.total / 1024) })); await soft('registry', () => W.remember(dir));
    await soft('settings', async () => { const f = path.join(DATA, 'settings.json'), s = await C.readJson(f); if (s ? (s.autoUpdate !== false) !== opts.autoUpdate : !opts.autoUpdate && !(await C.exists(f))) await C.writeJson(f, { ...(s || {}), autoUpdate: opts.autoUpdate }); });
    if (old && path.resolve(old.dir) !== path.resolve(dir) && old.whole) await soft('oldcopy', async () => { const x = await C.removal(old.dir); for (const f of [...x.files, x.mark]) await C.fs.promises.rm(f, { force: true }); for (const d of x.dirs) await C.fs.promises.rmdir(d).catch(() => {}); });
    send('setup:progress', { stage: 'finish', at: 1 }); done = { exe }; log('gotowe', r, warn); return { ...r, dir, warn: [...new Set(warn)] };
  } finally { busy = ''; job = null; }
}
async function uninstall({ groups = [] }) {
  if (busy) throw new C.SetupError('RUNNING'); busy = 'uninstall'; job = { aborted: false };
  try {
    const dir = W.self(), R = await C.removal(dir); log('odinstalowanie', { dir, groups }); send('setup:progress', { stage: 'closing', at: 0 }); await closed(0); job.locked = true;
    send('setup:progress', { stage: 'data', at: 0.1 }); const bad = groups.length ? await C.removeData({ root: DATA, userData: USER, groups, trash: (f) => shell.trashItem(f), on: (p, f) => send('setup:progress', { stage: 'data', at: 0.1 + p * 0.5, file: path.basename(f) }) }) : [];
    send('setup:progress', { stage: 'unlink', at: 0.7 }); for (const k of ['desktop', 'menu']) try { W.unlink(k); } catch (e) { log('skrót', e); }
    // skrypt kończący czeka na zamknięcie okna; gdy ktoś w tym czasie zainstaluje launcher od nowa, niczego nie skasuje
    const id = `${process.pid}-${Date.now()}`, list = path.join(os.tmpdir(), `bush-uninstall-${id}.json`), script = path.join(os.tmpdir(), `bush-uninstall-${id}.ps1`); await C.fs.promises.writeFile(list, JSON.stringify(R)); await C.fs.promises.writeFile(script, C.CLEANER);
    await C.fs.promises.rm(R.mark, { force: true }); W.cleaner(script, list); try { await W.unregister(); } catch (e) { log('rejestr', e); } send('setup:progress', { stage: 'finish', at: 1 }); done = {}; log('odinstalowano', { bad }); return { bad };
  } finally { busy = ''; job = null; }
}

ipc('setup:info', info); ipc('setup:install', install); ipc('setup:uninstall', uninstall);
ipc('setup:check', async (d) => { const dir = old && path.resolve(d) === path.resolve(old.dir) ? old.dir : await C.target(d); return C.checkDir(dir, { need: old && old.dir === dir ? 0 : M.total + (50 << 20), avoid: [DATA, W.self(), process.env.SystemRoot] }); });
ipc('setup:browse', async (cur) => { const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'], defaultPath: fs.existsSync(cur) ? cur : path.dirname(cur) }); return { dir: r.canceled ? '' : await C.target(r.filePaths[0]) }; });
ipc('setup:cancel', async () => { if (job && !job.locked) job.aborted = true; }); ipc('setup:log', async () => { log('otwarto dziennik'); const e = await shell.openPath(LOG); if (e) shell.showItemInFolder(LOG); });
ipc('setup:closeLauncher', async () => { const exe = MODE === 'uninstall' ? path.join(W.self(), C.EXE) : old && path.join(old.dir, C.EXE); if (exe && fs.existsSync(exe)) start(exe, ['--quit']); });
ipc('setup:finish', async (run) => { if (run && done && done.exe) start(done.exe); setTimeout(() => app.exit(code), 150); });
ipcMain.on('win:min', () => win && win.minimize()); ipcMain.on('win:close', () => { if (!busy) app.exit(code); else send('setup:ask'); });

function open() {
  win = new BrowserWindow({ width: 984, height: 644, resizable: false, maximizable: false, fullscreenable: false, frame: false, transparent: true, hasShadow: false, center: true, show: false, title: MODE === 'uninstall' ? 'Bush Client – odinstalowanie' : 'Bush Client Setup', icon: path.join(__dirname, '..', 'assets', 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.setMenuBarVisibility(false); win.once('ready-to-show', () => win.show()); win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', (e) => e.preventDefault()); win.on('close', (e) => { if (busy) { e.preventDefault(); send('setup:ask'); } }); win.loadFile(path.join(__dirname, 'ui', 'index.html'));
}
if (!app.requestSingleInstanceLock()) app.exit(0);
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } }); app.on('window-all-closed', () => app.exit(code));
  app.whenReady().then(async () => {
    if (!HIDDEN) return open();
    try { const i = await info(); if (MODE === 'uninstall') await uninstall({}); else await install({ dir: i.dir, opts: i.opts }); } catch (e) { log('BŁĄD', e); code = 1; } app.exit(code);
  });
}
