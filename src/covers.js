/* Okładki aktualności: izometryczne bloki w fioletowej palecie. Rysowane raz, dopiero gdy karta jest potrzebna. */
const Cover = (() => {
  const W = 480, H = 270, K = 2, N = 8, V = '#8b5cf6', VL = '#c4a8ff', INK = '#f3eeff';
  const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (s) => [...String(s)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) | 0;
  /* Materiał: [góra, bok, ile rzędów góry zachodzi na bok, kontrast ziarna, świeci] */
  const MAT = {
    grass: ['#5fae5a', '#6f4d3a', 2, 0.16], dirt: ['#7d5844', '#6f4d3a', 0, 0.2], stone: ['#8d8aa3', '#77748d', 0, 0.16], cobble: ['#817e98', '#696682', 0, 0.34], wood: ['#c39a63', '#a87f4d', 0, 0.12],
    sand: ['#e3cf9b', '#cdb67f', 0, 0.1], dark: ['#3a2d5e', '#2b2148', 0, 0.16], violet: ['#a988ff', '#7d55ea', 0, 0.12, 1], lava: ['#ffb14a', '#f0752c', 0, 0.3, 1], basalt: ['#5a3440', '#45262f', 0, 0.22],
    ice: ['#a9d4ff', '#7fb2ee', 0, 0.12, 1], leaf: ['#4c9150', '#3b7842', 0, 0.36], log: ['#8a6a48', '#5b4330', 0, 0.2], snow: ['#f1f3ff', '#cfd4ee', 0, 0.06], steel: ['#d8d6ea', '#b4b0cf', 0, 0.06], gold: ['#ffd36b', '#e0a63c', 0, 0.12]
  };
  function make(kind, seed) {
    const c = document.createElement('canvas'); c.width = W * K; c.height = H * K; const g = c.getContext('2d'), R = rng(hash(kind + seed)), base = () => g.setTransform(K, 0, 0, K, 0, 0), sh = (h, k) => Scene.mix(h, k < 0 ? '#0a0418' : '#ffffff', Math.abs(k)); base();
    const rect = (x, y, w, h, r, f, a = 1) => { g.globalAlpha = a; g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.globalAlpha = 1; };
    const glow = (x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, `${col}00`); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
    const line = (p, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    const text = (s, x, y, size, col, al = 'center') => { g.font = `700 ${size}px Unbounded, sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
    const map = (rows, x, y, u, pal) => rows.forEach((r, j) => [...r].forEach((k, i) => { if (pal[k]) { g.fillStyle = pal[k]; g.fillRect(x + i * u, y + j * u, u + 0.3, u + 0.3); } }));
    const face = (ox, oy, ux, uy, vx, vy, col, k, grain, cap, capCol) => { g.setTransform((K * ux) / N, (K * uy) / N, (K * vx) / N, (K * vy) / N, K * ox, K * oy); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = cap && j < cap + (R() > 0.5 ? 1 : 0) ? capCol : col; g.fillStyle = sh(q, Math.max(-0.9, Math.min(0.9, k + (R() - 0.5) * grain))); g.fillRect(i, j, 1.08, 1.08); } base(); };
    const cube = (x, y, s, m, h = 1) => { const [t, b, cap, gr, lit] = MAT[m], z = s * 1.08 * h; face(x - s, y + s / 2, s, s / 2, 0, z, b, lit ? -0.06 : -0.12, gr, cap, t); face(x, y + s, s, -s / 2, 0, z, b, lit ? -0.24 : -0.38, gr, cap, t); face(x, y, s, s / 2, -s, s / 2, t, lit ? 0.12 : 0.04, gr); };
    /* Zestaw bloków [x, y, wysokość, materiał]; dalsze rysujemy pierwsze */
    const build = (list, ox, oy, s) => list.slice().sort((a, b) => a[0] + a[1] - b[0] - b[1] || a[2] - b[2]).forEach(([x, y, z, m]) => cube(ox + (x - y) * s, oy + ((x + y) * s) / 2 - z * s * 1.08, s, m));
    const slab = (n, m) => Array.from({ length: n * n }, (_, i) => [i % n, (i / n) | 0, 0, m]);
    const win = (x, y, w, h, title) => { rect(x + 3, y + 8, w, h, 9, '#07030f', 0.4); rect(x, y, w, h, 9, '#1d1436', 0.97); g.strokeStyle = 'rgba(196,168,255,.34)'; g.lineWidth = 1; g.beginPath(); g.roundRect(x, y, w, h, 9); g.stroke(); if (title) { rect(x + 11, y + 11, 34, 5, 2.5, VL, 0.9); rect(x + w - 19, y + 11, 8, 5, 2.5, VL, 0.35); } };
    const tree = (x, y, z, s) => [[x, y, z, 'log'], [x, y, z + 1, 'log'], [x, y, z + 2, 'leaf'], [x, y, z + 3, 'leaf'], ...s.map(([a, b]) => [x + a, y + b, z + 2, 'leaf'])];

    // wspólne tło: wieczorne niebo, gwiazdy, wzgórza
    const sky = g.createLinearGradient(0, 0, W * 0.35, H); sky.addColorStop(0, '#150c2b'); sky.addColorStop(0.55, '#2a1a52'); sky.addColorStop(1, '#43287c'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { g.globalAlpha = 0.15 + R() * 0.5; g.fillStyle = INK; const q = R() > 0.85 ? 2 : 1.2; g.fillRect(R() * W, R() * H * 0.6, q, q); } g.globalAlpha = 1;
    glow(W * 0.5, H * 0.52, 200, V, 0.5);
    for (const [y0, am, col, f] of [[182, 26, '#24164a', 0.06], [214, 16, '#1b1038', 0.1]]) { const p = R() * 9; for (let x = 0; x < W; x += 8) { const y = Math.round((y0 - (Math.sin(x * f * 0.25 + p) * 0.6 + Math.sin(x * f * 0.7 + p * 2) * 0.4) * am) / 8) * 8; g.fillStyle = col; g.fillRect(x, y, 8, H - y); } }

    const art = {
      home() {
        build(slab(4, 'dark'), 240, 158, 38); win(46, 50, 150, 96, 1); win(176, 88, 176, 112, 1); win(322, 46, 104, 78, 1);
        [26, 40, 33, 52, 44, 60].forEach((h, i) => rect(62 + i * 20, 134 - h, 11, h, 3, i === 5 ? VL : V, i === 5 ? 1 : 0.75));
        line([[194, 168], [218, 150], [238, 158], [262, 128], [286, 140], [310, 118], [334, 124]], 4, VL); for (const y of [186]) for (let i = 0; i < 3; i++) rect(194 + i * 46, y - 3, 38, 5, 2.5, INK, 0.18);
        [10, 18, 27, 37].forEach((h, i) => rect(346 + i * 15, 110 - h, 9, h, 2, i < 3 ? '#7ee0a8' : INK, i < 3 ? 1 : 0.2));
      },
      accounts() {
        const head = (hair, skin, eye) => ({ h: hair, s: skin, e: eye, w: '#ffffff' }), F = ['hhhhhhhh', 'hhhhhhhh', 'hsssssssh'.slice(0, 8), 'ssssssss', 'swesswes'.replace('es', 'es'), 'ssssssss', 'sssssss'.padEnd(8, 's'), 'ssssssss'];
        for (const [x, y, p, a] of [[62, 74, head('#3a2a5e', '#d9a37d', '#5a3fb0'), 0.9], [314, 74, head('#e0a63c', '#f0c6a0', '#3f7ac0'), 0.9]]) { g.globalAlpha = a; win(x, y, 104, 130); map(F, x + 24, y + 20, 7, p); rect(x + 24, y + 90, 56, 7, 3.5, INK, 0.55); rect(x + 32, y + 104, 40, 5, 2.5, INK, 0.2); g.globalAlpha = 1; }
        win(174, 46, 132, 172); map(F, 200, 66, 10, head('#6b3f2a', '#c98a66', '#7d55ea')); rect(202, 160, 76, 9, 4.5, INK, 0.9); rect(212, 178, 56, 6, 3, INK, 0.28); glow(292, 58, 40, V, 0.9); rect(276, 42, 32, 32, 16, V); line([[285, 58], [290, 64], [299, 52]], 3.6, '#fff');
      },
      session() {
        build([[0, 0, 0, 'dark'], [1, 0, 0, 'dark'], [0, 1, 0, 'dark'], [1, 1, 0, 'dark']], 240, 172, 46); glow(240, 116, 120, V, 0.8);
        g.strokeStyle = '#d8d6ea'; g.lineWidth = 15; g.lineCap = 'butt'; g.beginPath(); g.moveTo(206, 112); g.lineTo(206, 82); g.arc(240, 82, 34, Math.PI, 0); g.lineTo(274, 112); g.stroke(); g.strokeStyle = 'rgba(20,8,48,.28)'; g.lineWidth = 5; g.beginPath(); g.moveTo(279, 112); g.lineTo(279, 82); g.arc(240, 82, 39, 0, -Math.PI / 2, true); g.stroke();
        for (let j = 0; j < 10; j++) for (let i = 0; i < 12; i++) { g.fillStyle = sh('#8f68f5', 0.12 - j * 0.035 + (R() - 0.5) * 0.08 - (i > 9 ? 0.16 : 0)); g.fillRect(186 + i * 9, 106 + j * 9, 9.2, 9.2); }
        rect(231, 134, 18, 18, 3, '#1b1038'); rect(236, 148, 8, 24, 2, '#1b1038');
        for (const [x, y] of [[82, 88], [350, 70], [366, 152], [70, 160]]) { win(x, y, 58, 26); for (let i = 0; i < 4; i++) rect(x + 9 + i * 11, y + 10, 6, 6, 3, VL, 0.9); }
      },
      mods() {
        for (const [a, b, o] of [[300, 40, 0.1], [360, 60, 0.13], [430, 50, 0.08]]) { g.globalAlpha = o; g.fillStyle = '#ffe9c0'; g.beginPath(); g.moveTo(a, 0); g.lineTo(a + b, 0); g.lineTo(a - 130, H); g.lineTo(a - 210, H); g.fill(); } g.globalAlpha = 1; glow(420, 10, 120, '#ffd9a0', 0.55);
        const M = ['grass', 'stone', 'wood', 'ice', 'gold', 'violet', 'cobble', 'sand'], a = [...M].sort(() => R() - 0.5); build(slab(3, 'dark'), 240, 158, 38); const L = []; for (let z = 1; z < 3; z++) for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) if (!(z === 2 && x === 1 && y === 1)) L.push([x + 0.5, y + 0.5, z, a[(x + y * 2 + z * 3) % 8]]);
        build(L, 240, 158, 38); glow(336, 74, 74, V, 0.95); cube(336, 40, 30, 'violet'); line([[300, 108], [286, 118]], 3.5, VL); line([[312, 122], [300, 134]], 3.5, VL);
      },
      profiles() {
        const isle = (x, y, s, top, side, extra) => build([...slab(3, side).filter(([a, b]) => !(a === 0 && b === 0)).map(([a, b, , m]) => [a, b, a === 1 && b === 1 ? -1 : -0.999, m]), ...slab(3, top), ...extra], x, y, s);
        isle(108, 128, 24, 'sand', 'sand', [[0, 1, 1, 'leaf'], [0, 1, 2, 'leaf'], [2, 1, 1, 'gold']]); isle(372, 128, 24, 'basalt', 'basalt', [[0, 1, 1, 'basalt'], [0, 1, 2, 'lava'], [2, 0, 1, 'lava']]); isle(240, 128, 31, 'grass', 'dirt', [...tree(0, 1, 1, [[1, 0], [0, 1], [-1, 0], [0, -1]]), [2, 1, 1, 'violet']]);
      },
      ui() {
        win(78, 38, 324, 200); rect(90, 50, 62, 176, 6, '#120a26'); for (let i = 0; i < 7; i++) rect(97, 60 + i * 20, 48, 12, 4, i === 1 ? V : INK, i === 1 ? 1 : 0.13);
        g.save(); g.beginPath(); g.roundRect(162, 50, 228, 104, 7); g.clip(); const q = g.createLinearGradient(162, 50, 390, 154); q.addColorStop(0, '#5a34b4'); q.addColorStop(1, '#b38cff'); g.fillStyle = q; g.fillRect(162, 50, 228, 104); for (let x = 162; x < 390; x += 7) { const y = 118 - Math.round(Math.sin(x * 0.035) * 3) * 7; g.fillStyle = '#2b1a5c'; g.fillRect(x, y, 7, 60); } g.restore();
        cube(330, 72, 26, 'grass'); rect(176, 124, 68, 20, 6, V); rect(192, 131, 36, 6, 3, '#fff'); for (let i = 0; i < 3; i++) { rect(162 + i * 78, 164, 72, 62, 7, INK, 0.08); rect(170 + i * 78, 172, 22, 22, 5, [V, '#5b8def', '#e88bb8'][i], 0.95); rect(170 + i * 78, 202, 50, 5, 2.5, INK, 0.5); rect(170 + i * 78, 212, 34, 4, 2, INK, 0.2); }
        ['#8b5cf6', '#5b8def', '#e88bb8', '#ffb14a'].forEach((k, i) => { glow(430, 74 + i * 38, 24, k, 0.4); rect(417, 61 + i * 38, 26, 26, 13, k); });
      },
      speed() {
        glow(240, 170, 170, V, 0.7); for (const [r, a, b, col, w] of [[104, 1, 2, 'rgba(243,238,255,.14)', 20], [104, 1, 1.78, V, 20], [82, 1, 2, 'rgba(243,238,255,.1)', 3]]) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'butt'; g.beginPath(); g.arc(240, 176, r, Math.PI * a, Math.PI * b); g.stroke(); }
        for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 + i / 10); line([[240 + Math.cos(a) * 122, 176 + Math.sin(a) * 122], [240 + Math.cos(a) * 129, 176 + Math.sin(a) * 129]], 2.5, i > 7 ? VL : 'rgba(243,238,255,.4)'); }
        const a = Math.PI * 1.78; line([[240, 176], [240 + Math.cos(a) * 82, 176 + Math.sin(a) * 82]], 7, INK); rect(227, 163, 26, 26, 13, INK); rect(234, 170, 12, 12, 6, V);
        map(['...bb', '..bb.', '.bb..', 'bbbbb', '..bb.', '.bb..', 'bb...'], 222, 200, 7, { b: '#ffd36b' }); for (const [x, y, w] of [[24, 92, 70], [48, 118, 44], [16, 150, 80], [390, 78, 62], [410, 112, 48], [384, 160, 74]]) rect(x, y, w, 5, 2.5, VL, 0.35);
      },
      java() {
        build([[0, 0, 0, 'wood'], [1, 0, 0, 'wood'], [0, 1, 0, 'wood'], [1, 1, 0, 'wood']], 240, 160, 48); glow(240, 110, 120, '#ffb14a', 0.35);
        map(['..............', 'wwwwwwwwwww...', 'wcccccccccwwww', 'wccccccccc wsw'.replace(' ', 'w'), 'wwwwwwwwwwws.w', 'wwwwwwwwwwws.w', 'wvvvvvvvvvwwww', 'wvvvvvvvvvsww.', 'wwwwwwwwwws...', '.wwwwwwwss....', '..wwwwwss.....'], 184, 92, 9, { w: '#efeafb', s: '#b9aedb', c: '#6b3f2a', v: V });
        for (const [x, d] of [[208, 0], [236, 8], [262, 2]]) map(['.x', 'x.', 'x.', '.x', '.x', 'x.'], x, 44 + d, 7, { x: 'rgba(243,238,255,.55)' }); text('{', 96, 128, 84, VL); text('}', 388, 128, 84, VL);
      },
      versions() {
        [['dirt', 'Alpha'], ['cobble', 'Beta'], ['wood', '1.8'], ['grass', '1.16'], ['violet', '1.21']].forEach(([m, t], i) => { const x = 72 + i * 84, n = i + 1, s = 31; if (i === 4) glow(x, 60, 80, V, 1); for (let z = 0; z < n; z++) cube(x, 178 - z * s * 1.08 + (i * 0), s, z === n - 1 ? m : 'dark'); });
        [['Alpha'], ['Beta'], ['1.8'], ['1.16'], ['1.21']].forEach(([t], i) => { rect(43 + i * 84, 240, 58, 20, 10, '#120a26', 0.92); text(t, 72 + i * 84, 250.5, 10, i === 4 ? '#fff' : VL); });
      },
      snapshot() {
        build(slab(3, 'dark'), 240, 166, 38); glow(240, 130, 110, '#7fb2ee', 0.6); const o = '#e9e4fb', l = '#7d55ea', u = '#a988ff';
        map(['....oooooo....', '....o....o....', '.....o..o.....', '.....o..o.....', '.....o..o.....', '....o....o....', '...o......o...', '..oluluuull o..'.replace(' ', ''), '.olluuuullullo', 'olulluuuuululo', 'oluuluuuullulo', 'ollluuluuulllo', '.oooooooooooo.'], 184, 58, 8, { o, l, u }); for (const [x, y, s] of [[232, 98, 7], [246, 84, 5], [238, 34, 8], [256, 18, 6], [226, 14, 5]]) rect(x, y, s, s, 1, VL);
        cube(110, 118, 22, ['ice', 'gold', 'leaf'][(R() * 3) | 0]); cube(372, 104, 22, ['violet', 'wood', 'snow'][(R() * 3) | 0]);
      },
      world() {
        const n = 7, L = [], top = R() > 0.5 ? 'grass' : 'snow', p = R() * 6; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const h = Math.max(0, Math.round(1 + Math.sin(x * 0.8 + p) + Math.cos(y * 0.9 + p))); for (let z = 0; z <= h; z++) L.push([x, y, z, z === h ? (h ? top : 'ice') : z ? 'dirt' : 'stone']); } glow(360, 60, 90, '#ffd9a0', 0.5); rect(342, 42, 36, 36, 0, '#fff0cf'); build(L, 240, 92, 27);
      },
      help() {
        build([[0, 0, 0, 'dark'], [1, 0, 0, 'dark'], [0, 1, 0, 'dark'], [2, 1, 0, 'grass'], [1, 2, 0, 'wood'], [2, 0, 0, 'stone'], [0, 2, 0, 'violet']], 262, 150, 34); glow(262, 96, 140, V, 0.9); cube(262, 44, 58, 'violet'); const q = ['.####.', '##..##', '....##', '...##.', '..##..', '......', '..##..'];
        for (const [ox, uy, a] of [[204 + 13, 1, 1], [262 + 9, -1, 0.82]]) { g.globalAlpha = a; g.fillStyle = '#fff'; q.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') { const x = ox + i * 6.4; g.beginPath(); const y = (uy > 0 ? 73 + (x - 204) * 0.5 : 102 - (x - 262) * 0.5) + 10 + j * 6.8; g.moveTo(x, y); g.lineTo(x + 6.6, y + 3.3 * uy); g.lineTo(x + 6.6, y + 3.3 * uy + 7); g.lineTo(x, y + 7); g.fill(); } })); } g.globalAlpha = 1; cube(392, 96, 22, 'gold'); cube(118, 118, 18, 'ice');
      },
      skins() {
        build(slab(3, 'dark'), 240, 166, 38); glow(240, 120, 130, V, 0.7); const b = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { g.fillStyle = sh(c, (R() - 0.5) * 0.16 - (i > w * 0.7 ? 0.14 : 0)); g.fillRect(x + i * 6, y + j * 6, 6.3, 6.3); } };
        const man = (x, y, hair, skin, shirt, legs) => { b(x, y, 8, 3, hair); b(x, y + 18, 8, 5, skin); g.fillStyle = '#fff'; g.fillRect(x + 6, y + 27, 12, 6); g.fillRect(x + 30, y + 27, 12, 6); g.fillStyle = '#3a2470'; g.fillRect(x + 12, y + 27, 6, 6); g.fillRect(x + 30, y + 27, 6, 6); b(x, y + 48, 8, 10, shirt); b(x - 24, y + 48, 4, 10, sh(shirt, -0.12)); b(x + 48, y + 48, 4, 10, sh(shirt, -0.18)); b(x, y + 108, 4, 8, legs); b(x + 24, y + 108, 4, 8, sh(legs, -0.14)); };
        g.globalAlpha = 0.5; man(92, 66, '#e0a63c', '#f0c6a0', '#5b8def', '#33265a'); man(340, 66, '#3a2a5e', '#c98a66', '#e88bb8', '#4a3a75'); g.globalAlpha = 1; man(216, 44, '#3a2a5e', '#d9a37d', V, '#33265a');
      },
      shaders() {
        glow(372, 58, 190, '#ffd08a', 0.95); rect(348, 34, 48, 48, 0, '#fff3d0'); for (const [a, w, o] of [[330, 44, 0.16], [286, 30, 0.13], [250, 54, 0.1], [196, 26, 0.09]]) { g.globalAlpha = o; g.fillStyle = '#ffe9c0'; g.beginPath(); g.moveTo(372, 58); g.lineTo(a - w, H); g.lineTo(a - w * 3, H); g.fill(); } g.globalAlpha = 1;
        const L = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const w = x > 1 && y > 2; L.push([x, y, 0, w ? 'ice' : 'grass']); } build([...L, ...tree(0, 1, 1, [[1, 0], [0, 1], [-1, 0], [0, -1]]), [3, 1, 1, 'stone'], [3, 1, 2, 'violet']], 226, 118, 31); g.globalCompositeOperation = 'soft-light'; const q = g.createLinearGradient(W, 0, 0, H); q.addColorStop(0, '#ffcf8a'); q.addColorStop(1, '#1a0b40'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
      },
      repair() {
        const L = []; for (let z = 0; z < 3; z++) for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (!(x === 2 && y === 2 && z > 0) && !(x === 2 && y === 1 && z === 2)) L.push([x, y, z, z === 2 ? 'grass' : z ? 'dirt' : 'stone']); build(L, 206, 116, 32); glow(330, 96, 80, V, 0.95); cube(330, 70, 25, 'violet'); cube(382, 128, 17, 'violet'); g.setLineDash([5, 6]); line([[304, 110], [262, 132]], 3, VL); line([[366, 146], [296, 158]], 3, VL); g.setLineDash([]);
        g.save(); g.translate(98, 92); g.rotate(-0.7); rect(-9, -4, 18, 100, 5, '#b4b0cf'); rect(-24, -40, 48, 44, 12, '#d8d6ea'); rect(-9, -46, 18, 28, 3, '#24164a'); g.restore();
      },
      packs() {
        const crate = (x, y, s, lid) => { cube(x, y, s, 'wood'); cube(x, y - s * 0.34, s * 1.05, lid, 0.34); rect(x - s * 0.62, y + s * 0.95, s * 0.24, s * 0.3, 2, '#ffd36b'); }; build(slab(4, 'dark'), 240, 142, 38); crate(166, 116, 38, 'dark'); crate(314, 116, 38, 'dark'); glow(240, 90, 110, V, 0.8); crate(240, 116, 52, 'violet');
        const m = ['gold', 'ice', 'grass', 'lava', 'snow'].sort(() => R() - 0.5); cube(190, 40, 13, m[0]); cube(240, 22, 16, m[1]); cube(292, 44, 13, m[2]);
      }
    };
    (art[kind] || art.world)(); const v = g.createLinearGradient(0, H * 0.55, 0, H); v.addColorStop(0, 'rgba(12,6,26,0)'); v.addColorStop(1, 'rgba(12,6,26,.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H); return c.toDataURL('image/webp', 0.9);
  }
  const memo = new Map(); return (kind, seed = '') => { const k = `${kind}|${seed}`; if (!memo.has(k)) memo.set(k, make(kind, seed)); return memo.get(k); };
})();
