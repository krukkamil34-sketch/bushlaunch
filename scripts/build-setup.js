/* Buduje BushClient-Setup.exe: program → opis plików z sumami SHA-256 → instalator → latest.yml dla aktualizacji.
   Podpis cyfrowy: ustaw CSC_LINK (certyfikat .pfx) i CSC_KEY_PASSWORD, a electron-builder podpisze program i instalator. */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process'), C = require('../setup/core');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist'), pkg = require('../package.json'), app = path.join(dist, 'win-unpacked'), out = path.join(dist, 'setup-unpacked'), exe = path.join(dist, 'BushClient-Setup.exe');
const eb = (...a) => execFileSync(process.execPath, [require.resolve('electron-builder/cli.js'), '--win', ...a, '--x64', '--publish', 'never'], { cwd: root, stdio: 'inherit' });
(async () => {
  for (const f of [app, out, exe]) fs.rmSync(f, { recursive: true, force: true }); eb('dir');
  const p = pkg.build.publish[0]; fs.writeFileSync(path.join(app, 'resources', 'app-update.yml'), `provider: github\nowner: ${p.owner}\nrepo: ${p.repo}\nupdaterCacheDirName: bushclient-updater\n`);
  const M = await C.describe(app, pkg.version); fs.cpSync(app, out, { recursive: true }); fs.mkdirSync(path.join(out, 'resources', 'setup')); fs.writeFileSync(path.join(out, 'resources', 'setup', 'manifest.json'), JSON.stringify(M));
  eb('portable', '--prepackaged', out, '-c.portable.artifactName=BushClient-Setup.exe', '-c.portable.splashImage=assets/splash.bmp', '-c.portable.unpackDirName=true');
  const h = crypto.createHash('sha512'); for await (const b of fs.createReadStream(exe)) h.update(b); const sha = h.digest('base64'), size = fs.statSync(exe).size;
  fs.writeFileSync(path.join(dist, 'latest.yml'), `version: ${pkg.version}\nfiles:\n  - url: BushClient-Setup.exe\n    sha512: ${sha}\n    size: ${size}\npath: BushClient-Setup.exe\nsha512: ${sha}\nreleaseDate: '${new Date().toISOString()}'\n`);
  fs.rmSync(out, { recursive: true, force: true }); console.log(`\nGotowe: ${exe} (${Math.round(size / 1e6)} MB), plików: ${M.files.length}`);
})().catch((e) => { console.error(e); process.exit(1); });
