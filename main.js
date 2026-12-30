const { app, BrowserWindow, ipcMain, shell, dialog, screen, safeStorage, Notification, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const Auth = require('./engine/auth');
const { Accounts } = require('./engine/accounts');
const Report = require('./engine/report');
const { Updater } = require('./engine/updater');
const Srv = require('./engine/servers');
const { Monitor, info: machine } = require('./engine/monitor');
const { Discord } = require('./engine/discord');
const { News } = require('./engine/news');
const Fps = require('./engine/fps');
const Ingame = require('./engine/ingame');
const { Auto, can: canAuto } = require('./engine/auto');
const { Meter, agent } = require('./engine/fpsmeter');
const { net, json, hashFile, Cancelled } = require('./engine/net');
const I = require('./engine/install');
const Loaders = require('./engine/loaders');
const Game = require('./engine/launch');
const Pack = require('./engine/modpack');
const MR = require('./engine/modrinth');
const { Content } = require('./engine/content');
const { Profiles, Backups, pack, importProfile, launchDefaults, KINDS, PARTS, TOTAL } = require('./engine/profiles');
net.agent = `BushClient/${app.getVersion()} (BUSHSTAR.PL)`;

const ROOT = path.join(app.getPath('appData'), '.bushlauncher');
const SETTINGS_FILE = path.join(ROOT, 'settings.json');
const RUNTIME_DIR = path.join(ROOT, 'runtime');

const DEFAULTS = {
  ram: 4,
  version: '1.21.4',
  recent: [],
  autoUpdate: true,
  lang: 'auto',
  workers: 12,
  discord: false,
  discordId: '',
  syncServers: true,
  fpsAll: false,
  packBackup: true,
  defRam: 0,
  closeOnLaunch: false,
  autoBoost: true, // nowe profile dostają mody i ustawienia FPS Boost
  autoMods: true,
  background: true, // zamknięcie okna zostawia launcher w zasobniku
  javaPath: '',
  gameDir: path.join(ROOT, 'minecraft'),
  lastPlayed: 0,
  activeProfile: '',
  defaultProfile: ''
};

let config = { serverName: 'BUSHSTAR.PL', friends: [], newsUrl: '', msClientId: '', updateRepo: 'krukkamil34-sketch/bushlaunch' };
try { config = { ...config, ...JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8')) }; } catch {}

let settings = { ...DEFAULTS };
try { settings = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) }; } catch {}
function save() {
  fs.mkdirSync(ROOT, { recursive: true });
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));
}
const log = new Report.Log(path.join(ROOT, 'logs'));
process.on('uncaughtException', (e) => { log.error('nieobsłużony błąd', e); send('app:error', { error: 'Launcher napotkał nieoczekiwany błąd. Szczegóły są w dzienniku.' }); });
process.on('unhandledRejection', (e) => log.error('nieobsłużona obietnica', e));

