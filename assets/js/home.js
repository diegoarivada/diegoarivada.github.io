// Attack test: same probes as the live security.js. The verdict comes from the browser's securitypolicyviolation event.
(() => {
  const btn = document.querySelector('[data-lab-run]');
  const lanes = [...document.querySelectorAll('.lanes li')];
  const summary = document.querySelector('[data-lab-summary]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const script = set => { const s = document.createElement('script'); set(s); document.body.append(s); s.remove(); };
  const probes = [
    () => script(s => { s.textContent = 'window.cspProbeRan = true;'; }),
    () => script(s => { s.src = 'https://example.com/probe.js'; }),
    () => { try { (0, eval)('window.cspProbeRan = true;'); } catch { /* blocked */ } },
    () => { fetch('https://example.com/probe?stolen=nothing', { mode: 'no-cors' }).catch(() => {}); },
  ];
  const run = probe => new Promise(done => {
    const hit = e => { clearTimeout(t); document.removeEventListener('securitypolicyviolation', hit); done(e); };
    const t = setTimeout(() => { document.removeEventListener('securitypolicyviolation', hit); done(null); }, 1200);
    document.addEventListener('securitypolicyviolation', hit);
    probe();
  });
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    for (const lane of lanes) { lane.className = ''; lane.querySelector('em').textContent = 'Ready'; }
    await wait(60);
    let blocked = 0;
    for (const [i, lane] of lanes.entries()) {
      lane.classList.add('go');
      const [v] = await Promise.all([run(probes[i]), wait(calm ? 0 : 560)]);
      if (v) blocked++;
      lane.classList.add(v ? 'blocked' : 'passed');
      lane.querySelector('em').textContent = v ? `Blocked by ${v.effectiveDirective}` : 'Got through';
    }
    summary.textContent = `${blocked} of ${lanes.length} blocked by your browser, using this site\u2019s own rules.`;
    summary.classList.add('done');
    btn.textContent = 'Run them again';
    btn.disabled = false;
  });
})();

// EarDeck cutoff. Numbers come from the EarDeck 0.1.1 changelog: worn -66 to -77, far away about -90, old -75, new -85.
(() => {
  const input = document.querySelector('#cutoff');
  const q = s => document.querySelector(s);
  const MIN = 62, MAX = 94, WORN = [66, 77], FAR = [88, 92];
  const inside = ([a, b], v) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  const set = (el, text, cls) => { el.textContent = text; el.className = cls; };
  const draw = () => {
    const v = +input.value, worn = inside(WORN, v), far = inside(FAR, v);
    q('.area').style.setProperty('--cut', (v - MIN) / (MAX - MIN) * 100);
    q('.band.worn').style.setProperty('--in', worn);
    q('.band.far').style.setProperty('--in', far);
    q('[data-cut]').textContent = `-${v} dBm`;
    input.setAttribute('aria-valuetext', `-${v} dBm`);
    set(q('[data-battery]'), worn === 1 ? '85%' : worn > 0 ? 'Drops to "--"' : '--', worn === 1 ? 'good' : 'bad');
    set(q('[data-far]'), far > 0 ? 'Getting in' : 'Ignored', far > 0 ? 'bad' : 'good');
    q('[data-verdict]').textContent =
      v === 75 ? 'This is where I had it. Part of your own signal gets ignored.'
      : v === 85 ? 'This is where I moved it. Your AirPods always get through, with room to spare on both sides.'
      : far > 0 ? 'Too loose. Now it listens to devices that are nowhere near you.'
      : worn === 0 ? 'Too strict. It can\'t hear your AirPods at all.'
      : worn < 1 ? 'Too strict. The battery level still cuts out while you wear them.'
      : v < 80 ? 'It works, but barely. One bad angle and the battery cuts out again.'
      : 'That works. I picked -85.';
  };
  input.addEventListener('input', draw);
  q('[data-fix]').addEventListener('click', () => { input.value = 85; draw(); });
  draw();
})();
