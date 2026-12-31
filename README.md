# Appweb Ekskul — PWA (tampilan 2.9.0, backend 2.6.0)

Frontend PWA di GitHub Pages + backend Google Apps Script + Google Sheets.

## Isi folder
- `index.html` : aplikasi utama
- `css/app.css` : tampilan (CSS statis, tanpa Tailwind CDN)
- `js/config.js` : **URL Apps Script (`/exec`) diisi di sini**
- `js/outbox.js` : antrean kirim offline
- `js/merek.js` : logo, nama, dan warna aplikasi
- `js/pwa.js` : tombol pasang, pita offline, pemberitahuan versi baru
- `sw.js`, `manifest.json`, `icons/` : syarat PWA
- `backend-gas/` : backend Apps Script, **satu berkas per bagian** (lihat tabel di bawah)
- `vercel.json` : hanya dipakai bila deploy ke Vercel

## 1. Backend (21 berkas)
Setiap bagian ada di berkasnya sendiri, jadi perubahan cukup di satu berkas.

| Berkas | Isi |
|---|---|
| `appsscript.json` | zona waktu, izin akses, setelan Aplikasi Web |
| `Kode.gs` | pintu masuk doGet/doPost, kunci tulis |
| `Config.gs` | nama sheet, kolom, peta berkas |
| `Rahasia.gs` | Script Properties, hash sandi, token, batas 5x salah sandi |
| `Cache.gs` | cache tabel berversi (cepat tanpa membaca Sheets berulang) |
| `Utilitas.gs` | menulis baris dengan aman (anti-rumus), format tanggal |
| `HakAkses.gs` | izin per peran dan penyaringan data |
| `Auth.gs` | login sandi/Google, pendaftaran pembina, reset sandi |
| `Akun.gs`, `Impor.gs` | akun pengguna, impor Excel |
| `SandiSiswa.gs` | salinan sandi siswa (tersandi) untuk Koordinator |
| `Ekskul.gs`, `Presensi.gs`, `Honor.gs`, `Penilaian.gs`, `Anggaran.gs`, `Pengaturan.gs` | fitur aplikasi |
| `Sinkron.gs` | data yang dikirim ke aplikasi |
| `Setup.gs` | `setupAppEnvironment` |
| `MasterData.gs` | Master Data Sekolah + SSO |
| `Migrasi.gs` | salin data dari spreadsheet versi lama |

**Pemasangan baru**
1. Buat Google Spreadsheet → **Ekstensi > Apps Script**.
2. **⚙ Setelan proyek** → centang *Tampilkan file manifes "appsscript.json"*.
3. Ganti isi `appsscript.json` dan `Kode.gs` yang sudah ada; buat berkas lain (**+ → Skrip**) dengan nama dan isi yang sama persis.
4. Pilih fungsi `setupAppEnvironment` → **Jalankan** → beri izin. **Log eksekusi menampilkan sandi akun `koordinator` sekali saja: catat.**
5. **Terapkan > Deployment baru > Aplikasi web**. Jalankan sebagai: **Saya**. Akses: **Siapa saja**. Salin URL `/exec`.

**Memperbarui dari V2.4.0 (spreadsheet yang sama)**
1. Ganti isi `Kode.gs` dan `MasterData.gs`, tambahkan 19 berkas lainnya.
2. Jalankan `setupAppEnvironment` sekali (izin baru + kolom yang belum ada). Data tidak diubah. Bila akun Koordinator masih bersandi `123456`, sandinya diganti dan sandi baru tampil di Log.
3. **Terapkan > Kelola deployment > Edit > Versi baru**. URL `/exec` tetap; pengguna tidak perlu login ulang.

**Memperbarui dari V2.5.0**
Ganti isi `Kode.gs`, `Config.gs`, `Akun.gs`, `Impor.gs`, `Auth.gs`, `MasterData.gs`, tambahkan `SandiSiswa.gs`, lalu deploy **Versi baru**. Setup tidak perlu dijalankan ulang.

