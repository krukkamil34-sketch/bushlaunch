/* Discord Rich Presence przez oficjalny lokalny kanał IPC. Wymaga identyfikatora aplikacji z discord.com/developers. */
const tcp = require('net');
const path = require('path');
const crypto = require('crypto');
const pipe = (i) => (process.platform === 'win32' ? `\\\\?\\pipe\\discord-ipc-${i}` : path.join(process.env.XDG_RUNTIME_DIR || process.env.TMPDIR || '/tmp', `discord-ipc-${i}`));
const frame = (op, d) => { const b = Buffer.from(JSON.stringify(d)), h = Buffer.alloc(8); h.writeInt32LE(op, 0); h.writeInt32LE(b.length, 4); return Buffer.concat([h, b]); };
const cut = (s) => { const t = String(s || '').slice(0, 128); return t.length < 2 ? undefined : t; }; // Discord wymaga 2–128 znaków
class Discord {
  constructor(on = () => {}) { this.on = on; this.state = 'off'; this.sock = null; this.activity = null; this.id = ''; this.retry = null; }
  set(s) { if (this.state !== s) { this.state = s; this.on(s); } }
  start(id) { if (this.id === id && this.sock) return; this.stop(); if (!/^\d{17,20}$/.test(id || '')) { this.set('noid'); return; } this.id = id; this.connect(); }
  stop() { clearTimeout(this.retry); this.id = ''; if (this.sock) { const s = this.sock; this.sock = null; if (this.state === 'on') s.end(frame(1, { cmd: 'SET_ACTIVITY', args: { pid: process.pid }, nonce: crypto.randomUUID() })); else s.destroy(); } this.set('off'); }
  async connect() {
    this.set('wait'); const id = this.id; for (let i = 0; i < 10 && this.id === id; i++) if (await this.open(i, id)) return; if (this.id !== id) return; this.set('nodiscord'); this.retry = setTimeout(() => this.connect(), 60000); if (this.retry.unref) this.retry.unref();
  }
  open(i, id) {
    return new Promise((ok) => {
      const s = tcp.connect(pipe(i)); let buf = Buffer.alloc(0), ready = false; const t = setTimeout(() => { s.destroy(); ok(false); }, 3000);
      s.on('connect', () => s.write(frame(0, { v: 1, client_id: id })));
      s.on('data', (d) => { buf = Buffer.concat([buf, d]); while (buf.length >= 8) { const op = buf.readInt32LE(0), n = buf.readInt32LE(4); if (n > 1e6) { s.destroy(); return; } if (buf.length < 8 + n) return; let m = {}; try { m = JSON.parse(buf.toString('utf8', 8, 8 + n)); } catch { /* pomijamy */ } buf = buf.subarray(8 + n); if (op === 3) s.write(frame(4, m)); if (op === 2) { this.set('badid'); this.bad = true; s.destroy(); } if (m.evt === 'READY') { ready = true; clearTimeout(t); this.sock = s; this.set('on'); this.push(); ok(true); } } });
      s.on('error', () => {}); s.on('close', () => { clearTimeout(t); if (this.bad) { this.bad = false; this.id = ''; ok(true); return; } if (!ready) return ok(false); if (this.sock === s) { this.sock = null; this.set('nodiscord'); this.retry = setTimeout(() => this.connect(), 30000); if (this.retry.unref) this.retry.unref(); } });
    });
  }
  /* a: { details, state, start } */
  show(a) { this.activity = a; this.push(); }
  push() { if (!this.sock || this.state !== 'on' || !this.activity) return; const a = this.activity; this.sock.write(frame(1, { cmd: 'SET_ACTIVITY', args: { pid: process.pid, activity: { details: cut(a.details), state: cut(a.state), timestamps: a.start ? { start: a.start } : undefined, instance: false } }, nonce: crypto.randomUUID() })); }
}
module.exports = { Discord };
