/* Vega prototype — boot, router, live quote painting, global event delegation */
(function () {
  const main = document.getElementById('main');
  const app = (V.app = { cur: { name: 'home', p: [] } });

  function parse() { const h = (location.hash || '#/home').replace(/^#\/?/, ''); const parts = h.split('/').map(decodeURIComponent); const name = V.views[parts[0]] ? parts[0] : 'home'; return { name, p: parts.slice(1) }; }

  app.render = (keep) => {
    const v = V.views[app.cur.name], top = main.scrollTop;
    const ae = document.activeElement, fid = ae && main.contains(ae) && ae.id ? ae.id : null, ss = fid && ae.selectionStart != null ? [ae.selectionStart, ae.selectionEnd] : null;
    main.innerHTML = `<div id="demo-bar"></div>` + V.guide.html(app.cur) + v.render(app.cur.p);
    app.demoBar();
    if (v.mount) v.mount(main, app.cur.p);
    if (keep) { main.scrollTop = top; if (fid) { const el = document.getElementById(fid); if (el) { el.focus(); try { if (ss) el.setSelectionRange(ss[0], ss[1]); } catch (e) {} } } } else main.scrollTop = 0;
  };
  app.refresh = () => app.render(true);
  app.demoBar = () => { const el = document.getElementById('demo-bar'); if (el) el.innerHTML = V.state.paper ? `<div class="demo-bar paper">Paper trading — virtual ₹10,00,000 · live simulated prices · nothing here touches your main account</div>` : ''; };

  function route() {
    const prev = V.views[app.cur.name]; if (prev && prev.unmount) prev.unmount();
    app.cur = parse(); V.shell.side(); V.shell.bottom(); app.render(false);
  }

  function paint() {
    document.querySelectorAll('[data-q]').forEach((el) => {
      const q = V.mkt.q(el.dataset.q); if (!q) return; const f = el.dataset.f || 'ltp', t = V.qtxt(q, f);
      if (el.textContent !== t) { el.textContent = t; if (f === 'ltp') { el.classList.remove('fu', 'fd'); el.classList.add(q.dir >= 0 ? 'fu' : 'fd'); setTimeout(() => el.classList.remove('fu', 'fd'), 350); } }
      if (f !== 'ltp' || el.classList.contains('col')) { el.classList.toggle('up', q.chg > 0); el.classList.toggle('down', q.chg < 0); }
    });
    const tf = document.getElementById('top-funds'); if (tf) tf.textContent = V.fmt.compact(V.store.avail());
  }

  let bookQueued = false;
  V.on('book', () => { if (bookQueued) return; bookQueued = true; setTimeout(() => { bookQueued = false; V.shell.top(); if (!V.modal.isOpen() || !V.orderpad.isOpen()) app.refresh(); }, 30); });
  V.on('notif', () => V.shell.top());
  V.on('tick', () => { V.store.onTick(); paint(); const v = V.views[app.cur.name]; if (v.tick) v.tick(); V.orderpad.tick(); });

  // delegated events
  document.addEventListener('click', (e) => {
    if (e.target.id === 'overlay') { V.modal.close(); return; }
    const el = e.target.closest('[data-act]'); if (!el) return;
    const f = V.actions[el.dataset.act]; if (!f) return;
    if (el.tagName === 'A') e.preventDefault();
    e.stopPropagation(); f(el.dataset, el, e);
  });
  document.addEventListener('input', (e) => { const el = e.target.closest('[data-inp]'); if (el && V.actions[el.dataset.inp]) V.actions[el.dataset.inp](el.dataset, el, e); });
  document.addEventListener('change', (e) => { const el = e.target.closest('[data-chg]'); if (el && V.actions[el.dataset.chg]) V.actions[el.dataset.chg](el.dataset, el, e); });
  document.addEventListener('submit', (e) => { const el = e.target.closest('[data-sub]'); if (el) { e.preventDefault(); if (V.actions[el.dataset.sub]) V.actions[el.dataset.sub](el.dataset, el, e); } });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); V.actions.palette({}); return; }
    if (e.key === 'Escape') { V.modal.close(); return; }
    if (V.palKey(e)) return;
    const typing = /INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ''));
    if (e.key === 'Enter' && V.orderpad.isOpen() && V.state.mode === 'pro' && e.target.tagName !== 'BUTTON') { e.preventDefault(); V.orderpad.place(); return; }
    if (typing || V.modal.isOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '/') { e.preventDefault(); V.actions.palette({}); return; }
    const v = V.views[app.cur.name]; if (v.key && V.state.mode === 'pro') v.key(e);
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('resize', () => { const v = V.views[app.cur.name]; if (v.resize) v.resize(); });

  // boot
  V.store.load();
  V.shell.render();
  route();
  V.mkt.start();
  if (!V.state.onboarded) V.onboard();
})();
