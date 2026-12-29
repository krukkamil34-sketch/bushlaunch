/* Pobieranie: równoległe, ze sprawdzaniem sum, ponawianiem i anulowaniem. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const net = {
  rewrite: (u) => u, // testy podmieniają tu adresy na serwer lokalny
  agent: 'BushClient/2.1 (BUSHSTAR.PL)',
  stall: 30000,
  retries: 4,
  delay: 700,
  workers: 12 // liczba równoczesnych pobrań, ustawiana w opcjach
};
class Cancelled extends Error { constructor() { super('Anulowano.'); this.cancelled = true; } }
const check = (signal) => { if (signal && signal.aborted) throw new Cancelled(); };
const sleep = (ms, signal) => new Promise((ok, no) => {
  const t = setTimeout(done, ms);
  function done() { if (signal) signal.removeEventListener('abort', stop); ok(); }
  function stop() { clearTimeout(t); no(new Cancelled()); }
  if (signal) signal.addEventListener('abort', stop, { once: true });
});
class HttpError extends Error { constructor(status, url) { super(`Serwer ${new URL(url).host} odpowiedział błędem ${status}.`); this.status = status; } }
const permanent = (e) => e.cancelled || (e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429);

async function attempt(fn, signal) {
  for (let i = 0; ; i++) {
    check(signal);
    try { return await fn(i); } catch (e) {
      check(signal);
      if (permanent(e) || i >= net.retries) {
        if (e instanceof TypeError) throw Object.assign(new Error('Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie.'), { offline: true });
        throw e;
      }
      await sleep(net.delay * 2 ** i, signal);
    }
  }
}
/* Otwiera adres i przerywa, gdy przez `stall` ms nic nie przychodzi */
async function open(url, signal, use, body) {
  const ac = new AbortController(), stop = () => ac.abort();
  if (signal) signal.addEventListener('abort', stop, { once: true });
  let t = setTimeout(stop, net.stall); const touch = () => { clearTimeout(t); t = setTimeout(stop, net.stall); };
  try {
    const r = await fetch(net.rewrite(url), { signal: ac.signal, headers: { 'User-Agent': net.agent, ...(body ? { 'Content-Type': 'application/json' } : {}) }, redirect: 'follow', ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}) });
    if (!r.ok) throw new HttpError(r.status, url);
    return await use(r, touch);
  } catch (e) {
    check(signal);
    if (e.name === 'AbortError') throw new Error('Serwer przestał odpowiadać. Spróbuj ponownie.');
    throw e;
  } finally { clearTimeout(t); if (signal) signal.removeEventListener('abort', stop); }
}
const json = (url, signal, body) => attempt(() => open(url, signal, (r) => r.json(), body), signal);

async function hashFile(file, algo) {
  const h = crypto.createHash(algo);
  for await (const c of fs.createReadStream(file)) h.update(c);
  return h.digest('hex');
}
/* Czy plik jest na dysku i cały. deep = policz sumę, inaczej wystarczy rozmiar. */
async function valid(f, deep) {
  let st; try { st = await fs.promises.stat(f.path); } catch { return false; }
  if (!st.isFile() || (f.size && st.size !== f.size) || (!f.size && !st.size)) return false;
  if (!deep) return true;
  if (f.sha1) return (await hashFile(f.path, 'sha1')) === f.sha1;
  if (f.sha512) return (await hashFile(f.path, 'sha512')) === f.sha512;
  return true;
}
async function one(f, signal, onBytes) {
  const urls = [].concat(f.url);
  await fs.promises.mkdir(path.dirname(f.path), { recursive: true });
  const part = `${f.path}.${crypto.randomBytes(4).toString('hex')}.part`;
  let last;
  try {
    for (const url of urls) {
      try {
        return await attempt(async () => {
          let got = 0;
          try {
            await open(url, signal, async (r, touch) => {
              const algo = f.sha1 ? 'sha1' : f.sha512 ? 'sha512' : null, h = algo && crypto.createHash(algo), out = await fs.promises.open(part, 'w');
              if (f.onTotal) f.onTotal(Number(r.headers.get('content-length')) || 0);
              try { for await (const c of r.body) { touch(); got += c.length; onBytes(c.length); if (h) h.update(c); await out.write(c); } } finally { await out.close(); }
              if (h && h.digest('hex') !== f[algo]) throw new Error(`Plik ${path.basename(f.path)} pobrał się z błędem.`);
            });
          } catch (e) { onBytes(-got); throw e; }
          await fs.promises.rename(part, f.path);
        }, signal);
      } catch (e) { last = e; if (e.cancelled || e.offline) throw e; }
    }
    throw last;
  } finally { fs.promises.rm(part, { force: true }).catch(() => {}); }
}
/* files: [{ url, path, size, sha1|sha512, name }]. Pobiera tylko brakujące lub uszkodzone. */
async function download(files, { signal, deep = false, workers = net.workers, report = () => {} } = {}) {
  const uniq = [...new Map(files.map((f) => [f.path, f])).values()], todo = [];
  let i = 0;
  await Promise.all(Array.from({ length: 16 }, async () => { while (i < uniq.length) { check(signal); const f = uniq[i++]; if (!(await valid(f, deep))) todo.push(f); } }));
  if (!todo.length) { report({ percent: 100 }); return 0; }
  const sized = todo.every((f) => f.size), total = sized ? todo.reduce((s, f) => s + f.size, 0) : todo.length;
  let bytes = 0, done = 0, extra = 0, k = 0, current = '', marks = [[Date.now(), 0]], sent = 0;
  const tick = (force) => {
    const now = Date.now(); if (!force && now - sent < 120) return; sent = now;
    marks.push([now, bytes]); while (marks.length > 2 && now - marks[0][0] > 2500) marks.shift();
    const dt = (now - marks[0][0]) / 1000, speed = dt > 0.3 ? Math.max(0, (bytes - marks[0][1]) / dt) : 0;
    const part = sized ? bytes : todo.length === 1 && extra ? bytes / extra : done;
    report({ percent: Math.min(100, (part / total) * 100), file: current, speed, bytes, total: sized ? total : extra, done, count: todo.length });
  };
  const ac = new AbortController(), stop = () => ac.abort(); if (signal) signal.addEventListener('abort', stop, { once: true });
  let failed;
  await Promise.all(Array.from({ length: Math.min(workers, todo.length) }, async () => {
    while (k < todo.length && !ac.signal.aborted) {
      const f = todo[k++]; current = f.name || path.basename(f.path); if (todo.length === 1) f.onTotal = (n) => { extra = n; };
      try { await one(f, ac.signal, (n) => { bytes += n; tick(); }); done++; tick(); } catch (e) { if (!failed) { failed = e; ac.abort(); } }
    }
  }));
  if (signal) signal.removeEventListener('abort', stop);
  check(signal); if (failed) throw failed;
  tick(true); return todo.length;
}
module.exports = { net, json, download, valid, hashFile, Cancelled, check, HttpError };
