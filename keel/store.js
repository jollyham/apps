// On-device storage (IndexedDB). Saves run one after another so none overtakes another.
const open = () => new Promise((ok, no) => { const q = indexedDB.open('keel', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error) });
let db, chain = Promise.resolve();
export async function load(key) { db ||= await open(); return new Promise((ok, no) => { const q = db.transaction('kv').objectStore('kv').get(key); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error) }) }
export function put(key, value) {
  const copy = JSON.parse(JSON.stringify(value));
  chain = chain.catch(() => {}).then(async () => { db ||= await open(); await new Promise((ok, no) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(copy, key); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error) }) });
  return chain;
}