**Pindah ke spreadsheet baru** → lihat bagian *Migrasi* di bawah.

## 2. Isi URL
Buka `js/config.js`, ganti nilai `GAS_URL` dengan URL `/exec` tadi.

## 3. GitHub Pages
1. Buat repository baru, misalnya `ekskul`.
2. **Add file > Upload files**, seret **isi** folder ini (bukan foldernya). `index.html` harus berada di halaman depan repository.
3. **Settings > Pages** > Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)`, **Save**.
4. Tunggu 1-2 menit, buka `https://USERNAME.github.io/ekskul/`.

## 4. Login pertama
Masuk sebagai `koordinator` dengan sandi dari Log eksekusi (langkah 1.4). Lupa? Di Apps Script jalankan `resetSandiKoordinator`; sandi baru tampil sekali di Log. Bila Koordinator lebih dari satu orang, buat akun masing-masing, jangan berbagi sandi.

## 5. Login Google untuk pembina (opsional)
1. Buka https://console.cloud.google.com, buat project, lalu lengkapi layar persetujuan OAuth (nama aplikasi dan email). Pilih **External** dan publikasikan, atau **Internal** bila semua pembina memakai email Workspace sekolah.
2. **Credentials > Create credentials > OAuth client ID > Web application**. Di **Authorized JavaScript origins** isi `https://USERNAME.github.io` (tanpa nama repository dan tanpa garis miring di akhir).
3. Salin **Client ID** (bukan Client Secret) ke `GOOGLE_CLIENT_ID` di `js/config.js`.
4. Di Apps Script: **Setelan Project > Properti Skrip**, tambah `GOOGLE_CLIENT_ID` dengan nilai yang sama.
5. Jalankan fungsi `siapkanLoginGoogle` sekali dari editor dan beri izin. Setelah itu terapkan **Versi baru**.
6. Login sebagai Koordinator > **Master Ekskul & Akun** > **Atur Google** di baris pembina, isi emailnya.

Pembina yang belum punya akun cukup klik tombol Google yang sama, mengisi nama dan ekskulnya, lalu menunggu persetujuan. Koordinator menyetujuinya di **Master Ekskul & Akun**. Login username dan sandi tetap berlaku.

## 6. Pasang di perangkat
- **Android / laptop (Chrome, Edge):** klik **Pasang Aplikasi** di halaman login atau menu samping.
- **iPhone / iPad (Safari):** tombol Bagikan > **Tambah ke Layar Utama**.

## Master Data Sekolah (opsional)
Akun siswa dan wali kelas bisa diambil otomatis dari aplikasi Master Data Sekolah, dan guru bisa masuk dengan SSO.
1. Di Apps Script, jalankan fungsi `siapkanMasterData` sekali (berkas `MasterData.gs`) dan beri izin, lalu deploy **Versi baru**.
2. Di Master Data → **Aplikasi Konsumen** → **Tambah Aplikasi**. Centang kolom:
   - Siswa: ID_Siswa, NIS, NISN, Nama_Lengkap, Kelas, Status_Aktif, Jenis_Kelamin (untuk membatasi ekskul yang namanya memuat ikhwan/akhwat atau putra/putri)
   - Pegawai: ID_Pegawai, Nama_Lengkap, Email, Status_Kerja
   - Kelas: Nama_Kelas, ID_Wali, Nama_Wali, Email_Wali (perlu backend Master Data 1.11.0)
   Klik **Buat Kunci API** dan salin kuncinya.
3. Di aplikasi ekskul: **Pengaturan** → **Master Data Sekolah**. Isi alamat /exec milik Master Data, kunci, dan alamat situs Master Data → **Simpan & periksa** → **Sinkronkan sekarang** → **Unduh daftar akun baru (Excel)**. Kata sandi akun baru hanya tampil sekali.
4. Untuk SSO: di Master Data, baris aplikasi → **SSO** → isi **Alamat kembali** dengan alamat situs aplikasi ekskul (tanpa `#`).