// Tokeny szyfruje system (Windows DPAPI). Gdy to niemożliwe, nie zapisujemy ich na dysku.
const vault = { ok: () => safeStorage.isEncryptionAvailable() && !(process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text'), seal: (t) => safeStorage.encryptString(t).toString('base64'), open: (t) => safeStorage.decryptString(Buffer.from(t, 'base64')) };
let accounts = null;
function openAccounts() {
  accounts = new Accounts(path.join(DATA_DIR, 'accounts.json'), vault, () => send('auth:state', publicSettings()));
  // przejście z wersji, które trzymały konta w ustawieniach
  const old = [...(settings.accounts || []), ...(settings.account && settings.account.type === 'microsoft' ? [settings.account] : [])], act = settings.activeAccount || (settings.account || {}).uuid;
  if (old.length) accounts.migrate(old, act, (t) => (t && t.enc ? safeStorage.decryptString(Buffer.from(t.enc, 'base64')) : t));
  if ('accounts' in settings || 'account' in settings) { delete settings.accounts; delete settings.account; delete settings.activeAccount; save(); }
}
// interfejs nigdy nie dostaje tokenów logowania
const publicSettings = () => ({ ...settings, ...(accounts ? accounts.view() : { accounts: [], account: null }) });

// ---------- pliki danych interfejsu ----------
const DATA_DIR = path.join(ROOT, 'client');
const KEYS = ['ui', 'skins', 'backgrounds', 'history', 'notes'];
let wiped = false; // po wyczyszczeniu danych nic już nie zapisujemy
function readData(key) {
  try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${key}.json`), 'utf8')); } catch { return null; }
}
function writeData(key, value) {
  if (wiped) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const f = path.join(DATA_DIR, `${key}.json`);
  fs.writeFileSync(`${f}.tmp`, JSON.stringify(value));
  fs.renameSync(`${f}.tmp`, f); // zapis w całości albo wcale
}

let win;
let running = false;
const send = (ch, p) => { if (win && !win.isDestroyed()) win.webContents.send(ch, p); };

function createWindow() {
  const wa = screen.getPrimaryDisplay().workAreaSize;
  const b = settings.bounds || {};
  const width = Math.max(940, Math.min(b.width || 1360, wa.width - 40));
  const height = Math.max(620, Math.min(b.height || 820, wa.height - 40));
  win = new BrowserWindow({
    width, height, useContentSize: true,
    minWidth: 940, minHeight: 620,
    center: true,
    frame: false, backgroundColor: '#090c0b', title: 'Bush Client',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false
    }
  });
  win.on('close', (e) => {
    if (!quitting && settings.background && tray) { e.preventDefault(); win.hide(); if (!settings.trayTold) { settings.trayTold = true; save(); note(tr('Bush Client działa w tle'), tr('Otworzysz go ikoną obok zegara. Tam też go całkiem zamkniesz.')); } }
    if (!win.isMaximized() && !win.isMinimized()) { const [w, h] = win.getContentSize(); settings.bounds = { width: w, height: h }; save(); }
  });
  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url) || (config.supportEmail && url === `mailto:${config.supportEmail}`)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, u) => { if (u !== win.webContents.getURL()) e.preventDefault(); });
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

// ---------- praca w tle ----------
let tray = null, quitting = false;
app.on('before-quit', () => { quitting = true; });
const show = () => { if (!win || win.isDestroyed()) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); };
const quit = () => { quitting = true; app.quit(); };
function note(title, body) { try { if (process.platform === 'win32' && tray) tray.displayBalloon({ title, content: body, icon: path.join(__dirname, 'assets', 'icon.png') }); else if (Notification.isSupported()) new Notification({ title, body }).show(); } catch (e) { log.error('powiadomienie', e); } }
function trayMenu() {
  if (!tray) return; const list = profiles.list || [], p = list.find((x) => x.id === settings.activeProfile) || list[0]; tray.setToolTip(running && now ? `Bush Client – ${now.name}` : 'Bush Client');
  tray.setContextMenu(Menu.buildFromTemplate([{ label: tr('Otwórz Bush Client'), click: show }, running ? { label: tr('Zatrzymaj grę'), enabled: !!child, click: () => child && child.stopGame() } : { label: `${tr('Graj')}: ${p ? p.name : ''}`, enabled: !!p && !job, click: () => { show(); send('tray:play', p.id); } }, { type: 'separator' }, { label: tr('Zamknij całkiem'), click: quit }]));
}
function openTray() {
  try { const img = nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon.png')).resize({ width: 16, height: 16, quality: 'best' }); img.addRepresentation({ scaleFactor: 2, dataURL: nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon.png')).resize({ width: 32, height: 32, quality: 'best' }).toDataURL() }); tray = new Tray(img); tray.on('click', show); for (const ev of ['mouse-enter', 'right-click']) tray.on(ev, trayMenu); trayMenu(); } catch (e) { tray = null; log.error('ikona w zasobniku', e); }
}

const first = app.requestSingleInstanceLock(); if (!first || process.argv.includes('--quit')) app.exit(0);
// Instalator prosi działający launcher o zamknięcie przez --quit; w trakcie gry nic nie robimy
const PID = path.join(ROOT, 'launcher.pid');
app.on('will-quit', () => { try { if (fs.readFileSync(PID, 'utf8') === String(process.pid)) fs.rmSync(PID); } catch { /* już go nie ma */ } });
app.on('second-instance', (_e, argv) => { if (argv.includes('--quit')) { if (!running && !job) quit(); return; } show(); });
app.whenReady().then(() => { try { fs.mkdirSync(ROOT, { recursive: true }); fs.writeFileSync(PID, String(process.pid)); } catch (e) { log.error('numer procesu', e); } openAccounts(); createWindow(); openTray(); startServices(); });
app.on('window-all-closed', () => app.quit());

// ---------- okno ----------
ipcMain.on('win:min', () => win.minimize());
ipcMain.on('win:max', () => (win.isMaximized() ? win.unmaximize() : win.maximize()));
ipcMain.on('win:close', () => win.close());

// ---------- stan / ustawienia ----------
/* Tłumaczenia: pliki z folderu lang oraz własne z .bushlauncher/lang. Klucz to polski tekst. */
function languages() { const out = {}; for (const d of [path.join(__dirname, 'lang'), path.join(ROOT, 'lang')]) { let l = []; try { l = fs.readdirSync(d); } catch { continue; } for (const f of l) if (/^[a-z]{2}(-[A-Z]{2})?\.json$/.test(f)) try { const j = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); if (j && j._name) out[f.slice(0, -5)] = { ...(out[f.slice(0, -5)] || {}), ...j }; } catch (e) { log.error('tłumaczenie', f, e); } } return out; }
const lang = () => (settings.lang === 'auto' ? (app.getLocale().startsWith('pl') ? 'pl' : languages()[app.getLocale().slice(0, 2)] ? app.getLocale().slice(0, 2) : 'en') : settings.lang);
let words = null; const tr = (t) => { if (lang() === 'pl') return t; words ||= languages()[lang()] || {}; return words[t] || t; };
const doc = (name) => { const f = path.join(__dirname, name.replace('.md', lang() === 'pl' ? '.md' : '.en.md')); return fs.readFileSync(fs.existsSync(f) ? f : path.join(__dirname, name), 'utf8'); };
const hero = () => `data:image/jpeg;base64,${fs.readFileSync(path.join(__dirname, 'assets', 'hero.jpg')).toString('base64')}`;
ipcMain.handle('state:get', () => ({ settings: publicSettings(), config, appVersion: app.getVersion(), locale: app.getLocale(), langs: languages(), hero: hero() }));
ipcMain.handle('data:get', (_e, key) => (KEYS.includes(key) ? readData(key) : null));
ipcMain.handle('data:set', (_e, key, value) => { if (KEYS.includes(key) && key !== 'history') writeData(key, value); });
ipcMain.handle('file:save', async (_e, name, text) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: name, filters: [{ name: tr('Motyw Bush Client'), extensions: ['json'] }] });
  if (r.canceled) return false;
  fs.writeFileSync(r.filePath, text);
  return true;
});
ipcMain.handle('settings:set', (_e, patch) => {
  for (const k of ['closeOnLaunch', 'background', 'gameDir', 'activeProfile', 'defaultProfile', 'autoUpdate', 'lang', 'workers', 'discord', 'discordId', 'syncServers', 'packBackup', 'defRam', 'fpsAll', 'autoBoost', 'autoMods']) if (k in patch) settings[k] = patch[k];
  applySettings(patch); save();
  return publicSettings();
});

// ---------- profile ----------
const profiles = new Profiles(path.join(DATA_DIR, 'profiles.json'), path.join(ROOT, 'instances'));
const content = new Content(path.join(DATA_DIR, 'addons.json'), profiles, (v) => I.paths(settings.gameDir, v).jar);
const backups = new Backups(path.join(ROOT, 'backups'), profiles);
/* Pierwszy start tej wersji: przenosi profile z 2.0, a dotychczasowy folder gry zostaje osobnym profilem ze światami */
async function firstRun() {
  if (!profiles.fresh) return;
  profiles.list = [];
  const old = (readData('ui') || {}).profiles || [], base = settings.version || '1.21.4';
  if (fs.existsSync(path.join(settings.gameDir, 'saves'))) profiles.create({ name: 'Moja dotychczasowa gra', desc: 'Światy i ustawienia sprzed wprowadzenia profili', version: base, dir: settings.gameDir, icon: 'chest', scene: 'photo' });
  for (const p of old) profiles.create({ name: p.name, version: p.version, ramMax: (p.ram || 4) * 1024, skin: p.skin, java: settings.javaPath });
  if (!profiles.list.length) { let v = base; try { v = (await I.getManifest(settings.gameDir)).latest.release; } catch {} profiles.create({ name: 'Minecraft', desc: 'Czysta gra bez modów', version: v, icon: 'grass', scene: 'dawn' }); }
  settings.activeProfile = settings.defaultProfile = profiles.list[0].id; save();
}
let ready = null; const boot = () => (ready ||= firstRun());
const state = async () => { await boot(); if (!profiles.list.some((p) => p.id === settings.defaultProfile)) settings.defaultProfile = profiles.list[0].id; if (!profiles.list.some((p) => p.id === settings.activeProfile)) settings.activeProfile = settings.defaultProfile; return { profiles: await profiles.view(), active: settings.activeProfile, default: settings.defaultProfile }; };
/* Każde polecenie zwraca { ok } albo czytelny błąd */
const NODE = { ENOSPC: 'Na dysku brakuje miejsca.', EACCES: 'System nie pozwala zapisać plików w tym folderze.', EPERM: 'Plik jest używany przez inny program. Zamknij grę i spróbuj ponownie.', EBUSY: 'Plik jest używany przez inny program. Zamknij grę i spróbuj ponownie.', ENOENT: 'Brakuje pliku lub folderu.' };
const safe = (fn) => async (_e, ...a) => { try { await boot(); return { ok: true, ...(await fn(...a)) }; } catch (e) { if (e.cancelled) return { ok: false, cancelled: true }; log.error('polecenie', e); const error = NODE[e.code] || errText(e); return { ok: false, error, code: e.relogin ? 'login' : '', diag: e.log ? Report.diagnose(e.log) : [], log: e.log ? Report.redact(e.log) : '' }; } };
const free = (id) => { if (running === id) throw new Error('Ten profil jest teraz uruchomiony. Zamknij grę i spróbuj ponownie.'); };

/* Jedno zadanie naraz: instalacja, kopia, import. Da się je anulować. */
let job = null;
async function work(title, fn, quiet) {
  if (job) throw new Error('Poczekaj, aż skończy się bieżące zadanie.');
  const ac = new AbortController(); job = ac;
  const ctx = { signal: ac.signal, at: (step) => { const f = (d) => send('job:progress', { title, step, quiet: !!quiet, percent: 0, ...d }); f({}); return f; } };
  try { return await fn(ctx); } finally { job = null; }
}
ipcMain.handle('job:cancel', () => { if (job) job.abort(); });

ipcMain.handle('profiles:list', state);
ipcMain.handle('profiles:defaults', (_e, loader) => launchDefaults(loader));
ipcMain.handle('profiles:create', safe(async (d) => { const p = profiles.create({ ...d, auto: d.auto === undefined ? settings.autoBoost && !d.own && canAuto({ loader: d.loader || 'vanilla' }) : !!d.auto, tuned: false, dir: '', java: '', pack: null, ...(settings.defRam && !d.ramMax ? { ramMax: settings.defRam } : {}) }); settings.activeProfile = p.id; save(); return { id: p.id, ...(await state()) }; }));
const EDIT = ['name', 'desc', 'icon', 'iconImg', 'scene', 'bgImg', 'version', 'loader', 'loaderVersion', 'skin', 'fav', 'ramMin', 'ramMax', 'java', 'width', 'height', 'fullscreen', 'jvm', 'args', 'dir', 'own', 'client', 'auto'];
ipcMain.handle('profiles:update', safe(async (id, patch) => { const d = {}; for (const k of EDIT) if (k in patch) d[k] = patch[k]; if ('dir' in d || 'version' in d || 'loader' in d) free(id); if ('client' in d || 'auto' in d) free(id); if (d.auto || 'version' in d || 'loader' in d) d.tried = 0;
  const p = profiles.update(id, d); if ('dir' in d) profiles.prepare(p); return state(); }));
ipcMain.handle('profiles:reset', safe(async (id) => { profiles.reset(id); return state(); }));
ipcMain.handle('profiles:remove', safe(async (id) => { free(id); const dir = profiles.remove(id); if (fs.existsSync(dir)) await shell.trashItem(dir); return state(); }));
ipcMain.handle('profiles:duplicate', safe(async (id, o) => { const p = await profiles.duplicate(id, o); return { id: p.id, ...(await state()) }; }));
ipcMain.handle('profiles:copySettings', safe(async (from, to) => { profiles.copySettings(from, to); return state(); }));
const openFile = async (name, extensions, many) => { const r = await dialog.showOpenDialog(win, { properties: ['openFile', ...(many ? ['multiSelections'] : [])], filters: [{ name: tr(name), extensions }] }); if (r.canceled) throw new Cancelled(); return many ? r.filePaths : r.filePaths[0]; };
const saveTo = async (name) => { const r = await dialog.showSaveDialog(win, { defaultPath: name.replace(/[<>:"/\\|?*]/g, '_'), filters: [{ name: tr('Profil Bush Client'), extensions: ['zip'] }] }); if (r.canceled) throw new Cancelled(); return r.filePath; };
ipcMain.handle('profiles:export', safe(async (id, parts) => { const p = profiles.get(id), to = await saveTo(`${p.name}.zip`); await work(`Eksport: ${p.name}`, (c) => pack(profiles, p, parts, to, {}, { signal: c.signal, report: c.at('pack') }), true); return {}; }));
ipcMain.handle('profiles:import', safe(async () => {
  const f = await openFile('Profil lub modpack', ['zip', 'mrpack']);
  if (/\.mrpack$/i.test(f)) return { id: await fromPack(f, null, {}), ...(await state()) };
  const r = await work('Import profilu', (c) => importProfile(profiles, f, { signal: c.signal, report: c.at('pack') })); settings.activeProfile = r.profile.id; save(); return { id: r.profile.id, dropped: r.dropped, ...(await state()) };
}));

// ---------- mody, resource packi, shadery ----------
const kindOk = (k) => { if (!KINDS[k]) throw new Error('Nieznany rodzaj pliku.'); return k; };
const view = async (id, kind) => ({ items: content.sum(await content.scan(profiles.get(id), kindOk(kind))) });
ipcMain.handle('content:list', safe(view));
ipcMain.handle('content:identify', safe(async (id, kind) => ({ items: content.sum(await content.identify(profiles.get(id), kindOk(kind))) })));
ipcMain.handle('content:add', safe(async (id, kind) => { const f = await openFile({ mods: 'Mody', resourcepacks: 'Resource packi', shaderpacks: 'Shadery' }[kindOk(kind)], [kind === 'mods' ? 'jar' : 'zip'], true); return { ...(await content.add(profiles.get(id), kind, f)), ...(await view(id, kind)) }; }));
ipcMain.handle('content:drop', safe(async (id, kind, files) => ({ ...(await content.add(profiles.get(id), kindOk(kind), files.filter((f) => typeof f === 'string' && path.isAbsolute(f)))), ...(await view(id, kind)) })));
ipcMain.handle('content:toggle', safe(async (id, kind, file) => { free(id); await content.toggle(profiles.get(id), kindOk(kind), file); return view(id, kind); }));
ipcMain.handle('content:order', safe(async (id, files) => { free(id); await content.order(profiles.get(id), files.map(String)); return view(id, 'resourcepacks'); }));
ipcMain.handle('content:remove', safe(async (id, kind, file) => { free(id); const p = profiles.get(id), f = profiles.at(p, kindOk(kind), file); if (!fs.existsSync(f)) throw new Error('Tego pliku już nie ma.'); await content.forget(p, kind, path.basename(file)); await shell.trashItem(f); return view(id, kind); }));
ipcMain.handle('content:copy', safe(async (id, kind, file, to) => { await content.copy(profiles.get(id), kindOk(kind), file, to); return {}; }));
ipcMain.handle('content:plan', safe(async (id, kind, project, opt) => { const { raw, projects, ...plan } = await content.plan(profiles.get(id), kindOk(kind), String(project), opt || {}); return { plan }; }));
ipcMain.handle('content:install', safe(async (id, kind, project, opt) => { free(id); const count = await work('Pobieranie dodatku', (c) => content.install(profiles.get(id), kindOk(kind), String(project), opt || {}, c), true); return { count, ...(await state()) }; }));
ipcMain.handle('content:updates', safe(async (id, kind) => ({ updates: (await content.updates(profiles.get(id), kindOk(kind))).map(({ raw, ...u }) => u) })));
ipcMain.handle('content:update', safe(async (id, kind, files) => { free(id); const count = await work('Aktualizacja dodatków', (c) => content.update(profiles.get(id), kindOk(kind), files, c), true); return { count, ...(await view(id, kind)) }; }));
ipcMain.handle('content:fix', safe(async (id) => { free(id); const count = await work('Pobieranie brakujących modów', (c) => content.fixMissing(profiles.get(id), c), true); return { count, ...(await view(id, 'mods')) }; }));
ipcMain.handle('library:all', safe(async () => ({ items: await content.library(), recent: content.recent })));
ipcMain.handle('library:recent', () => content.recent.slice(0, 8));
ipcMain.handle('mr:search', safe((o) => MR.search(o || {})));
ipcMain.handle('mr:project', safe(async (id) => ({ project: await MR.project(String(id)) })));
ipcMain.handle('mr:versions', safe(async (id) => { const v = await MR.versions(String(id)), top = v.slice(0, 200), ps = await MR.projects([...new Set(top.flatMap((x) => x.deps.map((d) => d.project)).filter(Boolean))]).catch(() => new Map()); return { versions: top.map(({ files, changelog, ...x }) => ({ ...x, changelog: changelog.slice(0, 6000), size: files[0] ? files[0].size : 0, deps: x.deps.filter((d) => d.project).map((d) => ({ ...d, name: ps.get(d.project) ? ps.get(d.project).title : d.project })) })) }; }));
ipcMain.handle('packs:export', safe(async (id, { number, parts }) => {
  const p = profiles.get(id), r = await dialog.showSaveDialog(win, { defaultPath: `${p.name} ${number}.mrpack`.replace(/[<>:"/\\|?*]/g, '_'), filters: [{ name: tr('Modpack Modrinth'), extensions: ['mrpack'] }] }); if (r.canceled) throw new Cancelled();
  const res = await work(`Eksport: ${p.name}`, (c) => Pack.exportPack(p, profiles.dir(p), r.filePath, { number: String(number || '1.0.0'), parts }, (f) => hashFile(f, 'sha1'), c), true); profiles.update(id, { own: { number } }); return { ...res, ...(await state()) };
}));
ipcMain.handle('folder:open', safe(async (id, which) => { const p = profiles.get(id), dir = KINDS[which] ? path.join(profiles.dir(p), KINDS[which][0]) : profiles.dir(p); fs.mkdirSync(dir, { recursive: true }); await shell.openPath(dir); return {}; }));

// ---------- kopie zapasowe ----------
ipcMain.handle('backups:list', safe(async (id) => ({ backups: await backups.list(id) })));
ipcMain.handle('backups:create', safe(async (id, parts, note) => { await work('Kopia zapasowa', (c) => backups.create(id, parts, note, { signal: c.signal, report: c.at('pack') }), true); return { backups: await backups.list(id) }; }));
ipcMain.handle('backups:restore', safe(async (id, file, parts) => { free(id); await work('Przywracanie kopii', (c) => backups.restore(id, file, parts, { signal: c.signal, report: c.at('pack') }), true); return state(); }));
ipcMain.handle('backups:remove', safe(async (id, file) => { await shell.trashItem(backups.at(id, file)); return { backups: await backups.list(id) }; }));
ipcMain.handle('backups:export', safe(async (id, file) => { const to = await saveTo(`${profiles.get(id).name} kopia.zip`); await fs.promises.copyFile(backups.at(id, file), to); return {}; }));
ipcMain.handle('backups:import', safe(async (id) => { await backups.bring(id, await openFile('Kopia Bush Client', ['zip'])); return { backups: await backups.list(id) }; }));

// ---------- wersje, loadery, Java ----------
const HOME = () => settings.gameDir, RUNTIME = () => RUNTIME_DIR;
ipcMain.handle('versions:list', async () => {
  const installed = await I.installed(HOME());
  try { const m = await I.getManifest(HOME()); return { ok: !m.stale, latest: m.latest, installed, versions: m.versions.map((v) => ({ id: v.id, type: v.type, releaseTime: v.releaseTime })) }; } catch { return { ok: false, latest: null, installed, versions: installed.filter((v) => v.id === v.base).map(({ id, type, releaseTime }) => ({ id, type, releaseTime })) }; }
});
ipcMain.handle('loaders:list', safe(async (loader, mc) => ({ versions: await Loaders.list(loader, mc) })));
/* Doprowadza wersję do stanu gotowego do gry: pliki, Java, biblioteki, zasoby, loader */
async function ensure(spec, ctx, deep, javaExe) {
  const v = await I.vanilla(HOME(), spec.version, ctx, deep), need = I.needJava(v), exe = javaExe || (await I.java(RUNTIME(), need, ctx));
  if (!spec.loader || spec.loader === 'vanilla') return { id: spec.version, exe, need };
  if (!spec.loaderVersion) spec.loaderVersion = await Loaders.pick(spec.loader, spec.version, ctx.signal);
  return { id: await Loaders.install(HOME(), spec, exe, ctx, deep), exe, need };
}
const label = (s) => `Minecraft ${s.version}${s.loader && s.loader !== 'vanilla' ? `, ${Loaders.NAMES[s.loader]}` : ''}`;
ipcMain.handle('profiles:install', safe(async (id) => { free(id); const done = await work(profiles.get(id).name, async (c) => { const r = await auto.run(id, c, { force: true }), p = profiles.get(id), s = { version: p.version, loader: p.loader, loaderVersion: p.loaderVersion }; await ensure(s, c); if (s.loaderVersion !== p.loaderVersion) profiles.update(id, { loaderVersion: s.loaderVersion }); return r; }); return { done, installed: await I.installed(HOME()), ...(await state()) }; }));
ipcMain.handle('versions:install', safe(async (spec, deep) => { const s = { version: String(spec.version), loader: spec.loader || 'vanilla', loaderVersion: spec.loaderVersion || '' }; await work(label(s), (c) => ensure(s, c, !!deep)); return { installed: await I.installed(HOME()) }; }));
ipcMain.handle('versions:verify', safe(async (id) => work(`Sprawdzanie ${id}`, (c) => I.verify(HOME(), id, c), true)));
ipcMain.handle('versions:remove', safe(async (id) => {
  if (running) throw new Error('Zamknij grę i spróbuj ponownie.'); if (job) throw new Error('Poczekaj, aż skończy się bieżące zadanie.');
  const list = await I.installed(HOME()), kids = list.filter((v) => v.id !== id && v.base === id); if (kids.length) throw new Error('Na tej wersji działa zainstalowany loader. Najpierw usuń loader.');
  await fs.promises.rm(I.paths(HOME(), id).dir, { recursive: true, force: true }); return { installed: await I.installed(HOME()) };
}));
ipcMain.handle('java:check', safe(async (id) => {
  const p = profiles.get(id); let need = 0; const base = await I.readJson(I.paths(HOME(), p.version).json); if (base) need = I.needJava(base); else { const m = (await I.getManifest(HOME())).versions.find((v) => v.id === p.version); if (m) need = I.needJava(await json(m.url)); }
  if (!p.java) return { auto: true, need: need && I.mapJava(need) }; const j = await I.inspectJava(p.java); return { need, version: j && j.version, major: j && j.major, fits: !!j && I.javaFits(j.major, need, p.loader) };
}));
ipcMain.handle('sys:info', () => ({ total: TOTAL, free: Math.round(os.freemem() / 1048576) }));

// ---------- logowanie ----------
const errText = (e) => { const s = (typeof e === 'string' ? e : (e && (e.message || e.name)) || ''); return /fetch failed|ENOTFOUND|ECONNRE/.test(s) ? 'Brak połączenia z internetem. Sprawdź sieć i spróbuj ponownie.' : s || 'Coś poszło nie tak. Spróbuj ponownie.'; };
let login = null; // trwające logowanie: { cancel() }
/* Własny identyfikator aplikacji: logowanie w przeglądarce gracza, odpowiedź wraca na localhost */
function viaBrowser(signal) {
  return new Promise((ok, no) => {
    const srv = http.createServer((q, r) => {
      const u = new URL(q.url, 'http://localhost'); if (u.pathname !== '/' || !u.search) { r.writeHead(404); return r.end(); }
      let code, err; try { code = Auth.codeFrom(u.href, flow); } catch (e) { err = e; }
      r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' }); r.end(`<!doctype html><title>Bush Client</title><body style="font:20px system-ui;background:#0a0f0e;color:#eef5f2;display:grid;place-items:center;height:90vh">${err ? 'Logowanie nie powiodło się. Wróć do Bush Client.' : 'Gotowe. Możesz zamknąć tę kartę i wrócić do Bush Client.'}</body>`); end(); if (err) no(err); else ok({ flow, code });
    }); let flow; const end = () => { clearTimeout(t); srv.close(); srv.closeAllConnections(); };
    const t = setTimeout(() => { end(); no(new Auth.AuthError('time', 'Minął czas na logowanie. Spróbuj ponownie.')); }, 5 * 60000);
    signal.addEventListener('abort', () => { end(); no(new Cancelled()); }, { once: true }); srv.on('error', () => no(new Auth.AuthError('port', 'Nie udało się przygotować logowania. Uruchom launcher ponownie.')));
    srv.listen(0, 'localhost', () => { flow = Auth.begin(config.msClientId, `http://localhost:${srv.address().port}`); shell.openExternal(flow.url); });
  });
}
/* Okno z oficjalną stroną Microsoftu. Ciasteczka żyją tylko do zamknięcia okna. */
function viaWindow(signal) {
  return new Promise((ok, no) => {
    const flow = Auth.begin(''); let done = false; const w = new BrowserWindow({ width: 520, height: 700, parent: win, autoHideMenuBar: true, backgroundColor: '#ffffff', title: 'Logowanie Microsoft', webPreferences: { partition: `login-${Date.now()}`, contextIsolation: true, nodeIntegration: false, sandbox: true } });
    const end = (fn, v) => { if (done) return; done = true; fn(v); if (!w.isDestroyed()) w.destroy(); };
    const look = (e, u) => { if (u.startsWith(`${flow.redirect}?`)) { if (e) e.preventDefault(); let c; try { c = Auth.codeFrom(u, flow); } catch (x) { end(no, x); return; } end(ok, { flow, code: c }); } else if (!/^https:/.test(u) && e) e.preventDefault(); };
    w.webContents.on('will-redirect', look); w.webContents.on('will-navigate', look); w.webContents.on('did-navigate', (_e, u) => { look(null, u); if (!w.isDestroyed()) w.setTitle(`${new URL(u).hostname} | Logowanie Microsoft`); }); w.on('page-title-updated', (e) => e.preventDefault());
    w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
    w.webContents.on('did-fail-load', (_e, code, _d, _u, main) => { if (main && code !== -3) end(no, Auth.T.offline()); }); w.on('closed', () => end(no, new Cancelled())); signal.addEventListener('abort', () => end(no, new Cancelled()), { once: true }); w.loadURL(flow.url).catch(() => {});
  });
}
ipcMain.handle('auth:microsoft', safe(async () => {
  if (login) login.abort(); const ac = (login = new AbortController());
  try { const { flow, code } = await (Auth.own(config.msClientId) ? viaBrowser : viaWindow)(ac.signal); send('auth:step', 'verify'); const r = await Auth.exchange(flow, code, ac.signal); await accounts.add(r); log.info('dodano konto', r.name); if (win) win.focus(); return { settings: publicSettings(), uuid: r.uuid }; } finally { if (login === ac) login = null; }
}));
ipcMain.handle('auth:cancel', () => { if (login) login.abort(); });
ipcMain.handle('auth:select', (_e, id) => { accounts.select(id); return publicSettings(); });
ipcMain.handle('auth:default', (_e, id) => { accounts.setDefault(id); return publicSettings(); });
ipcMain.handle('auth:logout', (_e, id) => { if (id === '*') accounts.removeAll(); else accounts.remove(id); log.info('usunięto konto'); return publicSettings(); });
ipcMain.handle('auth:check', async (_e, id, force) => ({ ...(await accounts.check(id, force)), settings: publicSettings() }));
const session = (force) => { const a = accounts.active(); if (!a) throw Object.assign(new Auth.AuthError('none', 'Najpierw zaloguj się.'), { relogin: true }); return accounts.session(a.uuid, force); };

