/* Java na Windowsie nie otwiera plików, gdy w ścieżce są znaki spoza kodowania systemu, np. polskie litery w nazwie użytkownika na angielskim Windowsie.
   Zakładamy więc skrót do takiego folderu w miejscu o prostej nazwie i podajemy Javie ścieżki przez ten skrót. Pliki gracza zostają tam, gdzie były. */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), fp = fs.promises;
const odd = (s) => /[^\x20-\x7e]/.test(s);
/* Folder aż do ostatniej części nazwy, która ma nietypowy znak */
function base(p, sep = path.sep) { const a = p.split(sep); let n = -1; a.forEach((x, i) => { if (odd(x)) n = i; }); return n < 0 ? '' : a.slice(0, n + 1).join(sep); }
async function link(target, homes) {
  const name = crypto.createHash('sha1').update(target.toLowerCase()).digest('hex').slice(0, 10);
  for (const h of homes) { if (!h || odd(h)) continue; const at = path.join(h, 'BushClient', name); try {
    const now = await fp.readlink(at).catch(() => ''); if (now && path.resolve(now) === path.resolve(target) && fs.existsSync(at)) return at;
    if (now) await fp.unlink(at).catch(() => fp.rmdir(at)); await fp.mkdir(path.dirname(at), { recursive: true }); await fp.symlink(target, at, 'junction'); return at;
  } catch { /* próbujemy w następnym miejscu */ } } return '';
}
/* Zwraca te same dane startowe ze ścieżkami, które Java na pewno przeczyta */
async function plain({ exe, args, cwd, dirs = [] }, { on = process.platform === 'win32', homes = [process.env.ProgramData, process.env.PUBLIC] } = {}) {
  if (!on) return { exe, args, cwd }; const found = args.flatMap((a) => a.match(/[A-Za-z]:[\\/][^;=|<>"]*/g) || []).map((s) => s.replace(/\//g, path.sep)); const from = [...new Set([exe, cwd, ...dirs, ...found].filter(Boolean).map((d) => base(d)).filter(Boolean))].sort((a, b) => b.length - a.length), map = [];
  for (const d of from) { if (!fs.existsSync(d)) continue; const to = await link(d, homes); if (to) map.push([d, to], ...(path.sep === '\\' ? [[d.replace(/\\/g, '/'), to.replace(/\\/g, '/')]] : [])); }
  const fix = (s) => map.reduce((t, [a, b]) => t.split(a).join(b), s); return { exe: fix(exe), args: args.map(fix), cwd: cwd && fix(cwd) };
}
module.exports = { plain, base };