Catatan:
- Nama dan kelas diubah di Master Data, bukan di aplikasi ekskul.
- Siswa yang lulus atau keluar dinonaktifkan; pendaftaran, presensi, dan nilainya tetap tersimpan.
- Sinkron harian (sekitar pukul 03.00) hanya memperbarui. Akun baru dibuat saat Koordinator menekan **Sinkronkan sekarang**, supaya kata sandinya bisa dibagikan.
- Akun Kepsek, Kesiswaan, dan Pembina tetap dibuat Koordinator. Isi emailnya (tombol **Atur Google** di daftar akun), sama dengan email di Master Data, agar bisa masuk dengan SSO.

## Awal tahun ajaran
1. Koordinator > **Pendaftaran Peserta** > **Mulai Tahun Ajaran Baru**. Pendaftaran terbuka dan semua siswa memilih ekskul lagi.
2. Setelah batas waktu, klik tombol untuk menutup pendaftaran. Sejak itu siswa tidak bisa pindah sampai tahun ajaran berikutnya; Koordinator dan pembina tetap bisa memindahkan.
3. Tahun ini juga dipakai untuk anggaran, jadi ganti tahun hanya di awal tahun ajaran, bukan Januari.

## Mengatur logo aplikasi
1. Login Koordinator > **Pengaturan** > **Logo & Nama Aplikasi**. Pilih logo, atur warna dan ukuran, lalu simpan.
2. Klik **Unduh ikon untuk GitHub**, ekstrak, lalu unggah `manifest.json` dan folder `icons` ke repository menggantikan yang lama. Langkah ini membuat ikon juga benar pada kunjungan pertama dan di iPhone.
3. Aplikasi yang sudah terpasang mungkin masih memakai ikon lama. Hapus lalu pasang lagi agar pasti berganti.

## Akun pembina otomatis
Akun login pembina dibuat saat ekskul ditambah, diedit, atau diimpor oleh Koordinator. Untuk ekskul yang sudah telanjur diisi, klik **Buat … akun pembina** di atas tabel Master Ekskul. Sandinya tampil sekali; bila hilang, klik **Sandi baru** di daftar akun.

Cara lain lewat Excel: Master Ekskul & Akun → **Template Akun**. Pembina di Master Ekskul yang belum punya akun sudah terisi di berkasnya, lalu klik **Import Akun**. Peran boleh ditulis dengan huruf besar atau kecil. Baris dengan peran yang tidak dikenal, ekskul yang tidak ada, atau username ganda dilewati dan alasannya ditampilkan.

## Menempatkan siswa ke ekskul oleh admin
Cocok bila ekskul sudah berjalan dan siswa sudah memilih sebelum aplikasi dipakai.
1. Menu Pendaftaran Peserta → **Template Excel**. Berkas `Penempatan_Ekskul_<tahun>.xlsx` berisi semua akun siswa yang belum punya ekskul tahun ini, plus lembar `Daftar_Ekskul`.
2. Isi kolom **Ekskul** dengan ID (`EKS-01`) atau nama ekskul (`Pramuka`). Baris yang dibiarkan kosong tidak diproses.
3. Klik **Import Peserta** (butuh internet). Server menempatkan siswa ke tahun ajaran aktif, mengambil nama dan kelas dari akun siswa (Master Data), dan melewati siswa yang sudah punya ekskul tahun ini. Hasilnya ditampilkan beserta alasan tiap baris yang dilewati.
4. Klik **Tutup Portal** agar siswa tidak mengganti pilihannya sendiri. Admin tetap bisa memindahkan siswa lewat tombol ubah.