// ---------- skiny ----------
// Ustawia skin na koncie Minecraft (oficjalne API), więc widać go w grze i na serwerach.
ipcMain.handle('skin:apply', safe(async ({ png, model }) => {
  const post = (s) => { const form = new FormData(); form.set('variant', model === 'slim' ? 'slim' : 'classic'); form.set('file', new Blob([Buffer.from(String(png).split(',')[1], 'base64')], { type: 'image/png' }), 'skin.png'); return fetch(net.rewrite('https://api.minecraftservices.com/minecraft/profile/skins'), { method: 'POST', headers: { Authorization: `Bearer ${s.token}` }, body: form, signal: AbortSignal.timeout(30000) }); };
  let s = await session(), r = await post(s); if (r.status === 401) { s = await session(true); r = await post(s); }
  if (r.status === 429) throw new Error('Za dużo zmian skina naraz. Spróbuj za chwilę.'); if (!r.ok) throw new Error(`Serwer skinów odrzucił zmianę (HTTP ${r.status}).`);
  const a = accounts.get(s.uuid); if (a) { a.skin = png; a.model = model === 'slim' ? 'slim' : 'default'; a.skinUrl = ''; accounts.save(); } return {};
}));
ipcMain.handle('skin:current', safe(async (id) => { const a = id ? accounts.get(id) : accounts.active(); if (!a) throw new Error('Najpierw zaloguj się.'); await accounts.session(a.uuid, true); if (!a.skin) throw new Error('To konto nie ma własnego skina.'); return { png: a.skin, model: a.model, name: a.name }; }));

