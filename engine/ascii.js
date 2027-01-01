/* Java na Windowsie nie otwiera plików, gdy w ścieżce są znaki spoza kodowania systemu, np. polskie litery w nazwie użytkownika na angielskim Windowsie.
   Zakładamy więc skrót do takiego folderu w miejscu o prostej nazwie i podajemy Javie ścieżki przez ten skrót. Pliki gracza zostają tam, gdzie były. */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFile } = require('child_process'), fp = fs.promises;
const odd = (s) => /[^\x20-\x7e]/.test(s);
/* Folder aż do ostatniej części nazwy, która ma nietypowy znak */
function base(p, sep = path.sep) { const a = p.split(sep); let n = -1; a.forEach((x, i) => { if (odd(x)) n = i; }); return n < 0 ? '' : a.slice(0, n + 1).join(sep); }
const hash = (s) => crypto.createHash('sha1').update(s.toLowerCase()).digest('hex').slice(0, 10);
/* Folder na skróty tylko dla tego użytkownika komputera: inne konta nie mogą nic do niego dołożyć */
async function room(home) {
  const at = path.join(home, 'BushClient', hash(require('os').homedir())); await fp.mkdir(at, { recursive: true });
  if (process.platform === 'win32') await new Promise((ok, no) => execFile('icacls', [at, '/inheritance:r', '/grant:r', `${process.env.USERDOMAIN}\\${process.env.USERNAME}:(OI)(CI)F`, '*S-1-5-18:(OI)(CI)F', '*S-1-5-32-544:(OI)(CI)F'], { windowsHide: true }, (e) => (e ? no(e) : ok())));
  return at;
}
async function each(homes, job) { for (const h of homes) if (h && !odd(h)) try { return await job(await room(h)); } catch { /* próbujemy w następnym miejscu */ } return ''; }
const link = (target, homes) => each(homes, async (dir) => {
  const at = path.join(dir, hash(target)), now = await fp.readlink(at).catch(() => ''); if (now && path.resolve(now) === path.resolve(target) && fs.existsSync(at)) return at;
  if (now) await fp.unlink(at).catch(() => fp.rmdir(at)); await fp.symlink(target, at, 'junction'); return at;
});
/* Java 22 i nowsza rozpoznaje skrót i wraca do prawdziwego folderu, więc potrzebuje własnej kopii. Robimy ją raz na wersję */
async function java(exe, homes) {
  const home = path.dirname(path.dirname(exe)), rel = await fp.readFile(path.join(home, 'release'), 'utf8').catch(() => ''), v = (rel.match(/JAVA_VERSION="([^"]+)"/) || [])[1]; if (!v || parseInt(v, 10) < 22) return '';
  return each(homes, async (dir) => { const at = path.join(dir, `java-${parseInt(v, 10)}-${hash(home + rel)}`), out = path.join(at, 'bin', path.basename(exe)); if (fs.existsSync(out)) return out; const tmp = `${at}.${process.pid}.tmp`; try { await fp.cp(home, tmp, { recursive: true }); await fp.rename(tmp, at); } catch (e) { await fp.rm(tmp, { recursive: true, force: true }).catch(() => {}); if (!fs.existsSync(out)) throw e; } return out; });
}
/* Biblioteki gry dla nowej Javy też muszą leżeć w zwykłym folderze */
const natives = (dir, homes) => each(homes, async (r) => { const at = path.join(r, `natives-${hash(dir)}`); await fp.mkdir(at, { recursive: true }); await fp.cp(dir, at, { recursive: true, force: true }).catch(() => {}); return at; });
const temp = (homes) => each(homes, async (r) => { const at = path.join(r, 'tmp'); await fp.mkdir(at, { recursive: true }); return at; });
/* Zwraca te same dane startowe ze ścieżkami, które Java na pewno przeczyta */
async function plain({ exe, args, cwd, dirs = [] }, { on = process.platform === 'win32', homes = [process.env.ProgramData, process.env.PUBLIC], tmp = require('os').tmpdir() } = {}) {
  if (!on) return { exe, args, cwd }; const found = args.flatMap((a) => a.match(/[A-Za-z]:[\\/][^;=|<>"]*/g) || []).map((s) => s.replace(/\//g, path.sep)); const from = [...new Set([exe, cwd, ...dirs, ...found].filter(Boolean).map((d) => base(d)).filter(Boolean))].sort((a, b) => b.length - a.length), map = [];
  for (const d of from) { if (!fs.existsSync(d)) continue; const to = await link(d, homes); if (to) map.push([d, to], ...(path.sep === '\\' ? [[d.replace(/\\/g, '/'), to.replace(/\\/g, '/')]] : [])); }
  const fix = (s) => map.reduce((t, [a, b]) => t.split(a).join(b), s), own = odd(exe) ? await java(exe, homes) : '', lib = (args.map((x) => x.match(/^-Djava\.library\.path=(.*?[\\/]natives)(?=[\\/]|$)/)).find(Boolean) || [])[1];
  if (lib && odd(lib) && fs.existsSync(lib)) { const to = await natives(lib, homes); if (to) map.unshift([lib, to]); }
  const out = args.map(fix); if (args.length && odd(tmp) && !args.some((x) => x.startsWith('-Djava.io.tmpdir='))) { const t = await temp(homes); if (t) out.unshift(`-Djava.io.tmpdir=${t}`); }
  return { exe: own || fix(exe), args: out, cwd: cwd && fix(cwd) };
}
module.exports = { plain, base };
