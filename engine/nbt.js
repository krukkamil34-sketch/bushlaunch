/* Mały czytnik i zapis NBT. Potrzebny do listy serwerów gry (servers.dat). */
const R = {
  1: (b, p) => [b.readInt8(p.i++)][0], 2: (b, p) => { const v = b.readInt16BE(p.i); p.i += 2; return v; }, 3: (b, p) => { const v = b.readInt32BE(p.i); p.i += 4; return v; }, 4: (b, p) => { const v = b.readBigInt64BE(p.i); p.i += 8; return v; }, 5: (b, p) => { const v = b.readFloatBE(p.i); p.i += 4; return v; }, 6: (b, p) => { const v = b.readDoubleBE(p.i); p.i += 8; return v; },
  7: (b, p) => { const n = R[3](b, p), v = Buffer.from(b.subarray(p.i, p.i + n)); p.i += n; return v; }, 8: (b, p) => { const n = b.readUInt16BE(p.i); p.i += 2; const v = b.toString('utf8', p.i, p.i + n); p.i += n; return v; },
  9: (b, p) => { const t = b[p.i++], n = R[3](b, p), a = []; if (n > 1e5) throw new Error('nbt'); for (let i = 0; i < n; i++) a.push(R[t](b, p)); return { t, a }; },
  10: (b, p) => { const o = {}; for (;;) { const t = b[p.i++]; if (!t) return o; if (!R[t]) throw new Error('nbt'); const k = R[8](b, p); o[k] = [t, R[t](b, p)]; } },
  11: (b, p) => { const n = R[3](b, p), a = []; for (let i = 0; i < n; i++) a.push(R[3](b, p)); return a; }, 12: (b, p) => { const n = R[3](b, p), a = []; for (let i = 0; i < n; i++) a.push(R[4](b, p)); return a; }
};
const n4 = (v) => { const b = Buffer.alloc(4); b.writeInt32BE(v); return b; }, s8 = (s) => { const d = Buffer.from(s), h = Buffer.alloc(2); h.writeUInt16BE(d.length); return Buffer.concat([h, d]); }, num = (n, f) => (v) => { const b = Buffer.alloc(n); b[f](v); return b; };
const W = { 1: num(1, 'writeInt8'), 2: num(2, 'writeInt16BE'), 3: n4, 4: num(8, 'writeBigInt64BE'), 5: num(4, 'writeFloatBE'), 6: num(8, 'writeDoubleBE'), 7: (v) => Buffer.concat([n4(v.length), v]), 8: s8, 9: (v) => Buffer.concat([Buffer.from([v.t]), n4(v.a.length), ...v.a.map((x) => W[v.t](x))]), 10: (o) => Buffer.concat([...Object.entries(o).flatMap(([k, [t, v]]) => [Buffer.from([t]), s8(k), W[t](v)]), Buffer.from([0])]), 11: (a) => Buffer.concat([n4(a.length), ...a.map(n4)]), 12: (a) => Buffer.concat([n4(a.length), ...a.map(W[4])]) };
const read = (b) => { const p = { i: 0 }; if (b[p.i++] !== 10) throw new Error('nbt'); R[8](b, p); return R[10](b, p); };
const write = (o) => Buffer.concat([Buffer.from([10]), s8(''), W[10](o)]);
module.exports = { read, write };
