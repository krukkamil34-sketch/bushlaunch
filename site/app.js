/* Skąd strona bierze instalator. Zmiana repozytorium albo nazwy pliku: tylko tutaj. */
const REPO = 'krukkamil34-sketch/bushlaunch', FILE = 'BushClient-Setup.exe';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const dl = $$('[data-dl]'), say = (t) => $$('[data-warn]').forEach((e) => { e.textContent = t; e.hidden = !t; });
dl.forEach((a) => { a.href = `https://github.com/${REPO}/releases/latest/download/${FILE}`; });
$$('[data-repo]').forEach((a) => { a.href = `https://github.com/${REPO}${a.dataset.repo}`; });

/* Wersja, rozmiar i suma kontrolna prosto z ostatniego wydania na GitHubie */
let missing = false;
fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } }).then(async (r) => {
  if (r.status === 404) return none(); if (!r.ok) return; const j = await r.json(), f = (j.assets || []).find((x) => x.name === FILE); if (!f) return none();
  dl.forEach((a) => { a.href = f.browser_download_url; }); $$('[data-ver]').forEach((e) => { e.textContent = String(j.tag_name).replace(/^v/, ''); }); $$('[data-size]').forEach((e) => { e.textContent = `${Math.round(f.size / 1e6)} MB`; });
  const sha = /^sha256:([0-9a-f]{64})$/.exec(f.digest || ''); if (sha) { $('#sha').hidden = false; $('#sha .sha').textContent = sha[1]; }
}).catch(() => {});
function none() { missing = true; dl.forEach((a) => { a.setAttribute('aria-disabled', 'true'); a.lastChild.data = 'Już wkrótce'; }); $$('.meta').forEach((e) => { e.hidden = true; }); say('Instalator nie jest jeszcze dostępny. Pojawi się tutaj razem z pierwszym wydaniem.'); }
dl.forEach((a) => a.addEventListener('click', (e) => { if (missing) { e.preventDefault(); $('#pobierz').scrollIntoView(); } }));
if (!/Windows/.test(navigator.userAgent)) say('Bush Client działa tylko na Windows. Otwórz tę stronę na komputerze, na którym chcesz grać.');

