/* Fitur PWA: service worker, tombol pasang, pita status offline & pembaruan. */
window.PWA = (function () {
  let promptPasang = null;
  let menunggu = 0;
  let swBaru = null;
  let muatUlang = false;
  let terpasang = false;

  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function gambarPita() {
    const pita = document.getElementById('pwaBar');
    if (!pita) return;
    let teks = '';
    let kelas = '';
    let aksi = null;
    if (swBaru) {
      teks = 'Versi baru aplikasi tersedia.';
      kelas = 'baru';
      aksi = ['Perbarui', () => { muatUlang = true; swBaru.postMessage('SKIP_WAITING'); }];
    } else if (!navigator.onLine) {
      teks = menunggu
        ? `Offline. ${menunggu} perubahan tersimpan di perangkat dan akan dikirim saat online.`
        : 'Offline. Menampilkan data terakhir yang tersimpan.';
      kelas = 'offline';
    } else if (menunggu) {
      teks = `${menunggu} perubahan belum terkirim ke database.`;
      kelas = 'offline';
      aksi = ['Kirim sekarang', () => window.kirimAntrean && window.kirimAntrean()];
    }
    pita.className = 'no-print pwa-bar ' + kelas;
    pita.hidden = !teks;
    pita.replaceChildren(Object.assign(document.createElement('span'), { textContent: teks }));
    if (aksi) {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: aksi[0] });
      b.addEventListener('click', aksi[1]);
      pita.append(b);
    }
  }

  function gambarTombolPasang() {
    const tampil = !standalone() && !terpasang;
    document.querySelectorAll('.js-pasang').forEach((b) => { b.hidden = !tampil; });
  }

  async function pasang() {
    if (promptPasang) {
      const p = promptPasang;
      promptPasang = null;
      p.prompt();
      await p.userChoice;
      gambarTombolPasang();
      return;
    }
    // Browser belum menawarkan pemasangan otomatis: tunjukkan cara manualnya.
    const ua = navigator.userAgent;
    let judul = 'Pasang di Komputer';
    let langkah = ['Buka halaman ini di <strong>Chrome</strong> atau <strong>Edge</strong>.', 'Klik ikon <strong>pasang</strong> di ujung kanan kolom alamat.', 'Bila ikonnya tidak ada, buka menu <strong>⋮</strong> dan cari pilihan <strong>Instal</strong>. Bila tidak ada juga, aplikasi mungkin sudah terpasang.'];
    if (/FBAN|FBAV|Instagram|Line\/|WhatsApp|; wv\)/i.test(ua)) {
      judul = 'Buka di browser dulu';
      langkah = ['Halaman ini terbuka di dalam aplikasi lain, sehingga tidak bisa dipasang.', 'Ketuk menu <strong>⋮</strong> atau <strong>…</strong>, lalu pilih <strong>Buka di Chrome</strong> (iPhone: <strong>Buka di Safari</strong>).', 'Ketuk lagi tombol <strong>Pasang Aplikasi</strong>.'];
    } else if (ios) {
      judul = 'Pasang di iPhone / iPad';
      langkah = ['Buka halaman ini di <strong>Safari</strong>.', 'Ketuk tombol <strong>Bagikan</strong> (kotak dengan panah ke atas).', 'Pilih <strong>Tambah ke Layar Utama</strong>, lalu ketuk <strong>Tambah</strong>.'];
    } else if (/Android/i.test(ua)) {
      judul = 'Pasang di Android';
      langkah = ['Buka halaman ini di <strong>Chrome</strong>.', 'Ketuk menu <strong>⋮</strong> di kanan atas.', 'Pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.'];
    }
    openCrudModal(judul, 'fa-mobile-screen', '<ol class="list-decimal list-inside space-y-2 text-sm text-slate-700 leading-relaxed">' + langkah.map((l) => '<li>' + l + '</li>').join('') + '</ol>');
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    promptPasang = e;
    gambarTombolPasang();
  });
  window.addEventListener('appinstalled', () => { promptPasang = null; terpasang = true; gambarTombolPasang(); });
  window.addEventListener('online', gambarPita);
  window.addEventListener('offline', gambarPita);
  document.addEventListener('DOMContentLoaded', () => { gambarPita(); gambarTombolPasang(); });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
      try {
        const reg = await navigator.serviceWorker.register('./sw.js');
        const cek = (sw) => {
          if (sw && sw.state === 'installed' && navigator.serviceWorker.controller) { swBaru = sw; gambarPita(); }
        };
        cek(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const sw = reg.installing;
          sw.addEventListener('statechange', () => cek(sw));
        });
        // Aplikasi terpasang bisa terbuka berhari-hari: cek versi saat ditampilkan lagi.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible' && navigator.onLine) reg.update().catch(() => {});
        });
      } catch (err) {
        console.error('Service worker gagal didaftarkan:', err);
      }
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (muatUlang) location.reload(); });
  }

  return { pasang, setMenunggu(n) { menunggu = n; gambarPita(); } };
})();
