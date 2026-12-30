/* Automatyczny FPS Boost: przy pierwszym pobraniu wersji instaluje ten sam zestaw modów i ustawień co zakładka FPS Boost, a potem raz na dobę go aktualizuje.
   Błąd nigdy nie blokuje gry: wtedy profil uruchamia się tak jak był. */
const fs = require('fs'), path = require('path'), Fps = require('./fps');
const DAY = 864e5, RETRY = 6 * 36e5;
const can = (p) => !p.pack && ['vanilla', 'fabric'].includes(p.loader);
/* Fabric działa od 1.14. Starsze wersje dostają same ustawienia grafiki. */
const fabricable = (v) => !Fps.below(v, '1.14');
class Auto {
  constructor(o) { Object.assign(this, o); }
  /* Zwraca opis zmiany do pokazania graczowi albo null */
  async run(id, c, { update = true, force = false } = {}) {
    let p = this.profiles.get(id); if (!p.auto || !can(p)) return null; const now = Date.now(), dir = this.profiles.dir(p), mode = Fps.MODES[p.fps ? p.fps.mode : 'boost'];
    const up = (d) => { p = this.profiles.update(id, d); }, save = (parts, note) => this.backups.create(id, parts, note, { signal: c.signal, report: c.at('pack') }), options = async () => { if (p.tuned) return; await Fps.setOptions(dir, p.version, mode.o, await this.data(p.version).catch(() => 0)); up({ tuned: true }); };
    if (!fabricable(p.version)) { if (p.tuned) return null; if (fs.existsSync(path.join(dir, 'options.txt'))) await save(['options'], 'Przed włączeniem FPS Boost'); await options(); return { kind: 'options' }; }
    const fresh = !p.fps || (p.fps.version && p.fps.version !== p.version); if (!fresh && !(update && now - (p.fps.checked || p.fps.at) > DAY)) return null; if (!force && now - p.tried < RETRY) return null;
    try {
      let off = p.fps ? await this.boost.off(p) : [], n = 0;
      if (!fresh) { c.at('fpsfind')({ percent: 20 }); const r = await this.boost.check(p); up({ fps: { ...p.fps, checked: now } }); if (!r.changes.length) return null; off = r.off; n = r.changes.length; }
      const had = (await fs.promises.readdir(path.join(dir, 'mods')).catch(() => [])).length > 0; if (had || fs.existsSync(path.join(dir, 'options.txt'))) await save(['settings', 'mods', 'config', 'options'], fresh ? 'Przed włączeniem FPS Boost' : 'Przed aktualizacją FPS Boost');
      const { spec, fps } = await this.build(p, c, off); up({ loader: 'fabric', loaderVersion: spec.loaderVersion, tried: 0, fps: { ...fps, mode: p.fps ? p.fps.mode : 'boost', latest: !!(p.fps && p.fps.latest), version: p.version, checked: now } }); await options();
      return { kind: fresh ? 'mods' : 'update', count: fresh ? fps.mods.length : n };
    } catch (e) { if (e.cancelled || (c.signal && c.signal.aborted)) throw e; this.log.error('automatyczny FPS Boost', e); up({ tried: now }); if (!fs.existsSync(path.join(dir, 'options.txt'))) await options().catch(() => 0); return { kind: 'fail', error: e.message }; }
  }
}
module.exports = { Auto, can, fabricable };
