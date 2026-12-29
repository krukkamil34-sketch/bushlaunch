/* Jeden program, trzy role: launcher, instalator (gdy obok leży opis plików instalatora) i deinstalator (--uninstall). */
const fs = require('fs'), path = require('path');
const isSetup = fs.existsSync(path.join(process.resourcesPath || '', 'setup', 'manifest.json'));
if (isSetup || process.argv.includes('--uninstall')) require('./setup/main'); else require('./main');
