/* Zbiera wyniki licznika klatek (tools/fps) z wyjścia gry i liczy średnią, najniższy FPS i 1% najwolniejszych klatek. */
const fs = require('fs'), path = require('path');
const TAG = 'BUSHFPS ', STEP = 1.05;
class Meter {
  constructor(on = () => {}) { this.on = on; this.buf = ''; this.hook = ''; this.world = 0; this.now = null; this.reset(); }
  reset() { this.n = 0; this.us = 0; this.min = 0; this.hist = {}; this.heap = 0; this.since = Date.now(); }
  /* Zwraca tekst bez linii licznika, żeby nie zaśmiecały dziennika gry */
  feed(chunk) { this.buf += chunk; const l = this.buf.split('\n'); this.buf = l.pop(); if (this.buf.length > 1e5) this.buf = ''; return l.filter((x) => { const i = x.indexOf(TAG); if (i < 0) { this.log(x); return true; } this.line(x.slice(i + TAG.length).trim()); return false; }).join('\n'); }
  /* Pomiar sesji zaczyna się w świecie: menu i wczytywanie zafałszowałyby wynik */
  log(x) { if (/logged in with entity id|Connecting to [^\s,]+, \d+/.test(x)) { this.world = Date.now(); this.reset(); } else if (/Stopping (singleplayer )?server|Stopping!/.test(x)) this.world = 0; }
  line(s) {
    if (s.startsWith('hook ')) { this.hook = s.slice(5); return; } const m = s.match(/^(\d+) (\d+) (\d+) (\d+) ([\d:,]*)$/); if (!m) return; const n = +m[1], us = +m[2], fps = us ? (n * 1e6) / us : 0;
    this.now = { fps, heap: +m[4], at: Date.now() }; if (this.world && Date.now() - this.world > 5000) { this.n += n; this.us += us; this.min = this.min ? Math.min(this.min, fps) : fps; this.heap = Math.max(this.heap, +m[4]); for (const p of m[5].split(',')) { const [b, c] = p.split(':'); if (c) this.hist[b] = (this.hist[b] || 0) + +c; } } this.on(this.view());
  }
  view() {
    let low = 0; if (this.n) { let left = Math.max(1, Math.floor(this.n / 100)); const need = left; let sum = 0; for (const b of Object.keys(this.hist).map(Number).sort((a, c) => c - a)) { const k = Math.min(left, this.hist[b]); sum += k * STEP ** b; left -= k; if (!left) break; } low = (1e6 * need) / sum; }
    return { fps: this.now ? this.now.fps : 0, heap: this.now ? this.now.heap : 0, avg: this.us ? (this.n * 1e6) / this.us : 0, min: this.min, low, peak: this.heap, sec: this.us / 1e6, world: !!this.world, hook: this.hook };
  }
}
/* Java nie wczyta pliku z archiwum programu, więc kopiujemy go obok */
function agent(root) { const src = path.join(__dirname, '..', 'assets', 'bush-fps.jar'), to = path.join(root, 'tools', 'bush-fps.jar'), b = fs.readFileSync(src); let same = false; try { same = fs.readFileSync(to).equals(b); } catch { /* pierwszy raz */ } if (!same) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, b); } return `-javaagent:${to}`; }
module.exports = { Meter, agent };