// ---------- modpacki (Modrinth) ----------
ipcMain.handle('packs:versions', safe(async (project) => ({ versions: (await Pack.versions(project)).slice(0, 60).map(({ file, ...v }) => v) })));
async function fromPack(file, profileId, meta) {
  const { z, ix, spec, icon } = await Pack.readIndex(file); z.close(); const old = profileId ? profiles.get(profileId) : null; if (old) free(old.id);
  return work(`${old ? 'Aktualizacja' : 'Instalacja'}: ${meta.name || ix.name}`, async (c) => {
    if (old && settings.packBackup) await backups.create(old.id, ['settings', 'mods', 'config', 'options'], `Przed aktualizacją do ${meta.number || ix.versionId}`, { signal: c.signal, report: c.at('files') });
    const p = old || profiles.create({ name: meta.name || ix.name, desc: ix.summary || '', icon: 'chest', iconImg: meta.icon || icon, scene: 'cherry', ...spec });
    try { await ensure({ ...spec }, c); const files = await Pack.apply(file, profiles.dir(p), old && old.pack && old.pack.files, c); profiles.update(p.id, { ...spec, pack: { project: meta.project || '', version: meta.version || '', number: meta.number || ix.versionId || '', name: meta.name || ix.name, files } }); } catch (e) { if (!old) { profiles.list = profiles.list.filter((x) => x.id !== p.id); profiles.save(); await fs.promises.rm(path.join(profiles.home, p.id), { recursive: true, force: true }); } throw e; }
    settings.activeProfile = p.id; save(); if (meta.project) content.remember({ id: meta.project, kind: 'packs', name: meta.name, desc: ix.summary || '', icon: meta.url || '', profile: p.name }); return p.id;
  });
}
ipcMain.handle('packs:install', safe(async ({ project, version, profile, name, icon }) => {
  const v = (await Pack.versions(project)).find((x) => x.id === version); if (!v) throw new Error('Ta wersja modpacka nie jest już dostępna.');
  let img = ''; try { if (/^https:\/\/cdn\.modrinth\.com\//.test(icon)) { const r = await fetch(icon), t = r.headers.get('content-type'); if (r.ok && /^image\/(png|jpeg|webp)$/.test(t)) img = `data:${t};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}`; } } catch {}
  const f = await work(`Pobieranie: ${name}`, (c) => Pack.fetchPack(v, c));
  try { return { id: await fromPack(f, profile, { project, version, number: v.name, name, icon: img, url: icon }), ...(await state()) }; } finally { fs.promises.rm(f, { force: true }).catch(() => {}); }
}));

/* Twarz skina jako 64 kolory: klient rysuje ją w menu głównym na każdej wersji gry */
function face() { try { const a = accounts.active(), img = a && a.skin && nativeImage.createFromDataURL(a.skin); if (!img || img.isEmpty()) return ''; const { width: w } = img.getSize(), b = img.toBitmap(), at = (x, y) => (y * w + x) * 4; if (w !== 64) return ''; let s = ''; for (let y = 8; y < 16; y++) for (let x = 8; x < 16; x++) { const h = at(x + 32, y), i = b[h + 3] > 128 ? h : at(x, y); s += [b[i + 2], b[i + 1], b[i]].map((v) => v.toString(16).padStart(2, '0')).join(''); } return s; } catch (e) { log.error('twarz skina', e); return ''; } }

// ---------- start gry ----------
let child = null, last = null, meter = null; // last: dane do raportu o ostatniej awarii
ipcMain.handle('game:launch', safe(async (id, server) => {
  if (server) Srv.parse(server);
  if (running) throw new Error('Gra jest już uruchomiona.');
  let p = profiles.get(id); if (!p.version) throw new Error('Wybierz wersję gry w ustawieniach profilu.');
  running = id;
  try {
    await work(p.name, async (c) => {
      c.at('login')({ percent: 50 });
      const auth = await session();
      if (c.signal.aborted) throw new Cancelled();
      if (p.java) { const j = await I.inspectJava(p.java); if (!j) throw new Error('Wskazany plik nie jest działającą Javą. Zmień go w ustawieniach profilu.'); }
      const done = await auto.run(id, c, { update: settings.autoMods }); p = profiles.get(id); if (done) send('boost:done', { id, name: p.name, ...done });
      const spec = { version: p.version, loader: p.loader, loaderVersion: p.loaderVersion }, e = await ensure(spec, c, false, p.java);
      if (spec.loaderVersion !== p.loaderVersion) profiles.update(id, { loaderVersion: spec.loaderVersion });
      if (p.java) { const j = await I.inspectJava(p.java); if (!I.javaFits(j.major, e.need, p.loader)) throw new Error(`Ta wersja gry potrzebuje Javy ${I.mapJava(e.need)}, a wybrana to Java ${j.major}. Ustaw Javę na automatyczną.`); }
      c.at('start')({ percent: 60 }); profiles.prepare(p); await Ingame.tidy(profiles.dir(p)).catch((x) => log.error('stary plik klienta', x)); if (settings.syncServers) await servers.toGame(profiles.dir(p)).catch(() => 0);
      const base = server && (await I.readJson(I.paths(HOME(), p.version).json)), extra = server ? Srv.joinArgs(server, base && base.releaseTime) : []; if (c.signal.aborted) throw new Cancelled();
      const played = { version: p.version, loader: p.loader, type: 'release', profile: p.name, profileId: id, start: Date.now(), end: 0, code: null }; let killed = false;
      meter = p.fps || settings.fpsAll ? new Meter((d) => send('fps', { ...d, id })) : null; let jvmExtra = []; if (meter) try { jvmExtra = [agent(ROOT)]; } catch (x) { log.error('licznik FPS', x); }
      const fresh = ['available', 'ready'].includes(updater.s.state) ? updater.s.latest : ''; if (p.client) try { if (Ingame.supports(p)) jvmExtra.push(...(await Ingame.full(ROOT, fresh))); else { const at = I.paths(HOME(), p.version); jvmExtra.push(await Ingame.agent(ROOT, p, profiles.dir(p), base || (await I.readJson(at.json)), path.join(at.dir, 'client_mappings.txt'), lang(), c.signal, { user: auth.name, face: face(), update: fresh })); } } catch (x) { if (x.cancelled) throw x; log.error('Bush Client w grze', x); }
      if (c.signal.aborted) throw new Cancelled();
      child = await Game.start(HOME(), e.id, { ...p, extra, meter, jvmExtra }, auth, profiles.dir(p), e.exe, async (code, out) => {
        running = false; child = null; presence(); const end = Date.now(), h = readData('history') || [], row = h.find((x) => x.start === played.start); if (row) { row.end = end; row.code = killed ? 0 : code; writeData('history', h); }
        const cur = profiles.list.find((x) => x.id === id); if (cur) profiles.update(id, { playtime: cur.playtime + end - played.start });
        let fail = {}; if (code && !killed) { const crash = await Report.crashFile(profiles.dir(p), played.start).catch(() => ''), diag = Report.diagnose(`${out}\n${crash}`); log.error(`gra ${p.name} zakończona kodem ${code}`, diag.map((d) => d.title).join(', ')); last = { title: `Gra zamknęła się z błędem (kod ${code})`, profile: id, diag, log: out, crash }; fail = { diag, client: p.client, log: Report.redact(out) }; }
        send('launch:state', { state: 'idle', id, code: killed ? 0 : code, name: p.name, ...fail }); if (code && !killed) show(); else if (win && win.isMinimized()) win.restore(); trayMenu();
      });
      child.stdout.on('data', (d) => { const m = String(d).match(/Connecting to ([^\s,]+), (\d+)/); if (m) { servers.visit(m[2] === '25565' ? m[1] : `${m[1]}:${m[2]}`, p.name); send('servers:state', servers.d); } });
      now = { pid: child.pid, start: played.start, java: e.exe, id, version: p.version, name: p.name, loader: p.loader }; presence();
      child.stopGame = () => { killed = true; child.kill(); };
      writeData('history', [played, ...(readData('history') || [])].slice(0, 200)); profiles.update(id, { lastPlayed: played.start });
      settings.activeProfile = id; settings.lastPlayed = played.start; save(); send('launch:state', { state: 'running', id }); trayMenu(); if (settings.closeOnLaunch && win) win.minimize();
    });
    return {};
  } catch (e) { if (!child) running = false; throw e; }
}));
ipcMain.handle('game:stop', () => { if (child && child.stopGame) child.stopGame(); });

ipcMain.handle('dialog:folder', async () => { const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] }); return r.canceled ? null : r.filePaths[0]; });
ipcMain.handle('dialog:java', async () => { const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: process.platform === 'win32' ? [{ name: 'Java', extensions: ['exe'] }] : [] }); return r.canceled ? null : r.filePaths[0]; });
ipcMain.handle('news:get', async () => {
  if (config.newsUrl) { try { const r = await fetch(config.newsUrl); if (r.ok) return await r.json(); } catch {} }
  const f = path.join(__dirname, 'src', lang() === 'pl' ? 'news.json' : 'news.en.json'); return JSON.parse(fs.readFileSync(f, 'utf8'));
});

