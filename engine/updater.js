/* Aktualizacje Bush Client z GitHub Releases. Pobrany plik jest sprawdzany sumą SHA-512 z opisu wydania. */
class Updater {
  constructor({ make, version, repo, portable, packaged, log, onState, beforeInstall }) { Object.assign(this, { make, version, repo, portable, packaged, log, onState, beforeInstall }); this.s = { state: packaged ? 'idle' : 'dev', version, latest: '', notes: '', percent: 0, speed: 0, error: '', checked: 0, portable: !!portable, page: `https://github.com/${repo}/releases/latest` }; }
  set(d) { this.s = { ...this.s, ...d }; this.onState(this.s); }
  init() {
    if (this.u) return this.u; const u = (this.u = this.make()); u.autoDownload = false; u.disableDifferentialDownload = true; u.autoInstallOnAppQuit = true; u.allowDowngrade = false; u.allowPrerelease = false; u.logger = { info: (m) => this.log.info('aktualizacje:', String(m)), warn: (m) => this.log.info('aktualizacje:', String(m)), error: (m) => this.log.error('aktualizacje:', String(m)), debug() {} };
    u.on('download-progress', (p) => this.set({ state: 'downloading', percent: p.percent, speed: p.bytesPerSecond })); u.on('update-downloaded', () => this.set({ state: 'ready', percent: 100 })); u.on('error', () => {}); return u;
  }
  notes(n) { return (Array.isArray(n) ? n.map((x) => `<h3>${x.version}</h3>${x.note || ''}`).join('') : String(n || '')).slice(0, 40000); }
  async check(auto) {
    if (!this.packaged || ['checking', 'downloading', 'ready'].includes(this.s.state)) return this.s; this.set({ state: 'checking', error: '' });
    try {
      const r = await this.init().checkForUpdates(), i = r && r.updateInfo; const fresh = r && (r.isUpdateAvailable ?? i.version !== this.version);
      this.set(fresh ? { state: 'available', latest: i.version, notes: this.notes(i.releaseNotes), checked: Date.now() } : { state: 'none', latest: i ? i.version : this.version, checked: Date.now() }); if (fresh && auto && !this.portable) await this.download();
    } catch (e) { const c = String(e.code || ''), t = String(e.message || e); if (/NO_PUBLISHED|LATEST_VERSION_NOT_FOUND|CHANNEL_FILE_NOT_FOUND/.test(c) || /\b404\b/.test(t)) this.set({ state: 'none', latest: '', checked: Date.now(), error: '' }); else this.fail(e, 'Nie udało się sprawdzić aktualizacji. Sprawdź internet i spróbuj ponownie.'); }
    return this.s;
  }
  fail(e, text) { this.log.error('aktualizacja', e); this.set({ state: 'error', error: /sha512 checksum mismatch/i.test(String(e && e.message)) ? 'Pobrany plik nie zgadza się z sumą kontrolną, więc został odrzucony. Spróbuj ponownie.' : text }); }
  async download() { if (this.portable || !this.u || !this.s.latest) return this.s; this.set({ state: 'downloading', percent: 0, error: '' }); try { await this.u.downloadUpdate(); if (this.s.state !== 'ready') this.set({ state: 'ready', percent: 100 }); } catch (e) { this.fail(e, 'Pobieranie aktualizacji nie powiodło się. Spróbuj ponownie.'); } return this.s; }
  install() { if (this.s.state !== 'ready') return; this.beforeInstall(); this.u.quitAndInstall(false, true); }
}
module.exports = { Updater };