/* Tło: świat 3D. Bez WebGL zostaje obraz. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, tall = () => innerWidth < 900 && innerHeight > innerWidth, root = document.documentElement;
let live = false; try { live = World.init($('#world'), { skin: 'img/skorka.png', calm }); } catch (e) { console.warn(e); } if (!live) { document.body.classList.add('flat'); $('#hud').hidden = true; $('#skiny').hidden = true; $$('a[href="#skiny"]').forEach((a) => { a.hidden = true; }); }

/* Kamera: każda sekcja ma swoje miejsce w świecie, między nimi płynnie zjeżdża w dół */
const secs = $$('[data-cam]'), marks = $$('.depth a'), stops = marks.map((a) => $(a.hash)); let keys = [], busy = false;
const measure = () => { keys = secs.map((e) => { const r = e.getBoundingClientRect(), [x, y, d, p] = (tall() && e.dataset.tall ? e.dataset.tall : e.dataset.cam).split(',').map(Number), t = r.top + scrollY; return { a: t + Math.min(0, (r.height - innerHeight) / 2), b: t + Math.max(0, r.height - innerHeight), x, y, d, p }; }); };
function scroll() {
  busy = false; const y = scrollY; $('.bar').classList.toggle('on', y > 60); let c = keys[0]; for (let i = 0; i < keys.length; i++) { const k = keys[i], n = keys[i + 1]; if (y >= k.a) c = k; if (n && y > k.b && y < n.a) { const q = (y - k.b) / (n.a - k.b), e = q * q * (3 - 2 * q); c = Object.fromEntries(['x', 'y', 'd', 'p'].map((f) => [f, k[f] + (n[f] - k[f]) * e])); break; } }
  if (c && c.y < 10) win1('dno'); if (live && c) World.aim({ x: c.x, y: c.y, d: c.d, p: c.p }); $('.depth output').textContent = `Y ${Math.round(c.y - 2)}`; let k = 0; stops.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.5) k = i; }); marks.forEach((a, i) => { a.classList.toggle('on', i === k); if (i === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
}
const tick = () => { if (!busy) { busy = true; requestAnimationFrame(scroll); } }; addEventListener('scroll', tick, { passive: true }); new ResizeObserver(() => { measure(); fit(); tick(); }).observe(document.body); addEventListener('resize', () => { measure(); fit(); tick(); });

/* Pamięć gościa: osiągnięcia i dźwięk zostają w tej przeglądarce */
const store = (() => { let d = {}; try { d = JSON.parse(localStorage.getItem('bush-strona') || '{}') || {}; } catch { /* brak pamięci */ } return { get: (k, v) => d[k] ?? v, set: (k, v) => { d[k] = v; try { localStorage.setItem('bush-strona', JSON.stringify(d)); } catch { /* brak pamięci */ } } }; })();
const CUP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v3h4v4c0 3-2 4-5 4-1 2-2 3-3 3v2h4v2H6v-2h4v-2c-1 0-2-1-3-3-3 0-5-1-5-4V6h4z"/></svg>';
const ACH = { blok: ['Pierwszy blok', 'Wykop dowolny blok'], gornik: ['Górnik', 'Wykop 25 bloków'], budowa: ['Budowniczy', 'Postaw 10 bloków'], skarb: ['Błysk złota', 'Znajdź ukryty skarb'], skarby: ['Poszukiwacz', 'Znajdź wszystkie 5 skarbów'], motywy: ['Podróżnik', 'Obejrzyj wszystkie 7 motywów'], skin: ['Nowe ubranie', 'Zmień skin postaci'], twardy: ['Twardszy od kilofa', 'Spróbuj wykopać bedrock'], dno: ['Do samego dna', 'Dojdź do portalu'], pokaz: ['Próba generalna', 'Uruchom launcher na stronie'] }, got = new Set(store.get('ach', []).filter((k) => k in ACH));
const paintAch = () => { $('#achN').textContent = got.size; $('#ach').setAttribute('aria-label', `Osiągnięcia: ${got.size} z ${Object.keys(ACH).length}`); $('#achL').innerHTML = Object.entries(ACH).map(([k, [n, d]]) => `<li class="${got.has(k) ? 'got' : ''}">${CUP}<b>${n}</b><span>${d}${got.has(k) ? ', zdobyte' : ''}</span></li>`).join(''); };
function win1(k) { if (got.has(k)) return; got.add(k); store.set('ach', [...got]); paintAch(); const e = document.createElement('div'); e.innerHTML = `${CUP}<b>${ACH[k][0]}</b><span>${got.size === Object.keys(ACH).length ? 'Masz komplet osiągnięć!' : ACH[k][1]}</span>`; $('#toast').append(e); setTimeout(() => e.remove(), 4200); play('win'); } paintAch(); $('#ach').addEventListener('click', () => $('#achD').showModal());

/* Dźwięki powstają w przeglądarce, bez plików */
let ac = null, sound = store.get('snd', true); const SND = { grass: [500, 0.13], leaf: [1500, 0.1], tuft: [2200, 0.07], flower: [2200, 0.07], dirt: [360, 0.14], path: [420, 0.14], stone: [950, 0.09], slate: [700, 0.11], cobble: [850, 0.1], obs: [500, 0.16], ore: [1300, 0.1], oresl: [1100, 0.1], log: [620, 0.1], plank: [720, 0.09], roof: [650, 0.1], glass: [4200, 0.14], crystal: [3600, 0.16], hard: [180, 0.12] };
function play(n) { if (!sound) return; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime, tone = (f, at, l, v, ty = 'square') => { const o = ac.createOscillator(), g = ac.createGain(); o.type = ty; o.frequency.value = f; g.gain.setValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + at + l); o.connect(g).connect(ac.destination); o.start(t + at); o.stop(t + at + l); };
  if (n === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.22, 0.035)); return; } if (n === 'gold') { [880, 1175, 1568].forEach((f, i) => tone(f, i * 0.06, 0.3, 0.05, 'triangle')); return; } if (n === 'jump') { tone(330, 0, 0.12, 0.04, 'triangle'); tone(495, 0.07, 0.12, 0.04, 'triangle'); return; }
  const [f, l] = SND[n] || SND.stone, b = ac.createBuffer(1, ac.sampleRate * l, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = 0.85 + Math.random() * 0.3; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 0.9; g.gain.value = 0.42; s.connect(q).connect(g).connect(ac.destination); s.start(); if (n === 'glass' || n === 'crystal' || n === 'ore') tone(f / 2, 0, 0.16, 0.02, 'sine'); } catch { /* bez dźwięku */ } }
const paintSnd = () => $('#snd').setAttribute('aria-pressed', sound); paintSnd(); $('#snd').addEventListener('click', () => { sound = !sound; store.set('snd', sound); paintSnd(); play('stone'); });

