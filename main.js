const { app, BrowserWindow, ipcMain, shell, dialog, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const { pipeline } = require('stream/promises');
const { Readable, Transform } = require('stream');
const { Client } = require('minecraft-launcher-core');
const { Auth } = require('msmc');
const extract = require('extract-zip');

const ROOT = path.join(app.getPath('appData'), '.bushlauncher');
const SETTINGS_FILE = path.join(ROOT, 'settings.json');
const RUNTIME_DIR = path.join(ROOT, 'runtime');
const MANIFEST_URL = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';

const DEFAULTS = {
  ram: 4,
  version: '1.21.4',
  recent: [],
  account: null,
  closeOnLaunch: false,
  javaPath: '',
  gameDir: path.join(ROOT, 'minecraft'),
  lastPlayed: 0
};

let config = { serverName: 'BUSHSTAR.PL', friends: [], newsUrl: '' };
try { config = { ...config, ...JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8')) }; } catch {}

let settings = { ...DEFAULTS };
try { settings = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')) }; } catch {}
function save() {
  fs.mkdirSync(ROOT, { recursive: true });
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2));
}
if (settings.account && settings.account.type !== 'microsoft') settings.account = null;
const pub = (a) => (a ? { type: a.type, name: a.name } : null);
const publicSettings = () => ({ ...settings, account: pub(settings.account) });

let win;
let running = false;
const send = (ch, p) => { if (win && !win.isDestroyed()) win.webContents.send(ch, p); };

function createWindow() {
  const wa = screen.getPrimaryDisplay().workAreaSize;
  const b = settings.bounds || {};
  const width = Math.max(1100, Math.min(b.width || 1360, wa.width - 40));
  const height = Math.max(700, Math.min(b.height || 820, wa.height - 40));
  win = new BrowserWindow({
    width, height, useContentSize: true,
    minWidth: 1100, minHeight: 700,
    center: true,
    frame: false, backgroundColor: '#090c11', title: 'BushLauncher',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false
    }
  });
  win.on('close', () => {
    if (!win.isMaximized() && !win.isMinimized()) { const [w, h] = win.getContentSize(); settings.bounds = { width: w, height: h }; save(); }
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());

// ---------- okno ----------
ipcMain.on('win:min', () => win.minimize());
ipcMain.on('win:max', () => (win.isMaximized() ? win.unmaximize() : win.maximize()));
ipcMain.on('win:close', () => win.close());

// ---------- stan / ustawienia ----------
ipcMain.handle('state:get', () => ({ settings: publicSettings(), config, appVersion: app.getVersion() }));
ipcMain.handle('settings:set', (_e, patch) => {
  for (const k of ['ram', 'version', 'closeOnLaunch', 'javaPath', 'gameDir']) if (k in patch) settings[k] = patch[k];
  save();
  return publicSettings();
});

// ---------- wersje ----------
let manifestCache = null;
async function getManifest() {
  if (manifestCache) return manifestCache;
  const r = await fetch(MANIFEST_URL);
  if (!r.ok) throw new Error('Nie można pobrać listy wersji');
  manifestCache = await r.json();
  return manifestCache;
}
function installedVersions() {
  try {
    const dir = path.join(settings.gameDir, 'versions');
    return fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, `${d}.json`)));
  } catch { return []; }
}
ipcMain.handle('versions:list', async () => {
  const installed = installedVersions();
  try {
    const m = await getManifest();
    return { ok: true, installed, versions: m.versions.map((v) => ({ id: v.id, type: v.type, releaseTime: v.releaseTime })) };
  } catch (e) {
    return { ok: false, installed, versions: installed.map((id) => ({ id, type: 'release', releaseTime: '' })), error: e.message };
  }
});

async function getVersionMeta(id) {
  let entry = null;
  try { entry = (await getManifest()).versions.find((v) => v.id === id) || null; } catch {}
  let json = null;
  const local = path.join(settings.gameDir, 'versions', id, `${id}.json`);
  try { json = JSON.parse(fs.readFileSync(local, 'utf8')); } catch {}
  if (!json && entry) { try { json = await (await fetch(entry.url)).json(); } catch {} }
  return { type: entry ? entry.type : (json && json.type) || 'release', major: (json && json.javaVersion && json.javaVersion.majorVersion) || 8 };
}

// ---------- Java ----------
const mapJava = (m) => (m <= 8 ? 8 : m < 17 ? 17 : m);
function findJavaExe(dir) {
  if (!fs.existsSync(dir)) return null;
  const direct = path.join(dir, 'bin', 'javaw.exe');
  if (fs.existsSync(direct)) return direct;
  for (const d of fs.readdirSync(dir)) {
    const p = path.join(dir, d, 'bin', 'javaw.exe');
    if (fs.existsSync(p)) return p;
  }
  return null;
}
async function ensureJava(major, onProgress) {
  if (process.platform !== 'win32') return 'java';
  const m = mapJava(major);
  const dir = path.join(RUNTIME_DIR, `java-${m}`);
  const found = findJavaExe(dir);
  if (found) return found;
  fs.mkdirSync(RUNTIME_DIR, { recursive: true });
  const url = `https://api.adoptium.net/v3/binary/latest/${m}/ga/windows/x64/jre/hotspot/normal/eclipse`;
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`Nie udało się pobrać Javy ${m} (HTTP ${res.status})`);
  const total = Number(res.headers.get('content-length')) || 0;
  let got = 0;
  const counter = new Transform({ transform(chunk, _e, cb) { got += chunk.length; if (total) onProgress(got / total); cb(null, chunk); } });
  const zip = path.join(RUNTIME_DIR, `java-${m}.zip`);
  await pipeline(Readable.fromWeb(res.body), counter, fs.createWriteStream(zip));
  await extract(zip, { dir });
  fs.unlinkSync(zip);
  const exe = findJavaExe(dir);
  if (!exe) throw new Error('Nie znaleziono javaw.exe po rozpakowaniu Javy');
  return exe;
}

