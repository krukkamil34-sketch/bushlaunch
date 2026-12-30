/* Sceny w tle: rysowane raz w niskiej rozdzielczości, więc nie obciążają komputera podczas używania. */
const Scene = (() => {
  const W = 480, H = 270, B = 5; // B = bok "bloku" w pikselach sceny
  const LIST = [
    ['photo', 'Latarnia'], ['dawn', 'Świt nad lasem'], ['cherry', 'Wiśniowy gaj'], ['snow', 'Śnieżna tajga'],
    ['ocean', 'Głębina'], ['nether', 'Nether'], ['end', 'End'], ['custom', 'Własne tło']
  ];
  const DEF = {
    dawn: { sky: ['#5b8fc4', '#9cc3da', '#f6d9a8', '#f7b27a'], sun: ['#fff4cf', 372, 150, 26], far: ['#93a9b5', '#6f8f8c'], near: ['#5f9a4a', '#6d4c33'], front: ['#3f7a36', '#4b3423'], leaf: ['#3d7a35', '#4f9440'], stars: 0 },
    cherry: { sky: ['#8fb7e6', '#c2d3f0', '#f3d7e6', '#fbe3e4'], sun: ['#fffdf0', 110, 70, 20], far: ['#b9aecb', '#a58fb0'], near: ['#86b65b', '#7a5a45'], front: ['#6ba048', '#5d4435'], leaf: ['#f0a0c4', '#fbc4da'], stars: 0 },
    snow: { sky: ['#6f9bc8', '#a3c4de', '#d5e4ee', '#edf2f4'], sun: ['#ffffff', 352, 62, 18], far: ['#b4c8d8', '#9fb4c6'], near: ['#eef4f8', '#8796a4'], front: ['#ffffff', '#74838f'], leaf: ['#2f5a4c', '#dfeaf0'], stars: 0 },
    ocean: { sky: ['#1c7fa6', '#125f8a', '#0c4168', '#072844'], sun: null, far: ['#0d4a70', '#0a3d60'], near: ['#0f5b6e', '#0a3850'], front: ['#c2a878', '#6f6553'], leaf: ['#1f8f63', '#e0568a'], stars: 0 },
    nether: { sky: ['#240808', '#3d0d0b', '#661a10', '#93300f'], sun: null, far: ['#3b0f0e', '#300b0b'], near: ['#6b1f1c', '#4a1312'], front: ['#821f1f', '#3c0e0e'], leaf: ['#ff9d2e', '#ffd257'], stars: 0 },
    end: { sky: ['#0b0713', '#150d24', '#21153a', '#2d1f4a'], sun: null, far: ['#5d5876', '#3f3b57'], near: ['#d9dc9e', '#a4a774'], front: ['#e6e8ad', '#8d9064'], leaf: ['#160f22', '#c77dff'], stars: 170 }
  };
  const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const shade = (c, k) => mix(c, k < 0 ? '#000000' : '#ffffff', Math.abs(k));

  function paint(kind, tint) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), d = DEF[kind] || DEF.dawn, R = rng(kind.length * 977 + kind.charCodeAt(0) * 31);
    const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, w, h); };
    // niebo – pasy z przejściem w kratkę
    const sky = d.sky.map((s) => mix(s, tint, 0.1)), N = 24, bh = Math.ceil(H / N);
    const at = (t) => { const p = Math.min(0.999, Math.max(0, t)) * (sky.length - 1), i = p | 0; return mix(sky[i], sky[i + 1], p - i); };
    for (let i = 0; i < N; i++) {
      px(0, i * bh, W, bh, at(i / N));
      if (i) { g.fillStyle = at((i - 1) / N); for (let x = 0; x < W; x += 4) g.fillRect(x + (i % 2) * 2, i * bh, 2, 2); }
    }
    for (let i = 0; i < d.stars; i++) { g.globalAlpha = 0.25 + R() * 0.7; px(R() * W, R() * H * 0.8, R() > 0.92 ? 2 : 1, 1, '#ffffff'); }
    g.globalAlpha = 1;
    if (d.sun) { const [col, x, y, r] = d.sun; for (const [k, a] of [[2.6, 0.12], [1.7, 0.2], [1, 1]]) { g.globalAlpha = a; px(x - r * k, y - r * k, r * k * 2, r * k * 2, col); } g.globalAlpha = 1; }
    // chmury
    if (['dawn', 'cherry', 'snow'].includes(kind)) for (let i = 0; i < 9; i++) {
      const x = R() * W - 30, y = 14 + R() * 78, w = 30 + R() * 60; g.globalAlpha = 0.55; px(x, y, w, 6, '#ffffff'); px(x + 10, y - 5, w * 0.55, 5, '#ffffff'); g.globalAlpha = 0.16; px(x, y + 6, w, 3, '#40506a'); g.globalAlpha = 1;
    }
    if (kind === 'ocean') for (let i = 0; i < 7; i++) { const x = 30 + i * 68 + R() * 20; g.globalAlpha = 0.07; g.fillStyle = '#d6f6ff'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 26, 0); g.lineTo(x - 44, 220); g.lineTo(x - 96, 220); g.fill(); g.globalAlpha = 1; }

    const ridge = (base, amp, freq, seed) => { const o = []; for (let x = 0; x <= W / B; x++) { const v = Math.sin(x * freq + seed) * 0.5 + Math.sin(x * freq * 2.3 + seed * 2) * 0.3 + Math.sin(x * freq * 5.1 + seed * 3) * 0.2; o.push(Math.round((base - v * amp) / B) * B); } return o; };
    const land = (hs, top, body, detail) => hs.forEach((y, i) => {
      for (let yy = y; yy < H; yy += B) {
        const k = yy === y ? top : yy === y + B && R() > 0.5 ? top : body;
        px(i * B, yy, B, B, detail ? shade(k, (R() - 0.5) * detail) : k);
        if (detail && R() > 0.6) px(i * B + ((R() * 4) | 0), yy + ((R() * 4) | 0), 1, 1, shade(k, -0.22));
      }
    });
    if (kind === 'end') { // latające wyspy i obsydianowe filary
      for (const [cx, cy, w] of [[70, 120, 46], [200, 86, 26], [330, 128, 38]]) for (let y = 0; y < w / 2; y += B) for (let x = -w + y * 1.7; x < w - y * 1.7; x += B) px(cx + x, cy + y, B, B, shade(y ? d.far[1] : d.far[0], (R() - 0.5) * 0.12));
      for (const [x, h, w] of [[250, 128, 20], [296, 96, 15], [410, 150, 25], [150, 82, 15]]) { for (let y = 0; y < h; y += B) for (let k = 0; k < w; k += B) px(x + k, 214 - h + y, B, B, shade(d.leaf[0], R() * 0.1)); px(x + w / 2 - 3, 214 - h - 9, 6, 6, d.leaf[1]); g.globalAlpha = 0.25; px(x + w / 2 - 7, 214 - h - 13, 14, 14, d.leaf[1]); g.globalAlpha = 1; }
      land(ridge(212, 8, 0.05, 2), d.near[0], d.near[1], 0.1); land(ridge(244, 6, 0.08, 5), d.front[0], d.front[1], 0.12);
      return c;
    }
    land(ridge(150, 34, 0.07, 1.4), mix(d.far[0], tint, 0.08), mix(d.far[0], tint, 0.08));
    land(ridge(172, 20, 0.1, 4.2), mix(d.far[1], tint, 0.08), mix(d.far[1], tint, 0.08));
    if (kind === 'nether') { // strop, wodospady lawy i jezioro
      ridge(34, 18, 0.13, 3).forEach((y, i) => { for (let yy = 0; yy < y; yy += B) px(i * B, yy, B, B, shade(d.near[1], (R() - 0.5) * 0.18)); });
      for (const [x, w] of [[132, 10], [330, 15]]) for (let y = 24; y < 204; y += B) for (let k = 0; k < w; k += B) px(x + k, y, B, B, R() > 0.6 ? d.leaf[1] : d.leaf[0]);
      for (let y = 200; y < H; y += B) for (let x = 0; x < W; x += B) px(x, y, B, B, mix('#ff6a13', d.leaf[1], R() * 0.6));
      land(ridge(214, 26, 0.09, 0.4).map((y, i) => (i > 34 && i < 60 ? H : y)), d.near[0], d.near[1], 0.2);
      land(ridge(252, 9, 0.12, 7), d.front[0], d.front[1], 0.2);
      return c;
    }
    const mid = ridge(200, 14, 0.09, 0.8), front = ridge(240, 9, 0.07, 6);
    const round = (x, y) => { for (let k = 0; k < 4; k++) px(x, y - k * B, B, B, '#5a4030'); for (let a = -3; a <= 3; a++) for (let b = 0; b < 4; b++) if (Math.abs(a) + (b === 3 ? 1 : 0) + (b === 0 ? 1 : 0) <= 3) px(x + a * B, y - (4 + b) * B, B, B, shade(d.leaf[R() > 0.45 ? 0 : 1], (R() - 0.6) * 0.2)); };
    const spruce = (x, y) => { px(x, y - B, B, B * 2, '#4a3527'); for (let k = 0; k < 8; k++) { const w = Math.max(0, Math.round((8 - k) / 2.6) - (k % 2)); for (let a = -w; a <= w; a++) px(x + a * B, y - (k + 2) * B, B, B, k % 2 && R() > 0.35 ? d.leaf[1] : shade(d.leaf[0], R() * 0.1)); } };
    const kelp = (x, y) => { const h = 4 + R() * 12; for (let k = 0; k < h; k++) px(x + (k % 2) * 2, y - k * B, 3, B, shade(d.leaf[0], (R() - 0.5) * 0.3)); };
    const coral = (x, y) => { const col = [d.leaf[1], '#f2a93b', '#8b5bd6'][(R() * 3) | 0]; for (let a = -1; a <= 1; a++) for (let b = 0; b < 3; b++) if (R() > 0.25) px(x + a * B, y - (b + 1) * B, B, B, shade(col, (R() - 0.5) * 0.25)); };
    const plant = (hs, n, f) => { for (let i = 0; i < n; i++) { const k = (R() * hs.length) | 0; f(k * B, hs[k]); } };
    const tree = kind === 'snow' ? spruce : round;
    if (kind === 'ocean') { land(mid, d.near[0], d.near[1], 0.1); plant(mid, 26, kelp); land(front, d.front[0], d.front[1], 0.14); plant(front, 18, coral); plant(front, 16, kelp); return c; }
    plant(mid, 15, tree); land(mid, d.near[0], d.near[1], 0.12);
    plant(front, 6, tree); land(front, d.front[0], d.front[1], 0.14);
    return c;
  }

  const toCanvas = (img, w) => { const c = document.createElement('canvas'); c.width = w; c.height = Math.round((w * img.height) / img.width); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c; };
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const cache = {};
  /* Zwraca ostre tło i jego gotową, rozmytą kopię. Dzięki kopii panele nie muszą rozmywać obrazu w każdej klatce. */
  async function make(kind, tint, blur, customSrc) {
    const key = [kind, tint, blur, customSrc ? customSrc.length + customSrc.slice(-40) : ''].join('|');
    if (cache.key === key) return cache.val;
    let src, sharp, pixel = false;
    if (kind === 'photo' || (kind === 'custom' && customSrc)) {
      sharp = kind === 'photo' ? window.BUSH_HERO : customSrc;
      src = await load(sharp);
    } else { src = paint(kind === 'custom' ? 'dawn' : kind, tint); sharp = src.toDataURL(); pixel = true; }
    const small = toCanvas(src, 480), out = document.createElement('canvas'); out.width = 480; out.height = small.height;
    const g = out.getContext('2d'); g.drawImage(small, 0, 0);
    if (blur) { g.filter = `blur(${blur}px)`; g.drawImage(small, -blur * 2, -blur * 2, out.width + blur * 4, out.height + blur * 4); }
    let blurred = sharp;
    if (blur) blurred = out.toDataURL('image/jpeg', 0.85);
    cache.key = key; cache.val = { sharp, blurred, pixel };
    return cache.val;
  }
  const thumb = (kind, tint) => (kind === 'photo' ? window.BUSH_HERO : paint(kind, tint).toDataURL());
  return { LIST, make, thumb, mix };
})();