// ---------- raporty błędów ----------
ipcMain.on('log', (_e, m) => log.error('interfejs', String(m).slice(0, 4000)));
ipcMain.handle('report:make', safe(async (o = {}) => {
  const c = o.last ? last || {} : { title: String(o.title || ''), error: String(o.error || ''), profile: o.profile, log: o.log, diag: o.diag }; const p = c.profile && profiles.list.find((x) => x.id === c.profile); let mods = [], java = '';
  if (p) { mods = (await content.scan(p, 'mods')).map((m) => `${m.on ? '+' : '-'} ${m.name} ${m.version} (${m.file})`); if (p.java) { const j = await I.inspectJava(p.java); java = j ? j.version : 'nie działa'; } }
  const text = Report.build({ app: app.getVersion(), title: c.title, error: c.error, profile: p, mods, java, diag: c.diag, log: c.log, crash: c.crash, launcher: log.tail() }), dir = path.join(ROOT, 'logs', 'raporty'), f = path.join(dir, `raport-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.txt`);
  fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(f, text); return { text, file: path.basename(f) };
}));
ipcMain.handle('report:folder', safe(async () => { const d = path.join(ROOT, 'logs'); fs.mkdirSync(d, { recursive: true }); await shell.openPath(d); return {}; }));

// ---------- powiadomienia systemowe: tylko gdy okno nie jest na wierzchu ----------
ipcMain.on('notify', (_e, title, body) => { if (!win || win.isFocused() || !Notification.isSupported()) return; const n = new Notification({ title: String(title).slice(0, 80), body: String(body || '').slice(0, 200), icon: path.join(__dirname, 'assets', 'icon.png') }); n.on('click', () => { if (win.isMinimized()) win.restore(); win.focus(); }); n.show(); });

