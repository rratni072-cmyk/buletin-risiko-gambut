# Buletin Risiko Gambut Mingguan
UAS Sistem Informasi Kehutanan, Politeknik Pertanian Negeri Samarinda  
Nama: Ratni · NIM: H243600307

**Aplikasi:** https://buletin-risiko-gambut.vercel.app/ · **Konsep:** 7 – Buletin Risiko Mingguan

## Cara menjalankan
Jalankan `npx serve .` di folder proyek, lalu buka alamat yang tampil (atau gunakan Live Server di VS Code).

## Tangkapan layar
![Data dan imputasi](screenshots/data.png)

![Evaluasi imputasi](screenshots/evaluasi.png)

![Proyeksi](screenshots/proyeksi.png)

![Klasifikasi risiko](screenshots/risiko.png)

![Buletin](screenshots/buletin.png)

## Ringkasan satu halaman
**Imputasi terbaik:** interpolasi linier. Rata-rata 200 percobaan acak (WT):
RMSE 0,0272 m, MAPE 1,82% (spline 0,0307 / 2,25%; rata-rata bergerak 0,0392 / 3,41%).
Pada celah 3 hari berurutan, linier juga terbaik (RMSE 0,0248 m, MAPE 3,61%).

**Aturan klasifikasi** (defisit = −0,4 − WT; naik satu kelas bila SM < 50 dan Rf < 0,01):
Rendah ≤ 0,1 m · Sedang 0,1–0,3 · Tinggi 0,3–0,5 · Ekstrem > 0,5 m.
Batas kelas dibuat sendiri, bukan standar resmi.

**Keterbatasan:** satu lokasi dan 192 hari; aturan belum divalidasi terhadap kejadian
kebakaran; proyeksi linier tidak menangkap hujan mendadak; hasil evaluasi bergantung seed;
tanpa tanggal kalender. Bukan alat peringatan resmi.

## Sumber dan pustaka
- Mahdiyasa et al. (2025), Ecological Informatics, doi:10.1016/j.ecoinf.2025.103532
- Taufik et al. (2022), Agricultural and Forest Meteorology
- peatfr (github.com/mellygsln/peatfr), dipelajari saja, kode tidak disalin
- Syam'ani (2025), ULM Press
- PP No. 57 Tahun 2016
- Chart.js 4.4.1 (MIT)
- Dataset 192 pengamatan harian lahan gambut Sabangau, Kalimantan Tengah (CSV), dibagikan dosen
- Alat bantu AI: Claude (Anthropic), sesuai ketentuan teknis butir 7