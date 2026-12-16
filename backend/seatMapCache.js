// seatMapCache.js
// Keeps the on-chain ticket list of each event for a few seconds, so many people looking at
// the seat map at the same time cause ONE blockchain read, not one each.
// It is only a temporary copy in memory: nothing is written or deleted in Supabase or on-chain.
// It is cleared after every purchase, cancel, transfer and check-in (see index.js).

const TTL_MS = Number(process.env.SEAT_MAP_CACHE_MS || 5000);
const store = new Map(); // key -> { at, promise }

function getOrLoad(key, loader, ttlMs = TTL_MS) {
  const k = String(key).toLowerCase();
  const hit = store.get(k);
  if (hit && Date.now() - hit.at < ttlMs) return hit.promise;
  const promise = Promise.resolve().then(loader);
  store.set(k, { at: Date.now(), promise });
  // do not keep a failed read
  promise.catch(() => {
    if (store.get(k)?.promise === promise) store.delete(k);
  });
  return promise;
}

function clearSeatMapCache() {
  store.clear();
}

module.exports = { getOrLoad, clearSeatMapCache };
