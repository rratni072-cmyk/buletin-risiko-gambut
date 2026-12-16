# Peringatan Dini Kebakaran Gambut – Sabangau

**Aplikasi:** https://NAMA-PROYEK.vercel.app
**Repositori:** https://github.com/USERNAME/NAMA-REPO

UAS Sistem Informasi Kehutanan, Politeknik Pertanian Negeri Samarinda.
Nama: ____ · NIM: H243600307

**Konsep tampilan yang dipilih:** Konsep 7 – **Buletin Risiko Mingguan**: laporan otomatis per pekan yang siap dicetak atau disimpan sebagai PDF lewat print stylesheet (`@media print`, A4).

Aplikasi web statis (HTML + JavaScript murni, tanpa backend, database, atau login). Semua perhitungan dilakukan di peramban.

## Cara menjalankan
Aplikasi memakai `fetch` dan ES module, sehingga harus dijalankan lewat server lokal (jangan buka file `index.html` langsung).
- **VS Code:** pasang ekstensi Live Server, klik kanan `index.html`, lalu pilih *Open with Live Server*.
- **Terminal:** jalankan `npx serve .` lalu buka alamat yang tampil.

Mencetak buletin: tab **Buletin Mingguan** → pilih pekan → **Cetak / Simpan PDF**.
Deploy: impor repositori di Vercel (Framework: Other, tanpa build command).

## Struktur proyek
- `index.html`: kerangka halaman dan tab
- `style.css`: gaya tampilan dan print stylesheet
- `lib.js`: algoritma (imputasi, evaluasi, proyeksi, klasifikasi)
- `app.js`: logika tampilan dan buletin
- `data/sabangau_sample.csv`: dataset dari dosen (tidak diubah)
- `vendor/chart.umd.js`: Chart.js 4.4.1

## Tangkapan layar
![Buletin Mingguan](screenshots/buletin.png)
![Data dan Imputasi](screenshots/data.png)
![Evaluasi Imputasi](screenshots/evaluasi.png)
![Proyeksi](screenshots/proyeksi.png)

## Ringkasan satu halaman
(isi sama seperti ringkasan Anda sekarang, setelah angkanya dicocokkan dengan tab Evaluasi)

## Sumber dan pustaka
(isi sama seperti daftar Anda sekarang)