// ---------- aktualizacje launchera ----------
const [owner, repo] = config.updateRepo.split('/');
// ---------- serwery ----------
const servers = new Srv.Servers(path.join(DATA_DIR, 'servers.json'));
ipcMain.handle('servers:list', () => servers.d);
ipcMain.handle('servers:put', safe(async (s) => { servers.put(s); return { servers: servers.d }; }));
ipcMain.handle('servers:remove', safe(async (id) => { servers.remove(id); return { servers: servers.d }; }));
ipcMain.handle('servers:status', safe(async (a) => ({ status: await Srv.status(a) })));
ipcMain.handle('servers:import', safe(async (id) => { let n = 0; for (const s of await servers.fromGame(profiles.dir(profiles.get(id)))) try { servers.put(s); n++; } catch { /* już jest */ } return { count: n, servers: servers.d }; }));
ipcMain.handle('servers:forget', () => { servers.d.history = []; servers.save(); return servers.d; });

// ---------- wydajność ----------
let now = null; // uruchomiona gra
const monitor = new Monitor((d) => send('perf', d));
ipcMain.handle('perf:start', safe(async () => { monitor.start(() => (running && child ? child.pid : 0)); let java = null; if (running && now) java = await I.inspectJava(now.java); return { machine: machine(), game: running && now ? { ...now, java: java && java.version } : null }; }));
ipcMain.handle('perf:stop', () => monitor.stop());

// ---------- Discord ----------
const discord = new Discord((s) => send('discord:state', s));
function presence() { if (!settings.discord) return; discord.show(running && now ? { details: `Minecraft ${now.version}`, state: now.name, start: now.start } : { details: tr('W launcherze'), state: `Bush Client ${app.getVersion()}`, start: 0 }); }
function applySettings(patch) { if ('lang' in patch) words = null; if ('workers' in patch) net.workers = Math.max(1, Math.min(32, settings.workers | 0)); if ('discord' in patch || 'discordId' in patch) { if (settings.discord) { discord.start(settings.discordId || config.discordId); presence(); } else discord.stop(); } }
ipcMain.handle('discord:get', () => ({ state: discord.state, own: !!config.discordId }));
app.on('will-quit', () => { monitor.stop(); discord.stop(); });

// ---------- aktualności, pliki, pomoc, motywy ----------
const news = new News(path.join(DATA_DIR, 'news-cache.json'));
ipcMain.handle('news:all', safe((force) => news.get(!!force)));
ipcMain.handle('news:note', safe((p) => news.note(String(p))));
const FOLDERS = ['', 'mods', 'config', 'resourcepacks', 'shaderpacks', 'saves', 'screenshots', 'logs', 'crash-reports'];
ipcMain.handle('files:info', safe(async (id) => { const p = profiles.get(id), root = profiles.dir(p), out = []; for (const d of FOLDERS) { const l = await require('./engine/zip').walk(path.join(root, d)); let size = 0; for (const [f] of l) size += (await fs.promises.stat(f).catch(() => ({ size: 0 }))).size; const top = await fs.promises.readdir(path.join(root, d)).catch(() => null); out.push({ dir: d, size, count: top ? top.length : 0, exists: !!top }); } return { folders: out, root, shared: settings.gameDir }; }));
ipcMain.handle('files:open', safe(async (id, d) => { const dir = d === '*' ? settings.gameDir : path.join(profiles.dir(profiles.get(id)), FOLDERS.includes(d) ? d : ''); fs.mkdirSync(dir, { recursive: true }); await shell.openPath(dir); return {}; }));
ipcMain.handle('logs:read', safe(async (id) => { const f = id ? path.join(profiles.dir(profiles.get(id)), 'logs', 'latest.log') : log.file(); let t = ''; try { const h = await fs.promises.open(f), st = await h.stat(), n = Math.min(st.size, 200000), b = Buffer.alloc(n); await h.read(b, 0, n, st.size - n); await h.close(); t = b.toString('utf8'); } catch { /* jeszcze nie ma */ } return { text: Report.redact(t) }; }));
ipcMain.handle('themes:gallery', safe(async () => { const local = JSON.parse(fs.readFileSync(path.join(__dirname, 'themes', 'index.json'), 'utf8')); try { const d = await json(`https://raw.githubusercontent.com/${config.updateRepo}/main/themes/index.json`, AbortSignal.timeout(6000)); if (Array.isArray(d.themes)) return { themes: d.themes.slice(0, 200), online: true }; } catch { /* galeria z programu */ } return { themes: local.themes, online: false }; }));
ipcMain.handle('stats:clear', () => { writeData('history', []); for (const p of profiles.list) p.playtime = 0; profiles.save(); });
ipcMain.handle('about', () => ({ version: app.getVersion(), electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node, repo: `https://github.com/${config.updateRepo}`, data: ROOT, discord: /^https:\/\/(discord\.gg|(www\.)?discord\.com\/invite)\/[\w-]+$/.test(config.discordInvite || '') ? config.discordInvite : '', email: /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(config.supportEmail || '') ? config.supportEmail : '' }));

