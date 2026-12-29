/* Czytanie i pisanie ZIP-ów strumieniowo, więc duże światy nie zapychają pamięci. */
const fs = require('fs');
const path = require('path');
const yauzl = require('yauzl');
const yazl = require('yazl');
const { pipeline } = require('stream/promises');
const { check } = require('./net');

const LIMIT = 40 * 1024 ** 3; // ochrona przed "bombą zip"
/* Ścieżka w środku folderu albo null (blokuje ../ i ścieżki bezwzględne) */
function inside(root, rel) {
  const r = String(rel).replace(/\\/g, '/');
  if (!r || r.startsWith('/') || /^[a-z]:/i.test(r) || r.includes('\0') || r.split('/').some((p) => p === '..')) return null;
  const full = path.resolve(root, r), base = path.resolve(root);
  return full === base || full.startsWith(base + path.sep) ? full : null;
}
async function open(file) { // ścieżka albo bufor
  const z = await new Promise((ok, no) => yauzl[Buffer.isBuffer(file) ? 'fromBuffer' : 'open'](file, { lazyEntries: true, autoClose: false }, (e, v) => (e ? no(new Error('Tego pliku nie da się otworzyć. Może być uszkodzony.')) : ok(v))));
  const map = new Map();
  await new Promise((ok, no) => { z.on('entry', (e) => { map.set(e.fileName, e); z.readEntry(); }); z.on('end', ok); z.on('error', () => no(new Error('Archiwum jest uszkodzone.'))); z.readEntry(); });
  const stream = (e) => new Promise((ok, no) => z.openReadStream(e, (er, s) => (er ? no(er) : ok(s))));
  return {
    names: [...map.keys()], has: (n) => map.has(n), close: () => z.close(),
    async read(n) { const e = map.get(n); if (!e) return null; if (e.uncompressedSize > 64 * 1024 ** 2) throw new Error('Nieprawidłowy plik w archiwum.'); const b = []; for await (const c of await stream(e)) b.push(c); return Buffer.concat(b); },
    async json(n) { const b = await this.read(n); return b ? JSON.parse(b.toString('utf8').replace(/^\uFEFF/, '')) : null; },
    async extract(n, to) { await fs.promises.mkdir(path.dirname(to), { recursive: true }); await pipeline(await stream(map.get(n)), fs.createWriteStream(to)); },
    /* pick(nazwa) zwraca nową ścieżkę względną albo null, żeby pominąć */
    async extractAll(root, pick = (n) => n, { signal, report = () => {} } = {}) {
      const list = []; let sum = 0;
      for (const [n, e] of map) { if (n.endsWith('/')) continue; const rel = pick(n); if (!rel) continue; const to = inside(root, rel); if (!to) throw new Error('Archiwum zawiera niedozwolone ścieżki.'); list.push([n, to]); sum += e.uncompressedSize; }
      if (sum > LIMIT) throw new Error('Archiwum jest zbyt duże.');
      let i = 0; for (const [n, to] of list) { check(signal); await this.extract(n, to); report({ percent: (++i / list.length) * 100, file: path.basename(n) }); }
      return list.map((x) => x[1]);
    }
  };
}
async function walk(dir, base = dir) {
  let out = []; let ents; try { ents = await fs.promises.readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of ents) { const f = path.join(dir, e.name); if (e.isDirectory()) out = out.concat(await walk(f, base)); else if (e.isFile()) out.push([f, path.relative(base, f).replace(/\\/g, '/')]); }
  return out;
}
/* files: [[ścieżka na dysku, nazwa w zip]], texts: { nazwa: treść } */
async function write(to, files, texts = {}, { signal, report = () => {} } = {}) {
  await fs.promises.mkdir(path.dirname(to), { recursive: true });
  const z = new yazl.ZipFile(), tmp = `${to}.part`, total = (await Promise.all(files.map(([f]) => fs.promises.stat(f).then((s) => s.size, () => 0)))).reduce((a, b) => a + b, 0) || 1;
  for (const [n, t] of Object.entries(texts)) z.addBuffer(Buffer.from(t), n);
  for (const [f, n] of files) z.addFile(f, n, { compress: !/\.(jar|zip|png|ogg|mca)$/i.test(n) });
  z.end();
  let got = 0;
  try {
    await pipeline(z.outputStream, async function* (src) { for await (const c of src) { got += c.length; report({ percent: Math.min(99, (got / total) * 100) }); yield c; } }, fs.createWriteStream(tmp), { signal });
    await fs.promises.rename(tmp, to);
  } catch (e) { await fs.promises.rm(tmp, { force: true }); check(signal); throw e; }
}
module.exports = { open, walk, write, inside };
