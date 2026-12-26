function transact(mode, fn) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("hearthglow-assets", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("skins");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("skins", mode);
      const r = fn(tx.objectStore("skins"));
      tx.oncomplete = () => {
        db.close();
        resolve(r.result);
      };
      tx.onerror = tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export const getSkin = (id) => transact("readonly", (s) => s.get(id));
export const storeSkin = (id, file) =>
  transact("readwrite", (s) => s.put(file, id));