// ---------- logowanie ----------
const errText = (e) => {
  const s = typeof e === 'string' ? e : (e && e.message) || '';
  if (s.includes('closed')) return 'Zamknięto okno logowania.';
  if (s.toLowerCase().includes('game') || s.includes('minecraft')) return 'To konto Microsoft nie posiada Minecrafta Java Edition.';
  return s || 'Logowanie nie powiodło się.';
};
ipcMain.handle('auth:microsoft', async () => {
  try {
    const am = new Auth('select_account');
    const xbox = await am.launch('electron');
    const mc = await xbox.getMinecraft();
    settings.account = { type: 'microsoft', name: mc.profile.name, uuid: mc.profile.id, refresh: xbox.save() };
    save();
    return { ok: true, account: pub(settings.account) };
  } catch (e) { return { ok: false, error: errText(e) }; }
});
ipcMain.handle('auth:logout', () => { settings.account = null; save(); return true; });

async function resolveAuth() {
  const acc = settings.account;
  if (!acc) throw new Error('Najpierw zaloguj się.');
  const am = new Auth('select_account');
  const xbox = await am.refresh(acc.refresh);
  const mc = await xbox.getMinecraft();
  settings.account.refresh = xbox.save();
  save();
  return mc.mclc();
}

// ---------- start gry ----------
const progressLabel = (t) => ({
  assets: 'POBIERANIE ZASOBÓW', 'assets-copy': 'KOPIOWANIE ZASOBÓW', classes: 'POBIERANIE BIBLIOTEK',
  'classes-custom': 'POBIERANIE BIBLIOTEK', 'classes-maps': 'POBIERANIE BIBLIOTEK', natives: 'ROZPAKOWYWANIE'
}[t] || 'SPRAWDZANIE PLIKÓW');

ipcMain.handle('game:launch', async (_e, versionId) => {
  if (running) return { ok: false, error: 'Gra jest już uruchomiona.' };
  running = true;
  try {
    send('launch:progress', { label: 'SPRAWDZANIE PLIKÓW', percent: 0 });
    const meta = await getVersionMeta(versionId);
    const javaPath = settings.javaPath || await ensureJava(meta.major, (p) => send('launch:progress', { label: 'POBIERANIE JAVY', percent: Math.round(p * 100) }));
    send('launch:progress', { label: 'LOGOWANIE', percent: 3 });
    const authorization = await resolveAuth();
    fs.mkdirSync(settings.gameDir, { recursive: true });

    const launcher = new Client();
    launcher.on('progress', (e) => send('launch:progress', { label: progressLabel(e.type), percent: e.total ? Math.round((e.task / e.total) * 100) : 0 }));
    launcher.on('package-extract', () => send('launch:progress', { label: 'ROZPAKOWYWANIE', percent: 100 }));
    launcher.on('data', (l) => send('launch:log', String(l)));
    launcher.on('arguments', () => {
      send('launch:progress', { label: 'URUCHAMIANIE GRY', percent: 100 });
      send('launch:state', { state: 'running' });
      settings.version = versionId;
      settings.lastPlayed = Date.now();
      settings.recent = [{ id: versionId, type: meta.type }, ...settings.recent.filter((r) => r.id !== versionId)].slice(0, 3);
      save();
      if (settings.closeOnLaunch && win) win.minimize();
    });
    launcher.on('close', (code) => {
      running = false;
      send('launch:state', { state: 'idle', code, settings: publicSettings() });
      if (win && win.isMinimized()) win.restore();
    });

    const proc = await launcher.launch({
      authorization,
      root: settings.gameDir,
      javaPath,
      version: { number: versionId, type: meta.type },
      memory: { max: `${settings.ram}G`, min: '1G' }
    });
    if (!proc) throw new Error('Nie udało się uruchomić gry (sprawdź połączenie i wersję).');
    return { ok: true };
  } catch (e) {
    running = false;
    return { ok: false, error: errText(e) };
  }
});

// ---------- foldery / mody / newsy ----------
ipcMain.handle('folder:open', (_e, which) => {
  const dir = which === 'mods' ? path.join(settings.gameDir, 'mods') : settings.gameDir;
  fs.mkdirSync(dir, { recursive: true });
  return shell.openPath(dir);
});
ipcMain.handle('dialog:folder', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});
ipcMain.handle('dialog:java', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Java', extensions: ['exe'] }] });
  return r.canceled ? null : r.filePaths[0];
});
ipcMain.handle('mods:list', () => {
  try { return fs.readdirSync(path.join(settings.gameDir, 'mods')).filter((f) => /\.jar(\.disabled)?$/i.test(f)); } catch { return []; }
});
ipcMain.handle('news:get', async () => {
  if (config.newsUrl) { try { const r = await fetch(config.newsUrl); if (r.ok) return await r.json(); } catch {} }
  return JSON.parse(fs.readFileSync(path.join(__dirname, 'src', 'news.json'), 'utf8'));
});
