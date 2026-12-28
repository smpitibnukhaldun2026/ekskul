/* Antrean kirim offline (IndexedDB).
 * Setiap perubahan dicatat di sini dulu, baru dihapus setelah Apps Script
 * menjawab sukses. Jadi data tidak hilang walau sinyal putus atau aplikasi ditutup. */
window.Outbox = (function () {
  const DB = 'appweb_ekskul_outbox';
  const STORE = 'antrean';
  let dbPromise = null;
  let memori = null; // cadangan bila IndexedDB diblokir browser
  let memoriId = 0;

  function buka() {
    if (!dbPromise) {
      dbPromise = new Promise((ok, gagal) => {
        const r = indexedDB.open(DB, 1);
        r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
        r.onsuccess = () => ok(r.result);
        r.onerror = () => gagal(r.error);
      });
    }
    return dbPromise;
  }

  async function jalankan(mode, fn) {
    const db = await buka();
    return new Promise((ok, gagal) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => ok(req.result);
      tx.onerror = tx.onabort = () => gagal(tx.error);
    });
  }

  async function add(item) {
    if (!memori) {
      try { return await jalankan('readwrite', (s) => s.add(item)); } catch (e) { memori = []; }
    }
    const id = 'm' + (++memoriId);
    memori.push(Object.assign({ id }, item));
    return id;
  }

  async function list(user) {
    let db = [];
    try { db = await jalankan('readonly', (s) => s.getAll()); } catch (e) { /* pakai memori */ }
    return db.concat(memori || []).filter((i) => i.user === user);
  }

  async function update(item) {
    if (String(item.id).startsWith('m')) return;
    await jalankan('readwrite', (s) => s.put(item));
  }

  async function remove(id) {
    if (String(id).startsWith('m')) { memori = memori.filter((i) => i.id !== id); return; }
    await jalankan('readwrite', (s) => s.delete(id));
  }

  async function clear(user) {
    for (const i of await list(user)) await remove(i.id);
  }

  return { add, list, update, remove, clear };
})();
