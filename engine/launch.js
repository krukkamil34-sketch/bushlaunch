/* Składa komendę startową gry i ją uruchamia. */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const I = require('./install'), { plain } = require('./ascii');

/* Dzieli tekst argumentów jak wiersz poleceń: spacje, a w cudzysłowie całość */
const split = (s) => (String(s || '').match(/(?:[^\s"]+|"[^"]*")+/g) || []).map((x) => x.replace(/"/g, ''));

async function command(root, id, p, auth, gameDir) {
  const v = await I.resolve(root, id), natives = await I.unpackNatives(root, v, id), assets = path.join(root, 'assets'), legacy = await I.legacyAssets(root, v, gameDir);
  const size = !p.fullscreen && p.width && p.height, cp = [...new Set([...v.libs.map((l) => l.path), I.paths(root, id).jar])];
  const vars = {
    auth_player_name: auth.name, auth_uuid: auth.uuid, auth_access_token: auth.token, auth_session: `token:${auth.token}:${auth.uuid}`, auth_xuid: auth.xuid || '0', clientid: auth.clientId || '0', user_type: 'msa', user_properties: '{}',
    version_name: id, version_type: 'Bush Client', game_directory: gameDir, assets_root: assets, game_assets: legacy, assets_index_name: (v.assetIndex && v.assetIndex.id) || v.assets || 'legacy',
    resolution_width: String(p.width), resolution_height: String(p.height), natives_directory: natives, launcher_name: 'BushClient', launcher_version: '2.1', library_directory: path.join(root, 'libraries'), classpath_separator: path.delimiter, classpath: cp.join(path.delimiter)
  };
  const fill = (s) => s.replace(/\$\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  const flat = (l) => l.flatMap((a) => (typeof a === 'string' ? [a] : I.allowed(a.rules, { has_custom_resolution: !!size }) ? [].concat(a.value) : [])).map(fill);
  const jvm = v.jvm ? flat(v.jvm) : [...(process.platform === 'win32' ? ['-XX:HeapDumpPath=MojangTricksIntelDriversForPerformance_javaw.exe_minecraft.exe.heapdump'] : []), `-Djava.library.path=${natives}`, '-cp', vars.classpath];
  if (v.jvm && !v.jvm.includes('-cp') && !v.jvm.includes('${classpath}')) jvm.push('-cp', vars.classpath);
  const game = v.minecraftArguments ? v.minecraftArguments.split(' ').map(fill) : v.game ? flat(v.game) : [];
  if (size && !game.includes('--width')) game.push('--width', String(p.width), '--height', String(p.height));
  if (p.fullscreen && !game.includes('--fullscreen')) game.push('--fullscreen');
  const log = v.logging && v.logging.client, extra = log ? [log.argument.replace('${path}', path.join(assets, 'log_configs', path.basename(log.file.id)))] : [];
  return { args: [`-Xms${p.ramMin}M`, `-Xmx${p.ramMax}M`, ...extra, ...split(p.jvm), ...(p.jvmExtra || []), ...jvm, v.mainClass, ...game, ...split(p.args), ...(p.extra || [])], major: I.needJava(v) };
}
/* Tryb okna z profilu ma pierwszeństwo przed tym, co gra zapamiętała */
async function windowMode(gameDir, full) { const f = path.join(gameDir, 'options.txt'); try { const t = await fs.promises.readFile(f, 'utf8'); await fs.promises.writeFile(f, /^fullscreen:/m.test(t) ? t.replace(/^fullscreen:.*$/m, `fullscreen:${full}`) : `${t.replace(/\n?$/, '\n')}fullscreen:${full}\n`); } catch { /* pierwsze uruchomienie */ } }

async function start(root, id, p, auth, gameDir, exe, on) {
  await fs.promises.mkdir(gameDir, { recursive: true }); await windowMode(gameDir, !!p.fullscreen);
  const { args } = await command(root, id, p, auth, gameDir);
  const run = await plain({ exe, args, cwd: gameDir });
  const child = spawn(run.exe, run.args, { cwd: run.cwd, windowsHide: false }); let log = [];
  const add = (d) => { const s = String(d).split(auth.token).join('***'); if (!s.trim()) return; log.push(...s.split(/\r?\n/).filter(Boolean)); log = log.slice(-60); };
  child.stdout.setEncoding('utf8'); child.stdout.on('data', (d) => add(p.meter ? p.meter.feed(d) : d)); child.stderr.on('data', add);
  await new Promise((ok, no) => { child.once('spawn', ok); child.once('error', () => no(new Error('Nie udało się uruchomić Javy. Sprawdź plik Javy w ustawieniach profilu.'))); });
  child.on('close', (code, sig) => on(code, log.join('\n'), sig));
  return child;
}
module.exports = { start, command, split };
