/* System motywów: gotowe motywy, sprawdzanie plików motywów i nakładanie wyglądu. Nie zna reszty launchera poza bieżącym motywem w U.theme. */
const FX = { blur: ['Rozmycie tła', 'Miękkie tło za kartami'], shadow: ['Cienie', 'Głębia pod kartami'], glow: ['Poświata', 'Światło przy aktywnych elementach'], border: ['Gradientowe obramowania', 'Na najważniejszych kartach'], motes: ['Drobinki w tle', 'Świetliki, śnieg, iskry – zależnie od sceny'], icons: ['Animowane ikony', 'Ruch ikon po najechaniu'] };
const ALLFX = { blur: true, shadow: true, glow: true, border: true, motes: true, icons: true };
const mk = (id, name, mode, accent, accent2, scene, x) => ({ id, name, mode, accent, accent2, scene, bg: '', dim: 46, intensity: 70, radius: 16, card: 'glass', fx: { ...ALLFX }, ...x });
const PRESETS = [
  mk('latarnia', 'Latarnia', 'dark', '#19f28d', '#14b8c4', 'photo'), mk('swit', 'Świt', 'light', '#e4572e', '#f2a541', 'dawn'), mk('wisnia', 'Wiśniowy gaj', 'light', '#c93a78', '#8a63d2', 'cherry'),
  mk('tajga', 'Tajga', 'light', '#1c6dd0', '#35b7c9', 'snow', { radius: 10 }), mk('glebina', 'Głębina', 'dark', '#35d6f2', '#2f7df6', 'ocean', { radius: 22 }), mk('nether', 'Nether', 'dark', '#ff7a2f', '#ffcf4a', 'nether', { radius: 6 }), mk('end', 'End', 'dark', '#d9a6ff', '#e6e8a0', 'end')
];
/* ---------- motyw ---------- */
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const still = () => !U.anim || calm.matches;
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/* Poprawia dowolny plik motywu do bezpiecznych wartości */
function cleanTheme(t) {
  const col = (c, d) => (/^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : d), P = PRESETS[0]; t = t && typeof t === 'object' ? t : {};
  const fx = {}; for (const k in FX) fx[k] = t.fx && k in t.fx ? !!t.fx[k] : true;
  return { id: String(t.id || uid()), name: String(t.name || 'Mój motyw').slice(0, 32), mode: t.mode === 'light' ? 'light' : 'dark', accent: col(t.accent, P.accent), accent2: col(t.accent2, P.accent2), scene: Scene.LIST.some((s) => s[0] === t.scene) ? t.scene : 'photo', bg: String(t.bg || ''), dim: clamp(t.dim, 0, 85, 46), intensity: clamp(t.intensity, 0, 100, 70), radius: clamp(t.radius, 0, 28, 16), card: ['glass', 'solid', 'outline'].includes(t.card) ? t.card : 'glass', fx };
}
const MOTE = { photo: [0, '', 60, -70], dawn: [1, '#fff6d8', 90, -20], cherry: [1, '#ff9fc8', 140, 190], snow: [1, '#ffffff', 50, 240], ocean: [0, '#c9f4ff', 10, -190], nether: [0, '#ffb347', 50, -230], end: [0, '#c77dff', -40, -90], custom: [0, '', 60, -80] };
let sceneRun = 0;
function applyLook() {
  const t = U.theme, R = document.documentElement, st = R.style, on = lum(t.accent) > 0.2 ? '#08110d' : '#ffffff', bg = t.mode === 'light' ? '#fbfdfc' : '#111917';
  let txt = t.accent; for (let i = 0; i < 20 && contrast(txt, bg) < 4.6; i++) txt = Scene.mix(txt, t.mode === 'light' ? '#000000' : '#ffffff', 0.1);
  R.dataset.mode = t.mode; R.dataset.card = t.card;
  for (const [k, v] of Object.entries({ accent: t.accent, accent2: t.accent2, 'on-accent': on, 'accent-text': txt, r: `${t.radius}px`, fx: t.intensity / 100, dim: `${t.dim}%`, spd: U.speed, z: U.scale / 100 })) st.setProperty(`--${k}`, v);
  for (const k in FX) R.toggleAttribute(`data-${k}`, !!t.fx[k] && t.intensity > 0);
  R.toggleAttribute('data-still', still());
  for (const v of [standV, skinV]) if (v) v.run(v.on, !still());
  if (standV) { standV.motion(still() ? '' : 'idle'); skinV.motion(still() ? '' : motion); }
  const mo = MOTE[t.scene], box = $('#motes'); box.innerHTML = '';
  if (t.fx.motes && !still()) { st.setProperty('--mote', mo[1] || t.accent); const n = Math.round(4 + t.intensity / 8), r = Math.random; box.innerHTML = Array.from({ length: n }, () => `<i style="left:${r() * 100}%;top:${mo[3] > 0 ? r() * 70 : 30 + r() * 70}%;--dx:${mo[2] * (0.4 + r())}px;--dy:${mo[3] * (0.5 + r())}px;--d:${(7 + r() * 9).toFixed(1)}s;--w:-${(r() * 14).toFixed(1)}s;--o:${(0.35 + r() * 0.5).toFixed(2)}"></i>`).join(''); }
  clearTimeout(applyLook.t); applyLook.t = setTimeout(drawBg, 30);
}
async function drawBg() {
  const t = U.theme, run = ++sceneRun, src = t.scene === 'custom' ? bgs[t.bg] : '';
  let r; try { r = await Scene.make(t.scene === 'custom' && !src ? 'dawn' : t.scene, t.accent2, t.fx.blur ? Math.round(2 + t.intensity / 12) : 0, src); } catch { return; }
  if (run !== sceneRun) return;
  const a = $('#bgSharp'), b = $('#bgBlur'); a.style.backgroundImage = `url("${r.sharp}")`; b.style.backgroundImage = `url("${r.blurred}")`; a.classList.toggle('pixel', r.pixel); b.classList.toggle('pixel', r.pixel && !t.fx.blur);
}