/* Kopanie, budowanie i skarby: kliknięcie w świat obok paneli */
const free = (e) => !e.target.closest('a,button,label,.pan,.win,header,footer,dialog,summary,.hud .slots'), mouse = matchMedia('(hover: hover)').matches, TOOLS = [['grass', 'Trawa'], ['stone', 'Kamień'], ['plank', 'Deski'], ['glass', 'Okno'], ['crystal', 'Kryształ'], ['lamp', 'Latarnia']]; let put = 0, hintT = 0;
const hint = (h) => { const d = $('#dug'); d.innerHTML = h; d.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => d.classList.remove('on'), 3500); }, plB = (n, a, b, c) => (n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c);
function act(x, y) { const r = World.hit(x, y); if (!r) return; if (r.what === 'hero') { hint('Cześć!'); play('jump'); return; } if (r.what === 'gold') { play('gold'); hint(`Skarby: <b>${r.gold} z 5</b>`); win1('skarb'); if (r.gold >= 5) win1('skarby'); return; } if (r.what === 'hard') { play('hard'); if (r.name === 'bed') { hint('Bedrocka nie ruszysz'); win1('twardy'); } return; } play(r.name); if (r.what === 'put') { hint(`Postawione: <b>${++put}</b>`); if (put >= 10) win1('budowa'); return; } hint(`Wykopane: <b>${r.dug}</b>`); win1('blok'); if (r.dug >= 25) win1('gornik'); }
if (live) {
  $('.slots').insertAdjacentHTML('beforeend', TOOLS.map(([k, n], i) => `<button data-tool="${k}" aria-pressed="false" title="${n} (${i + 2})" aria-label="Buduj: ${n}"><img src="${World.icon(k)}" alt=""></button>`).join('')); const T = $$('[data-tool]'), take = (b) => { World.tool(b.dataset.tool); T.forEach((x) => x.setAttribute('aria-pressed', x === b)); hint(b.dataset.tool ? `${b.title.replace(/ \(.*/, '')}: kliknij miejsce, żeby postawić` : 'Kliknij blok, żeby go wykopać'); }; T.forEach((b) => b.addEventListener('click', () => take(b)));
  addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,dialog')) return; const b = T[+e.key - 1]; if (b) take(b); }); $('#redo').addEventListener('click', () => { World.reset(); hint('Świat odbudowany'); play('stone'); });
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; World.move(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1, free(e) ? e.clientX : null, e.clientY); }, { passive: true }); addEventListener('click', (e) => { if (e.detail && free(e)) act(e.clientX, e.clientY); }); document.body.classList.toggle('digs', mouse); setTimeout(() => hint('Kliknij blok, żeby go wykopać'), 1500);
}

/* Przymierzalnia: gotowe skiny albo własny plik, który nie opuszcza przeglądarki */
const picks = $$('[data-skin]'), skinErr = (t) => { $('#skinE').textContent = t; $('#skinE').hidden = !t; }; let lastSkin = null;
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
function wear(img, slim) { lastSkin = img; $('#slim').checked = !!slim; World.dress(img, !!slim); skinErr(''); play('leaf'); }
async function fileSkin(f) { if (!f) return; const url = URL.createObjectURL(f); try { const i = await loadImg(url); if (i.width !== 64 || (i.height !== 64 && i.height !== 32)) { skinErr(`Ten obraz ma ${i.width}×${i.height}. Skin musi mieć 64×64 albo 64×32 pikseli.`); return; } const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); if (i.height === 32) { g.drawImage(i, 0, 16, 16, 16, 16, 48, 16, 16); g.drawImage(i, 40, 16, 16, 16, 32, 48, 16, 16); } wear(c, i.height === 64 && g.getImageData(54, 20, 1, 1).data[3] === 0); picks.forEach((x) => x.setAttribute('aria-pressed', false)); win1('skin'); } catch { skinErr('Nie udało się otworzyć pliku. Wybierz skin w formacie PNG.'); } finally { URL.revokeObjectURL(url); } }
picks.forEach((b) => b.addEventListener('click', async () => { picks.forEach((x) => x.setAttribute('aria-pressed', x === b)); wear(await loadImg(`img/${b.dataset.skin}.png`), 'slim' in b.dataset); win1('skin'); }));
$('#up').addEventListener('click', () => $('#skinf').click()); $('#skinf').addEventListener('change', (e) => { fileSkin(e.target.files[0]); e.target.value = ''; }); $('#slim').addEventListener('change', async (e) => wear(lastSkin || await loadImg('img/skorka.png'), e.target.checked));
const dz = $('#drop'); for (const n of ['dragover', 'dragleave', 'drop']) dz.addEventListener(n, (e) => { e.preventDefault(); dz.classList.toggle('over', n === 'dragover'); if (n === 'drop') fileSkin(e.dataTransfer.files[0]); });
$('#aWave').addEventListener('click', () => World.wave()); $('#aJump').addEventListener('click', () => { World.jump2(); play('jump'); }); $('#aTurn').addEventListener('click', () => World.turn(Math.PI / 2));

