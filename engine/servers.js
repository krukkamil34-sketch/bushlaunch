/* Serwery: zapisana lista, status protokołem gry (Server List Ping) i wymiana z listą w grze. */
const fs = require('fs');
const path = require('path');
const dns = require('dns').promises;
const tcp = require('net');
const crypto = require('crypto');
const NBT = require('./nbt');

/* "play.przyklad.pl:25566" → { host, port }, także IPv6 w nawiasach */
function parse(addr) { const s = String(addr || '').trim().replace(/^\w+:\/\//, '').replace(/\/.*$/, ''), m = s.match(/^\[([0-9a-f:]+)\](?::(\d+))?$/i) || s.match(/^([^:\s]+)(?::(\d+))?$/); if (!m || !/^[\p{L}\p{N}._:-]{1,253}$/u.test(m[1])) throw new Error('To nie wygląda na adres serwera. Przykład: play.serwer.pl albo 12.34.56.78:25565.'); const port = m[2] ? +m[2] : 25565; if (port < 1 || port > 65535) throw new Error('Port musi być liczbą od 1 do 65535.'); return { host: m[1], port, given: !!m[2] }; }
const vint = (n) => { const o = []; n >>>= 0; do { let b = n & 127; n >>>= 7; if (n) b |= 128; o.push(b); } while (n); return Buffer.from(o); };
const str = (s) => { const b = Buffer.from(s); return Buffer.concat([vint(b.length), b]); };
const pkt = (id, ...d) => { const b = Buffer.concat([vint(id), ...d]); return Buffer.concat([vint(b.length), b]); };
function readVar(b, i) { let v = 0, s = 0; for (let k = 0; k < 5; k++) { if (i >= b.length) return null; const x = b[i++]; v |= (x & 127) << s; if (!(x & 128)) return [v >>> 0, i]; s += 7; } throw new Error('varint'); }
async function target({ host, port, given }) { if (!given && !tcp.isIP(host)) try { const r = (await dns.resolveSrv(`_minecraft._tcp.${host}`)).sort((a, b) => a.priority - b.priority)[0]; if (r) return { host: r.name, port: r.port }; } catch { /* brak rekordu SRV */ } return { host, port }; }

const COL = { black: '#000000', dark_blue: '#0000aa', dark_green: '#00aa00', dark_aqua: '#00aaaa', dark_red: '#aa0000', dark_purple: '#aa00aa', gold: '#ffaa00', gray: '#aaaaaa', dark_gray: '#555555', blue: '#5555ff', green: '#55ff55', aqua: '#55ffff', red: '#ff5555', light_purple: '#ff55ff', yellow: '#ffff55', white: '#ffffff' }, CODES = '0123456789abcdef', CV = Object.values(COL);
/* MOTD jako lista kawałków { t: tekst, c: kolor, b: pogrubienie } */
function motd(d) {
  const out = [], push = (t, c, b) => { if (t) out.push({ t, c: c || '', b: !!b }); };
  const legacy = (s, c, b) => { const p = String(s).split(/§(.)/s); push(p[0], c, b); for (let i = 1; i < p.length; i += 2) { const k = p[i].toLowerCase(); if (CODES.includes(k)) { c = CV[CODES.indexOf(k)]; b = false; } else if (k === 'l') b = true; else if (k === 'r') { c = ''; b = false; } push(p[i + 1], c, b); } };
  const walk = (x, c, b, n = 0) => { if (x == null || n > 20) return; if (typeof x === 'string') return legacy(x, c, b); if (Array.isArray(x)) return x.forEach((y) => walk(y, c, b, n + 1)); const c2 = x.color ? COL[x.color] || (/^#[0-9a-f]{6}$/i.test(x.color) ? x.color : c) : c, b2 = x.bold ?? b; legacy(x.text ?? x.translate ?? '', c2, b2); walk(x.extra, c2, b2, n + 1); };
  walk(d, '', false); return out.slice(0, 200);
}
/* Pyta serwer o status. Zwraca graczy, wersję, opis, ikonę i ping w ms */
async function status(addr, ms = 5000) {
  const at = parse(addr), to = await target(at);
  return new Promise((ok, no) => {
    const s = tcp.connect({ host: to.host, port: to.port }); let buf = Buffer.alloc(0), info = null, t0 = 0; const end = (f, v) => { clearTimeout(t); s.destroy(); f(v); }, t = setTimeout(() => (info ? end(ok, info) : end(no, new Error('Serwer nie odpowiada.'))), ms); s.setNoDelay(true);
    s.on('connect', () => { const p = Buffer.alloc(2); p.writeUInt16BE(to.port); s.write(Buffer.concat([pkt(0, vint(767), str(at.host), p, vint(1)), pkt(0)])); });
    s.on('data', (d) => {
      buf = Buffer.concat([buf, d]); if (buf.length > 4e6) return end(no, new Error('Serwer odpowiedział w nieznany sposób.'));
      try {
        for (;;) {
          const l = readVar(buf, 0); if (!l || buf.length < l[1] + l[0]) return; const body = buf.subarray(l[1], l[1] + l[0]); buf = buf.subarray(l[1] + l[0]); const id = readVar(body, 0);
          if (id[0] === 0 && !info) { const n = readVar(body, id[1]), j = JSON.parse(body.toString('utf8', n[1], n[1] + n[0])); info = { online: true, players: j.players ? j.players.online | 0 : 0, max: j.players ? j.players.max | 0 : 0, sample: ((j.players && j.players.sample) || []).slice(0, 12).map((x) => String(x.name).replace(/§./g, '').slice(0, 40)), version: String((j.version && j.version.name) || '').replace(/§./g, '').slice(0, 80), protocol: j.version ? j.version.protocol : 0, motd: motd(j.description), icon: /^data:image\/png;base64,[A-Za-z0-9+/=\s]+$/.test(j.favicon || '') && j.favicon.length < 60000 ? j.favicon.replace(/\s/g, '') : '', ping: null }; t0 = performance.now(); s.write(pkt(1, Buffer.alloc(8))); } else if (id[0] === 1 && info) { info.ping = Math.max(1, Math.round(performance.now() - t0)); return end(ok, info); }
        }
      } catch { end(no, new Error('Serwer odpowiedział w nieznany sposób.')); }
    });
    s.on('error', (e) => (info ? end(ok, info) : end(no, new Error(e.code === 'ENOTFOUND' ? 'Nie ma takiego adresu.' : 'Serwer jest wyłączony albo nie przyjmuje połączeń.')))); s.on('close', () => (info ? end(ok, info) : end(no, new Error('Serwer nie odpowiada.'))));
  });
}
const clean = (s) => ({ id: s.id || crypto.randomBytes(6).toString('hex'), name: String(s.name || '').trim().slice(0, 50) || String(s.address), address: String(s.address).trim().slice(0, 260), fav: !!s.fav, added: +s.added || Date.now(), last: +s.last || 0, visits: +s.visits || 0 });
class Servers {
  constructor(file) { this.file = file; this.d = { list: [], history: [] }; try { this.d = { ...this.d, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch { /* pusta lista */ } }
  save() { fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(`${this.file}.tmp`, JSON.stringify(this.d)); fs.renameSync(`${this.file}.tmp`, this.file); }
  put(s) { parse(s.address); const old = this.d.list.find((x) => x.id === s.id); if (this.d.list.some((x) => x !== old && x.address.toLowerCase() === String(s.address).trim().toLowerCase())) throw new Error('Ten serwer jest już na liście.'); const n = clean({ ...old, ...s }); if (old) this.d.list[this.d.list.indexOf(old)] = n; else this.d.list.push(n); this.save(); return n; }
  remove(id) { this.d.list = this.d.list.filter((x) => x.id !== id); this.save(); }
  /* Wejście na serwer: z przycisku albo odczytane z logu gry */
  visit(address, profile) { const a = address.toLowerCase().replace(/:25565$/, ''), same = (x) => x.toLowerCase().replace(/:25565$/, '') === a, h = this.d.history[0]; if (h && same(h.address) && Date.now() - h.at < 60000) return; const s = this.d.list.find((x) => same(x.address)); if (s) { s.last = Date.now(); s.visits++; } this.d.history = [{ address, name: s ? s.name : address, profile, at: Date.now() }, ...this.d.history].slice(0, 100); this.save(); }
  async fromGame(dir) { let b; try { b = await fs.promises.readFile(path.join(dir, 'servers.dat')); } catch { return []; } try { const l = NBT.read(b).servers; return l ? l[1].a.filter((s) => s.ip).map((s) => ({ name: s.name ? s.name[1].replace(/§./g, '') : s.ip[1], address: s.ip[1] })) : []; } catch { return []; } }
  /* Dopisuje brakujące serwery do listy w grze; istniejących nie rusza */
  async toGame(dir) { const f = path.join(dir, 'servers.dat'); let r = {}; try { r = NBT.read(await fs.promises.readFile(f)); } catch (e) { if (e.code !== 'ENOENT') return 0; } const l = r.servers && r.servers[1].t === 10 ? r.servers[1].a : [], have = new Set(l.map((s) => (s.ip ? s.ip[1].toLowerCase() : ''))), add = this.d.list.filter((s) => !have.has(s.address.toLowerCase())); if (!add.length) return 0; r.servers = [9, { t: 10, a: [...l, ...add.map((s) => ({ name: [8, s.name], ip: [8, s.address] }))] }]; await fs.promises.mkdir(dir, { recursive: true }); await fs.promises.writeFile(`${f}.tmp`, NBT.write(r)); await fs.promises.rename(`${f}.tmp`, f); return add.length; }
}
/* Argumenty, które od razu łączą grę z serwerem */
const joinArgs = (address, releaseTime) => { const a = parse(address); return releaseTime && new Date(releaseTime) < new Date('2023-04-20') ? ['--server', a.host, '--port', String(a.port)] : ['--quickPlayMultiplayer', address]; };
module.exports = { Servers, status, parse, motd, joinArgs };