const updater = new Updater({ version: app.getVersion(), repo: config.updateRepo, portable: process.env.PORTABLE_EXECUTABLE_FILE, packaged: app.isPackaged, log, onState: (s) => send('update:state', s),
  make: () => { const { autoUpdater } = require('electron-updater'); autoUpdater.setFeedURL({ provider: 'github', owner, repo }); return autoUpdater; },
  beforeInstall: () => { const to = path.join(DATA_DIR, 'przed-aktualizacja'); fs.mkdirSync(to, { recursive: true }); for (const f of fs.readdirSync(DATA_DIR)) if (f.endsWith('.json') && f !== 'accounts.json') fs.copyFileSync(path.join(DATA_DIR, f), path.join(to, f)); } });
ipcMain.handle('update:get', () => ({ ...updater.s, changes: (() => { try { return doc('CHANGELOG.md'); } catch { return ''; } })() }));
ipcMain.handle('update:check', () => updater.check(false));
ipcMain.handle('update:download', () => updater.download());
ipcMain.handle('update:install', () => { if (running) return false; quitting = true; updater.install(); return true; });

// ---------- Bush Client w grze ----------
ipcMain.handle('ingame:create', safe(async () => {
  const id = await work(`Bush Client ${Ingame.VERSION}`, async (c) => {
    const spec = { version: Ingame.VERSION, loader: 'fabric', loaderVersion: await Loaders.pick('fabric', Ingame.VERSION, c.signal) }; await ensure(spec, c); if (c.signal.aborted) throw new Cancelled();
    const p = profiles.create({ name: `Bush Client ${Ingame.VERSION}`, desc: 'Własny klient z menu pod prawym Shiftem', icon: 'gem', scene: 'end', client: true, auto: settings.autoBoost, ...spec }); return p.id;
  }); settings.activeProfile = id; save(); return { id, ...(await state()) };
}));

// ---------- Bush FPS Boost ----------
const auto = new Auto({ profiles, backups, boost: new Fps.Boost(content, profiles), build: (p, c, off) => fpsBuild(p, c, off), data: (v) => dataOf(v), log });
const boost = auto.boost, RAM = { boost: 4096, extreme: 4096, balanced: 6144 };
const fpsOf = (id) => { const p = profiles.get(id); if (!p.fps) throw new Error('To nie jest profil FPS Boost.'); return p; };
const releases = async () => { const m = await I.getManifest(HOME()); return { latest: m.latest.release, list: m.versions.filter(Fps.supported).map((v) => ({ id: v.id, releaseTime: v.releaseTime })) }; };
const dataOf = (v) => Fps.dataVersion(I.paths(HOME(), v).jar);
/* Gra i loader, potem zgodny zestaw modów. Folder profilu zmienia się dopiero na końcu. */
async function fpsBuild(p, c, off = []) {
  const spec = { version: p.version, loader: 'fabric', loaderVersion: await Loaders.pick('fabric', p.version, c.signal) }; await ensure(spec, c); const q = { ...p, loader: 'fabric', loaderVersion: spec.loaderVersion }, r = await boost.solve(q, c, { off });
  if (!r.items.length) throw new Error(`Dla Minecrafta ${p.version} nie ma jeszcze żadnych modów optymalizacyjnych. Spróbuj za kilka dni albo wybierz starszą wersję.`); if (c.signal.aborted) throw new Cancelled(); return { spec, fps: { ...(await boost.apply(q, r)), off, version: p.version, checked: Date.now() } };
}
ipcMain.handle('fps:info', safe(async () => { const [v, mods] = await Promise.all([releases(), Fps.catalog()]); return { ...v, mods }; }));
ipcMain.handle('fps:create', safe(async (version, mode, latest) => {
  const M = Fps.MODES[mode]; if (!M) throw new Error('Nieznany tryb.'); const v = await releases(); if (latest) version = v.latest; if (!v.list.some((x) => x.id === version)) throw new Error('Tej wersji nie ma na liście FPS Boost.');
  const id = await work(`${M.name}, Minecraft ${version}`, async (c) => {
    const p = profiles.create({ name: `${latest ? tr('Najnowsza') : version} – ${M.name}`, desc: 'Mody i ustawienia dobrane pod wysoki FPS', version, loader: 'fabric', icon: M.icon, scene: M.scene, ramMax: Math.max(2048, Math.min(RAM[mode], Math.floor(TOTAL / 2 / 512) * 512)) });
    try { const { spec, fps } = await fpsBuild(p, c); await Fps.setOptions(profiles.dir(p), version, M.o, await dataOf(version)); profiles.update(p.id, { loaderVersion: spec.loaderVersion, auto: true, tuned: true, fps: { ...fps, mode, latest: !!latest } }); return p.id; } catch (e) { profiles.list = profiles.list.filter((x) => x.id !== p.id); profiles.save(); await fs.promises.rm(path.join(ROOT, 'instances', p.id), { recursive: true, force: true }).catch(() => {}); throw e; }
  }); settings.activeProfile = id; save(); return { id, ...(await state()) };
}));
ipcMain.handle('fps:autoAll', safe(async () => { if (running) throw new Error('Zamknij grę i spróbuj ponownie.'); let n = 0; for (const p of profiles.list) if (!p.auto && canAuto(p)) { profiles.update(p.id, { auto: true, tried: 0 }); n++; } return { count: n, ...(await state()) }; }));
ipcMain.handle('fps:options', safe(async (id) => { const p = fpsOf(id); return { options: await Fps.getOptions(profiles.dir(p)) }; }));
ipcMain.handle('fps:setOptions', safe(async (id, o) => { free(id); const p = fpsOf(id); await Fps.setOptions(profiles.dir(p), p.version, o, await dataOf(p.version)); return { options: await Fps.getOptions(profiles.dir(p)) }; }));
ipcMain.handle('fps:mode', safe(async (id, mode) => { free(id); const p = fpsOf(id), M = Fps.MODES[mode]; if (!M) throw new Error('Nieznany tryb.'); await Fps.setOptions(profiles.dir(p), p.version, M.o, await dataOf(p.version)); const was = Fps.MODES[p.fps.mode].name; profiles.update(id, { fps: { ...p.fps, mode }, name: p.name.endsWith(was) ? p.name.replace(was, M.name) : p.name, icon: p.icon === Fps.MODES[p.fps.mode].icon ? M.icon : p.icon, scene: p.scene === Fps.MODES[p.fps.mode].scene ? M.scene : p.scene }); return { options: await Fps.getOptions(profiles.dir(p)), ...(await state()) }; }));
ipcMain.handle('fps:check', safe(async (id) => { const p = fpsOf(id), r = await boost.check(p); let version = ''; if (p.fps.latest) { const v = (await releases()).latest; if (Fps.below(p.version, v)) version = v; } return { ...r, version }; }));
/* Aktualizacja i przejście na nową wersję gry: najpierw kopia, potem nowy zestaw. Konfiguracje i ustawienia gracza zostają. */
ipcMain.handle('fps:update', safe(async (id, version) => {
  free(id); const p = fpsOf(id); if (version && (!Fps.below(p.version, version) || !(await releases()).list.some((v) => v.id === version))) throw new Error('Na tę wersję nie można przejść.');
  await work(p.name, async (c) => { await backups.create(id, ['settings', 'mods', 'config', 'options', ...(version ? ['saves'] : [])], version ? `Przed przejściem na ${version}` : 'Przed aktualizacją FPS Boost', { signal: c.signal, report: c.at('pack') }); const { spec, fps } = await fpsBuild({ ...p, version: version || p.version }, c, await boost.off(p)); profiles.update(id, { version: version || p.version, loaderVersion: spec.loaderVersion, fps: { ...fps, mode: p.fps.mode, latest: p.fps.latest } }); }); return state();
}));

