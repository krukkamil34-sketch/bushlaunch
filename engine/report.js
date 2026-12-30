/* Dziennik launchera, rozpoznawanie przyczyn awarii i raporty błędów. Wszystko zostaje na dysku gracza. */
const fs = require('fs');
const os = require('os');
const path = require('path');

const home = os.homedir(), user = os.userInfo().username;
/* Usuwa z tekstu tokeny, adresy e-mail i nazwę użytkownika systemu */
function redact(t) {
  let s = String(t).replace(/eyJ[\w-]{4,}\.[\w-]+\.[\w-]*/g, '[token]').replace(/\bM\.[A-Z0-9]+_[\w.!*$-]{20,}/g, '[token]').replace(/((?:access_?token|refresh_?token|session|authorization|bearer|code)["']?\s*[:= ]\s*["']?)[\w.\-:!*$+/]{16,}/gi, '$1[token]').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, (m) => (/@[\d.]+$/.test(m) ? m : '[e-mail]'));
  if (home.length > 3) s = s.split(home).join('~').split(home.replace(/\\/g, '/')).join('~'); if (user.length > 2 && user !== 'root') s = s.replace(new RegExp(`([\\\\/])${user.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=[\\\\/])`, 'gi'), '$1[użytkownik]'); return s;
}
class Log {
  constructor(dir) { this.dir = dir; }
  file() { return path.join(this.dir, `launcher-${new Date().toISOString().slice(0, 10)}.log`); }
  write(level, ...a) { try { fs.mkdirSync(this.dir, { recursive: true }); const f = this.file(); if (!fs.existsSync(f)) this.trim(); fs.appendFileSync(f, `${new Date().toISOString().slice(11, 19)} ${level} ${redact(a.map((x) => (x instanceof Error ? `${x.stack || x.message}${x.log ? `\n${x.log}` : ''}` : typeof x === 'string' ? x : JSON.stringify(x))).join(' ')).slice(0, 8000)}\n`); } catch { /* dziennik nie może zatrzymać launchera */ } }
  info(...a) { this.write('INFO', ...a); } error(...a) { this.write('BŁĄD', ...a); }
  trim() { const l = fs.readdirSync(this.dir).filter((f) => /^launcher-.*\.log$/.test(f)).sort(); for (const f of l.slice(0, Math.max(0, l.length - 9))) fs.rmSync(path.join(this.dir, f), { force: true }); }
  tail(n = 80) { try { return fs.readFileSync(this.file(), 'utf8').trim().split('\n').slice(-n).join('\n'); } catch { return ''; } }
}
/* Wzorce znanych awarii: [wyrażenie, tytuł, wyjaśnienie, naprawa] */
const KNOWN = [
  [/OutOfMemoryError|Java heap space|GC overhead limit/, 'Grze zabrakło pamięci', 'Przydzielona pamięć jest za mała dla tych modów lub ustawień grafiki.', 'moreRam'],
  [/Could not reserve enough space|insufficient memory for the Java Runtime|Cannot create.*heap|There is insufficient memory/i, 'Za dużo przydzielonej pamięci', 'Komputer nie ma tyle wolnej pamięci, ile wymaga profil. Zmniejsz pamięć albo zamknij inne programy.', 'lessRam'],
  [/UnsupportedClassVersionError|has been compiled by a more recent version of the Java|requires Java (\d+)|class file version/i, 'Zła wersja Javy', 'Gra albo jeden z modów potrzebuje innej Javy niż ta, którą uruchomił profil.', 'java'],
  [/Unrecognized (VM )?option|Could not create the Java Virtual Machine|Unrecognized VM option|Invalid maximum heap size/i, 'Błędne argumenty JVM', 'Java nie rozumie jednego z argumentów wpisanych w ustawieniach profilu.', 'args'],
  [/Incompatible mods? (found|set)|Mod resolution (failed|encountered)|ModResolutionException|Missing or unsupported mandatory dependencies|requires (version )?.+ of (mod )?.+,? which is missing|Mod .+ requires/i, 'Mody nie pasują do siebie', 'Brakuje wymaganego moda albo jeden z modów jest w złej wersji.', 'mods'],
  [/DuplicateMods?Found|Duplicate mod|Found duplicate mods/i, 'Ten sam mod jest dwa razy', 'W folderze są dwa pliki tego samego moda. Usuń starszy.', 'mods'],
  [/Mixin apply .*failed|MixinApplyError|InvalidInjectionException|MixinTransformerError/i, 'Mod nie działa z tą wersją', 'Jeden z modów nie zgadza się z wersją gry albo z innym modem.', 'mods'],
  [/zip END header not found|ZipException|invalid (LOC|CEN) header|Invalid or corrupt jarfile|error in opening zip file/i, 'Uszkodzony plik', 'Jeden z plików gry lub modów jest niekompletny. Naprawa pobierze go od nowa.', 'repair'],
  [/GLFW error 6554[23]|Pixel format not accelerated|WGL: The driver does not appear to support OpenGL|OpenGL .*not supported|Couldn't set pixel format/i, 'Problem ze sterownikiem grafiki', 'Karta graficzna nie uruchomiła OpenGL. Zaktualizuj sterownik ze strony NVIDIA, AMD albo Intel.', ''],
  [/EXCEPTION_ACCESS_VIOLATION|SIGSEGV|# A fatal error has been detected by the Java Runtime/i, 'Awaria Javy lub sterownika', 'Najczęstsze powody to stary sterownik grafiki albo nakładki innych programów. Zaktualizuj sterownik i wyłącz nakładki.', ''],
  [/NoClassDefFoundError|ClassNotFoundException|Could not find or load main class/i, 'Brakuje części gry lub moda', 'Wymagana biblioteka nie została znaleziona. Najpierw sprawdź mody, potem napraw pliki.', 'repair'],
  [/No space left on device|not enough space on the disk|ENOSPC/i, 'Brak miejsca na dysku', 'Zwolnij miejsce na dysku i uruchom grę ponownie.', ''],
  [/Invalid session|Failed to (log in|verify username)|InvalidCredentialsException|status: 401/i, 'Problem z sesją', 'Serwer nie potwierdził Twojego konta. Odnów sesję w zakładce Konta.', 'accounts'],
  [/shader.*(failed|error)|ShaderCompileException|Failed to compile/i, 'Problem z shaderem', 'Shader nie skompilował się na tej karcie graficznej. Wyłącz go albo wybierz inny.', 'shaders']
];
/* Nazwy modów, które log wskazuje jako winne */
function suspects(t) { const s = new Set(); for (const re of [/from mod ([\w-]+)/g, /Mod '([^']+)'[^\n]{0,40}requires/g, /provided by '([\w-]+)'/g, /Mod ID: '([\w-]+)'/g]) for (const m of t.matchAll(re)) s.add(m[1]); for (const x of ['minecraft', 'java', 'fabricloader', 'forge', 'neoforge', 'mixinextras']) s.delete(x); return [...s].slice(0, 5); }
function diagnose(text) { const seen = new Set(), out = []; for (const [re, title, why, fix] of KNOWN) if (re.test(text) && !seen.has(title)) { seen.add(title); out.push({ title, why, fix }); if (out.length === 3) break; } const who = suspects(text); if (who.length && out.length) out[0].who = who; return out; }
/* Raport awarii, który gra zapisała po podanym czasie */
async function crashFile(dir, since) { const l = []; for (const [d, re] of [[path.join(dir, 'crash-reports'), /\.txt$/], [dir, /^hs_err_pid\d+\.log$/]]) for (const f of await fs.promises.readdir(d).catch(() => [])) if (re.test(f)) { const p = path.join(d, f), st = await fs.promises.stat(p).catch(() => null); if (st && st.mtimeMs >= since) l.push([st.mtimeMs, p]); } if (!l.length) return ''; l.sort((a, b) => b[0] - a[0]); return (await fs.promises.readFile(l[0][1], 'utf8')).slice(0, 60000); }
function build({ app, title, error, profile, mods, java, diag, log, crash, launcher }) {
  const gb = (b) => `${(b / 1024 ** 3).toFixed(1)} GB`, sec = (n, t) => (t ? `\n== ${n} ==\n${t}\n` : '');
  return redact(`Raport Bush Client\nData: ${new Date().toISOString()}\nLauncher: ${app}\nSystem: ${os.version()} ${os.release()} ${os.arch()}\nProcesor: ${(os.cpus()[0] || {}).model || '?'} (${os.cpus().length})\nPamięć: ${gb(os.totalmem())}, wolne ${gb(os.freemem())}\n${title ? `\nProblem: ${title}\n` : ''}${error ? `Komunikat: ${error}\n` : ''}${sec('Rozpoznane przyczyny', (diag || []).map((d) => `${d.title}. ${d.why}${d.who ? ` Wskazane mody: ${d.who.join(', ')}` : ''}`).join('\n'))}${sec('Profil', profile && `Minecraft ${profile.version}, ${profile.loader} ${profile.loaderVersion}\nPamięć: ${profile.ramMin}-${profile.ramMax} MB\nJava: ${java || 'automatyczna'}\nArgumenty JVM: ${profile.jvm || '-'}`)}${sec('Mody', (mods || []).join('\n'))}${sec('Raport awarii gry', crash && crash.slice(0, 12000))}${sec('Ostatnie wpisy gry', log)}${sec('Dziennik launchera', launcher)}`);
}
module.exports = { Log, redact, diagnose, crashFile, build };
