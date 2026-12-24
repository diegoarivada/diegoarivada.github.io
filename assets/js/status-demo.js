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
const next = () => { last = Math.max(Math.floor(Date.now() / 1000), last + 1); return last; };
const good = async () => { lastGood = await make(next()); return lastGood; };

const moves = {
  good: async () => ({ m: await good(), why: 'The signature matches, it\'s on time, and it\'s new. The robot wakes up.' }),
  tamper: async () => { const m = await make(next()); m.body = m.body.replace('"tasks_done":31', '"tasks_done":9000'); return { m, hot: '9000', why: 'Somebody changed the number after it was signed, so the signature no longer matches.' }; },
  replay: async () => { if (!lastGood) await post(await good()); return { m: lastGood, hot: String(lastGood.ts), why: 'The signature is real, but this message was already used. Copying an old one gets you nowhere.' }; },
  key: async () => { const m = await make(next(), newKey()); return { m, hot: m.sig.slice(0, 24), why: 'It looks right, but it wasn\'t signed with my key.' }; },
  late: async () => { const m = await make(Math.floor(Date.now() / 1000) - 600); return { m, hot: String(m.ts), why: 'Signed with the right key, but 10 minutes old. Anything over 5 minutes off gets dropped.' }; },
};

const show = (m, hot) => {
  const text = `POST /beat\nx-beat-timestamp: ${m.ts}\nx-beat-signature: sha256=${m.sig.slice(0, 24)}...\n\n${JSON.stringify(JSON.parse(m.body), null, 2)}`;
  const box = q('[data-req]'); box.textContent = '';
  text.split(hot || '\0').forEach((part, i) => { if (i) { const k = document.createElement('mark'); k.textContent = hot; box.append(k); } box.append(part); });
};
const send = async name => {
  const { m, hot, why } = await moves[name]();
  const { code, text } = await post(m);
  show(m, hot);
  const ok = code === 200;
  q('[data-code]').textContent = code; q('.wire .reply').className = `reply ${ok ? 'yes' : 'no'}`;
  q('[data-res]').textContent = text; q('[data-why]').textContent = why;
  document.querySelectorAll('[data-send]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.send === name)));
};
document.querySelectorAll('[data-send]').forEach(b => b.addEventListener('click', () => send(b.dataset.send)));
send('good');
