/* Zużycie procesora i pamięci. Działa tylko wtedy, gdy ktoś patrzy na zakładkę Wydajność. */
const fs = require('fs');
const os = require('os');
const { spawn } = require('child_process');
const cpus = () => os.cpus().reduce((a, c) => { const t = Object.values(c.times).reduce((x, y) => x + y, 0); return [a[0] + t, a[1] + c.times.idle]; }, [0, 0]);
class Monitor {
  constructor(on) { this.on = on; this.timer = null; this.ps = null; this.game = null; }
  start(getPid) { this.stop(); this.getPid = getPid; this.prev = cpus(); this.last = null; this.timer = setInterval(() => this.tick(), 2000); this.tick(); }
  stop() { clearInterval(this.timer); this.timer = null; if (this.ps) { this.ps.kill(); this.ps = null; } this.game = null; }
  tick() {
    const c = cpus(), dt = c[0] - this.prev[0], load = dt ? Math.max(0, Math.min(100, 100 * (1 - (c[1] - this.prev[1]) / dt))) : 0; this.prev = c; const pid = this.getPid();
    if (!pid) { if (this.ps) { this.ps.kill(); this.ps = null; } this.game = null; this.last = null; } else if (process.platform === 'win32') this.win(pid); else this.linux(pid);
    this.on({ at: Date.now(), cpu: load, total: os.totalmem() / 1048576, free: os.freemem() / 1048576, game: this.game });
  }
  sample(bytes, sec) { const n = Date.now(), l = this.last; this.game = { ram: bytes / 1048576, cpu: l && n > l[0] ? Math.max(0, Math.min(100, ((sec - l[1]) / ((n - l[0]) / 1000) / os.cpus().length) * 100)) : 0 }; this.last = [n, sec]; }
  /* Jeden cichy PowerShell zamiast uruchamiania nowego co chwilę */
  win(pid) { if (this.ps && this.pid === pid) return; if (this.ps) this.ps.kill(); this.pid = pid; this.ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `while($p=Get-Process -Id ${Number(pid)} -ErrorAction SilentlyContinue){[Console]::WriteLine("$($p.WorkingSet64) $([math]::Round($p.TotalProcessorTime.TotalMilliseconds))");Start-Sleep -Seconds 2}`], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }); this.ps.on('error', () => { this.ps = null; }); this.ps.stdout.on('data', (d) => { const m = String(d).trim().split(/\r?\n/).pop().match(/^(\d+) (\d+)$/); if (m) this.sample(+m[1], m[2] / 1000); }); }
  linux(pid) { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' '); this.sample(+s[21] * 4096, (+s[11] + +s[12]) / 100); } catch { this.game = null; } }
}
const info = () => ({ cpu: ((os.cpus()[0] || {}).model || '').trim(), cores: os.cpus().length, total: Math.round(os.totalmem() / 1048576), os: `${os.version()} ${os.release()}`, arch: os.arch(), launcher: Math.round(process.memoryUsage().rss / 1048576) });
module.exports = { Monitor, info };
