/* Pomocnicze: pokazuje budowę klas gry potrzebnych klientowi (CI). node test/klasy.js wersja... */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const I = require('../engine/install'); const HOME = path.resolve('test-gry', 'mapy');
const sh = (c, a, o = {}) => { try { return execFileSync(c, a, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'], ...o }); } catch (e) { return String(e.stdout || ''); } };
const get = async (u) => Buffer.from(await (await fetch(u)).arrayBuffer());
(async () => {
  const man = await I.getManifest(HOME);
  for (let id of process.argv.slice(2)) {
    if (id === 'latest') id = man.latest.release; const v = await (await fetch(man.versions.find((x) => x.id === id).url)).json(), d = path.join(HOME, id); fs.mkdirSync(d, { recursive: true });
    console.log(`\n======== ${id}`);
    let names = {}; const m = v.downloads.client_mappings;
    const WANT = { 'net.minecraft.client.Camera': /setRotation|setup|update|align/, 'net.minecraft.world.entity.Entity': /\(double,double\)/, 'net.minecraft.client.Options': /cameraType|thirdPerson|CameraType/, 'net.minecraft.client.Minecraft': / (overlay|screen|setScreen|getOverlay|gui|pushGuiLayer)\b/, 'net.minecraft.client.gui.Gui': / (overlay|screen|setScreen|getOverlay)\b/, 'net.minecraft.client.gui.screens.LoadingOverlay': /currentProgress|fadeOutStart/, 'net.minecraft.client.gui.components.Button': /onPress/, 'net.minecraft.client.gui.components.Button$OnPress': /onPress/, 'net.minecraft.client.gui.components.AbstractWidget': /boolean (active|visible)|message/, 'net.minecraft.client.gui.screens.Screen': /children|renderables|minecraft/ };
    if (m) { let cur = null; for (const l of (await get(m.url)).toString().split('\n')) { if (l[0] !== ' ') { const c = l.split(' -> ')[0]; cur = WANT[c]; if (cur) console.log(l); } else if (cur && cur.test(l)) console.log(l); } }
    const jar = path.join(d, 'c.jar'); fs.writeFileSync(jar, await get(v.downloads.client.url)); sh('unzip', ['-qo', jar, '*.class', '-d', path.join(d, 'x')]);
    const x = path.join(d, 'x'), hit = sh('grep', ['-rl', 'menu.singleplayer', x]).trim().split('\n'); console.log('tytul:', hit.map((f) => path.relative(x, f)).join(' '));
    const jp = (c, n = 400) => sh('javap', ['-p', '-cp', x, c]).split('\n').slice(0, n).join('\n');
    if (m || !hit[0]) { if (!m) { const P = 'net.minecraft.'; for (const [c, re] of [['client.Camera', /Rotation|setup|update|align/], ['world.entity.Entity', /\(double, double\)/], ['client.Options', /cameraType|CameraType/], ['client.Minecraft', /verlay|Screen|Gui /], ['client.gui.Gui', /verlay|Screen/], ['client.gui.screens.LoadingOverlay', /currentProgress|fadeOut/], ['client.gui.components.Button', /nPress/], ['client.gui.components.AbstractWidget', /active|visible|message/], ['client.gui.screens.Screen', /children|renderables|minecraft/i]]) console.log(c + '\n' + jp(P + c, 2000).split('\n').filter((l) => re.test(l)).join('\n')); } continue; }
    const t = path.relative(x, hit[0]).replace('.class', '').replace(/\//g, '.'), tt = jp(t); console.log(tt); const sup = (tt.match(/extends (\S+)/) || [])[1]; const st = jp(sup); console.log(st);
    // Minecraft: typ pola ekranu, który ma pole typu ekran
    const types = [...new Set([...st.matchAll(/^\s+(?:\w+ )*?(\S+) \w+;$/gm)].map((q) => q[1]).filter((q) => fs.existsSync(path.join(x, q.replace(/\./g, '/') + '.class'))))]; for (const q of types) { const j = jp(q); if (new RegExp(`\\s${sup.replace(/\./g, '\\.')} \\w+;`).test(j) && j.includes(`static ${q} `)) { console.log('MC ' + j.split('\n').filter((l) => !/private static|lambda/.test(l)).join('\n')); const f = [...j.matchAll(/^\s+(?:\w+ )*?(\S+) \w+;$/gm)].map((z) => z[1]).filter((z) => fs.existsSync(path.join(x, z.replace(/\./g, '/') + '.class'))); for (const z of new Set(f)) { const u = jp(z); if (u.includes(`${z}(${q}, java.io.File)`)) console.log('OPCJE ' + u.split('\n').filter((l) => /;$/.test(l) && !/\(/.test(l)).join('\n')); let depth = [], c = z; while (c && c !== 'java.lang.Object' && depth.length < 9) { depth.push(c); c = (jp(c, 3).match(/class \S+ extends (\S+)/) || [])[1]; } if (depth.length >= 5) { console.log('GRACZ ' + depth.join(' < ')); console.log(jp(depth[depth.length - 1]).split('\n').filter((l) => /;$/.test(l) && !/\(/.test(l) || /\(float, float\)|\(double, double\)/.test(l)).join('\n')); } } } }
    const b = [...st.matchAll(/java\.util\.List<(\S+)>/g)].map((q) => q[1]); for (const q of new Set(b)) console.log('LISTA ' + jp(q, 60));
  }
})();
