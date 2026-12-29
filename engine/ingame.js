/* Bush Client w grze jest częścią launchera: nic nie trafia do folderu modów ani do profilu.
   Launcher trzyma pliki klienta u siebie i podaje je grze przy starcie. Dwie edycje:
   pełna – Minecraft 1.21.4 z Fabric (Fabric wczytuje plik wskazany w argumencie startowym);
   na każdą wersję – agent Javy, działa też w czystym Minecrafcie. */
const fs = require('fs'), path = require('path'), fp = fs.promises;
const { download } = require('./net');
const VERSION = '1.21.4', FILE = 'bush-client-w-grze.jar';
const supports = (p) => p.version === VERSION && p.loader === 'fabric';
const read = (f) => fp.readFile(f).catch((e) => { if (e.code === 'ENOENT') return null; throw e; });
/* Wersja 3.0 i 3.1 wkładała klienta do folderu modów. Usuwamy tylko ten jeden, własny plik. */
async function tidy(dir) { for (const f of [FILE, `${FILE}.disabled`, `${FILE}.tmp`]) await fp.rm(path.join(dir, 'mods', f), { force: true }); }
/* Java nie wczyta pliku z archiwum programu, więc kopiujemy go do folderu launchera */
async function unpack(root, name) { const src = await fp.readFile(path.join(__dirname, '..', 'assets', name)), to = path.join(root, 'tools', name), old = await read(to); if (!old || !old.equals(src)) { await fp.mkdir(path.dirname(to), { recursive: true }); await fp.writeFile(`${to}.tmp`, src); await fp.rename(`${to}.tmp`, to); } return to; }
const full = async (root) => `-Dfabric.addMods=${await unpack(root, 'bush-client-mod.jar')}`;
/* Java czyta plik ustawień agenta jako .properties, więc ukośniki trzeba podwoić */
const props = (o) => Object.entries(o).map(([k, v]) => `${k}=${String(v).replace(/\\/g, '\\\\').replace(/[\r\n]/g, ' ')}`).join('\n') + '\n';
/* Argument JVM uruchamiający edycję na każdą wersję. base – opis wersji od Mojang; z niego bierzemy oficjalne nazwy klas (jest od 1.14.4). */
async function agent(root, p, dir, base, file, lang, signal) {
  const to = await unpack(root, 'bush-any.jar');
  const m = base && base.downloads && base.downloads.client_mappings; let mappings = '';
  if (m) try { await download([{ url: m.url, path: file, sha1: m.sha1, size: m.size }], { signal }); mappings = file; } catch (e) { if (e.cancelled) throw e; if (fs.existsSync(file)) mappings = file; }
  const conf = path.join(root, 'tools', `bush-any-${p.id}.properties`); await fp.writeFile(conf, props({ version: p.version, dir, lang, mappings })); return `-javaagent:${to}=${conf}`;
}
module.exports = { agent, props, VERSION, FILE, supports, tidy, full };
