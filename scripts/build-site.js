/* Wpisuje do site/index.html numer wersji, listę zmian i politykę prywatności z plików projektu. Uruchom: npm run site */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const { marked } = require(path.join(root, 'src/vendor/marked.js')), version = require('../package.json').version, out = path.join(root, 'site/index.html');
const fill = (h, id, md) => h.replace(new RegExp(`<!--${id}-->[\\s\\S]*?<!--/${id}-->`), () => `<!--${id}-->${marked.parse(md)}<!--/${id}-->`);
let h = fs.readFileSync(out, 'utf8').replace(/(<span data-ver>)[^<]*/g, `$1${version}`);
h = fill(h, 'zmiany', read('CHANGELOG.md')); const last = read('CHANGELOG.md').split(/^## /m).slice(1, 4).map((t) => { const [v, ...l] = t.trim().split('\n'); return `### Wersja ${v}\n${l.join('\n')}`; });
h = h.replace(/<!--nowe-->[\s\S]*?<!--\/nowe-->/, () => `<!--nowe-->${last.map((t) => `<div>${marked.parse(t)}</div>`).join('')}<!--/nowe-->`); h = fill(h, 'prywatnosc', read('PRYWATNOSC.md').replace(/^# .*\n/, '')); fs.writeFileSync(out, h); console.log(`Strona gotowa: site/index.html, wersja ${version}`);
