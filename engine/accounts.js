/* Konta i sesje. Tokeny trafiają na dysk wyłącznie zaszyfrowane przez system (Windows DPAPI); bez szyfrowania żyją tylko w pamięci. */
const fs = require('fs');
const path = require('path');
const { net } = require('./net');
const Auth = require('./auth');

const SOON = 10 * 60 * 1000;
const dash = (u) => (/^[0-9a-f]{32}$/i.test(u) ? u.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5') : u);
class Accounts {
  /* vault: { ok(): boolean, seal(text): string, open(text): string } */
  constructor(file, vault, onChange = () => {}) { this.file = file; this.vault = vault; this.onChange = onChange; this.mem = new Map(); this.flight = new Map(); this.d = { active: '', def: '', list: [] }; try { this.d = { ...this.d, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch { /* pierwszy start */ } if (this.d.def && this.get(this.d.def)) this.d.active = this.d.def; }
  get secure() { try { return this.vault.ok(); } catch { return false; } }
  get(id) { return this.d.list.find((a) => a.uuid === id) || null; }
  active() { return this.get(this.d.active); }
  save() { fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(`${this.file}.tmp`, JSON.stringify(this.d)); fs.renameSync(`${this.file}.tmp`, this.file); this.onChange(); }
  /* To, co widzi interfejs. Bez tokenów. */
  view() { const pub = (a) => a && { uuid: a.uuid, id: dash(a.uuid), name: a.name, status: a.status || 'ok', skin: a.skin || '', model: a.model || 'default', added: a.added || 0, checked: a.checked || 0, saved: !!a.vault, type: 'microsoft' }; return { accounts: this.d.list.map(pub), account: pub(this.active()), defaultAccount: this.d.def, secure: this.secure }; }
  /* Przenosi konta zapisane przez starsze wersje */
  migrate(old, active, open) { for (const o of old) { if (this.get(o.uuid)) continue; let r = ''; try { r = open(o.refresh); } catch { /* zaszyfrowane na innym komputerze */ } const a = { uuid: o.uuid, name: o.name, added: Date.now(), cid: Auth.LEGACY, status: r ? 'ok' : 'expired' }; this.d.list.push(a); if (r) this.keep(a, { refresh: r, token: '', exp: 0, xuid: '' }); } if (!this.d.active) this.d.active = active && this.get(active) ? active : (this.d.list[0] || {}).uuid || ''; if (old.length) this.save(); }
  keep(a, s) { this.mem.set(a.uuid, s); delete a.vault; if (this.secure) a.vault = this.vault.seal(JSON.stringify(s)); }
  secret(a) { if (this.mem.has(a.uuid)) return this.mem.get(a.uuid); if (!a.vault) return null; try { const s = JSON.parse(this.vault.open(a.vault)); this.mem.set(a.uuid, s); return s; } catch { return null; } }
  async put(r) {
    let a = this.get(r.uuid); if (!a) { a = { uuid: r.uuid, added: Date.now() }; this.d.list.push(a); } Object.assign(a, { name: r.name, cid: r.cid, status: 'ok', checked: Date.now() });
    this.keep(a, { refresh: r.refresh, token: r.token, exp: r.exp, xuid: r.xuid });
    if (r.skin && r.skin.url !== a.skinUrl) { try { const u = r.skin.url.replace(/^http:/, 'https:'); if (new URL(u).hostname === 'textures.minecraft.net') { const q = await fetch(net.rewrite(u), { signal: AbortSignal.timeout(10000) }); if (q.ok) { a.skin = `data:image/png;base64,${Buffer.from(await q.arrayBuffer()).toString('base64')}`; a.model = r.skin.variant === 'SLIM' ? 'slim' : 'default'; a.skinUrl = r.skin.url; } } } catch { /* skin jest tylko dodatkiem */ } } else if (!r.skin) { a.skin = ''; a.skinUrl = ''; }
    this.save(); return a;
  }
  async add(r) { const a = await this.put(r); this.d.active = a.uuid; this.save(); return a; }
  /* Ważna sesja konta. Odnawia ją sama; równoległe prośby czekają na jedno odnowienie. */
  async session(id, force) {
    const a = this.get(id); if (!a) throw Object.assign(new Auth.AuthError('none', 'Najpierw zaloguj się.'), { relogin: true }); const s = this.secret(a), out = (x) => ({ name: a.name, uuid: a.uuid, token: x.token, xuid: x.xuid, clientId: a.cid });
    if (s && s.token && !force && s.exp - Date.now() > SOON) return out(s);
    if (this.flight.has(id)) return this.flight.get(id);
    const job = (async () => {
      if (!s || !s.refresh) { this.status(a, 'expired'); throw Auth.T.expired(); }
      try { const r = await Auth.refresh(s.refresh, a.cid); if (r.uuid !== a.uuid) throw Auth.T.expired(); if (!this.get(id)) throw Auth.T.expired(); await this.put(r); return out(this.mem.get(id)); } catch (e) {
        if (e.auth === 'expired') { this.keep(a, { refresh: '', token: '', exp: 0, xuid: '' }); this.status(a, 'expired'); } else if (['offline', 'down', 'busy'].includes(e.auth)) { this.status(a, 'offline'); if (s.token && s.exp - Date.now() > 60000) return out(s); } else this.status(a, 'error'); throw e;
      }
    })().finally(() => this.flight.delete(id)); this.flight.set(id, job); return job;
  }
  status(a, s) { if (!this.get(a.uuid)) return; a.status = s; a.checked = Date.now(); this.save(); }
  /* Po starcie i co jakiś czas: odnawia sesję, zanim wygaśnie */
  async check(id, force) { try { await this.session(id, force); const a = this.get(id); if (a && a.status !== 'ok' && a.status !== 'offline') this.status(a, 'ok'); return { ok: true }; } catch (e) { return { ok: false, code: e.auth || '', error: e.message }; } }
  select(id) { if (this.get(id)) { this.d.active = id; this.save(); } }
  setDefault(id) { this.d.def = this.get(id) ? id : ''; this.save(); }
  remove(id) { this.mem.delete(id); this.d.list = this.d.list.filter((a) => a.uuid !== id); if (this.d.def === id) this.d.def = ''; if (this.d.active === id) this.d.active = (this.d.list[0] || {}).uuid || ''; this.save(); }
  removeAll() { this.mem.clear(); this.d = { active: '', def: '', list: [] }; this.save(); }
}
module.exports = { Accounts, dash };