Siswa masuk dengan NIS/NISN dan kata sandi dari admin. Bila lupa: **Master Ekskul & Akun** → pilih kelas → **Lihat sandi siswa** atau **Unduh Excel**. **Sandi baru** mengganti sandi satu siswa dan mengeluarkan perangkat yang memakai sandi lama.

## Persentase kehadiran per ekskul per bulan (laporan akhir semester)
Daftar Hadir → tab **Persentase per Bulan (Laporan Semester)**. Wali kelas melihatnya di halaman Wali Kelas, khusus kelasnya.
- **Rekap per ekskul** (tampilan awal): satu baris per ekskul, satu kolom per bulan. Pilih **Rincian siswa** untuk melihat siswa satu ekskul.
- Pilih semester. Ganjil = Juli–Desember, Genap = Januari–Juni.
- Persentase = jumlah Hadir : seluruh catatan presensi pada bulan itu. Izin dan Sakit tidak dihitung hadir.
- Persentase semester dihitung dari seluruh pertemuan, bukan rata-rata persentase bulanan. Bulan tanpa presensi ditulis "–", bukan 0%.
- **Cetak laporan** (A4, kop sekolah, tanda tangan) dan **Unduh Excel**.

## Honor pembina per semester (hanya Koordinator)
Buka Daftar Hadir → tab Presensi Guru / Pembina → kartu **Rekap honor pembina**.
- Honor dihitung **per pertemuan** dan dibayarkan di akhir semester (Ganjil = Juli–Desember, Genap = Januari–Juni, tahun ajaran aktif).
- **Hadir** dibayar ke pembina utama. **Digantikan** dibayar ke guru pengganti, dan namanya wajib diisi (server menolak bila kosong). Izin, Sakit, dan Tanpa Keterangan tidak dibayar.
- Tarif per pertemuan ditetapkan manual per orang, lalu **Simpan tarif**. Tarif tersimpan di sheet `Honor_Pembina` (dibuat otomatis).
- Server hanya mengirim data tarif ke akun Koordinator; peran lain menerima daftar kosong dan tidak bisa menyimpan tarif.
- Nama dikelompokkan tanpa membedakan huruf besar-kecil dan spasi ganda. Ejaan berbeda (mis. "Bu Sari" dan "Ibu Sari") tetap terhitung dua orang, jadi pilih nama dari daftar saran saat mengisi daftar hadir.
- **Cetak rekap honor** membuat rekap A4 dengan kop sekolah, terbilang, dan tanda tangan Kepala Sekolah.

## Keamanan
- Rahasia (kunci sesi `HMAC_SECRET`, kunci API Master Data, `GOOGLE_CLIENT_ID`) hanya di **Properti Skrip**, tidak di kode, sheet, log, atau balasan ke browser. `js/config.js` hanya berisi alamat `/exec` dan Client ID (publik).
- Sandi disimpan sebagai hash bergaram yang dihitung berulang (`v2$…` di kolom `Password_Hash`). Isi kolom itu tidak bisa dipakai untuk masuk. Hash versi lama otomatis diganti saat pemiliknya login.
- Khusus siswa, ada salinan sandi tersandi di sheet `Sandi_Siswa` agar Koordinator bisa melihatnya lagi. Kunci pembukanya (`ARSIP_SECRET`) hanya di Properti Skrip; jangan dihapus. Salinan ini tidak ikut sinkron. Sandi guru dan pegawai tidak pernah disalin.
- Salah sandi 5 kali untuk satu akun → akun dikunci 15 menit.
- Sandi kosong atau mudah ditebak (mis. `123456`) saat membuat/mengimpor akun diganti sandi acak yang tampil sekali.
- Reset sandi oleh Koordinator langsung mengeluarkan perangkat yang masih login dengan sandi lama.
- Foto nota dan PDF kwitansi disimpan di Google Drive akun sekolah: `Kwitansi Ekskul / 2026-2027 / 12 Desember / Nama Ekskul`. PDF hanya bisa dibuka akun sekolah, foto nota bisa dibuka lewat tautannya agar tampil di aplikasi.
- Isian yang diawali `=`, `+`, `-`, `@` disimpan sebagai teks, tidak dijalankan sebagai rumus Sheets. Kolom nota hanya menerima gambar.
- Fungsi editor: `resetSandiKoordinator` (lupa sandi), `rotasiSecretSesi` (semua orang login ulang), `bersihkanCache`.

