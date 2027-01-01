/* Nagrywa prawdziwą grę (oficjalne demo) do zapowiedzi: node nagranie/nagraj.js <wersja> <loader> <scena>. Filmy trafiają do dziennika jako tekst. */
const fs = require('fs'), path = require('path'), { execFileSync, spawn } = require('child_process');
const I = require('../engine/install'), Loaders = require('../engine/loaders'), Game = require('../engine/launch'), Ingame = require('../engine/ingame');
const [ver, loader, scene] = process.argv.slice(2), ROOT = path.resolve('test-gry', `${ver}-${loader}-${scene}`), HOME = path.join(ROOT, 'mc'), DIR = path.join(ROOT, 'inst'), full = loader === 'fabric' && ver === Ingame.VERSION;
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), sh = (c, ...a) => { try { return execFileSync(c, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 60000 }); } catch { return ''; } };
let log = '', win = '', ended = false, W = 854, H = 480; const until = async (re, s) => { for (let i = 0; i < s && !ended; i++) { if (re.test(log)) return true; await wait(1); } return re.test(log); };
const xd = (...a) => sh('xdotool', ...a.map(String)), key = async (k, d = 0.1) => { xd('keydown', k); await wait(d); xd('keyup', k); };
let cx = 400, cy = 300; const click = async (x, y) => { xd('mousemove', '--window', win, x, y); cx = x; cy = y; await wait(0.4); xd('click', 1); };
const run = (args) => new Promise((r) => { const p = spawn('xdotool', args.map(String), { stdio: 'ignore' }); p.on('close', r); });
// płynny ruch kursora w menu, jak ręką
const glide = async (x, y, t = 0.7) => { const n = Math.round(t * 50), a = [], sx = cx, sy = cy; for (let i = 1; i <= n; i++) { let k = i / n; k = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; a.push('mousemove', '--window', win, Math.round(sx + (x - sx) * k + Math.sin(k * Math.PI) * 8), Math.round(sy + (y - sy) * k), 'sleep', 0.016); } await run(a); cx = x; cy = y; }, press = async (fx, fy, t) => { await glide(fx * W, fy * H, t); await wait(0.15); xd('click', 1); };
const look = async (dx, dy, t) => { const n = Math.round(t * 50), a = []; let px = 0, py = 0; for (let i = 1; i <= n; i++) { const k = (1 - Math.cos(Math.PI * i / n)) / 2, x = Math.round(dx * k), y = Math.round(dy * k); a.push('mousemove_relative', '--', x - px, y - py, 'sleep', 0.016); px = x; py = y; } await run(a); };
const films = [], rec = async (name, f) => { const g = sh('xwininfo', '-id', win), n = (re) => +(g.match(re) || [0, 0])[1], x = n(/Absolute upper-left X:\s+(-?\d+)/), y = n(/Absolute upper-left Y:\s+(-?\d+)/), file = path.join(ROOT, `${name}.mkv`); const p = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'x11grab', '-draw_mouse', '1', '-framerate', '30', '-video_size', `${W}x${H}`, '-i', `:9.0+${x},${y}`, '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '14', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] }); await wait(0.6); await f(); await wait(0.3); p.stdin.write('q'); await new Promise((r) => p.on('close', r)); films.push([name, file]); console.log('nagrano', name, x, y); };
const size = async (w, h) => { xd('windowsize', win, w, h); xd('windowmove', win, 0, 0); await wait(3); W = w; H = h; };
const out = (t) => { let b = Buffer.from(t); while (b.length) try { b = b.subarray(fs.writeSync(1, b)); } catch (e) { if (e.code !== 'EAGAIN') throw e; execFileSync('sleep', ['0.02']); } };
const send = () => { for (const [n, f] of films) { const o = f.replace('.mkv', '.mp4'); sh('ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-pix_fmt', 'yuv420p', o); if (!fs.existsSync(o)) { console.log('brak', n); continue; } const b = fs.readFileSync(o).toString('base64'); console.log('ROZMIAR', n, b.length); for (let i = 0, k = 0; i < b.length; i += 60000, k++) out(`FILM ${scene}-${ver}-${n} ${k} ${b.slice(i, i + 60000)}\n`); } };
setTimeout(() => { console.log('PRZEKROCZONY CZAS\n' + log.split('\n').slice(-40).join('\n')); send(); process.exit(1); }, 14 * 60000).unref();
(async () => {
  fs.mkdirSync(DIR, { recursive: true }); const old = /^1\.(7|8|12)\./.test(ver); fs.writeFileSync(path.join(DIR, 'options.txt'), `pauseOnLostFocus:false\nonboardAccessibility:false\ntutorialStep:none\nguiScale:2\nrenderDistance:6\nsimulationDistance:5\nmaxFps:60\nautoJump:true\nlang:${old ? 'pl_PL' : 'pl_pl'}\nenableVsync:false\nfancyGraphics:true\ngraphicsMode:1\nmipmapLevels:0\nbobView:true\nfov:0.25\nsoundCategory_master:0.0\nskipMultiplayerWarning:true\n`);
  const signal = new AbortController().signal, ctx = { signal, at: () => () => {}, report: () => {} }, id0 = ver === 'latest' ? (await I.getManifest(HOME)).latest.release : ver, v = await I.vanilla(HOME, id0, ctx), need = I.needJava(v), exe = path.join(process.env[`JAVA_HOME_${I.mapJava(need)}_X64`] || process.env.JAVA_HOME, 'bin', 'java');
  let id = id0; if (loader !== 'vanilla') id = await Loaders.install(HOME, { loader, version: id0, loaderVersion: await Loaders.pick(loader, id0, signal) }, exe, ctx);
  const p = { id: 'film', version: id0, ramMin: 1024, ramMax: 4096, width: 854, height: 480, jvm: '', args: '', extra: ['--demo'], jvmExtra: full ? await Ingame.full(ROOT, '') : [await Ingame.agent(ROOT, { id: 'film', version: id0 }, DIR, await I.readJson(I.paths(HOME, id0).json), path.join(HOME, 'map.txt'), 'pl', signal, { user: 'Gracz', face: '' })] };
  const child = await Game.start(HOME, id, p, { name: 'Gracz', uuid: '00000000000000000000000000000001', token: '0' }, DIR, exe, (c) => { ended = true; console.log('koniec gry', c); }); for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { log += d; });
  await until(/Sound engine started|Starting up SoundSystem|textures-atlas/, 180); await wait(22); win = xd('getactivewindow').trim(); xd('windowmove', win, 0, 0); await wait(1);
  await click(210, 187); if (full) { await wait(8); for (let i = 0; i < 4 && !/integrated|Preparing start/i.test(log); i++) { await click(267, 445); await until(/integrated|Preparing start/i, 15); } } else if (!(await until(/integrated|Preparing start|logged in with/i, 25))) await click(427, 235);
  await until(/logged in with entity id/, 120); await wait(15); await key('Escape'); await wait(2);
  // licznik klatek wyłączamy: nagrywająca maszyna nie ma karty graficznej, więc jego wartość nic nie mówi
  const off = async () => { await key('62'); await wait(1.5); cx = 400; cy = 300; await press(.561, .29, .3); await wait(.6); await key('62'); await wait(1); };
  if (scene === 'menu') {
    await size(1280, 720); await wait(6); await off();
    await rec('moduly', async () => { await wait(1); await key('62'); await wait(1); cx = 640; cy = 400; await press(.561, .445, .8); await wait(.5); await press(.897, .597, .8); await wait(.5); await glide(.75 * W, .7 * H, .5); for (let i = 0; i < 5; i++) { xd('click', 5); await wait(.18); } await wait(.8); for (let i = 0; i < 5; i++) { xd('click', 4); await wait(.12); } await press(.373, .183, .6); await wait(.9); await press(.28, .183, .5); await wait(.8); });
    await rec('kosmetyki', async () => { await press(.09, .407, .6); await wait(1); await press(.617, .3, .7); await wait(.8); await press(.712, .3, .6); await wait(.8); await press(.807, .3, .5); await wait(1); });
    await rec('edytor', async () => { await press(.09, .321, .6); await wait(1.5); await press(.5, .5, .5); await wait(1.5); await key('Escape'); await wait(1); });
    await key('Escape'); await wait(1); await rec('hud', async () => { xd('keydown', 'w'); await look(500, 30, 2.5); await look(-300, -20, 2); xd('click', '--repeat', 6, '--delay', 130, 1); await look(-500, 0, 2.5); xd('keyup', 'w'); await key('s', .5); await key('a', .5); await wait(.5); });
  } else if (scene === 'start') {
    await size(540, 960); await wait(6); await off(); await key('F1'); await wait(1);
    await rec('freelook', async () => { await wait(.7); xd('keydown', 'Alt_L'); await wait(.4); await look(2400, 110, 6.5); xd('keyup', 'Alt_L'); await wait(1); });
    await rec('zoom', async () => { await wait(.8); xd('keydown', 'c'); await look(50, 0, 2); xd('keyup', 'c'); await wait(1); });
    await rec('spacer', async () => { xd('keydown', 'w'); await look(300, 30, 2.5); await look(-500, 0, 3); xd('keyup', 'w'); });
    await look(1200, 0, 1); await rec('freelook2', async () => { await wait(.5); xd('keydown', 'Alt_L'); await wait(.3); await look(-2400, 120, 6); xd('keyup', 'Alt_L'); await wait(.8); });
    await rec('bieg', async () => { xd('keydown', 'Control_L'); xd('keydown', 'w'); for (const d of [200, -300, 250]) { await look(d, 0, 1.6); await key('space'); } xd('keyup', 'w'); xd('keyup', 'Control_L'); });
  } else {
    await size(540, 960); await wait(6); await off();
    await rec('hud', async () => { xd('keydown', 'w'); await look(260, 10, 2); await look(-420, 0, 3); await look(200, 10, 2); xd('keyup', 'w'); }); await key('F1'); await wait(1);
    await rec('freelook', async () => { await wait(.6); xd('keydown', 'Alt_L'); await wait(.5); await look(1500, 120, 4.5); await look(-1300, -60, 3); xd('keyup', 'Alt_L'); await wait(.8); });
    await rec('zoom', async () => { await wait(.6); xd('keydown', 'c'); await look(60, -10, 1.6); await look(-40, 5, 1); xd('keyup', 'c'); await wait(1); });
    await rec('bieg', async () => { xd('keydown', 'Control_L'); xd('keydown', 'w'); for (const d of [350, -250, -450, 300, 500, -350]) await look(d, d / 40, 2.4); xd('keyup', 'w'); xd('keyup', 'Control_L'); });
    await look(1200, 0, 1); await rec('bieg2', async () => { xd('keydown', 'Control_L'); xd('keydown', 'w'); for (const d of [250, 300, -500, -200, 400]) await look(d, 0, 2.4); xd('keyup', 'w'); xd('keyup', 'Control_L'); });
  }
  child.kill('SIGKILL'); send(); process.exit(0);
})().catch((e) => { console.error(e); send(); process.exit(1); });
