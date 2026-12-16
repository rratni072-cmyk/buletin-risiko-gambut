// Algoritma ditulis sendiri (tanpa pustaka). Semua fungsi menerima array dengan null = data hilang.
export function parseCSV(text) {
  const rows = text.split(/\r*\n/).filter(r => r.trim());
  const split = r => { const o = []; let c = '', q = false;
    for (const ch of r) { if (ch === '"') q = !q; else if (ch === ',' && !q) { o.push(c); c = ''; } else c += ch; }
    o.push(c); return o; };
  const num = s => { s = (s ?? '').trim().replace(',', '.'); return s === '' || isNaN(+s) ? null : +s; }; // koma desimal
  return rows.slice(1).map(split).map(r => ({ day: +r[0], Temp: num(r[1]), WT: num(r[2]), SM: num(r[3]), Rf: num(r[4]) }));
}
const known = a => a.map((v, i) => v == null ? -1 : i).filter(i => i >= 0);

// 1) Interpolasi linier: garis lurus antara dua titik diketahui terdekat; di tepi diisi nilai terdekat
export function linear(a) {
  const k = known(a);
  return a.map((v, i) => { if (v != null) return v;
    const l = [...k].reverse().find(j => j < i), r = k.find(j => j > i);
    if (l === undefined) return a[r]; if (r === undefined) return a[l];
    return a[l] + (a[r] - a[l]) * (i - l) / (r - l); });
}
// 2) Rata-rata bergerak: rata-rata k titik diketahui terdekat di tiap sisi
export function movavg(a, kk = 3) {
  const k = known(a);
  return a.map((v, i) => { if (v != null) return v;
    const near = [...k.filter(j => j < i).slice(-kk), ...k.filter(j => j > i).slice(0, kk)];
    return near.reduce((s, j) => s + a[j], 0) / near.length; });
}
// 3) Spline kubik alami (penyelesaian sistem tridiagonal / algoritma Thomas)
export function spline(a) {
  const x = known(a), y = x.map(i => a[i]), n = x.length, h = [], M = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) h[i] = x[i + 1] - x[i];
  const c = new Array(n).fill(0), d = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const A = h[i - 1], B = 2 * (h[i - 1] + h[i]), r = 6 * ((y[i + 1] - y[i]) / h[i] - (y[i] - y[i - 1]) / h[i - 1]);
    const m = B - A * c[i - 1]; c[i] = h[i] / m; d[i] = (r - A * d[i - 1]) / m; }
  for (let i = n - 2; i >= 1; i--) M[i] = d[i] - c[i] * M[i + 1];
  return a.map((v, i) => { if (v != null) return v;
    if (i < x[0]) return y[0]; if (i > x[n - 1]) return y[n - 1];
    let j = 0; while (x[j + 1] < i) j++;
    const hh = h[j], p = x[j + 1] - i, q = i - x[j];
    return M[j] * p ** 3 / (6 * hh) + M[j + 1] * q ** 3 / (6 * hh) + (y[j] / hh - M[j] * hh / 6) * p + (y[j + 1] / hh - M[j + 1] * hh / 6) * q; });
}
// Metrik
export const rmse = (t, p) => Math.sqrt(t.reduce((s, v, i) => s + (v - p[i]) ** 2, 0) / t.length);
export const mape = (t, p) => 100 * t.reduce((s, v, i) => s + Math.abs((v - p[i]) / v), 0) / t.length;
// Pengacak ber-seed (mulberry32) agar hasil dapat diulang
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a;
  t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function pick(a, r, mode) {
  const n = a.length, ok = i => a[i] != null;
  if (mode === 'gap') { const c = []; for (let s = 1; s + 3 < n; s++) if (ok(s) && ok(s + 1) && ok(s + 2)) c.push(s);
    const s = c[Math.floor(r() * c.length)]; return [s, s + 1, s + 2]; }   // celah 3 hari berurutan
  const c = []; for (let i = 1; i < n - 1; i++) if (ok(i)) c.push(i);
  const m = Math.round(c.length * 0.1);                                    // sembunyikan ~10%
  for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; }
  return c.slice(0, m).sort((x, y) => x - y);
}
export function trial(a, seed, methods, mode = 'random') {
  const hide = pick(a, rng(seed), mode), b = [...a]; hide.forEach(i => b[i] = null);
  const t = hide.map(i => a[i]), out = {};
  for (const [n, f] of Object.entries(methods)) { const p = f(b), q = hide.map(i => p[i]); out[n] = { rmse: rmse(t, q), mape: mape(t, q) }; }
  return { out, hide };
}
export function monteCarlo(a, methods, runs, mode) {
  const acc = {};
  for (let s = 1; s <= runs; s++) { const { out } = trial(a, s, methods, mode);
    for (const n in out) { acc[n] ??= { rmse: 0, mape: 0 }; acc[n].rmse += out[n].rmse / runs; acc[n].mape += out[n].mape / runs; } }
  return acc;
}
// Proyeksi: regresi linier (kuadrat terkecil) dari N titik terakhir, h langkah ke depan
export function project(y, N = 7, h = 4) {
  const s = y.slice(-N), n = s.length, xm = (n - 1) / 2, ym = s.reduce((p, v) => p + v, 0) / n;
  let sxy = 0, sxx = 0; s.forEach((v, i) => { sxy += (i - xm) * (v - ym); sxx += (i - xm) ** 2; });
  const b = sxy / sxx, a0 = ym - b * xm;
  return { slope: b, values: Array.from({ length: h }, (_, j) => a0 + b * (n + j)) };
}
// Klasifikasi risiko (aturan buatan sendiri, berbasis ambang regulasi −0,4 m, PP No. 57/2016)
// defisit = −0,4 − WT  (meter di bawah ambang; ≤ 0 berarti muka air masih di atas ambang)
export const THRESHOLD = -0.4;
export const DEF_CUTS = [0.1, 0.3, 0.5];
export const CLASSES = [
  { n: 'Rendah', c: '#2e8b57', rule: 'defisit ≤ 0,1 m (WT ≥ −0,5 m)', act: 'Pantau rutin dan patroli terjadwal.' },
  { n: 'Sedang', c: '#d4a017', rule: '0,1 < defisit ≤ 0,3 m (WT −0,5 s.d. −0,7 m)', act: 'Tambah frekuensi pemantauan; periksa sekat kanal.' },
  { n: 'Tinggi', c: '#e8731a', rule: '0,3 < defisit ≤ 0,5 m (WT −0,7 s.d. −0,9 m)', act: 'Siagakan regu patroli; lakukan pembasahan lahan/kanal; larang pembakaran.' },
  { n: 'Ekstrem', c: '#c0392b', rule: 'defisit > 0,5 m (WT < −0,9 m)', act: 'Siaga penuh: patroli intensif, pemadaman dini, koordinasi BPBD.' }];
export function classify(wt, sm, rf) {
  const d = THRESHOLD - wt;
  let k = d <= DEF_CUTS[0] ? 0 : d <= DEF_CUTS[1] ? 1 : d <= DEF_CUTS[2] ? 2 : 3;
  if (sm < 50 && rf < 0.01 && k < 3) k++;        // eskalasi satu kelas: tanah kering dan tanpa hujan
  return k;
}