## Kecepatan
- Login langsung membawa data awal: **1 panggilan** ke server, halaman pertama tampil tanpa menunggu sinkron.
- Pindah menu tidak memanggil server (data ada di perangkat). Diuji dengan 1.200 siswa dan 20.400 baris presensi: setiap menu tampil < 100 ms.
- Server menyimpan salinan tiap sheet di cache berversi. Sinkron berikutnya tidak membaca Sheets sama sekali; setelah menyimpan, hanya sheet yang berubah yang dibaca ulang.
- Halaman login membangunkan server (`?w=1`) selagi pengguna mengetik.
- Mengetik langsung di Google Sheets langsung terbaca. Menghapus/menyisipkan baris lewat Sheets terbaca ≤ 10 menit, atau segera setelah menjalankan `bersihkanCache`.
- Sheet yang sangat besar (lebih dari ±2,7 MB, mis. presensi beberapa tahun) tidak di-cache dan dibaca langsung; tetap jalan, hanya lebih lambat.

## Migrasi dari spreadsheet lama
Untuk memasang di spreadsheet **baru** sambil membawa data lama (spreadsheet lama hanya dibaca):
1. Pasang backend di spreadsheet baru (bagian 1).
2. **Properti Skrip** → tambah `MIGRASI_SUMBER` = alamat spreadsheet lama (akun Google pemiliknya sama).
3. Jalankan `pindaiMigrasi` → Log menunjukkan jumlah baris baru/diperbarui/dilewati tanpa menulis.
4. Jalankan `jalankanMigrasi`. Aman diulang sesaat sebelum pindah: tidak membuat baris ganda.
Kolom dicocokkan lewat nama. Akun dan pengaturan yang sudah ada di spreadsheet baru tidak ditimpa.

## Hak akses (diperiksa di server)
| Peran | Melihat | Mengubah |
|---|---|---|
| Koordinator | Semua | Semua, kecuali persetujuan final anggaran |
| Kepsek | Pendaftaran, presensi, anggaran, belanja | Menyetujui atau menolak ajuan anggaran |
| Kesiswaan | Semua data kegiatan | - |
| Pembina | Data ekskulnya | Peserta, presensi, nilai, ajuan, belanja, kuota, dan kalimat rapor ekskulnya |
| Wali Kelas | Pendaftaran, presensi, nilai siswa kelasnya | Memilihkan atau memindahkan ekskul siswa kelasnya |
| Peserta | Data dirinya dan sisa kuota | Pendaftarannya sendiri, selama pendaftaran dibuka |

Akun yang dihapus atau dinonaktifkan di sheet `Users` langsung kehilangan akses. Kolom `Peran`, `Kelas`, dan `Ekskul_ID` harus terisi benar karena menjadi dasar pembatasan.

## Cara kerja offline
- Buka aplikasi sekali saat online dan login. Setelah itu aplikasi bisa dibuka tanpa internet dengan data terakhir.
- Presensi, nilai, anggaran, dan data lain yang disimpan saat offline masuk antrean, lalu dikirim otomatis saat aplikasi terbuka dan terhubung.
- Wajib online: login, membuat akun, impor akun/peserta, reset sandi, dan mengatur email Google.
- Jangan hapus data browser selama pita kuning "belum terkirim" masih tampil.

## Saat mengubah berkas
Naikkan `VERSION` di baris atas `sw.js` (misalnya `2.5.0-pwa.2`). Pengguna akan melihat pita "Versi baru tersedia".
