import * as L from './lib.js';
const VARS = { Temp: 'Suhu (°C)', WT: 'Muka air tanah (m)', SM: 'Kelembapan tanah (%)', Rf: 'Curah hujan' };
const METHODS = { 'Linier': L.linear, 'Rata-rata bergerak': L.movavg, 'Spline kubik': L.spline };
const $ = id => document.getElementById(id);
const f = (v, d = 3) => v == null || !isFinite(v) ? '—' : v.toFixed(d).replace('.', ',');
let rows = [], imp = {}, cls = [], charts = {};

function chart(id, cfg) { charts[id]?.destroy(); charts[id] = new Chart($(id), cfg); }
const opts = (yt) => ({ responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
  scales: { x: { title: { display: true, text: 'Hari ke-' }, ticks: { maxTicksLimit: 12 } }, y: { title: { display: true, text: yt } } },
  plugins: { legend: { labels: { boxWidth: 14 } } } });

function compute() {
  const m = METHODS[$('method').value];
  for (const v in VARS) imp[v] = m(rows.map(r => r[v]));
  cls = rows.map((_, i) => L.classify(imp.WT[i], imp.SM[i], imp.Rf[i]));
}
function renderData() {
  const v = $('var').value, orig = rows.map(r => r[v]), days = rows.map(r => r.day);
  const ds = [
    { label: 'Hasil imputasi', data: imp[v], borderColor: '#e8731a', borderDash: [5, 4], pointRadius: 0, borderWidth: 1.5 },
    { label: 'Data asli', data: orig, borderColor: '#1f5fbf', pointRadius: 0, borderWidth: 2, spanGaps: false },
    { label: 'Titik imputasi', data: imp[v].map((x, i) => orig[i] == null ? x : null), showLine: false, pointRadius: 5, backgroundColor: '#d62828', borderColor: '#d62828' }];
  if (v === 'WT') ds.push({ label: 'Ambang −0,4 m', data: days.map(() => -0.4), borderColor: '#d62828', borderDash: [2, 3], pointRadius: 0, borderWidth: 1 });
  chart('cData', { type: 'line', data: { labels: days, datasets: ds }, options: opts(VARS[v]) });
  $('tData').innerHTML = '<tr><th>Hari</th>' + Object.values(VARS).map(x => `<th>${x}</th>`).join('') + '</tr>' +
    rows.map((r, i) => `<tr><td>${r.day}</td>` + Object.keys(VARS).map(k => r[k] == null
      ? `<td class="na" title="Hilang; diimputasi">${f(imp[k][i], 3)}*</td>` : `<td>${f(r[k], 3)}</td>`).join('') + '</tr>').join('');
}
function evalTable(id, res) {
  const best = Object.keys(res).reduce((a, b) => res[a].rmse <= res[b].rmse ? a : b);
  $(id).innerHTML = '<tr><th>Metode</th><th>RMSE</th><th>MAPE (%)</th></tr>' + Object.entries(res).map(([n, r]) =>
    `<tr class="${n === best ? 'best' : ''}"><td>${n}</td><td>${f(r.rmse, 4)}</td><td>${f(r.mape, 2)}</td></tr>`).join('');
  return best;
}
function renderEval() {
  const v = $('evar').value, a = rows.map(r => r[v]), seed = +$('seed').value || 1;
  const one = L.trial(a, seed, METHODS).out;
  evalTable('tE1', one);
  const best = evalTable('tE2', L.monteCarlo(a, METHODS, 200, 'random'));
  const bg = evalTable('tE3', L.monteCarlo(a, METHODS, 200, 'gap'));
  $('rec').innerHTML = `Rekomendasi untuk <b>${VARS[v]}</b>: <b>${best}</b> terbaik pada penyembunyian acak 10%; <b>${bg}</b> terbaik pada celah 3 hari berurutan (mirip celah nyata hari 114–116).`;
}
function renderProj() {
  const N = +$('N').value, h = 4, nD = rows.length;
  const pw = L.project(imp.WT, N, h), ps = L.project(imp.SM, N, h);
  const rf = imp.Rf.slice(-N).reduce((s, x) => s + x, 0) / N;
  const hist = 30, lab = []; for (let d = nD - hist + 1; d <= nD + h; d++) lab.push(d);
  const H = imp.WT.slice(-hist);
  chart('cProj', { type: 'line', data: { labels: lab, datasets: [
    { label: 'WT (imputasi)', data: [...H, ...Array(h).fill(null)], borderColor: '#1f5fbf', pointRadius: 0 },
    { label: 'Proyeksi WT', data: [...Array(hist - 1).fill(null), H[hist - 1], ...pw.values], borderColor: '#e8731a', borderDash: [5, 4], pointRadius: 4 },
    { label: 'Ambang −0,4 m', data: lab.map(() => -0.4), borderColor: '#d62828', borderDash: [2, 3], pointRadius: 0, borderWidth: 1 }] }, options: opts('Muka air tanah (m)') });
  $('projCards').innerHTML = pw.values.map((w, j) => { const c = L.CLASSES[L.classify(w, ps.values[j], rf)];
    return `<div class="card" style="background:${c.c}"><small>Hari ke-${nD + j + 1} (+${j + 1})</small><b>${c.n}</b><small>WT ${f(w, 3)} m</small><small>${c.act}</small></div>`; }).join('');
}
function renderRisk() {
  const i = rows.length - 1, c = L.CLASSES[cls[i]];
  $('status').style.background = c.c;
  $('status').innerHTML = `<small>Hari terakhir data (hari ke-${rows[i].day})</small><h2>${c.n}</h2>WT ${f(imp.WT[i], 3)} m · SM ${f(imp.SM[i], 1)} · Rf ${f(imp.Rf[i], 3)}<br><b>Tindakan:</b> ${c.act}`;
  const cnt = L.CLASSES.map((_, k) => cls.filter(x => x === k).length);
  $('dist').innerHTML = cnt.map((n, k) => n ? `<div style="background:${L.CLASSES[k].c};flex:${n}" title="${L.CLASSES[k].n}">${L.CLASSES[k].n} ${n}</div>` : '').join('');
  $('tRules').innerHTML = '<tr><th>Kelas</th><th>Aturan</th><th>Rekomendasi</th><th>Hari</th></tr>' +
    L.CLASSES.map((c, k) => `<tr><td style="color:${c.c};font-weight:700">${c.n}</td><td>${c.rule}</td><td style="white-space:normal;text-align:left">${c.act}</td><td>${cnt[k]}</td></tr>`).join('');
}
function renderMeto() {
  $('meto').innerHTML = `<h2>Metodologi dan Keterbatasan</h2>
<p><b>Sumber data.</b> 192 pengamatan harian lahan gambut Sabangau, Kalimantan Tengah (suhu, muka air tanah, kelembapan tanah, curah hujan), dibagikan dosen dalam format CSV dan dipakai apa adanya tanpa perubahan. Data memiliki 10 sel kosong: hari 114–116 (WT, SM, Rf) dan hari 145 (suhu).</p>
<p><b>Metode.</b> Alur mengacu pada paket R peatfr (Mahdiyasa et al., 2025; Taufik et al., 2022): imputasi, peramalan, lalu klasifikasi risiko. Imputasi memakai interpolasi linier, rata-rata bergerak, dan spline kubik alami, dievaluasi dengan menyembunyikan ±10% nilai diketahui (RMSE dan MAPE), serta celah 3 hari berurutan; konsep ini sejalan dengan Syam’ani (2025). Proyeksi 4 hari memakai regresi linier dari N titik terakhir. Kelas risiko ditentukan dari defisit muka air terhadap ambang −0,4 m (defisit = −0,4 − WT), dengan eskalasi satu tingkat bila tanah kering dan tidak ada hujan.</p>
<p><b>Asumsi.</b> Tren beberapa hari terakhir berlanjut linier; curah hujan proyeksi sama dengan rata-rata N hari terakhir; batas defisit 0,1, 0,3, dan 0,5 m adalah aturan buatan sendiri, bukan standar resmi, sedangkan ambang −0,4 m berasal dari PP No. 57 Tahun 2016.</p>
<p><b>Keterbatasan.</b> Data hanya satu lokasi dan satu periode pendek, kelas belum divalidasi terhadap kejadian kebakaran, proyeksi linier tidak menangkap hujan mendadak atau musim, dan hasil bergantung pada seed pengacakan. <b>Aplikasi ini bukan alat peringatan resmi</b> dan tidak boleh dipakai sebagai dasar keputusan operasional.</p>
<p class="note">Pustaka: Chart.js 4.4.1 (MIT). Algoritma ditulis sendiri; kode peatfr-web dan pfrsim tidak disalin.</p>`;
}
function renderBulletin() {
  const w = +$('wk').value, nD = rows.length, s = (w - 1) * 7, e = Math.min(w * 7, nD) - 1, n = e - s + 1;
  const sl = x => x.slice(s, e + 1), avg = x => x.reduce((p, v) => p + v, 0) / x.length;
  const wt = sl(imp.WT), sm = sl(imp.SM), rf = sl(imp.Rf), tp = sl(imp.Temp), cl = cls.slice(s, e + 1);
  const N = +$('N').value, H = 4;
  const pw = L.project(imp.WT.slice(0, e + 1), N, H), ps = L.project(imp.SM.slice(0, e + 1), N, H);
  const rfm = avg(imp.Rf.slice(Math.max(0, e + 1 - N), e + 1));
  const pc = pw.values.map((x, j) => L.classify(x, ps.values[j], rfm));
  const chip = k => `<span class="chip" style="background:${L.CLASSES[k].c}">${L.CLASSES[k].n}</span>`;
  const endK = cl[n - 1], peakK = Math.max(...pc), maxK = Math.max(...cl);
  const below = wt.filter(x => x < -0.4).length, d = wt[n - 1] - wt[0];
  const trend = Math.abs(d) < 0.005 ? 'relatif stabil' : d < 0 ? `turun ${f(Math.abs(d) * 100, 1)} cm (makin kering)` : `naik ${f(d * 100, 1)} cm (membaik)`;
  const imputed = []; for (let i = s; i <= e; i++) { const m = Object.keys(VARS).filter(k => rows[i][k] == null); if (m.length) imputed.push(`hari ${rows[i].day} (${m.join(', ')})`); }
  const dist = L.CLASSES.map((c, k) => `${c.n}: ${cl.filter(x => x === k).length} hari`).join(' · ');
  const c0 = L.CLASSES[endK];
  $('bulletin').innerHTML = `
<h2>Buletin Risiko Kebakaran Gambut Mingguan</h2>
<p class="meta">Lokasi: Sabangau, Kalimantan Tengah (dataset uji) · Pekan ke-${w}${n < 7 ? ` (parsial, ${n} hari)` : ''}: hari ke-${rows[s].day} s.d. ${rows[e].day} · Dibuat: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} · Imputasi: ${$('method').value}</p>
<div class="status" style="background:${c0.c}"><small>Status akhir pekan (hari ke-${rows[e].day})</small><h2 style="color:#fff">${c0.n}</h2>WT ${f(wt[n - 1], 3)} m · SM ${f(sm[n - 1], 1)} · Rf ${f(rf[n - 1], 3)}<br><b>Tindakan:</b> ${c0.act}</div>
<h3>Ringkasan pekan</h3>
<div class="kpis">
<div class="kpi">WT rata-rata<b>${f(avg(wt), 3)} m</b></div><div class="kpi">WT min / maks<b>${f(Math.min(...wt), 2)} / ${f(Math.max(...wt), 2)}</b></div>
<div class="kpi">Hari di bawah −0,4 m<b>${below} dari ${n}</b></div><div class="kpi">SM rata-rata<b>${f(avg(sm), 1)}</b></div>
<div class="kpi">Curah hujan total<b>${f(rf.reduce((p, v) => p + v, 0), 3)}</b></div><div class="kpi">Suhu rata-rata<b>${f(avg(tp), 1)} °C</b></div></div>
<p>Muka air tanah selama pekan ini <b>${trend}</b>. Kelas tertinggi pekan ini: ${chip(maxK)}. Sebaran: ${dist}.</p>
<h3>Grafik muka air tanah dan proyeksi 4 hari</h3>
<div class="chart" id="bulWrap"><canvas id="cBul"></canvas></div><img id="bulImg" alt="Grafik muka air tanah pekan ini dan proyeksi">
<h3>Proyeksi 4 hari ke depan (regresi linier ${N} titik terakhir)</h3>
<div class="cards">${pw.values.map((x, j) => `<div class="card" style="background:${L.CLASSES[pc[j]].c}"><small>Hari ke-${rows[e].day + j + 1}</small><b>${L.CLASSES[pc[j]].n}</b><small>WT ${f(x, 3)} m</small></div>`).join('')}</div>
<p><b>Rekomendasi:</b> ${L.CLASSES[Math.max(endK, peakK)].act}${peakK > endK ? ' (risiko diproyeksikan meningkat)' : ''}</p>
<h3>Data harian</h3>
<div class="tbl"><table><tr><th>Hari</th><th>WT (m)</th><th>SM</th><th>Rf</th><th>Suhu</th><th>Kelas</th></tr>${rows.slice(s, e + 1).map((r, i) => `<tr><td>${r.day}</td>${['WT', 'SM', 'Rf', 'Temp'].map(k => `<td${r[k] == null ? ' class="na"' : ''}>${f(imp[k][s + i], k === 'SM' || k === 'Temp' ? 1 : 3)}${r[k] == null ? '*' : ''}</td>`).join('')}<td>${chip(cl[i])}</td></tr>`).join('')}</table></div>
<p class="note">${imputed.length ? `* Nilai hasil imputasi (data sensor hilang): ${imputed.join('; ')}.` : 'Tidak ada data hilang pada pekan ini.'}</p>
<h3>Aturan kelas</h3><p class="note">${L.CLASSES.map(c => `${c.n}: ${c.rule}`).join(' · ')}. Bila SM &lt; 50 dan Rf &lt; 0,01, kelas naik satu tingkat. Ambang regulasi −0,4 m (PP No. 57/2016).</p>
<p class="note"><b>Bukan alat peringatan resmi.</b> Buletin pembelajaran dari data Sabangau; metode mengacu pada peatfr (Mahdiyasa et al., 2025). Lihat tab Metodologi.</p>`;
  const labs = [], base = sl(imp.WT); for (let j = 0; j < n + H; j++) labs.push(rows[s].day + j);
  chart('cBul', { type: 'line', data: { labels: labs, datasets: [
    { label: 'WT (imputasi)', data: [...base, ...Array(H).fill(null)], borderColor: '#1f5fbf', pointRadius: 3 },
    { label: 'Proyeksi', data: [...Array(n - 1).fill(null), base[n - 1], ...pw.values], borderColor: '#e8731a', borderDash: [5, 4], pointRadius: 4 },
    { label: 'Ambang −0,4 m', data: labs.map(() => -0.4), borderColor: '#d62828', borderDash: [2, 3], pointRadius: 0, borderWidth: 1 }] },
    options: { ...opts('Muka air tanah (m)'), animation: false } });
  $('bulImg').src = charts.cBul.toBase64Image();
}
function renderAll() { compute(); renderBulletin(); renderData(); renderEval(); renderProj(); renderRisk(); }
async function init() {
  rows = L.parseCSV(await (await fetch('data/sabangau_sample.csv')).text());
  for (const [k, v] of Object.entries(VARS)) { $('var').add(new Option(v, k)); $('evar').add(new Option(v, k)); }
  $('var').value = 'WT'; $('evar').value = 'WT';
  const nW = Math.ceil(rows.length / 7);
  for (let w = 1; w <= nW; w++) $('wk').add(new Option(`Pekan ${w}${w * 7 > rows.length ? ' (parsial)' : ''}`, w));
  $('wk').value = nW;
  for (const m in METHODS) $('method').add(new Option(m));
  document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => {
    document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('main section').forEach(s => s.hidden = s.id !== b.dataset.t); });
  $('var').onchange = renderData; $('method').onchange = renderAll; $('evar').onchange = renderEval;
  $('rerun').onclick = renderEval; $('seed').onchange = renderEval; $('N').onchange = () => { renderProj(); renderBulletin(); };
  $('wk').onchange = renderBulletin; $('print').onclick = () => { renderBulletin(); window.print(); };
  renderMeto(); renderAll();
}
init();
