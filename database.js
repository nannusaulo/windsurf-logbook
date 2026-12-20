/* Archivio locale. Il resto dell'app usa solo LogbookDB.load/save. */
const LogbookDB = (() => {
  const name = "windsurf-logbook";
  function open() {
    return new Promise((resolve,reject) => {
      const request = indexedDB.open(name,1);
      request.onupgradeneeded = () => request.result.createObjectStore("state");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function load() {
    const db = await open();
    return new Promise((resolve,reject) => {
      const tx = db.transaction("state","readonly");
      const req = tx.objectStore("state").get("logbook");
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
      tx.onabort = () => { db.close(); reject(tx.error); };
    });
  }
  async function save(state) {
    const db = await open();
    return new Promise((resolve,reject) => {
      const tx = db.transaction("state","readwrite");
      tx.objectStore("state").put(state,"logbook");
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
      tx.onerror = () => reject(tx.error);
    });
  }
  return {load,save};
})();