/* Sprawdzenie komputera: tylko to, co zdradza przeglądarka */
$('#pc').addEventListener('click', () => { const n = navigator, cores = n.hardwareConcurrency || 0, mem = n.deviceMemory || 0; let card = ''; try { const g = document.createElement('canvas').getContext('webgl'), x = g.getExtension('WEBGL_debug_renderer_info'); card = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); } catch { /* nie wiadomo */ } const nice = (/((?:NVIDIA |AMD |Intel\(R\) |Apple )[^,(]*?)(?: Direct3D| \(| OpenGL|,|$)/.exec(card) || [])[1] || '', strong = /RTX|GTX 1[06-9]|RX [5-9]\d{3}|RX\s?\d{4}|Arc/i.test(card), weak = /HD Graphics|UHD|SwiftShader|Basic Render|llvmpipe|GT \d{3}\b/i.test(card), m = strong && cores >= 6 && (!mem || mem >= 8) ? 'balanced' : weak || (cores && cores <= 4) || (mem && mem <= 4) ? 'extreme' : 'boost', name = { boost: 'Bush FPS Boost', extreme: 'Bush Extreme FPS', balanced: 'Bush Balanced' }[m], info = [nice && `karta ${nice.trim()}`, cores && `${cores} ${plB(cores, 'wątek', 'wątki', 'wątków')} procesora`, mem && (mem >= 8 ? 'co najmniej 8 GB pamięci' : `około ${mem} GB pamięci`)].filter(Boolean).join(', ');
  $$('.modes div').forEach((d) => d.classList.toggle('best', d.dataset.m === m)); const e = $('#pcR'); e.hidden = false; e.textContent = `${/Windows/.test(n.userAgent) ? '' : 'To nie jest Windows, więc launcher tu nie zadziała. '}${info ? `Widzę: ${info}. ` : 'Przeglądarka nie zdradza szczegółów. '}Zacznij od trybu ${name}. To wskazówka, dokładny wynik da test w launcherze.`; });

/* Motyw zmienia świat, kolor strony i pokaz launchera */
let theme = 'latarnia'; const seenT = new Set(['latarnia']); $$('.sw button').forEach((b) => b.addEventListener('click', () => { theme = b.dataset.n; seenT.add(theme); if (seenT.size === 7) win1('motywy'); play('leaf'); $$('.sw button').forEach((x) => x.setAttribute('aria-pressed', x === b)); root.style.setProperty('--accent', b.dataset.c); if (live) World.theme(theme); tell({ theme }); }));

/* Pokaz: prawdziwy interfejs launchera z przykładowymi danymi, wczytywany dopiero po kliknięciu */
const win = $('.win'); let frame = null, tabName = 'play'; const tell = (m) => frame && frame.contentWindow && frame.contentWindow.postMessage(m, '*');
function fit() { if (!frame) return; const w = win.clientWidth; if (innerWidth <= 620) { frame.style.cssText = ''; return; } frame.style.transform = `scale(${w / 1360})`; }
function start() { if (frame) return; $('.go p').textContent = 'Uruchamiam…'; $('.go button').hidden = true; frame = document.createElement('iframe'); frame.title = 'Pokaz launchera Bush Client'; frame.src = 'demo/index.html'; frame.addEventListener('load', () => { tell({ theme }); tell({ tab: tabName }); }); win.append(frame); fit(); }
addEventListener('message', (e) => { if (frame && e.source === frame.contentWindow && e.data && e.data.demo === 'ready') { win.classList.add('live'); win1('pokaz'); } });
$('.go button').addEventListener('click', start); $$('.pick [data-t]').forEach((b) => b.addEventListener('click', () => { tabName = b.dataset.t; $$('.pick [data-t]').forEach((x) => x.setAttribute('aria-pressed', x === b)); start(); tell({ tab: tabName }); }));
measure(); scroll(); if (live) World.jump();

$$('[data-open]').forEach((b) => b.addEventListener('click', () => $(b.dataset.open).showModal()));
$$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));
