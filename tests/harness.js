/* Vega test harness — a tiny in-browser runner. Drives the real app and console in two frames on the same origin. */
(function () {
  const T = (window.T = { tests: [], results: [], errs: { fa: [], fc: [] }, cur: null });
  const KEYS = () => Object.keys(localStorage).filter((k) => k.startsWith('vega.'));
  T.CATS = ['Smoke', 'Sanity', 'Unit', 'Integration', 'System', 'Regression', 'UAT', 'Load', 'Stress', 'Spike', 'Soak', 'Security', 'Usability', 'Compatibility'];
  T.test = (cat, name, fn) => T.tests.push({ cat, name, fn });
  T.wait = (ms) => new Promise((r) => setTimeout(r, ms));
  T.until = async (fn, ms = 8000, what = 'condition') => { const t0 = performance.now(); for (;;) { let v; try { v = fn(); } catch (e) { v = false; } if (v) return v; if (performance.now() - t0 > ms) throw new Error(`Timed out after ${ms} ms waiting for: ${what}`); await T.wait(80); } };
  T.ok = (c, msg) => { if (!c) throw new Error(msg || 'Expected a true value'); };
  T.eq = (a, b, msg) => { if (a !== b) throw new Error(`${msg || 'Values differ'}: got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); };
  T.near = (a, b, tol, msg) => { if (!(Math.abs(a - b) <= tol)) throw new Error(`${msg || 'Not close'}: got ${a}, expected ${b} ± ${tol}`); };
  T.note = (s) => { if (T.cur) T.cur.notes.push(String(s)); };
  T.skip = (why) => { const e = new Error(why); e.skip = true; throw e; };
  T.clear = () => KEYS().forEach((k) => localStorage.removeItem(k));
  T.core = () => JSON.parse(localStorage.getItem('vega.core.v1') || 'null');
  T.pct = (arr, p) => { const a = arr.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor((p / 100) * a.length))]; };

  // frames
  T.frame = (id) => document.getElementById(id);
  T.close = async (id) => { T.frame(id).src = 'about:blank'; await T.wait(120); };
  T.size = (id, w, h) => { const f = T.frame(id); f.style.width = w + 'px'; f.style.height = h + 'px'; };
  T.open = async (id, url, w, h) => {
    const f = T.frame(id); if (w) T.size(id, w, h); T.errs[id] = [];
    f.src = 'about:blank'; await T.wait(60); f.src = url;
    const ready = id === 'fa' ? (x) => x.V && x.V.link && x.V.app && x.V.app.cur : (x) => x.K && x.K.cur && x.document.querySelector('#kmain .page');
    await T.until(() => { const x = f.contentWindow; return x && x.location.href !== 'about:blank' && ready(x); }, 15000, `${url} to start`);
    const x = f.contentWindow;
    x.addEventListener('error', (e) => T.errs[id].push(`${e.message} @ ${(e.filename || '').split('/').pop()}:${e.lineno}`));
    x.addEventListener('unhandledrejection', (e) => T.errs[id].push('Unhandled promise: ' + (e.reason && e.reason.message)));
    const ce = x.console.error; x.console.error = (...a) => { T.errs[id].push('console.error: ' + a.map((v) => (v && v.message) || String(v)).join(' ').slice(0, 200)); ce.apply(x.console, a); };
    return x;
  };
  T.noErrors = (id) => T.eq(T.errs[id].length, 0, `Script errors in ${id === 'fa' ? 'the app' : 'the console'}: ${T.errs[id].slice(0, 3).join(' | ')}`);

  // files the suite expects to be served; refreshed past the HTTP cache before a run
  T.FILES = ['index.html', 'manifest.webmanifest', 'sw.js', 'css/styles.css', 'icons/icon-192.png', 'backend/bus.js', 'backend/services.js', 'console/index.html', 'console/console.css', 'console/seed.js', 'console/kit.js', 'console/boot.js', 'console/v-control.js', 'console/v-crm.js', 'console/v-cx.js', 'console/v-trading.js', 'console/v-backoffice.js', 'console/v-mf.js', 'console/v-risk2.js', 'console/v-control2.js', 'console/v-insight.js'].concat(['core', 'data', 'market', 'options', 'commodity', 'store', 'mf', 'risk', 'views-commodity', 'views-mf', 'views-risk', 'charts', 'ui', 'orderpad', 'views-home', 'views-stock', 'views-portfolio', 'views-fno', 'views-invest', 'views-screener', 'views-tools', 'views-mtf', 'views-more', 'views-support', 'guide', 'pwa', 'app', 'link'].map((f) => `js/${f}.js`));
  T.src = {};
  T.prepare = async () => { for (const f of T.FILES) { const r = await fetch('../' + f, { cache: 'reload' }); T.src[f] = { status: r.status, text: /\.(js|html|css|webmanifest)$/.test(f) ? await r.text() : '' }; } };

  // run
  T.run = async (only, onStep) => {
    const backup = {}; KEYS().forEach((k) => { backup[k] = localStorage.getItem(k); }); sessionStorage.setItem('vega.test.backup', JSON.stringify(backup));
    T.results = []; const t00 = performance.now();
    try {
      await T.prepare();
      for (const t of T.tests) {
        if (only && only.length && !only.includes(t.cat)) continue;
        const r = (T.cur = { cat: t.cat, name: t.name, status: 'pass', ms: 0, err: '', notes: [] }); onStep && onStep(r, true);
        const t0 = performance.now();
        try { await t.fn(); } catch (e) { r.status = e.skip ? 'skip' : 'fail'; r.err = e.message || String(e); if (!e.skip) console.warn('[test failed]', t.cat, t.name, e); }
        r.ms = Math.round(performance.now() - t0); T.results.push(r); onStep && onStep(r, false);
      }
    } finally {
      await T.close('fa'); await T.close('fc'); T.clear(); Object.keys(backup).forEach((k) => localStorage.setItem(k, backup[k])); sessionStorage.removeItem('vega.test.backup');
    }
    const by = {}; T.results.forEach((r) => { by[r.cat] = by[r.cat] || { pass: 0, fail: 0, skip: 0, ms: 0 }; by[r.cat][r.status]++; by[r.cat].ms += r.ms; });
    return (window.__report = { when: new Date().toISOString(), agent: navigator.userAgent, totalMs: Math.round(performance.now() - t00), pass: T.results.filter((r) => r.status === 'pass').length, fail: T.results.filter((r) => r.status === 'fail').length, skip: T.results.filter((r) => r.status === 'skip').length, by, results: T.results });
  };
  // if a previous run was interrupted, put the saved demo data back
  const left = sessionStorage.getItem('vega.test.backup'); if (left) { try { const b = JSON.parse(left); T.clear(); Object.keys(b).forEach((k) => localStorage.setItem(k, b[k])); } catch (e) {} sessionStorage.removeItem('vega.test.backup'); }
})();
