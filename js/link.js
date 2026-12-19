/* Vega prototype — link between the customer app and the backbone (gateway, OMS, RMS, back office, service desk).
   Every real-account action is sent through VB so the internal console sees it; console decisions are applied here. Paper trading stays local. */
(function () {
  if (!window.VB) return;
  const S = V.store, F = V.fmt, ui = V.ui, live = () => !V.state.paper, today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const L = (V.link = {});
  const nm = (id) => { const i = V.inst(id); return i.kind === 'EQ' || i.kind === 'IDX' ? id : i.name; };
  const small = () => { const m = window.matchMedia && matchMedia('(max-width:780px)'); return !!(m && m.matches); };
  const src = (o) => (/^RMS/.test(o.tag || '') ? 'RMS square-off' : /^Auto square/.test(o.tag || '') ? 'Auto square-off' : /^My square/.test(o.tag || '') ? 'Customer rule' : /^Stock SIP/.test(o.tag || '') ? 'SIP engine' : /^Call/.test(o.tag || '') ? 'Dealer desk' : /^GTT/.test(o.tag || '') ? 'GTT engine' : small() ? 'Mobile app' : 'Web app');

  // ---------- orders ----------
  const core = S.place;
  S.place = (o) => {
    if (!live()) return core(o);
    const inst = V.inst(o.id), q = V.mkt.q(o.id), b = S.book();
    o = Object.assign({ oid: V.uid(), ts: Date.now(), type: 'MKT', product: 'CNC' }, o);
    const pos = b.positions.find((p) => p.key === o.id + '|' + o.product);
    const closing = (o.product === 'CNC' && o.side === 'SELL') || !!(pos && pos.qty && Math.sign(pos.qty) !== (o.side === 'BUY' ? 1 : -1) && o.qty <= Math.abs(pos.qty));
    if (inst.kind === 'EQ' && o.product === 'CNC' && o.side === 'SELL' && V.state.ddpi !== 'active' && V.state.edis !== today()) {
      VB.tx((s) => VB.ev(s, 'DP', 'edis.needed', `Sale of ${o.id} needs e-DIS authorisation: no DDPI on file`, { st: 'wait' }));
      return { ok: false, edis: true, msg: 'This sale needs your depository T-PIN, because DDPI is not active on your account.' };
    }
    const px = o.type === 'LMT' || o.type === 'SL' ? +o.price || q.ltp : q.ltp;
    const r = VB.gw.order(o, { kind: inst.kind, sym: inst.u || o.id, name: nm(o.id), ltp: q.ltp, value: px * (o.qty || 0), closing, src: src(o), screen: V.app.cur.name }, core);
    if (!r.ok) r.oid = o.oid;
    return r;
  };
  L.accepted = (b, o, need) => { if (b === V.state.acct.live) VB.oms.accepted(o, { need, avail: Math.max(0, S.avail()) }); };
  L.fill = (b, o, px, ch, pnl) => { if (b === V.state.acct.live) VB.oms.fill(o, { px, ch, pnl, kind: V.inst(o.id).kind, sym: V.inst(o.id).u || o.id, name: nm(o.id), ddpi: V.state.ddpi === 'active', interest: o.interest || 0 }); };
  L.cancel = (b, o) => { if (b === V.state.acct.live) VB.oms.cancel(o); };

  // customer-facing order tracker
  V.actions.ordTrack = (d) => {
    const s = VB.state(), t = s.traces.find((x) => x.ref === d.o), rec = s.orders.find((x) => x.oid === d.o);
    if (!t) { V.toast('Tracking is available for orders placed from now on.', 'info'); return; }
    const has = (sys, re) => t.hops.find((h) => h.sys === sys && re.test(h.step)), fail = t.hops.find((h) => h.st === 'fail');
    const steps = [['Order received', has('OMS', /validated/)], ['Risk and funds checked', has('RMS', /passed/) && (has('RMS', /Funds/) || t.status === 'rejected' ? has('RMS', /Funds.*passed/) : true)], ['Sent to the exchange', has('EXCH', /acknowledged|Resting/)], ['Executed', has('EXCH', /executed/)], ['Settlement', has('BO', /Settlement|Ledger posted/)]];
    const tr = s.trades.find((x) => x.oid === d.o);
    V.modal.open(`<div class="modal-h"><div><h2>Track order</h2><small class="muted">${V.esc(t.title)}</small></div><button class="iconbtn" data-act="closeModal">${V.icon('x')}</button></div>
      ${fail ? ui.banner('warn', `<b>Not placed.</b> ${V.esc(fail.note)}`, 'shield') : ''}
      <div class="track">${steps.map(([l, h], i) => { const done = !!h, stop = fail && !done; return `<div class="trk ${done ? 'done' : stop ? 'stop' : ''}"><i>${done ? V.icon('check', 12) : i + 1}</i><div><b>${l}</b><small>${done ? F.time(h.ts) + (h.note ? ' · ' + V.esc(h.note) : '') : stop ? 'Not reached' : t.status === 'cancelled' ? 'Cancelled' : i === 4 && tr ? 'Due ' + tr.settle : 'Waiting'}</small></div></div>`; }).join('')}</div>
      <div class="small muted" style="margin:10px 0">${rec && rec.exch ? `Exchange order number ${rec.exch}. ` : ''}${tr ? `Shares and funds settle on ${tr.settle} (T+1). ` : ''}Reference ${t.id}.</div>
      <button class="btn block" data-act="supNew" data-o="${V.esc(d.o)}">Ask support about this order</button>`);
  };

  // ---------- funds ----------
  V.actions.fundsGo = (d) => {
    const a = +document.getElementById('fd-amt').value, b = S.book(); if (!(a > 0)) return;
    if (!live()) { b.cash += d.k === 'add' ? a : -a; S.save(); V.modal.close(); V.app.refresh(); return; }
    if (d.k === 'add') { b.cash += a; b.ledger.push({ ts: Date.now(), t: 'Funds added via UPI', a }); VB.gw.fundsIn(a); V.toast(`<b>${F.inr(a, 0)} added</b>`, 'ok'); }
    else {
      if (!VB.state().flags.payouts) { V.toast('<b>Withdrawals are paused</b><br>Our payments partner is under maintenance. Your money is safe.', 'warn'); return; }
      if (a > S.avail()) { V.toast('Amount exceeds withdrawable balance', 'bad'); return; }
      b.cash -= a; const id = VB.gw.payout(a); b.ledger.push({ ts: Date.now(), t: 'Withdrawal requested', a: -a, ref: id }); V.toast(`<b>Withdrawal of ${F.inr(a, 0)} requested</b><br>Usually in your bank within a minute. Track it on the Funds screen.`, 'ok');
    }
    S.save(); V.modal.close(); V.shell.top(); V.app.refresh();
  };
  L.payoutsHtml = () => { const ps = VB.state().payouts.slice(0, 4); return ps.length && live() ? `<div class="card" style="margin-top:14px"><div class="card-h"><h3>Withdrawals</h3></div>${ps.map((p) => `<div class="li"><span class="badge ${p.status === 'APPROVED' ? 'ok' : p.status === 'REJECTED' ? 'bad' : 'info'}">${p.status === 'APPROVED' ? 'Sent' : p.status === 'REJECTED' ? 'Returned' : 'Processing'}</span><div class="t"><b>${F.inr(p.amt, 0)}</b><small style="white-space:normal">${p.status === 'APPROVED' ? 'Sent to your bank · ' + p.utr : p.status === 'REJECTED' ? 'Returned to your balance: ' + V.esc(p.why) : 'Requested ' + F.time(p.ts) + ' · checks in progress'}</small></div><small class="muted">${F.date(p.ts)}</small></div>`).join('')}</div>` : ''; };

  // ---------- DDPI and e-DIS ----------
  L.ddpiCard = () => {
    const st = V.state.ddpi || 'none';
    return `<div class="card"><div class="card-h"><h3>DDPI · sell without a T-PIN</h3><span class="badge ${st === 'active' ? 'ok' : st === 'pending' ? 'info' : ''}">${st === 'active' ? 'Active' : st === 'pending' ? 'Being verified' : 'Not active'}</span></div>
      <p class="small muted">DDPI (Demat Debit and Pledge Instruction) lets Vega debit shares from your demat only to settle what you sell, and pledge them for margin or MTF. Without it, every selling day needs your depository T-PIN and an OTP, and stop-loss or GTT sell orders cannot run on their own.</p>
      <div class="row" style="margin-top:10px;flex-wrap:wrap">${st === 'active' ? `<button class="btn sm" data-act="ddpiRevoke">Revoke DDPI</button>` : st === 'pending' ? `<span class="small muted">Submitted. This usually takes under a minute here; one working day in real life.</span>` : `<button class="btn sm primary" data-act="ddpiStart">Activate DDPI</button>`}<span class="small muted">Free. Revoke any time. It cannot be used to move shares anywhere else.</span></div></div>`;
  };
  V.actions.ddpiStart = () => V.modal.open(`<div class="modal-h"><h2>Activate DDPI</h2><button class="iconbtn" data-act="closeModal">${V.icon('x')}</button></div>
    <div class="stack"><p class="small muted">You are allowing Vega to do four things only, as defined by SEBI:</p>
    ${['Debit shares you have sold, to deliver them to the exchange', 'Pledge shares for margin, including MTF', 'Redeem mutual fund units you ask to sell', 'Tender shares in buybacks and open offers you apply for'].map((x) => `<div class="li"><span class="badge ok">${V.icon('check', 12)}</span><div class="t"><span style="white-space:normal">${x}</span></div></div>`).join('')}
    ${ui.banner('info', 'It does not allow off-market transfers, and it is not a power of attorney. In the real app you sign this with Aadhaar eSign; here it is simulated.')}
    <button class="btn primary" data-act="ddpiGo">eSign and submit</button></div>`);
  V.actions.ddpiGo = () => { V.state.ddpi = 'pending'; S.save(); VB.gw.request('DDPI', 'DDPI activation', 'eSigned by customer · four permitted purposes'); V.modal.close(); V.toast('<b>DDPI submitted</b><br>We will tell you when it is active.', 'ok'); V.app.refresh(); };
  V.actions.ddpiRevoke = () => { V.state.ddpi = 'none'; S.save(); VB.tx((s) => { VB.ev(s, 'DP', 'ddpi.revoked', 'Customer revoked DDPI', { st: 'info' }); VB.ev(s, 'CRM', 'profile', 'DDPI status: revoked by customer'); }); V.toast('<b>DDPI revoked</b><br>Selling will ask for your T-PIN again.', 'info'); V.app.refresh(); };
  V.actions.edisAuth = () => { V.state.edis = today(); S.save(); VB.tx((s) => { const t = VB.trace.start(s, 'edis', 'e-DIS authorisation for today'); VB.trace.hop(s, t, 'APP', 'Customer chose T-PIN authorisation'); VB.trace.hop(s, t, 'DP', 'T-PIN and OTP verified at the depository', 'ok', 'Valid for today only'); VB.trace.end(t, 'ok'); }); const e = document.getElementById('op-err'); if (e) e.innerHTML = ui.banner('info', '<b>Authorised for today.</b> In the real app this opens the depository page for your T-PIN and OTP. Tap Sell again.', 'check'); else V.toast('<b>Authorised for today</b>', 'ok'); };

  // ---------- IPO ----------
  V.actions.invIpoGo = (d) => { const i = V.IPOS.find((x) => x.id === d.id), lots = Math.max(1, +document.getElementById('ip-lots').value || 1), amt = lots * i.lot * i.band[1]; V.state.ipo[i.id] = { lots, amt, st: 'Mandate sent' }; if (live()) V.state.ipo[i.id].req = VB.gw.request('IPO', `IPO application — ${i.n}`, `${lots} lot${lots > 1 ? 's' : ''} at cut-off · ${F.inr(amt, 0)} blocked by UPI mandate`); S.notify('IPO application sent', `${i.n}: approve the mandate in your UPI app (simulated).`, 'ok'); V.modal.close(); V.app.refresh(); };

  // ---------- apply console decisions and commands ----------
  let busy = false;
  function apply() {
    if (busy) return;
    const s = VB.state(), lv = V.state.acct.live, todo = { po: s.payouts.filter((p) => p.status !== 'PENDING' && !p.applied), rq: s.requests.filter((q) => q.status !== 'PENDING' && !q.applied), cm: s.cmds.filter((c) => !c.done), mo: (s.mford || []).filter((o) => o.status !== 'PENDING' && !o.applied), md: (s.mandates || []).filter((m) => m.status !== 'PENDING' && !m.applied) };
    if (!todo.po.length && !todo.rq.length && !todo.cm.length && !todo.mo.length && !todo.md.length) return;
    busy = true; // claim the items first, so the notifications sent below cannot re-enter this function
    const res = {};
    try {
    VB.tx((st) => { todo.po.forEach((p) => { const x = st.payouts.find((y) => y.id === p.id); if (x) x.applied = true; }); todo.rq.forEach((q) => { const x = st.requests.find((y) => y.id === q.id); if (x) x.applied = true; }); todo.cm.forEach((c) => { const x = st.cmds.find((y) => y.id === c.id); if (x) { x.done = true; x.result = 'Applied'; } }); todo.mo.forEach((o) => { const x = st.mford.find((y) => y.id === o.id); if (x) x.applied = true; }); todo.md.forEach((m) => { const x = st.mandates.find((y) => y.id === m.id); if (x) x.applied = true; }); });
    todo.md.forEach((m) => V.mfx.mandateSync(m)); todo.mo.slice().reverse().forEach((o) => V.mfx.settle(o));
    todo.po.forEach((p) => { if (p.status === 'REJECTED') { lv.cash += p.amt; lv.ledger.push({ ts: Date.now(), t: 'Withdrawal returned — ' + p.why, a: p.amt }); S.notify('Withdrawal returned', `${F.inr(p.amt, 0)} is back in your balance. Reason: ${p.why}`, 'warn'); } else S.notify('Withdrawal sent', `${F.inr(p.amt, 0)} sent to your bank. ${p.utr}`, 'ok'); });
    todo.rq.forEach((q) => {
      const ok = q.status === 'APPROVED';
      if (q.kind === 'DDPI') { V.state.ddpi = ok ? 'active' : 'none'; S.notify(ok ? 'DDPI is active' : 'DDPI not activated', ok ? 'You can now sell without a T-PIN, and stop-loss and GTT sell orders can run on their own.' : q.why || 'Please contact support.', ok ? 'ok' : 'warn'); }
      else if (q.kind === 'IPO') { const k = Object.keys(V.state.ipo).find((x) => V.state.ipo[x].req === q.id); if (k) V.state.ipo[k].st = ok ? 'Bid placed' : 'Rejected'; S.notify(ok ? 'IPO bid placed' : 'IPO application rejected', ok ? 'Your bid is with the exchange. Money stays blocked in your bank until allotment.' : q.why, ok ? 'ok' : 'warn'); }
      else if (q.kind === 'FNO' && !ok) { V.state.fnoOk = false; S.notify('F&O activation declined', q.why || 'Please contact support.', 'warn'); }
      else S.notify(q.title, ok ? 'Approved.' : 'Declined: ' + (q.why || ''), ok ? 'ok' : 'warn');
    });
    todo.cm.forEach((c) => {
      const p = c.payload;
      if (c.type === 'notify') S.notify(p.title, p.body, p.kind || 'info');
      else if (c.type === 'credit') { lv.cash += p.amt; lv.ledger.push({ ts: Date.now(), t: p.narr, a: p.amt }); S.notify('Amount credited', `${F.inr(p.amt, 0)} — ${p.narr}`, 'ok'); }
      else if (c.type === 'squareoff') { const was = V.state.paper; V.state.paper = false; lv.positions.filter((x) => x.qty && (!p.key || x.key === p.key)).sort((a, b) => a.qty - b.qty).forEach((x) => (x.product === 'MTF' ? S.place({ id: x.id, side: x.qty > 0 ? 'SELL' : 'BUY', qty: Math.abs(x.qty), product: x.product, type: 'MKT', tag: 'RMS square-off' }) : V.rk.close(x.key, 'rms', p.why))); V.state.paper = was; S.notify('Positions squared off by risk team', p.why, 'warn'); }
      else if (c.type === 'sqrun') { const k = V.rk.runTime(true, p.seg || '', c.who); res[c.id] = k + ' closed'; if (!k) S.notify('Intraday square-off run', 'The risk desk ran the intraday square-off. You had no intraday positions open.', 'info'); }
      else if (c.type === 'dealer') { const was = V.state.paper; V.state.paper = false; if (p.product === 'CNC' && p.side === 'SELL') V.state.edis = today(); const r = S.place({ id: p.id, side: p.side, qty: p.qty, product: p.product, type: 'MKT', tag: 'Call & trade · ' + c.who }); V.state.paper = was; res[c.id] = r.ok ? 'Placed' : 'Rejected: ' + r.msg; if (r.ok) S.notify('Order placed on your call', `${p.side} ${p.qty} ${p.id} by ${c.who}. The call is recorded.`, 'info'); }
    });
    if (Object.keys(res).length) VB.tx((st) => Object.keys(res).forEach((id) => { const x = st.cmds.find((y) => y.id === id); if (x) x.result = res[id]; }));
    } finally { busy = false; }
    S.save(); V.shell.top(); if (!V.modal.isOpen()) V.app.refresh();
  }

  // ---------- snapshot for the console, lifecycle signals ----------
  // if the app is open twice (a tab and the console's phone frame), only one copy acts as the live session
  const sid = V.uid(), leader = () => { const sn = VB.snap.get(); return !sn || sn.sid === sid || Date.now() - sn.ts > 6000; };
  let last = {}, n = 0;
  function snapshot() {
    if (!leader()) return;
    const st = V.state, lv = st.acct.live, was = st.paper; st.paper = false;
    const sm = S.sum(), ms = V.mtf.sum();
    const o = { ts: Date.now(), sid, cid: VB.CID, persona: st.persona, mode: st.mode, paper: was, screen: location.hash.replace(/^#\/?/, '') || 'home', device: small() ? 'Mobile' : 'Desktop', fnoOk: st.fnoOk, comOk: !!st.comOk, ddpi: st.ddpi || 'none', kill: st.kill, risk: st.risk,
      sum: { total: sm.total, cash: sm.cash, avail: sm.avail, margin: sm.margin, hv: sm.hv, pnl: sm.pnl, day: sm.day + S.posDay(), mf: sm.mf },
      holdings: lv.holdings.map((h) => ({ s: h.s, qty: h.qty, avg: h.avg, ltp: V.mkt.q(h.s).ltp })),
      positions: lv.positions.filter((p) => p.qty).map((p) => { const i = V.inst(p.id), o = { key: p.key, name: nm(p.id), product: p.product, qty: p.qty, avg: p.avg, ltp: V.mkt.q(p.id).ltp, pnl: p.qty * (V.mkt.q(p.id).ltp - p.avg) }; if (i.kind === 'COM') Object.assign(o, { com: true, lots: p.qty / i.lot, deliv: i.deliv, margin: S.marginFor([p]), left: V.com.tdays(i.exp) - (i.deliv === 'both' ? V.com.TENDER_DAYS : 0) }); return o; }),
      rk: V.rk.snap(),
      mtf: { funded: ms.funded, own: ms.own, perDay: ms.perDay, accrued: ms.accrued, cap: V.mtf.cap(), rows: V.mtf.list().map((p) => ({ id: p.id, qty: p.qty, funded: V.mtf.funded(p), call: V.mtf.callPx(p), ltp: V.mkt.q(p.id).ltp })) },
      open: lv.orders.filter((x) => x.status === 'OPEN').length, gtt: lv.gtts.filter((g) => g.status === 'ACTIVE').length, sips: st.sips.filter((x) => x.on).length, ipo: Object.keys(st.ipo).length, mf: V.mfx.snap() };
    st.paper = was; VB.snap.put(o);
    const sig = { fnoOk: st.fnoOk, comOk: !!st.comOk, kill: st.kill, loss: st.risk.maxLoss, cap: st.risk.mtfCap, persona: st.persona, paper: was };
    if (last.persona !== undefined) VB.tx((s) => {
      if (sig.fnoOk && !last.fnoOk) { s.requests.unshift({ id: VB.id(s, 'SR'), ts: Date.now(), kind: 'FNO', title: 'F&O segment activation', detail: `Passed the 3-question check · daily loss limit ${F.inr(st.risk.maxLoss || 0, 0)}`, status: 'APPROVED', by: 'STP engine', auto: true, applied: true, cid: VB.CID }); VB.ev(s, 'KYC', 'segment', 'F&O activated after comprehension check'); }
      if (sig.comOk && !last.comOk) { s.requests.unshift({ id: VB.id(s, 'SR'), ts: Date.now(), kind: 'COMM', title: 'Commodity segment activation (MCX)', detail: 'Income proof on file · three risk statements confirmed in the app', status: 'APPROVED', by: 'STP engine', auto: true, applied: true, cid: VB.CID }); VB.ev(s, 'KYC', 'segment', 'Commodity segment activated after risk confirmation'); }
      if (sig.kill !== last.kill) VB.ev(s, 'RMS', 'guardrail', `Customer turned kill switch ${sig.kill ? 'ON' : 'off'}`, { st: sig.kill ? 'fail' : 'ok' });
      if (sig.loss !== last.loss) VB.ev(s, 'RMS', 'guardrail', `Customer set daily loss limit to ${sig.loss ? F.inr(sig.loss, 0) : 'off'}`);
      if (sig.cap !== last.cap) VB.ev(s, 'RMS', 'guardrail', `Customer set MTF borrowing cap to ${sig.cap}%`);
      if (sig.persona !== last.persona && sig.persona) VB.ev(s, 'CRM', 'persona', `Customer chose persona: ${sig.persona}`);
      if (sig.paper !== last.paper) VB.ev(s, 'APP', 'paper', `Paper trading ${sig.paper ? 'on' : 'off'}`);
    });
    last = sig;
  }
  // Console decisions are applied only when storage has been quiet for a tick. Browsers pass storage writes between tabs
  // with a small delay, so writing back at once could overwrite a second console change that has not arrived yet.
  V.on('tick', () => { if (!VB.sync() && leader()) { VB.stp(); apply(); if (n % 15 === 0 && V.com.sweep) V.com.sweep(); if (n % 5 === 0) V.mfx.tick(); V.rk.tick(); } if (++n % 3 === 0) snapshot(); });
  let flagSig = '';
  VB.onChange(() => { const f = JSON.stringify(VB.state().flags); if (f !== flagSig) { flagSig = f; V.app.demoBar(); } if (V.app.cur.name === 'support' && !V.modal.isOpen() && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) V.app.refresh(); });

  // notifications also go to the communications log
  const notify = S.notify; S.notify = (t, b, k) => { notify(t, b, k); if (live()) VB.tx((s) => s.comms.unshift({ id: VB.id(s, 'CO'), ts: Date.now(), ch: 'In-app', title: t, body: b, cid: VB.CID })); };

  // banner for announcements and incident mode
  const bar = V.app.demoBar; V.app.demoBar = () => { bar(); const el = document.getElementById('demo-bar'), f = VB.state().flags, c = VB.state().client; if (!el || V.state.paper) return; el.innerHTML += (f.incident ? `<div class="demo-bar" style="background:color-mix(in srgb,var(--down) 18%,transparent);color:var(--down)">We have a technical issue. You can close positions and cancel orders; new positions are paused. Your money and shares are safe.</div>` : '') + (c.status !== 'active' ? `<div class="demo-bar">Your account is ${c.status === 'blocked' ? 'blocked' : 'exit-only'}${c.statusWhy ? ': ' + V.esc(c.statusWhy) : ''}. <a href="#/support">Contact support</a></div>` : '') + (f.announce ? `<div class="demo-bar" style="background:color-mix(in srgb,var(--accent) 14%,transparent);color:var(--accent-2)">${V.esc(f.announce)}</div>` : ''); };

  // clickstream
  window.addEventListener('hashchange', () => VB.track('view', location.hash.replace(/^#\/?/, '') || 'home'));
  document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && !/^(go|closeModal|guideGo|guideFold)$/.test(el.dataset.act)) VB.track('tap', el.dataset.act + (el.dataset.id ? ':' + el.dataset.id : el.dataset.k ? ':' + el.dataset.k : '')); }, true);
  VB.tx((s) => VB.ev(s, 'APP', 'session', `Session started · ${small() ? 'mobile' : 'desktop'}${matchMedia('(display-mode: standalone)').matches ? ' · installed app' : ''}`));
  VB.track('view', location.hash.replace(/^#\/?/, '') || 'home');
  snapshot(); V.app.refresh();
})();
