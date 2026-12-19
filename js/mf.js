/* Vega prototype — mutual fund and systematic-plan engine.
   One-time purchase, redemption, switch, SIP (bank mandate or trading balance), STP, SWP and stock SIP.
   Rules follow published industry practice (cut-offs, stamp duty, FIFO, exit load, T+2 payout, three-miss cancellation); schemes and NAVs are fictional. */
(function () {
  const F = V.fmt, S = V.store, M = (V.mfx = {});
  const DAY = 864e5;

  // ---------- schemes ----------
  V.FUNDS.push(
    { id: 'mf13', n: 'Banyan Liquid Fund', cat: 'Debt', r1: 6.8, r3: 6.5, r5: 5.7, er: 0.14, aum: 38600, risk: 'Low', stars: 4, nav: 2816.4 },
    { id: 'mf14', n: 'Sahyadri Liquid Fund', cat: 'Debt', r1: 6.9, r3: 6.6, r5: 5.8, er: 0.16, aum: 44100, risk: 'Low', stars: 5, nav: 4127.9 },
    { id: 'mf15', n: 'Kaveri Liquid Fund', cat: 'Debt', r1: 6.7, r3: 6.4, r5: 5.6, er: 0.17, aum: 12900, risk: 'Low', stars: 4, nav: 1934.2 },
    { id: 'mf16', n: 'Nilgiri Liquid Fund', cat: 'Debt', r1: 6.8, r3: 6.5, r5: 5.7, er: 0.15, aum: 21700, risk: 'Low', stars: 4, nav: 3255.6 });
  V.FUNDS.forEach((f) => {
    const liquid = /Liquid|Overnight/.test(f.n);
    f.amc = f.n.split(' ')[0]; f.rta = V.hash(f.amc) % 2 ? 'CAMS' : 'KFintech'; f.liquid = liquid;
    f.tax = f.cat === 'Debt' ? 'debt' : f.cat === 'Gold' || f.cat === 'International' ? 'other' : 'equity';
    f.cut = liquid ? '13:00' : '14:30'; // exchange-platform cut-off; the fund house's own is 1:30 pm and 3:00 pm
    f.payDays = liquid ? 1 : f.cat === 'International' ? 5 : 2;
    f.load = liquid ? { d: 7, p: 0.0065 } : f.cat === 'Debt' || f.cat === 'Index' || f.cat === 'ELSS' ? null : f.cat === 'Gold' ? { d: 15, p: 1 } : f.cat === 'International' ? { d: 30, p: 1 } : { d: 365, p: 1 };
    f.lock = f.cat === 'ELSS' ? 1095 : 0; f.minL = f.cat === 'ELSS' || liquid ? 500 : 100; f.minS = f.cat === 'ELSS' ? 500 : 100;
  });
  M.fund = (id) => V.FUNDS.find((f) => f.id === id);

  // ---------- dates ----------
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const D = (s) => new Date(s + 'T12:00:00'), biz = (d) => d.getDay() !== 0 && d.getDay() !== 6;
  const fwd = (d) => { const x = new Date(d); while (!biz(x)) x.setDate(x.getDate() + 1); return x; };
  const addBiz = (d, n) => { const x = new Date(d); while (n > 0) { x.setDate(x.getDate() + 1); if (biz(x)) n--; } return x; };
  M.today = () => iso(new Date()); M.dl = (s) => F.date(D(s).getTime());
  // the NAV date an order gets: today if it is a working day and before the cut-off, otherwise the next working day
  M.navDate = (f, now = new Date()) => { const [h, m] = f.cut.split(':').map(Number), before = now.getHours() * 60 + now.getMinutes() < h * 60 + m; return iso(biz(now) && before ? now : addBiz(now, 1)); };
  M.allotDate = (f, nd) => iso(f.liquid ? D(nd) : addBiz(D(nd), 1));
  M.payDate = (f, nd) => iso(addBiz(D(nd), f.payDays));

  // ---------- holdings (lots kept first-in first-out) ----------
  M.lots = (m) => { if (!m.lots) m.lots = [{ ts: Date.now() - 420 * DAY, units: m.units, nav: m.invested / m.units }]; return m.lots; };
  M.hold = (id) => { const m = V.state.mf.find((x) => x.id === id); if (m) M.lots(m); return m; };
  M.value = (id) => { const m = M.hold(id); return m ? m.units * M.fund(id).nav : 0; };
  M.free = (id) => { const m = M.hold(id), f = M.fund(id); return m ? V.sum(m.lots.filter((l) => !f.lock || (Date.now() - l.ts) / DAY >= f.lock), (l) => l.units) : 0; }; // units not under lock-in
  // what selling does, lot by lot: exit load, tax split and net amount. Give units, an amount, or all.
  M.calc = (id, q) => {
    const f = M.fund(id), m = M.hold(id), free = M.free(id); if (!m || free <= 0) return null;
    let want = q.all ? free : q.units != null ? q.units : q.amt / f.nav; want = Math.min(want, free); if (free - want < 0.001) want = free;
    const out = { units: 0, gross: 0, cost: 0, load: 0, st: 0, lt: 0, slab: 0, took: [], all: want >= free - 1e-9 }; let left = want;
    for (const l of m.lots) {
      const age = (Date.now() - l.ts) / DAY; if (left <= 1e-9) break; if (f.lock && age < f.lock) continue;
      const u = Math.min(l.units, left), val = u * f.nav, gain = u * (f.nav - l.nav); left -= u;
      out.units += u; out.gross += val; out.cost += u * l.nav; out.took.push({ ts: l.ts, units: u, nav: l.nav });
      if (f.load && age < f.load.d) out.load += (val * f.load.p) / 100;
      if (f.tax === 'debt') out.slab += gain; else if (age >= (f.tax === 'equity' ? 365 : 730)) out.lt += gain; else if (f.tax === 'equity') out.st += gain; else out.slab += gain;
    }
    out.stt = f.tax === 'equity' ? out.gross * 0.00001 : 0; out.net = out.gross - out.load - out.stt;
    out.tax = f.tax === 'equity' ? Math.max(0, out.st) * 0.2 + Math.max(0, out.lt - 125000) * 0.125 : f.tax === 'other' ? Math.max(0, out.lt) * 0.125 : 0;
    return out;
  };

  // ---------- orders ----------
  const live = () => V.state.acct.live;
  const local = (o) => { V.state.mfo = V.state.mfo || []; V.state.mfo.unshift(o); V.state.mfo = V.state.mfo.slice(0, 80); return o; };
  const base = (f, src, plan) => ({ src, fund: f.id, name: f.n, amc: f.amc, rta: f.rta, nav: f.nav, navDate: M.navDate(f), cut: f.cut, plan: plan || '' });
  // buy: pay is 'balance' (trading balance), 'mandate' (bank debit) or 'transfer' (funded by a transfer-out leg)
  M.buy = (o) => {
    const f = M.fund(o.fund), b = live(), amt = V.r2(o.amt), src = o.src || 'One-time', pay = o.pay || 'balance';
    if (!(amt >= (o.plan || pay === 'transfer' ? 1 : f.minL))) return { ok: false, msg: `Minimum for this fund is ${F.inr(f.minL, 0)}.` };
    if (pay === 'balance' && amt > S.avail()) return { ok: false, msg: `Not enough balance: ${F.inr(amt, 0)} needed, ${F.inr(Math.max(0, S.avail()), 0)} available.` };
    const stamp = V.r2(amt * 0.00005), units = (amt - stamp) / f.nav, rec = Object.assign(base(f, src, o.plan), { type: 'BUY', amt, stamp, units, pay, mid: o.mid || '', allot: M.allotDate(f, M.navDate(f)) });
    if (pay === 'balance') { b.cash -= amt; b.ledger.push({ ts: Date.now(), t: `${src} — ${f.n}`, a: -amt }); }
    const r = VB.mf.order(rec);
    if (!r.ok) { if (pay === 'balance') { b.cash += amt; b.ledger.push({ ts: Date.now(), t: `Returned — ${f.n}`, a: amt }); } local(Object.assign(rec, { id: r.id, ts: Date.now(), status: 'REJECTED', why: r.why })); S.save(); return { ok: false, msg: r.why, id: r.id }; }
    local(Object.assign(rec, { id: r.id, ts: Date.now(), status: 'PENDING' })); S.save(); return { ok: true, id: r.id, units, navDate: rec.navDate, allot: rec.allot };
  };
  // sell: q is { units } | { amt } | { all }; pay 'bank' (default) or 'transfer'
  M.sell = (o) => {
    const f = M.fund(o.fund), m = M.hold(o.fund), c = M.calc(o.fund, o); if (!c || c.units <= 0) return { ok: false, msg: f.lock && m ? 'These units are still inside the three-year lock-in.' : 'You hold no units of this fund.' };
    const cap = Math.min(50000, M.value(o.fund) * 0.9); if (o.instant && c.gross > cap + 0.5) return { ok: false, msg: `Instant withdrawal is limited to ${F.inr(cap, 0)} a day for this fund (₹50,000 or 90% of its value, whichever is lower).` };
    const nd = M.navDate(f), rec = Object.assign(base(f, o.src || 'Redemption', o.plan), { type: 'SELL', units: c.units, amt: V.r2(c.gross), load: V.r2(c.load), stt: V.r2(c.stt), net: V.r2(c.net), gain: V.r2(c.st + c.lt + c.slab), pay: o.pay || 'bank', instant: !!o.instant, allot: o.instant ? M.today() : M.payDate(f, nd), took: c.took, st: V.r2(c.st), lt: V.r2(c.lt), slab: V.r2(c.slab) });
    take(m, c);
    const r = VB.mf.order(rec);
    if (!r.ok) { give(o.fund, c.took); local(Object.assign(rec, { id: r.id, ts: Date.now(), status: 'REJECTED', why: r.why })); S.save(); return { ok: false, msg: r.why, id: r.id }; }
    local(Object.assign(rec, { id: r.id, ts: Date.now(), status: 'PENDING' })); S.save(); return { ok: true, id: r.id, net: rec.net, calc: c, payDate: rec.allot };
  };
  function take(m, c) { c.took.forEach((t) => { const l = m.lots.find((x) => x.ts === t.ts && x.units >= t.units - 1e-9); if (l) l.units -= t.units; }); m.lots = m.lots.filter((l) => l.units > 1e-6); m.units = V.sum(m.lots, (l) => l.units); m.invested = V.sum(m.lots, (l) => l.units * l.nav); if (m.units <= 1e-6) V.state.mf = V.state.mf.filter((x) => x !== m); }
  function give(id, lots) { let m = V.state.mf.find((x) => x.id === id); if (!m) { m = { id, units: 0, invested: 0, lots: [] }; V.state.mf.push(m); } M.lots(m); lots.forEach((t) => m.lots.push({ ts: t.ts, units: t.units, nav: t.nav })); m.lots.sort((a, b) => a.ts - b.ts); m.units = V.sum(m.lots, (l) => l.units); m.invested = V.sum(m.lots, (l) => l.units * l.nav); }
  // move money from one scheme to another. Same fund house: one transfer. Different fund houses: a withdrawal to the bank, then a mandate-funded purchase.
  M.transfer = (o) => {
    const a = M.fund(o.from), b = M.fund(o.to), same = a.amc === b.amc, md = M.mandate(), src = o.src || 'Switch';
    if (a.id === b.id) return { ok: false, msg: 'Pick a different fund to move into.' };
    if (!same && !md) return { ok: false, msg: 'Moving between two fund houses is a withdrawal to your bank followed by a purchase from your bank, so it needs an active bank mandate.' };
    const out = M.sell({ fund: a.id, amt: o.amt, all: o.all, units: o.units, src: src + ' out', pay: same ? 'transfer' : 'bank', plan: o.plan }); if (!out.ok) return out;
    const inn = M.buy({ fund: b.id, amt: Math.floor(out.net * 100) / 100, src: src + ' in', pay: same ? 'transfer' : 'mandate', mid: same ? '' : md.id, plan: o.plan });
    return inn.ok ? { ok: true, out, inn, same } : { ok: false, msg: `Money left ${a.n}, but the purchase of ${b.n} failed: ${inn.msg} The proceeds go to your bank.`, out };
  };
  // called when the backend has decided an order
  M.settle = (o) => {
    const mine = (V.state.mfo || []).find((x) => x.id === o.id), f = M.fund(o.fund), p = o.plan && V.state.sips.find((x) => x.sid === o.plan); if (mine) Object.assign(mine, { status: o.status, why: o.why || '', xref: o.xref || '', utr: o.utr || '' });
    if (o.type === 'BUY' && o.status === 'ALLOTTED') { give(o.fund, [{ ts: Date.now(), units: o.units, nav: o.amt / o.units }]); if (p) p.fails = 0; S.notify(o.plan ? `${o.src} instalment invested` : 'Units allotted', `${F.inr(o.amt, 0)} in ${f.n}: ${o.units.toFixed(3)} units at NAV ${o.nav.toFixed(2)}.`, 'ok'); }
    else if (o.type === 'BUY') { if (o.pay === 'balance') { live().cash += o.amt; live().ledger.push({ ts: Date.now(), t: `Returned — ${f.n}`, a: o.amt }); } if (p) miss(p, o.why); else S.notify('Fund purchase rejected', `${f.n}: ${o.why}.${o.pay === 'balance' ? ' The amount is back in your balance.' : ''}`, 'warn'); }
    else if (o.status === 'PAID') { if (o.pay !== 'transfer') S.notify(o.src === 'SWP' ? 'SWP paid to your bank' : 'Redemption paid', `${F.inr(o.net, 0)} from ${f.n} sent to your bank${o.instant ? ' instantly' : ''}. ${o.utr || ''}`, 'ok'); }
    else { if (mine && mine.took) give(o.fund, mine.took); S.notify('Redemption rejected', `${f.n}: ${o.why}. Your units are back.`, 'warn'); }
  };

  // ---------- bank mandates ----------
  M.mandates = () => (V.state.mandates = V.state.mandates || []);
  M.mandate = () => M.mandates().find((m) => m.status === 'ACTIVE');
  M.addMandate = (o) => { const max = o.mode === 'UPI AutoPay' ? 100000 : 1000000; if (!(o.limit >= 500)) return { ok: false, msg: 'Set a limit of at least ₹500.' }; if (o.limit > max) return { ok: false, msg: o.mode === 'UPI AutoPay' ? 'UPI AutoPay allows up to ₹1,00,000 per debit for mutual funds. Use e-NACH for a higher limit.' : 'The limit can be up to ₹10,00,000 per debit.' }; const rec = { mode: o.mode, limit: o.limit, bank: 'HDFC Bank ••4821' }, id = VB.mf.mandate(rec); M.mandates().unshift(Object.assign({ id, ts: Date.now(), status: 'PENDING', umrn: '' }, rec)); S.save(); return { ok: true, id }; };
  M.cancelMandate = (id) => { const m = M.mandates().find((x) => x.id === id); if (!m) return; m.status = 'CANCELLED'; VB.mf.cancelMandate(id); S.save(); };
  M.mandateSync = (c) => { const m = M.mandates().find((x) => x.id === c.id); if (!m) return; const was = m.status; Object.assign(m, { status: c.status, umrn: c.umrn || '', why: c.why || '' }); if (c.status === 'ACTIVE') S.notify('Bank mandate is active', `${m.mode} up to ${F.inr(m.limit, 0)} per debit. SIPs can now be paid straight from your bank.`, 'ok'); else if (c.status === 'REJECTED') S.notify('Bank mandate was not approved', c.why || 'Please try again.', 'warn'); else if (c.status === 'CANCELLED' && was !== 'CANCELLED') S.notify('Bank mandate cancelled', (c.why || 'Cancelled by our operations team') + '. SIPs paid by this mandate will miss until you set up a new one.', 'warn'); };

  // ---------- systematic plans: SIP, STP, SWP, stock SIP ----------
  const PER = { D: 250, W: 52, M: 12, Q: 4 };
  M.FREQ = { D: 'Every trading day', W: 'Weekly', M: 'Monthly', Q: 'Quarterly' };
  M.next = (p, after = new Date()) => {
    const x = new Date(after); x.setHours(12, 0, 0, 0);
    if (p.freq === 'D') return iso(addBiz(x, 1));
    if (p.freq === 'W') { do x.setDate(x.getDate() + 1); while (x.getDay() !== (p.day || 1)); return iso(x); }
    const step = p.freq === 'Q' ? 3 : 1, d = new Date(x.getFullYear(), x.getMonth(), Math.min(p.day || 5, 28), 12); if (d <= x) d.setMonth(d.getMonth() + step); return iso(fwd(d));
  };
  M.norm = (p) => { p.type = p.type || 'SIP'; p.freq = p.freq || 'M'; p.pay = p.pay || 'balance'; p.done = p.done || 0; p.fails = p.fails || 0; p.hist = p.hist || []; if (!p.next) p.next = M.next(p); return p; };
  M.plans = () => V.state.sips.map(M.norm);
  M.planName = (p) => (p.kind === 'STK' ? p.ref : M.fund(p.ref).n);
  M.kindName = (p) => (p.kind === 'STK' ? 'Stock SIP' : p.type === 'SIP' ? (p.pay === 'mandate' ? 'XSIP' : 'SIP') : p.type);
  M.addPlan = (o) => {
    const p = M.norm(Object.assign({ sid: V.uid(), kind: 'MF', type: 'SIP', on: true, stepUp: 0, total: 0, born: Date.now() }, o));
    if (p.pay === 'mandate') { const md = M.mandate(); if (!md) return { ok: false, msg: 'Set up a bank mandate first, or pay from your Vega balance.' }; if (p.amt > md.limit) return { ok: false, msg: `Your mandate allows up to ${F.inr(md.limit, 0)} per debit.` }; p.mid = md.id; }
    V.state.sips.push(p); VB.mf.plan(`${M.kindName(p)} registered: ${p.amt ? F.inr(p.amt, 0) : p.qty + ' shares'} ${M.FREQ[p.freq].toLowerCase()} · ${M.planName(p)}${p.to ? ' → ' + M.fund(p.to).n : ''}`); S.save(); return { ok: true, p };
  };
  M.pause = (p, months) => { const d = new Date(); d.setMonth(d.getMonth() + months); p.pauseUntil = iso(d); VB.mf.plan(`${M.kindName(p)} paused until ${M.dl(p.pauseUntil)}: ${M.planName(p)}`); S.save(); };
  M.resume = (p) => { p.pauseUntil = ''; p.on = true; p.fails = 0; p.cancelled = ''; p.next = M.next(p); VB.mf.plan(`${M.kindName(p)} resumed: ${M.planName(p)}`); S.save(); };
  M.paused = (p) => !!p.pauseUntil && p.pauseUntil > M.today();
  M.cancel = (p) => { V.state.sips = V.state.sips.filter((x) => x !== p); VB.mf.plan(`${M.kindName(p)} cancelled by the customer: ${M.planName(p)} · stops within 2 working days`, 'info'); S.save(); };
  function miss(p, why) {
    p.fails = (p.fails || 0) + 1; p.hist.unshift({ ts: Date.now(), ok: false, note: why }); const lim = p.freq === 'Q' ? 2 : 3;
    if (p.fails >= lim) { p.on = false; p.cancelled = `${lim} instalments missed in a row`; VB.mf.plan(`${M.kindName(p)} cancelled after ${lim} missed instalments: ${M.planName(p)}`, 'fail'); S.notify(`${M.kindName(p)} cancelled`, `${M.planName(p)}: ${lim} instalments in a row could not be collected, so the plan has stopped (an industry-wide rule). Restart it any time.`, 'warn'); }
    else { VB.mf.plan(`${M.kindName(p)} instalment missed (${p.fails} of ${lim}): ${M.planName(p)} — ${why}`, 'fail'); S.notify(`${M.kindName(p)} instalment missed`, `${M.planName(p)}: ${why}. Missed instalments are not retried. After ${lim} in a row the plan is cancelled.`, 'warn'); }
  }
  // run one instalment of a plan now. Returns { ok, msg }.
  M.run = (p, early) => {
    M.norm(p); const mark = (ok, note) => { p.hist.unshift({ ts: Date.now(), ok, note }); p.hist = p.hist.slice(0, 12); };
    const advance = () => { p.last = M.today(); if (!early) p.next = M.next(p); else if (p.next <= M.today()) p.next = M.next(p); };
    if (!early && M.paused(p)) { advance(); return { ok: false, msg: 'Paused' }; }
    if (!early && p.skip) { p.skip = 0; mark(true, 'Skipped at your request'); advance(); S.save(); return { ok: false, msg: 'Skipped' }; }
    if (p.stepUp && p.done > 0 && p.done % PER[p.freq] === 0 && p.raised !== p.done) { p.raised = p.done; if (p.amt) p.amt = Math.round((p.amt * (1 + p.stepUp / 100)) / 100) * 100; }
    let r;
    if (p.kind === 'STK') r = stock(p);
    else if (p.type === 'SIP') r = M.buy({ fund: p.ref, amt: p.amt, src: p.pay === 'mandate' ? 'XSIP' : 'SIP', pay: p.pay, mid: p.mid, plan: p.sid });
    else { const val = M.value(p.ref), free = M.free(p.ref) * M.fund(p.ref).nav, last = free <= p.amt + 1;
      if (free <= 0) { p.on = false; p.ended = 'Source fund is empty'; advance(); VB.mf.plan(`${p.type} ended: ${M.planName(p)} has no units left`); S.notify(`${p.type} finished`, `${M.planName(p)} has no units left to ${p.type === 'SWP' ? 'withdraw' : 'transfer'}.`, 'info'); S.save(); return { ok: false, msg: 'Nothing left in the source fund.' }; }
      r = p.type === 'SWP' ? M.sell({ fund: p.ref, amt: p.amt, all: last, src: 'SWP', plan: p.sid }) : M.transfer({ from: p.ref, to: p.to, amt: p.amt, all: last, src: 'STP', plan: p.sid });
      if (r.ok && (last || val <= p.amt)) { p.on = false; p.ended = 'Source fund used up'; }
    }
    advance();
    if (r.ok) { p.done++; if (p.kind === 'STK' || p.type !== 'SIP') p.fails = 0; mark(true, r.note || 'Instalment placed'); if (p.total && p.done >= p.total) { p.on = false; p.ended = 'All instalments done'; } }
    else miss(p, r.msg);
    S.save(); return r;
  };
  function stock(p) {
    const q = V.mkt.q(p.ref), qty = p.by === 'qty' ? p.qty : Math.floor(p.amt / q.ltp), was = V.state.paper, b = live(); if (qty < 1) return { ok: false, msg: `${F.inr(p.amt, 0)} is less than the price of one share (${F.inr(q.ltp)})` };
    V.state.paper = false;
    try {
      const need = qty * q.ltp * 1.005 + 30, md = p.pay === 'mandate' && M.mandate();
      if (md && S.avail() < need) { const add = Math.min(md.limit, Math.ceil((need - Math.max(0, S.avail())) / 100) * 100); b.cash += add; b.ledger.push({ ts: Date.now(), t: 'Added from bank by mandate for stock SIP', a: add }); VB.gw.fundsIn(add); }
      const r = S.place({ id: p.ref, side: 'BUY', qty, product: 'CNC', type: 'MKT', tag: 'Stock SIP' });
      return r.ok ? { ok: true, note: `Bought ${qty} at about ${F.inr(q.ltp)}` } : { ok: false, msg: r.msg };
    } finally { V.state.paper = was; }
  }
  // run every plan that has fallen due; called a few times a minute by the live session
  M.tick = () => { if (!V.state.sips) return 0; let n = 0; const t = M.today(); M.plans().forEach((p) => { if (p.on && p.next <= t && p.last !== t) { M.run(p); n++; } }); return n; };
  M.snap = () => ({ val: S.mfVal(), inv: S.mfInv(), holdings: V.state.mf.map((m) => ({ n: M.fund(m.id).n, units: m.units, val: m.units * M.fund(m.id).nav, inv: m.invested })), plans: M.plans().map((p) => ({ sid: p.sid, kind: M.kindName(p), name: M.planName(p), to: p.to ? M.fund(p.to).n : '', amt: p.amt || 0, qty: p.qty || 0, freq: M.FREQ[p.freq], pay: p.pay, next: p.next, on: p.on, paused: M.paused(p), done: p.done, fails: p.fails, why: p.cancelled || p.ended || '' })) });
})();
