/* Wszystko, co dotyka Windows: rejestr użytkownika, skróty, działający launcher. Uprawnienia administratora nie są potrzebne. */
const { execFile, spawn } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');
const UN = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\BushClient', MEM = 'HKCU\\Software\\Bush Client', AUMID = 'pl.bushstar.bushlauncher';
const sys = (n) => path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', n);
const run = (f, a) => new Promise((ok, no) => execFile(f, a, { windowsHide: true, timeout: 20000 }, (e, out) => (e ? no(e) : ok(String(out)))));
/* Konsola gubi polskie litery w ścieżkach, dlatego rejestr czytamy przez eksport do pliku UTF-16 */
function parseReg(t) { const o = {}; for (const m of t.replace(/^\uFEFF/, '').matchAll(/^"((?:[^"\\]|\\.)*)"=(?:"((?:[^"\\]|\\.)*)"|dword:([0-9a-f]{8}))\r?$/gim)) o[m[1].replace(/\\(.)/g, '$1')] = m[3] ? parseInt(m[3], 16) : m[2].replace(/\\(.)/g, '$1'); return o; }
module.exports = ({ shell, app }) => {
  const read = async (k) => { const f = path.join(os.tmpdir(), `bush-${process.pid}-${Date.now()}.reg`); try { await run(sys('reg.exe'), ['export', k, f, '/y']); return parseReg(fs.readFileSync(f, 'utf16le')); } catch { return null; } finally { fs.rmSync(f, { force: true }); } };
  const write = async (k, d) => { for (const [n, v] of Object.entries(d)) await run(sys('reg.exe'), ['add', k, '/v', n, '/t', typeof v === 'number' ? 'REG_DWORD' : 'REG_SZ', '/d', String(v), '/f']); };
  const links = () => ({ desktop: path.join(app.getPath('desktop'), 'Bush Client.lnk'), menu: path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Bush Client.lnk') });
  return {
    /* W instalatorze pliki leżą obok uruchomionego programu, w deinstalatorze jest to folder launchera */
    self: () => path.dirname(process.execPath), manifest: () => path.join(process.resourcesPath, 'setup', 'manifest.json'),
    system() { const [maj, , build] = os.release().split('.').map(Number), ok = process.platform === 'win32' && maj >= 10; return { ok, name: ok ? (build >= 22000 ? 'Windows 11' : 'Windows 10') : os.version(), ram: os.totalmem() }; },
    local: () => process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'),
    async found() { const r = await read(UN); return r && r.InstallLocation ? { dir: r.InstallLocation, version: r.DisplayVersion || '' } : null; },
    async remembered() { const r = await read(MEM); return (r && r.InstallDir) || ''; },
    remember: (dir) => write(MEM, { InstallDir: dir }),
    register: ({ dir, exe, version, kb }) => write(UN, { DisplayName: 'Bush Client', DisplayVersion: version, Publisher: 'Bush Client Team', DisplayIcon: `${exe},0`, InstallLocation: dir, UninstallString: `"${exe}" --uninstall`, QuietUninstallString: `"${exe}" --uninstall /S`, URLInfoAbout: 'https://github.com/krukkamil34-sketch/bushlaunch', EstimatedSize: kb, InstallDate: new Date().toISOString().slice(0, 10).replace(/-/g, ''), NoModify: 1, NoRepair: 1 }),
    unregister: () => run(sys('reg.exe'), ['delete', UN, '/f']),
    hasLink: (k) => fs.existsSync(links()[k]),
    link(k, exe) { const f = links()[k]; fs.mkdirSync(path.dirname(f), { recursive: true }); if (!shell.writeShortcutLink(f, fs.existsSync(f) ? 'replace' : 'create', { target: exe, cwd: path.dirname(exe), description: 'Bush Client – launcher Minecraft Java Edition', icon: exe, iconIndex: 0, appUserModelId: AUMID })) throw new Error(`skrót ${k}`); },
    unlink(k) { fs.rmSync(links()[k], { force: true }); },
    /* Launcher zapisuje swój numer procesu; sprawdzamy, czy to nadal on, a nie inny program z tym samym numerem */
    async running(pidFile) { let pid; try { pid = parseInt(fs.readFileSync(pidFile, 'utf8'), 10); } catch { return false; } if (!pid) return false; try { return (await run(sys('tasklist.exe'), ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH'])).toLowerCase().includes('"bush client.exe"'); } catch { return false; } },
    /* PowerShell nie startuje bez konsoli (tak działa samo detached), dlatego uruchamia go cmd przez start, z własną, zminimalizowaną */
    cleaner(script, list) { spawn(sys('cmd.exe'), ['/d', '/s', '/c', `"start "" /min "${sys('WindowsPowerShell\\v1.0\\powershell.exe')}" -NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File "${script}" -P ${process.pid} -L "${list}""`], { detached: true, stdio: 'ignore', windowsHide: true, windowsVerbatimArguments: true, cwd: os.tmpdir() }).unref(); }
  };
};
module.exports.parseReg = parseReg;
