/* Vega tests — Load, Stress, Spike, Soak. These measure the in-browser backbone (storage, rendering, timers), not server capacity. */
(function () {
  const { test, ok, eq, note, until, wait } = T;
  const open = async () => { await H.fresh('trader'); H.noRate(); const A = H.A; A.V.state.risk.maxOrders = 0; A.V.state.risk.maxLoss = 0; A.V.state.ddpi = 'active'; };
  // n orders, alternating buy and sell of one intraday share, each timed
  const burst = (n, sym = 'ITC') => { const ms = [], bad = []; for (let i = 0; i < n; i++) { const t0 = performance.now(); const r = H.place({ id: sym, side: i % 2 ? 'SELL' : 'BUY', qty: 1, product: 'MIS' }); ms.push(performance.now() - t0); if (!r.ok) bad.push(r.msg); } return { ms, bad }; };
  const stats = (ms) => ({ mean: ms.reduce((a, b) => a + b, 0) / ms.length, p50: T.pct(ms, 50), p95: T.pct(ms, 95), max: Math.max(...ms), total: ms.reduce((a, b) => a + b, 0) });
  const size = () => Object.keys(localStorage).filter((k) => k.startsWith('vega.')).reduce((t, k) => t + localStorage.getItem(k).length, 0);
  const nodes = (w) => w.document.getElementsByTagName('*').length;
  const heap = () => (performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null);
  const timeRender = (w, fn) => { const t0 = performance.now(); fn(); return performance.now() - t0; };

  // ================= LOAD =================
  test('Load', '300 orders through the full pipeline: every one booked, timing within budget', async () => {
    await open(); const { ms, bad } = burst(300), st = stats(ms), s = T.core();
    eq(bad.length, 0, `${bad.length} orders refused, first: ${bad[0]}`); eq(s.orders.filter((o) => o.status === 'EXECUTED').length, 300, 'Executed orders recorded'); eq(s.trades.length, 300, 'Trades booked');
    note(`Per order: mean ${st.mean.toFixed(1)} ms, median ${st.p50.toFixed(1)} ms, 95th percentile ${st.p95.toFixed(1)} ms, slowest ${st.max.toFixed(1)} ms`); note(`Throughput: ${(300 / (st.total / 1000)).toFixed(0)} orders a second in one browser tab`);
    ok(st.p95 < 250, `95th percentile ${st.p95.toFixed(0)} ms is over the 250 ms budget`); ok(st.mean < 120, `Mean ${st.mean.toFixed(0)} ms is over the 120 ms budget`);
  });
  test('Load', 'Console screens stay fast with a full book of orders, journeys and ledger entries', async () => {
    const C = H.C, out = []; for (const r of ['oms', 'oms/all', 'journey', 'journey/journeys', 'c360/VG100001/activity', 'c360/VG100001/orders', 'trades', 'ledger', 'recon', 'mis']) { await H.go(C, r); const t = timeRender(C, () => C.K.render(false)); out.push([r, t]); }
    note(out.map(([r, t]) => `${r} ${t.toFixed(0)} ms`).join(' · ')); const slow = out.filter(([, t]) => t > 400); eq(slow.length, 0, 'Slower than 400 ms: ' + slow.map(([r, t]) => `${r} ${t.toFixed(0)} ms`).join(', ')); T.noErrors('fc');
  });
  test('Load', 'Customer app screens stay fast with 300 orders in the book', async () => {
    const A = H.A, out = []; for (const r of ['home', 'orders', 'portfolio/positions', 'funds', 'stock/ITC']) { await H.go(A, r); out.push([r, timeRender(A, () => A.V.app.render())]); }
    note(out.map(([r, t]) => `${r} ${t.toFixed(0)} ms`).join(' · ')); const slow = out.filter(([, t]) => t > 300); eq(slow.length, 0, 'Slower than 300 ms: ' + slow.map(([r, t]) => `${r} ${t.toFixed(0)} ms`).join(', ')); T.noErrors('fa');
  });
  test('Load', 'Storage used stays well inside the browser limit', async () => { const n = size(); note(`${(n / 1024).toFixed(0)} KB of about 5,000 KB available per site`); ok(n < 2500000, 'Storage use is over half the limit: ' + n); });

  const need = async () => { if (!H.A || !H.A.V || !H.C || !H.C.K) await open(); };
  // ================= STRESS =================
  test('Stress', '1,000 more orders, past every list limit: nothing breaks, old records roll off', async () => {
    await need();
    const t0 = performance.now(), { ms, bad } = burst(1000), st = stats(ms), s = T.core();
    eq(bad.length, 0, `${bad.length} orders refused, first: ${bad[0]}`); const caps = { orders: 300, trades: 300, traces: 220, events: 900, ledger: 400, comms: 200, clicks: 400, audit: 400 };
    Object.entries(caps).forEach(([k, n]) => ok(s[k].length <= n, `${k} grew to ${s[k].length}, limit ${n}`)); ok(s.traces[0].hops.length > 8, 'Newest journey should be complete');
    note(`1,000 orders in ${((performance.now() - t0) / 1000).toFixed(1)} s; 95th percentile ${st.p95.toFixed(1)} ms; storage ${(size() / 1024).toFixed(0)} KB`); ok(st.p95 < 400, `95th percentile ${st.p95.toFixed(0)} ms under stress is over 400 ms`); ok(size() < 3500000, 'Storage use near the limit: ' + size());
  });
  test('Stress', 'Browser storage full: orders still go through and nothing is lost once space returns', async () => {
    await need();
    const A = H.A, real = A.Storage.prototype.setItem; let refused = 0, threw = '', r; const n0 = T.core().orders.length;
    A.Storage.prototype.setItem = function (k, v) { if (/^vega\./.test(k)) { refused++; throw new A.DOMException('The quota has been exceeded.', 'QuotaExceededError'); } return real.call(this, k, v); };
    try { r = H.place({ id: 'ITC', side: 'BUY', qty: 1, product: 'MIS' }); await wait(600); } catch (e) { threw = e.message; } finally { A.Storage.prototype.setItem = real; }
    note(`Storage refused ${refused} writes (quota error injected, because this browser allowed more than 15 MB)`); ok(refused > 0, 'setup: no write was attempted'); eq(threw, '', 'Placing an order with storage full threw an error'); ok(r && r.ok, 'Order should still be accepted: ' + (r && r.msg));
    eq(T.core().orders.length, n0, 'Nothing should have been written while storage was full'); await wait(1200);
    const r2 = H.place({ id: 'ITC', side: 'SELL', qty: 1, product: 'MIS' }); ok(r2.ok, 'Next order after space is freed: ' + r2.msg); const s = T.core(); eq(s.orders[0].side, 'SELL', 'Latest order saved once space is back'); eq(s.orders[1].side + s.orders[1].status, 'BUYEXECUTED', 'The order placed while storage was full must not be lost'); T.noErrors('fa');
  });
  test('Stress', 'A 200,000-character support message is stored and shown without breaking the page', async () => {
    await need();
    const text = ('This is a long complaint. ').repeat(7600) + 'W'.repeat(6000), id = H.A.VB.gw.ticket({ subj: 'Long message', text, cat: 'App issue' }); ok(text.length > 195000, 'setup'); H.as('u5'); await H.go(H.C, 'ticket/' + id); const t = timeRender(H.C, () => H.C.K.render(false)), m = H.main(H.C); note(`Ticket page drawn in ${t.toFixed(0)} ms`); ok(t < 800, 'Slow: ' + t.toFixed(0) + ' ms'); ok(m.scrollWidth <= m.clientWidth + 2, `Page scrolls sideways: ${m.scrollWidth} > ${m.clientWidth}`);
    await H.go(H.A, 'support/' + id); ok(H.A.document.documentElement.scrollWidth <= H.A.innerWidth + 2, 'App conversation scrolls sideways');
  });
  test('Stress', '300 tickets and 300 withdrawal requests: queues stay bounded and screens open', async () => {
    await need();
    const A = H.A; A.VB.tx((s) => { s.rms.manualPayout = true; }); for (let i = 0; i < 300; i++) { A.VB.gw.ticket({ subj: 'Bulk ' + i, text: 'x', cat: 'Funds' }); A.VB.gw.payout(10); } const s = T.core(); ok(s.tickets.length <= 200 && s.payouts.length <= 200, `Queues grew to ${s.tickets.length} tickets, ${s.payouts.length} payouts`);
    await H.go(H.C, 'desk'); const t1 = timeRender(H.C, () => H.C.K.render(false)); await H.go(H.C, 'payouts'); const t2 = timeRender(H.C, () => H.C.K.render(false)); note(`Service desk ${t1.toFixed(0)} ms, payout queue ${t2.toFixed(0)} ms with 200 items each`); ok(t1 < 600 && t2 < 600, 'A queue screen took over 600 ms'); T.noErrors('fc');
  });

  // ================= SPIKE =================
  test('Spike', 'Idle, then 150 orders at once with 19 rule changes from the console in between: none lost', async () => {
    await open(); H.as('u11'); await wait(2000); const C = H.C, a0 = T.core().audit.length, t0 = performance.now(); let bad = 0;
    for (let i = 0; i < 150; i++) { if (!H.place({ id: 'ITC', side: i % 2 ? 'SELL' : 'BUY', qty: 1, product: 'MIS' }).ok) bad++; if (i % 8 === 0 && i / 8 < 20) C.K.run('rms.set', { patch: { fatFinger: 5 - (i / 8) * 0.1 }, label: 'tighten ' + i }, 'Spike rule change', 'RMS rules'); }
    const dur = performance.now() - t0, s = T.core(); eq(bad, 0, 'Orders refused'); eq(s.orders.length, 150, 'Orders recorded'); eq(s.audit.length - a0, 19, 'Rule changes recorded'); ok(Math.abs(s.rms.fatFinger - (5 - 18 * 0.1)) < 1e-9, 'Final rule value: ' + s.rms.fatFinger);
    note(`Burst took ${(dur / 1000).toFixed(2)} s (${(150 / (dur / 1000)).toFixed(0)} orders a second). Both sides ran in one browser process here; across two tabs the app waits for a quiet moment before writing.`);
    const t1 = performance.now(); await wait(0); const lag = performance.now() - t1; note(`Screen responsive again ${lag.toFixed(0)} ms after the burst`); ok(lag < 500, 'UI stayed blocked after the burst');
    await until(() => Date.now() - H.C.VB.snap.get().ts < 4000, 6000, 'app heartbeat after the burst'); await H.go(C, 'oms'); ok(C.document.querySelectorAll('#kmain tbody tr').length >= 100, 'Console blotter should list the burst');
  });
  test('Spike', '40 withdrawals requested in the same instant: the straight-through engine clears all of them', async () => {
    const A = H.A; A.VB.tx((s) => { s.rms.manualPayout = false; s.rms.fatFinger = 5; }); const t0 = performance.now(); for (let i = 0; i < 40; i++) A.VB.gw.payout(100 + i); eq(T.core().payouts.filter((p) => p.status === 'PENDING').length, 40, 'Queued');
    await until(() => T.core().payouts.every((p) => p.status === 'APPROVED' && p.applied), 30000, 'all 40 payouts to clear'); note(`All 40 cleared ${((performance.now() - t0) / 1000).toFixed(1)} s after the spike (12 s is the built-in checking delay)`); eq(new Set(T.core().payouts.map((p) => p.utr)).size, 40, 'Each payout has its own bank reference'); T.noErrors('fa');
  });
  test('Spike', '500 taps in a burst are batched into a few storage writes', async () => {
    const A = H.A, real = A.Storage.prototype.setItem; let writes = 0; A.Storage.prototype.setItem = function (k, v) { if (k === 'vega.core.v1') writes++; return real.call(this, k, v); };
    try { for (let i = 0; i < 500; i++) A.VB.track('tap', 'spike:' + i); await wait(2200); } finally { A.Storage.prototype.setItem = real; }
    note(`${writes} storage writes for 500 taps`); ok(writes <= 3, 'Taps are not batched: ' + writes + ' writes'); ok(T.core().clicks.length <= 400, 'Tap log limit'); eq(T.core().clicks[0].name, 'spike:499', 'Newest tap kept');
  });

  // ================= SOAK =================
  test('Soak', 'Thirty minutes of market ticks, compressed: no growth in page size, no errors', async () => {
    await open(); const A = H.A, C = H.C; await H.go(A, 'home'); await H.go(C, 'control'); await wait(1500); const n0 = nodes(A), k0 = nodes(C), h0 = heap(), s0 = size();
    for (let i = 1; i <= 1800; i++) { A.V.emit('tick'); C.V.emit('tick'); if (i % 60 === 0) H.place({ id: 'ITC', side: (i / 60) % 2 ? 'BUY' : 'SELL', qty: 1, product: 'MIS' }); if (i % 25 === 0) await wait(0); }
    await wait(5200); const n1 = nodes(A), k1 = nodes(C), h1 = heap();
    note(`App page elements ${n0} → ${n1}; console ${k0} → ${k1}; storage ${(s0 / 1024).toFixed(0)} → ${(size() / 1024).toFixed(0)} KB` + (h0 != null ? `; memory ${h0.toFixed(0)} → ${h1.toFixed(0)} MB` : '')); ok(n1 <= n0 * 1.2 + 60, `App page grew from ${n0} to ${n1} elements`); ok(k1 <= k0 * 1.5 + 400, `Console page grew from ${k0} to ${k1} elements`); T.noErrors('fa'); T.noErrors('fc'); await H.go(C, 'clients');
  });
  test('Soak', 'Opening every screen five times over leaves nothing behind', async () => {
    const A = H.A, C = H.C, base = [], quick = async (w, r) => { w.location.hash = '#/' + r; await wait(35); }; A.V.state.fnoOk = true;
    for (let c = 0; c < 5; c++) { for (const r of H.APP_ROUTES) await quick(A, r); for (const r of H.CON_ROUTES) if (r !== 'control') await quick(C, r); await quick(A, 'home'); await quick(C, 'clients'); await wait(300); base.push([nodes(A), nodes(C)]); }
    note('Page elements after each pass (app/console): ' + base.map((b) => b.join('/')).join(', ')); ok(base[4][0] <= base[0][0] * 1.15 + 40, 'App page keeps growing'); ok(base[4][1] <= base[0][1] * 1.15 + 40, 'Console page keeps growing'); T.noErrors('fa'); T.noErrors('fc');
  });
  test('Soak', 'Real-time run: steady orders and navigation with the heartbeat never missing', async () => {
    const secs = Math.max(20, +new URLSearchParams(location.search).get('soak') || 75), A = H.A, C = H.C, h0 = heap(), t0 = Date.now(); let worst = 0, orders = 0, i = 0;
    while (Date.now() - t0 < secs * 1000) { await wait(1000); i++; await H.go(A, H.APP_ROUTES[i % H.APP_ROUTES.length]); if (i % 2 === 0) { if (H.place({ id: 'ITC', side: orders % 2 ? 'SELL' : 'BUY', qty: 1, product: 'MIS' }).ok) orders++; } if (i % 3 === 0) C.location.hash = '#/' + H.CON_ROUTES.filter((r) => r !== 'control')[i % 45]; const sn = C.VB.snap.get(); if (sn && i > 6) worst = Math.max(worst, Date.now() - sn.ts); }
    const h1 = heap(); note(`${secs} s of real time: ${orders} orders, ${i} screen changes; oldest heartbeat seen ${(worst / 1000).toFixed(1)} s` + (h0 != null ? `; memory ${h0.toFixed(0)} → ${h1.toFixed(0)} MB` : '')); note('This is a short soak. A multi-hour run was not done; start one with ?run&only=Soak&soak=3600.');
    ok(worst < 9000, 'The app heartbeat went missing for ' + (worst / 1000).toFixed(1) + ' s'); ok(orders >= Math.floor(i / 2) - 1, `Only ${orders} of ${Math.floor(i / 2)} orders went through`); T.noErrors('fa'); T.noErrors('fc');
  });
})();
