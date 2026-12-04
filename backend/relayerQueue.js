// relayerQueue.js
// 1) enqueueRelayer: runs every transaction that is sent from the organizer/relayer
//    wallet one at a time, so two requests never use the same nonce.
// 2) withKeyLock: runs tasks with the same key one at a time (e.g. one slot at a time),
//    so two people cannot book the last seat at the same moment.
// Both work inside ONE running server (Render free plan = 1 instance).

let relayerChain = Promise.resolve();

function enqueueRelayer(task) {
  const run = relayerChain.then(task, task);
  relayerChain = run.catch(() => {});
  return run;
}

const keyChains = new Map();

function withKeyLock(key, task) {
  const prev = keyChains.get(key) || Promise.resolve();
  const run = prev.then(task, task);
  const tail = run.catch(() => {});
  keyChains.set(key, tail);
  tail.then(() => {
    if (keyChains.get(key) === tail) keyChains.delete(key);
  });
  return run;
}

// Simple per-user limiter (in memory): at most `max` calls per `windowMs` for each logged-in user.
function userRateLimit({ windowMs = 60000, max = 6, message = 'Too many requests. Please wait a minute and try again.' } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const key = req.user?.id || req.ip;
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return res.status(429).json({ error: message });
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

module.exports = { enqueueRelayer, withKeyLock, userRateLimit };
