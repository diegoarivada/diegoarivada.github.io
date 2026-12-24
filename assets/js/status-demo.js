// Runs the site's real status Worker in the visitor's browser, with a throwaway key and an in-memory store.
// Nothing here talks to the live service. Every status code comes from the Worker, not from this file.
import worker from '../../worker/src/index.js';

const q = s => document.querySelector(s);
const enc = new TextEncoder();
const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
const newKey = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const store = new Map();
const env = { BEAT_SECRET: newKey(), STATUS: { get: async k => (store.has(k) ? JSON.parse(store.get(k)) : null), put: async (k, v) => { store.set(k, v); } } };
let last = 0, lastGood = null;

const sign = async (key, text) => {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(text))));
};
const make = async (ts, key = env.BEAT_SECRET) => {
  const body = JSON.stringify({ v: 1, state: 'awake', sent_at: ts, stats: { tasks_done: 31 } });
  return { ts, body, sig: await sign(key, `${ts}.${body}`) };
};
const post = async m => {
  const r = await worker.fetch(new Request('https://status.test/beat', { method: 'POST', headers: { 'x-beat-timestamp': String(m.ts), 'x-beat-signature': `sha256=${m.sig}` }, body: m.body }), env);
  return { code: r.status, text: await r.text() };
};
const now = () => Math.floor(Date.now() / 1000);
const next = () => { last = Math.max(now(), last + 1); return last; };
// A message the Worker already accepted and would still call fresh, so a replay fails for being a replay.
const accepted = async () => {
  if (!lastGood || now() - lastGood.ts > 240) {
    const m = await make(next());
    if ((await post(m)).code === 200) lastGood = m;
  }
  return lastGood;
};

const moves = {
  good: async () => ({ m: await make(next()), code: 200, why: 'The signature matches, it\'s on time, and it\'s new. The site would show the robot awake.' }),
  tamper: async () => { const m = await make(next()); m.body = m.body.replace('"tasks_done":31', '"tasks_done":9000'); return { m, code: 401, hot: '9000', why: 'Somebody changed the number after it was signed, so the signature no longer matches.' }; },
  replay: async () => { const m = await accepted(); return { m, code: 409, hot: String(m.ts), why: 'The signature is real, but this message was already used. Copying an old one gets you nowhere.' }; },
  key: async () => { const m = await make(next(), newKey()); return { m, code: 401, hot: m.sig.slice(0, 24), why: 'It looks right, but it wasn\'t signed with my key.' }; },
  late: async () => { const m = await make(now() - 600); return { m, code: 401, hot: String(m.ts), why: 'Signed with the right key, but 10 minutes old. Anything over 5 minutes off gets dropped.' }; },
};

const show = (m, hot) => {
  const text = `POST /beat\nx-beat-timestamp: ${m.ts}\nx-beat-signature: sha256=${m.sig.slice(0, 24)}...\n\n${JSON.stringify(JSON.parse(m.body), null, 2)}`;
  const box = q('[data-req]'); box.textContent = '';
  text.split(hot || '\0').forEach((part, i) => { if (i) { const k = document.createElement('mark'); k.textContent = hot; box.append(k); } box.append(part); });
};
const send = async name => {
  const { m, hot, why, code: expected } = await moves[name]();
  const { code, text } = await post(m);
  if (name === 'good' && code === 200) lastGood = m;
  show(m, hot);
  const ok = code === 200;
  q('[data-code]').textContent = code; q('.wire .reply').className = `reply ${ok ? 'yes' : 'no'}`;
  q('[data-res]').textContent = text; q('[data-why]').textContent = code === expected ? why : 'That isn\'t the answer I expected. Try sending a real message first.';
  document.querySelectorAll('[data-send]').forEach(b => b.classList.toggle('on', b.dataset.send === name));
};

// One message at a time, so a slow answer can never land on top of a newer one.
let line = Promise.resolve();
const queue = name => (line = line.then(() => send(name)).catch(() => {
  q('[data-why]').textContent = 'This demo couldn\'t run in your browser. The Worker code is linked below.';
}));
if (globalThis.crypto?.subtle) {
  document.querySelectorAll('[data-send]').forEach(b => b.addEventListener('click', () => queue(b.dataset.send)));
  // Announce answers to screen readers only after the first one, so the page doesn't talk while it loads.
  queue('good').then(() => q('[data-answer]').setAttribute('aria-live', 'polite'));
} else {
  document.querySelectorAll('[data-send]').forEach(b => { b.disabled = true; });
  q('[data-why]').textContent = 'This demo needs a secure (HTTPS) connection.';
}
