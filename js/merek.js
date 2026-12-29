/* Nama, ikon, dan warna aplikasi yang diatur Koordinator (menu Pengaturan).
 * Ikon dipakai di tiga tempat: tampilan aplikasi, manifest (ikon saat dipasang),
 * dan apple-touch-icon (iPhone). Berkas hasilnya disimpan di cache "ekskul-merek"
 * lalu disajikan oleh sw.js, karena GitHub Pages tidak bisa menulis berkas. */
window.Merek = (function () {
  const BAWAAN = { nama: 'Appweb Ekskul', ikon: '', warna: '#0B2447' };
  const KUNCI = 'appweb_ekskul_merek_v1';
  const CACHE = 'ekskul-merek';
  const BATAS_KARAKTER = 40000; // satu sel Google Sheets maksimal 50.000
  let aktif = Object.assign({}, BAWAAN);

  function rapikan(m) {
    m = m || {};
    return {
      nama: String(m.nama || '').trim().slice(0, 40) || BAWAAN.nama,
      ikon: /^data:image\/(png|jpeg|webp);base64,/.test(m.ikon || '') ? m.ikon : '',
      warna: /^#[0-9a-f]{6}$/i.test(m.warna || '') ? m.warna : BAWAAN.warna
    };
  }

  const dariPengaturan = (p) => rapikan({ nama: p.appNama, ikon: p.appIkon, warna: p.appWarna });
  const namaPendek = (nama) => (nama.length <= 12 ? nama : nama.slice(0, 12).replace(/\s+\S*$/, '').trim() || nama.slice(0, 12));

  function muatGambar(src) {
    return new Promise((ok, gagal) => {
      const img = new Image();
      if (/^https?:/.test(src)) img.crossOrigin = 'anonymous';
      img.onload = () => ok(img);
      img.onerror = () => gagal(new Error('Gambar tidak bisa dibaca.'));
      img.src = src;
    });
  }

  // Logo digambar utuh di tengah kotak berwarna; skala 0-1 terhadap sisi kotak.
  function lukis(img, sisi, warna, skala) {
    const c = document.createElement('canvas');
    c.width = c.height = sisi;
    const x = c.getContext('2d');
    x.fillStyle = warna;
    x.fillRect(0, 0, sisi, sisi);
    if (img) {
      const lebar = img.naturalWidth || 512;
      const tinggi = img.naturalHeight || 512;
      const k = sisi * skala / Math.max(lebar, tinggi);
      x.imageSmoothingQuality = 'high';
      x.drawImage(img, (sisi - lebar * k) / 2, (sisi - tinggi * k) / 2, lebar * k, tinggi * k);
    }
    return c;
  }

  // Satu gambar persegi yang cukup kecil untuk disimpan di sel Google Sheets.
  function padatkan(img, warna, skala) {
    const coba = [[512, 'image/png'], [512, 'image/webp', .92], [512, 'image/webp', .8], [512, 'image/jpeg', .85], [384, 'image/jpeg', .82], [256, 'image/jpeg', .8], [192, 'image/jpeg', .7]];
    for (const [sisi, tipe, mutu] of coba) {
      const url = lukis(img, sisi, warna, skala).toDataURL(tipe, mutu);
      if (url.startsWith('data:' + tipe) && url.length <= BATAS_KARAKTER) return url;
    }
    throw new Error('Gambar terlalu rumit untuk dijadikan ikon. Coba logo lain.');
  }

  const kePng = (canvas) => new Promise((ok) => canvas.toBlob(ok, 'image/png'));

  function sidik(m) {
    let h = 2166136261;
    for (const c of m.nama + m.warna + m.ikon) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return (h >>> 0).toString(36);
  }

  function manifest(m, ikon) {
    return {
      name: m.nama, short_name: namaPendek(m.nama), lang: 'id',
      description: 'Pendaftaran, presensi, penilaian, dan anggaran ekstrakurikuler sekolah.',
      start_url: './', scope: './', display: 'standalone',
      background_color: '#F4F7FE', theme_color: m.warna,
      icons: [
        { src: ikon[0], sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: ikon[1], sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: ikon[2], sizes: '512x512', type: 'image/png', purpose: 'maskable' }
      ]
    };
  }

  function gambarTampilan(m) {
    document.title = m.nama;
    document.querySelectorAll('.js-merek-nama').forEach((e) => { e.textContent = m.nama === BAWAAN.nama ? e.dataset.bawaan : m.nama; });
    document.querySelectorAll('.js-merek-logo').forEach((e) => {
      if (!e.dataset.bawaan) e.dataset.bawaan = e.innerHTML;
      if (!m.ikon) { e.innerHTML = e.dataset.bawaan; return; }
      e.replaceChildren(Object.assign(new Image(), { src: m.ikon, alt: '', className: 'merek-img' }));
    });
    document.querySelector('meta[name="theme-color"]').content = m.warna;
  }

  async function pasangManifest(m) {
    const link = document.querySelector('link[rel="manifest"]');
    const apple = document.querySelector('link[rel="apple-touch-icon"]');
    if (!m.ikon && m.nama === BAWAAN.nama) {
      link.href = './manifest.json';
      apple.href = './icons/apple-touch-icon.png';
      if (window.caches) await caches.delete(CACHE);
      return;
    }
    const img = m.ikon ? await muatGambar(m.ikon) : null;
    if (img) apple.href = lukis(img, 180, m.warna, 1).toDataURL('image/png');
    if (!window.caches || !('serviceWorker' in navigator)) return;

    const id = sidik(m);
    const url = (nama) => new URL('./' + nama, location.href).href;
    const ikon = img
      ? ['./icons/merek-' + id + '-192.png', './icons/merek-' + id + '-512.png', './icons/merek-' + id + '-512.png']
      : ['./icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];
    const alamatManifest = url('manifest.json?merek=' + id);
    const cache = await caches.open(CACHE);
    if (!(await cache.match(alamatManifest))) {
      for (const lama of await cache.keys()) await cache.delete(lama);
      if (img) {
        for (const sisi of [192, 512]) {
          await cache.put(url('icons/merek-' + id + '-' + sisi + '.png'), new Response(await kePng(lukis(img, sisi, m.warna, 1)), { headers: { 'Content-Type': 'image/png' } }));
        }
      }
      await cache.put(alamatManifest, new Response(JSON.stringify(manifest(m, ikon)), { headers: { 'Content-Type': 'application/manifest+json' } }));
    }
    // Manifest baru hanya terbaca bila halaman sudah dilayani service worker.
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((ok) => navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }));
    }
    if (sidik(aktif) === id) link.href = './manifest.json?merek=' + id;
  }

  function terapkan(m) {
    aktif = rapikan(m);
    try { localStorage.setItem(KUNCI, JSON.stringify(aktif)); } catch (e) { /* penyimpanan penuh: tetap tampil */ }
    gambarTampilan(aktif);
    pasangManifest(aktif).catch((err) => console.warn('Ikon aplikasi belum terpasang:', err.message));
  }

  /* Tombol SSO. Alamatnya (bukan rahasia) diingat di perangkat supaya tombol langsung tampil.
   * null = belum tahu, tombol tampil tetapi menunggu; '' = SSO tidak dipakai, tombol disembunyikan. */
  const KUNCI_SSO = 'appweb_ekskul_sso';
  function tampilkanSso(alamat) {
    const kotak = document.getElementById('ssoLogin');
    if (!kotak) return;
    const btn = kotak.querySelector('button'), siap = /^https:\/\//.test(alamat || '');
    kotak.hidden = alamat === '' || (alamat !== null && !siap);
    kotak.dataset.alamat = siap ? alamat : '';
    btn.disabled = !siap;
    btn.lastChild.textContent = siap ? ' Masuk dengan SSO Sekolah' : ' Menyiapkan SSO Sekolah...';
  }

  // Dipanggil saat aplikasi dibuka dan setiap halaman login tampil: pakai yang tersimpan, lalu tanya server.
  async function mulai(gasUrl) {
    let simpanan = null;
    try { simpanan = JSON.parse(localStorage.getItem(KUNCI)); } catch (e) { /* abaikan */ }
    if (simpanan) terapkan(simpanan);
    if (!gasUrl) return;
    let sso = null;
    try { sso = localStorage.getItem(KUNCI_SSO); } catch (e) { /* abaikan */ }
    tampilkanSso(sso);
    try {
      const res = await (await fetch(gasUrl + '?action=merek')).json();
      if (res.success && res.merek) terapkan(res.merek);
      // Alamat tombol SSO Master Data (bukan rahasia). Kosong = tombol disembunyikan.
      if (res.success) {
        sso = res.sso || '';
        tampilkanSso(sso);
        try { localStorage.setItem(KUNCI_SSO, sso); } catch (e) { /* abaikan */ }
      }
    } catch (e) { /* offline: pakai yang tersimpan */ }
    if (sso === null) tampilkanSso(''); // server tidak menjawab dan alamatnya belum pernah diketahui
  }

  // Berkas siap unggah ke GitHub, supaya ikon juga benar sebelum service worker aktif.
  async function berkasPermanen(m) {
    m = rapikan(m);
    const img = await muatGambar(m.ikon);
    const png = (sisi) => kePng(lukis(img, sisi, m.warna, 1));
    return {
      'icons/icon-192.png': await png(192),
      'icons/icon-512.png': await png(512),
      'icons/icon-maskable-512.png': await png(512),
      'icons/apple-touch-icon.png': await png(180),
      'icons/favicon-32.png': await png(32),
      'manifest.json': JSON.stringify(manifest(m, ['./icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png']), null, 2)
    };
  }

  return { BAWAAN, namaPendek, mulai, terapkan, dariPengaturan, muatGambar, lukis, padatkan, berkasPermanen };
})();