/* Porównanie: ta sama kopia świata, to samo miejsce i okno, raz bez modów, raz z modami. Oba przebiegi działają na kopiach. */
const BENCH = path.join(ROOT, 'bench'), WARM = 20, MEASURE = 30;
const worlds = async (p) => { const out = []; for (const q of profiles.list.filter((x) => x.version === p.version)) { const d = path.join(profiles.dir(q), 'saves'); for (const w of await fs.promises.readdir(d).catch(() => [])) { const st = await fs.promises.stat(path.join(d, w, 'level.dat')).catch(() => null); if (st) out.push({ profile: q.id, profileName: q.name, world: w, at: st.mtimeMs }); } } return out.sort((a, b) => (b.profile === p.id) - (a.profile === p.id) || b.at - a.at); };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function benchRun(p, e, auth, dir, c, step) {
  const m = new Meter((d) => send('fps', { ...d, id: p.id, bench: step })), at = c.at(step); let end = null; meter = m;
  child = await Game.start(HOME(), e.id, { ...p, width: 1280, height: 720, fullscreen: false, args: '', extra: ['--quickPlaySingleplayer', 'Test'], jvmExtra: [agent(ROOT)], meter: m }, auth, dir, e.exe, (code, out) => { end = { code, out }; }); const kid = child; kid.stopGame = () => { if (job) job.abort(); }; const t0 = Date.now(); now = { pid: kid.pid, start: t0, java: e.exe, id: p.id, version: p.version, name: p.name, loader: p.loader }; let join = 0;
  try {
    for (;;) {
      await pause(400); if (c.signal.aborted) throw new Cancelled(); if (end) { const x = new Error('Gra zamknęła się w trakcie testu.'); x.log = end.out; throw x; }
      if (!join) { at({ percent: Math.min(35, ((Date.now() - t0) / 60000) * 35), file: 'Wczytuję świat' }); if (m.world) join = Date.now(); else if (Date.now() - t0 > 300000) throw new Error('Świat nie wczytał się w ciągu 5 minut.'); continue; }
      const s = (Date.now() - join) / 1000; if (s < WARM) { at({ percent: 35 + (s / WARM) * 25, file: 'Rozgrzewka' }); m.reset(); continue; } at({ percent: Math.min(100, 60 + ((s - WARM) / MEASURE) * 40), file: 'Pomiar' }); if (s >= WARM + MEASURE) break;
    }
    const v = m.view(); if (!v.sec) throw new Error('Licznik nie widzi klatek w tej wersji gry, więc nie mogę porównać wyników.'); return { avg: v.avg, low: v.low, min: v.min, heap: v.peak };
  } finally { if (!end) { kid.kill(); for (let i = 0; i < 40 && !end; i++) await pause(250); } }
}
ipcMain.handle('fps:worlds', safe(async (id) => ({ worlds: await worlds(profiles.get(id)) })));
ipcMain.handle('fps:results', () => readData('bench') || []);
ipcMain.handle('fps:clear', () => { writeData('bench', []); });
ipcMain.handle('fps:bench', safe(async (id, { profile, world, same }) => {
  if (running) throw new Error('Gra jest już uruchomiona.'); const p = fpsOf(id), src = (await worlds(p)).find((w) => w.profile === profile && w.world === world); if (!src) throw new Error('Nie ma takiego świata.'); running = id;
  try {
    const res = await work(`Test: ${p.name}`, async (c) => {
      c.at('login')({ percent: 50 }); const auth = await session(), after = await ensure({ version: p.version, loader: p.loader, loaderVersion: p.loaderVersion }, c, false, p.java), before = await ensure({ version: p.version, loader: 'vanilla' }, c, false, p.java), from = profiles.dir(p), data = await dataOf(p.version), mine = await Fps.getOptions(from);
      const plain = { render: 12, sim: 12, graphics: 'fancy', ao: true, clouds: 'fancy', particles: 0, entity: 1, mip: 4, blend: 2, shadows: true }, dirs = { before: path.join(BENCH, 'before'), after: path.join(BENCH, 'after') }; await fs.promises.rm(BENCH, { recursive: true, force: true });
      for (const [k, d] of Object.entries(dirs)) {
        await fs.promises.mkdir(d, { recursive: true }); await fs.promises.cp(path.join(profiles.dir(profiles.get(profile)), 'saves', world), path.join(d, 'saves', 'Test'), { recursive: true, filter: (f) => !/session\.lock$/.test(f) });
        await Fps.setOptions(d, p.version, { ...(k === 'before' && !same ? plain : mine || Fps.MODES[p.fps.mode].o), vsync: false, fps: 260 }, data); await Fps.writeLines(d, { pauseOnLostFocus: 'false', inactivityFpsLimit: '"minimized"', onboardAccessibility: 'false', tutorialStep: 'none', skipMultiplayerWarning: 'true' });
      }
      // Dynamic FPS zwalnia grę w tle i zepsułby pomiar, gdy okno straci fokus
      const skip = p.fps.mods.filter((m) => m.slug === 'dynamic-fps').map((m) => m.file); for (const n of ['mods', 'config']) if (fs.existsSync(path.join(from, n))) await fs.promises.cp(path.join(from, n), path.join(dirs.after, n), { recursive: true, filter: (f) => !skip.includes(path.basename(f)) });
      const a = await benchRun({ ...p, loader: 'vanilla' }, before, auth, dirs.before, c, 'bench1'), b = await benchRun(p, after, auth, dirs.after, c, 'bench2'); return { at: Date.now(), id, profile: p.name, version: p.version, mode: p.fps.mode, world, same: !!same, before: a, after: b, cpu: machine().cpu, ram: p.ramMax };
    }); writeData('bench', [res, ...(readData('bench') || [])].slice(0, 30)); return { result: res };
  } finally { running = false; child = null; now = null; meter = null; await pause(300); await fs.promises.rm(BENCH, { recursive: true, force: true }).catch(() => {}); send('fps', { fps: 0, world: false, id: '' }); }
}));

// ---------- prywatność ----------
ipcMain.handle('privacy:text', () => doc('PRYWATNOSC.md'));
ipcMain.handle('data:wipe', safe(async (list) => {
  if (running) throw new Error('Najpierw zamknij grę.'); if (job) throw new Error('Poczekaj, aż skończy się bieżące zadanie.'); const rm = (f) => fs.promises.rm(f, { recursive: true, force: true }), data = (...k) => Promise.all(k.map((x) => rm(path.join(DATA_DIR, `${x}.json`))));
  if (list.includes('accounts')) { accounts.removeAll(); await data('accounts'); }
  if (list.includes('look')) await data('ui', 'skins', 'backgrounds'); if (list.includes('servers')) await data('servers'); if (list.includes('history')) { await data('history', 'notes', 'recent', 'news-cache', 'bench'); servers.d.history = []; servers.save(); } if (list.includes('logs')) await rm(path.join(ROOT, 'logs'));
  if (list.includes('game')) { for (const d of ['versions', 'libraries', 'assets']) await rm(path.join(settings.gameDir, d)); await rm(RUNTIME_DIR); }
  if (list.includes('profiles')) { for (const d of ['instances', 'backups']) { const f = path.join(ROOT, d); if (fs.existsSync(f)) await shell.trashItem(f); } await data('profiles', 'addons'); settings.activeProfile = settings.defaultProfile = ''; save(); }
  await rm(path.join(DATA_DIR, 'przed-aktualizacja')); wiped = list.length > 0; setTimeout(() => { app.relaunch(); app.exit(0); }, 300); return {};
}));

/* Sprawdzanie sesji i aktualizacji po starcie, potem co jakiś czas */
function startServices() {
  log.info(`start ${app.getVersion()}`); const renew = () => { const a = accounts.active(); if (a) accounts.check(a.uuid); };
  applySettings(settings); setTimeout(renew, 2500); setInterval(renew, 30 * 60000); const upd = () => { if (settings.autoUpdate) updater.check(true); }; setTimeout(upd, 6000); setInterval(upd, 6 * 3600000);
}
