/* Vega backbone — simulated services: API gateway, OMS, RMS, back office, account ops, service desk, surveillance, STP engine.
   Each customer action opens a trace; every system it passes through adds a hop. The console reads the same records. */
(function () {
  const T = VB.trace, r2 = (n) => Math.round(n * 100) / 100, inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  const nextBiz = (ts) => { const d = new Date(ts); do { d.setDate(d.getDate() + 1); } while (d.getDay() === 0 || d.getDay() === 6); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }; // local calendar date, not UTC

  // ---------- surveillance ----------
  VB.surv = (s, kind, text, sev = 'med', ref = '') => { if (s.alerts.find((a) => a.kind === kind && Date.now() - a.ts < 3e5)) return; s.alerts.unshift({ id: VB.id(s, 'AL'), ts: Date.now(), kind, text, sev, ref, cid: VB.CID, status: 'OPEN' }); VB.ev(s, 'SURV', 'alert', `${kind}: ${text}`, { st: 'fail' }); };

  // ---------- RMS: central pre-trade checks (rules are edited in the console) ----------
  VB.rms = {
    pre(s, o, m) {
      const c = s.client, R = s.rms, F = s.flags, out = [], add = (name, ok, note = '') => out.push({ name, ok, note });
      add('Client status', c.status === 'active' || (c.status === 'exitonly' && m.closing), c.status === 'blocked' ? 'Account blocked by RMS' + (c.statusWhy ? ': ' + c.statusWhy : '') : c.status === 'exitonly' ? 'Account is exit-only' + (c.statusWhy ? ': ' + c.statusWhy : '') : 'Active');
      add('Trading mode', !F.incident || m.closing, F.incident ? 'Incident mode: only exits are accepted right now' : 'Normal');
      const seg = m.kind === 'COM' ? 'com' : m.kind === 'OPT' || m.kind === 'FUT' ? 'fno' : o.product === 'MTF' ? 'mtf' : o.product === 'MIS' ? 'intraday' : null;
      add('Segment enabled', !seg || m.closing || (c.seg[seg] !== false && F[seg] !== false), seg ? (F[seg] === false ? `${seg.toUpperCase()} is switched off for all clients` : c.seg[seg] === false ? `${seg.toUpperCase()} is disabled for this client` : seg.toUpperCase() + ' enabled') : 'Delivery');
      add('Scrip restriction', m.closing || !R.banned.includes(m.sym), R.banned.includes(m.sym) ? `${m.sym} is restricted: no fresh positions` : 'None');
      const cap = R.maxOrderValue * (m.kind === 'COM' ? 20 : m.kind === 'FUT' ? 5 : 1); /* a future's value is the whole contract, so its limit is set on contract value */
      add('Single-order value', m.value <= cap, `${inr(m.value)} vs ${m.kind === 'COM' ? 'commodity contract-value ' : m.kind === 'FUT' ? 'futures contract-value ' : ''}limit ${inr(cap)}`);
      const dev = o.price > 0 && m.ltp ? Math.abs(o.price - m.ltp) / m.ltp * 100 : 0;
      add('Price reasonability', dev <= R.fatFinger, o.price > 0 ? `${dev.toFixed(1)}% from last price, limit ${R.fatFinger}%` : 'Market order');
      const rate = s.orders.filter((x) => Date.now() - x.ts < 6e4).length;
      add('Order rate', rate < R.maxOrdersMin, `${rate} orders in the last minute, limit ${R.maxOrdersMin}`);
      const bad = out.find((x) => !x.ok);
      return { checks: out, reject: bad ? bad.note : null, rule: bad ? bad.name : null };
    },
  };

  // ---------- gateway + OMS ----------
  let ctx = null; // trace of the order being processed
  VB.gw = {
    order(o, m, core) {
      return VB.tx((s) => {
        const t = T.start(s, 'order', `${o.side} ${o.qty} ${m.name} · ${o.product} · ${o.type}`, o.oid);
        T.hop(s, t, 'APP', 'Order submitted', 'ok', `${m.src} · ${m.screen}`);
        T.hop(s, t, 'GW', 'Session and request verified', 'ok', 'Token valid · idempotency key ' + o.oid.slice(-6));
        T.hop(s, t, 'OMS', 'Order validated', 'ok', `Order ${o.oid} · lot, tick size and price band`);
        const pre = VB.rms.pre(s, o, m);
        const rec = { oid: o.oid, ts: Date.now(), trace: t.id, cid: VB.CID, sym: m.sym, name: m.name, kind: m.kind, side: o.side, qty: o.qty, product: o.product, type: o.type, price: o.price || 0, value: r2(m.value), src: m.src, status: 'RECEIVED', checks: pre.checks };
        s.orders.unshift(rec);
        if (pre.reject) {
          T.hop(s, t, 'RMS', 'Pre-trade checks: ' + pre.rule, 'fail', pre.reject); T.hop(s, t, 'COMMS', 'Customer told why', 'ok', 'Rejection reason shown on the ticket'); T.end(t, 'rejected');
          rec.status = 'REJECTED'; rec.why = pre.reject; rec.by = 'RMS · ' + pre.rule;
          if (s.orders.filter((x) => x.status === 'REJECTED' && Date.now() - x.ts < 3e5).length >= 3) VB.surv(s, 'Repeated rejections', 'Three or more rejected orders in five minutes', 'low', o.oid);
          return { ok: false, msg: `${pre.rule}: ${pre.reject}.`, risk: true, rms: true };
        }
        T.hop(s, t, 'RMS', 'Pre-trade checks passed', 'ok', pre.checks.length + ' central rules');
        ctx = { t, rec }; let r;
        try { r = core(o); } finally { ctx = null; }
        if (!r.ok) {
          const sys = r.funds ? 'RMS' : r.risk ? 'RMS' : 'OMS';
          T.hop(s, t, sys, r.funds ? 'Funds and margin check' : r.risk ? 'Customer guardrail' : 'Order validation', 'fail', r.msg); T.hop(s, t, 'COMMS', 'Customer told why', 'ok', 'Rejection reason shown on the ticket'); T.end(t, 'rejected');
          rec.status = 'REJECTED'; rec.why = r.msg; rec.by = r.funds ? 'RMS · Funds and margin' : r.risk ? 'Customer guardrail' : 'OMS · Validation';
        } else if (r.order.status === 'OPEN') { rec.status = 'OPEN'; T.hop(s, t, 'EXCH', 'Resting in the order book', 'wait', o.type + (o.price ? ' @ ' + o.price : '') + (o.trigger ? ' · trigger ' + o.trigger : '')); }
        else if (r.order.status === 'CANCELLED') { rec.status = 'CANCELLED'; rec.why = r.order.note || ''; T.hop(s, t, 'EXCH', 'Cancelled', 'info', r.order.note || ''); T.end(t, 'cancelled'); }
        if (m.value > 500000 && r.ok) VB.surv(s, 'Large order', `${inr(m.value)} in ${m.sym}`, 'low', o.oid);
        return r;
      });
    },
    fundsIn(amt) { VB.tx((s) => { const t = T.start(s, 'payin', `Add funds ${inr(amt)}`); T.hop(s, t, 'APP', 'Add funds tapped', 'ok', 'UPI'); T.hop(s, t, 'BANK', 'UPI collect approved', 'ok', 'UTR ' + Math.floor(1e11 + Math.random() * 9e11)); T.hop(s, t, 'BO', 'Ledger credited', 'ok', inr(amt)); T.hop(s, t, 'RMS', 'Trading limit raised', 'ok', 'Available at once'); T.hop(s, t, 'BO', 'Queued for bank reconciliation', 'ok', 'Matched at end of day'); T.end(t, 'ok'); s.ledger.unshift({ id: VB.id(s, 'LG'), ts: Date.now(), type: 'PAYIN', amt, narr: 'Funds added via UPI', ref: t.id }); }); },
    payout(amt) { return VB.tx((s) => { const t = T.start(s, 'payout', `Withdraw ${inr(amt)}`); const p = { id: VB.id(s, 'PO'), ts: Date.now(), amt, status: 'PENDING', trace: t.id, applied: false, cid: VB.CID }; t.ref = p.id; s.payouts.unshift(p); T.hop(s, t, 'APP', 'Withdrawal requested', 'ok', inr(amt)); T.hop(s, t, 'RMS', 'Withdrawable balance check', 'ok', 'Unsettled and margin amounts excluded'); T.hop(s, t, 'BO', 'In payout queue', 'wait', s.rms.manualPayout || amt > s.rms.payoutStp ? 'Needs manual approval' : 'Straight-through: auto-approves in seconds'); s.ledger.unshift({ id: VB.id(s, 'LG'), ts: Date.now(), type: 'PAYOUT_REQ', amt: -amt, narr: 'Withdrawal requested', ref: p.id }); return p.id; }); },
    request(kind, title, detail, auto = true) { return VB.tx((s) => { const t = T.start(s, 'request', title); const q = { id: VB.id(s, 'SR'), ts: Date.now(), kind, title, detail, status: 'PENDING', auto, trace: t.id, applied: false, cid: VB.CID }; t.ref = q.id; s.requests.unshift(q); T.hop(s, t, 'APP', 'Request submitted', 'ok', detail); T.hop(s, t, 'KYC', 'In account-ops queue', 'wait', auto ? 'Auto-checks running' : 'Needs maker and checker'); return q.id; }); },
    ticket(o) { return VB.tx((s) => { const k = { id: VB.id(s, 'TK'), ts: Date.now(), cid: VB.CID, name: 'Demo client', subj: o.subj, cat: o.cat, pri: o.cat === 'Order or trade' || o.cat === 'Funds' ? 'High' : 'Normal', status: 'OPEN', trace: o.trace || '', owner: '', msgs: [{ from: 'client', text: o.text, ts: Date.now() }], sla: Date.now() + (o.cat === 'Funds' || o.cat === 'Order or trade' ? 4 : 24) * 36e5 }; s.tickets.unshift(k); VB.ev(s, 'CX', 'ticket.new', `Ticket ${k.id}: ${o.subj}`, { trace: o.trace }); return k.id; }); },
    ticketMsg(id, text) { VB.tx((s) => { const k = s.tickets.find((x) => x.id === id); if (!k) return; k.msgs.push({ from: 'client', text, ts: Date.now() }); if (k.status !== 'OPEN') k.status = 'OPEN'; VB.ev(s, 'CX', 'ticket.msg', `Customer replied on ${id}`); }); },
    csat(id, n) { VB.tx((s) => { const k = s.tickets.find((x) => x.id === id); if (k) { k.csat = n; VB.ev(s, 'CX', 'ticket.csat', `Customer rated ${id}: ${n}/5`); } }); },
  };

  VB.oms = {
    accepted(o, m) { if (!ctx) return; VB.tx((s) => { const { t, rec } = ctx; T.hop(s, t, 'RMS', 'Funds and margin check passed', 'ok', `Needs ${inr(m.need)} · available ${inr(m.avail)}`); const ex = rec.kind === 'COM' ? 'MCX' : 'NSE'; rec.exch = ex + Math.floor(1e12 + Math.random() * 9e12); T.hop(s, t, 'OMS', 'Routed to exchange', 'ok', ex === 'MCX' ? 'MCX · commodity gateway' : 'NSE · gateway 2'); T.hop(s, t, 'EXCH', 'Order acknowledged', 'ok', 'Exchange order ' + rec.exch); rec.status = 'OPEN'; }); },
    fill(o, m) {
      VB.tx((s) => {
        const rec = s.orders.find((x) => x.oid === o.oid), t = (ctx && ctx.t) || T.byRef(s, o.oid) || T.start(s, 'order', `${o.side} ${o.qty} ${m.name}`, o.oid), ch = m.ch, val = m.px * o.qty;
        const tid = VB.id(s, 'TD'), settle = nextBiz(Date.now());
        T.hop(s, t, 'EXCH', 'Trade executed', 'ok', `${o.qty} @ ${m.px.toFixed(2)} · trade ${tid}`);
        T.hop(s, t, 'OMS', 'Position and limits updated', 'ok', o.product + (m.pnl != null ? ` · realised ${m.pnl >= 0 ? '+' : '−'}${inr(Math.abs(m.pnl))}` : ''));
        T.hop(s, t, 'BO', 'Trade booked, charges computed', 'ok', `Brokerage ${inr(ch.brokerage)} · statutory ${inr(ch.total - ch.brokerage)}`);
        if (m.kind === 'COM') T.hop(s, t, 'BO', 'Daily mark-to-market obligation created', 'ok', 'Settled in cash each evening through the clearing corporation (MCXCCL)' + (o.side === 'SELL' ? ' · CTT ' + inr(ch.stt) : ''));
        if (m.kind === 'EQ' && (o.product === 'CNC' || o.product === 'MTF')) {
          if (o.side === 'SELL' && o.product === 'CNC') T.hop(s, t, 'DP', m.ddpi ? 'Shares debited under DDPI' : 'Shares debited under e-DIS authorisation', 'ok', m.ddpi ? 'No T-PIN needed' : 'Customer authorised with T-PIN and OTP today');
          if (o.side === 'BUY' && o.product === 'MTF') T.hop(s, t, 'DP', m.ddpi ? 'Shares pledged for MTF under DDPI' : 'MTF pledge request sent to customer', m.ddpi ? 'ok' : 'wait', m.ddpi ? 'Pledge created automatically' : 'Customer must confirm by OTP before T+1');
          T.hop(s, t, 'BO', 'Settlement obligation created', 'ok', `T+1 · ${settle} · ${o.side === 'BUY' ? 'shares to demat' : 'funds to ledger'}`);
        }
        if (m.interest > 0) { T.hop(s, t, 'BO', 'MTF interest charged', 'ok', inr(m.interest)); s.rev.mtf += m.interest; s.ledger.unshift({ id: VB.id(s, 'LG'), ts: Date.now(), type: 'MTF_INT', amt: -r2(m.interest), narr: 'MTF interest — ' + m.sym, ref: tid }); }
        T.hop(s, t, 'BO', 'Ledger posted, contract note queued', 'ok', 'Contract note by email at end of day');
        T.hop(s, t, 'COMMS', 'Customer notified', 'ok', 'In-app and push · SMS and email from exchange');
        T.hop(s, t, 'CRM', 'Timeline and revenue updated', 'ok', ''); T.end(t, 'ok');
        s.trades.unshift({ tid, oid: o.oid, ts: Date.now(), cid: VB.CID, sym: m.sym, name: m.name, kind: m.kind, side: o.side, qty: o.qty, px: m.px, val: r2(val), product: o.product, ch: Object.fromEntries(Object.entries(ch).map(([k, v]) => [k, r2(v)])), pnl: m.pnl, settle, tag: o.tag || '' });
        s.ledger.unshift({ id: VB.id(s, 'LG'), ts: Date.now(), type: 'TRADE', amt: o.product === 'CNC' ? r2((o.side === 'BUY' ? -1 : 1) * val) : r2(m.pnl || 0), narr: `${o.side} ${o.qty} ${m.name} @ ${m.px.toFixed(2)}`, ref: tid });
        s.ledger.unshift({ id: VB.id(s, 'LG'), ts: Date.now(), type: 'CHARGES', amt: -r2(ch.total), narr: 'Brokerage and statutory charges', ref: tid });
        s.rev.brokerage += ch.brokerage; s.rev.dp += ch.dp; s.rev.statutory += ch.total - ch.brokerage - ch.dp;
        if (rec) { rec.status = 'EXECUTED'; rec.avg = m.px; rec.charges = r2(ch.total); rec.fts = Date.now(); }
        const flips = s.trades.filter((x) => x.sym === m.sym && Date.now() - x.ts < 12e4); if (flips.length >= 4 && new Set(flips.map((x) => x.side)).size > 1) VB.surv(s, 'Rapid reversals', `${flips.length} buys and sells of ${m.sym} within two minutes`, 'med', o.oid);
      });
    },
    cancel(o) { VB.tx((s) => { const rec = s.orders.find((x) => x.oid === o.oid), t = T.byRef(s, o.oid); if (rec) rec.status = 'CANCELLED'; if (t) { T.hop(s, t, 'APP', 'Cancel requested', 'ok', ''); T.hop(s, t, 'EXCH', 'Order cancelled', 'ok', ''); T.end(t, 'cancelled'); } }); },
  };

  // ---------- decisions (console or STP engine) ----------
  VB.decide = {
    payout(s, id, ok, who, why = '') { const p = s.payouts.find((x) => x.id === id); if (!p || p.status !== 'PENDING') return; const t = T.get(s, p.trace); p.status = ok ? 'APPROVED' : 'REJECTED'; p.by = who; p.why = why; p.dts = Date.now(); if (ok) { p.utr = 'UTR' + Math.floor(1e11 + Math.random() * 9e11); T.hop(s, t, 'BO', 'Payout approved', 'ok', who); T.hop(s, t, 'BANK', 'IMPS sent to verified bank account', 'ok', p.utr); T.hop(s, t, 'COMMS', 'Customer notified', 'ok', ''); T.end(t, 'ok'); s.ledger.unshift({ id: VB.id(s, 'LG'), ts: Date.now(), type: 'PAYOUT', amt: 0, narr: `Payout ${p.utr} sent to bank`, ref: id }); } else { T.hop(s, t, 'BO', 'Payout rejected', 'fail', `${who}: ${why}`); T.hop(s, t, 'BO', 'Amount returned to ledger', 'ok', inr(p.amt)); T.hop(s, t, 'COMMS', 'Customer notified with reason', 'ok', ''); T.end(t, 'rejected'); s.ledger.unshift({ id: VB.id(s, 'LG'), ts: Date.now(), type: 'PAYOUT_REV', amt: p.amt, narr: 'Withdrawal reversed — ' + why, ref: id }); } },
    request(s, id, ok, who, why = '') { const q = s.requests.find((x) => x.id === id); if (!q || q.status !== 'PENDING') return; const t = T.get(s, q.trace); q.status = ok ? 'APPROVED' : 'REJECTED'; q.by = who; q.why = why; q.dts = Date.now(); T.hop(s, t, 'KYC', ok ? 'Approved' : 'Rejected', ok ? 'ok' : 'fail', who + (why ? ': ' + why : '')); if (ok && q.kind === 'DDPI') T.hop(s, t, 'DP', 'DDPI registered with depository', 'ok', 'Effective now'); T.hop(s, t, 'COMMS', 'Customer notified', 'ok', ''); T.hop(s, t, 'CRM', 'Profile updated', 'ok', ''); T.end(t, ok ? 'ok' : 'rejected'); },
  };
  // staff actions that go through maker-checker are executed here once approved
  VB.exec = (s, type, a, who) => {
    if (type === 'client.status') { s.client.status = a.status; s.client.statusWhy = a.why || ''; VB.ev(s, 'RMS', 'client.status', `Client set to ${a.status}${a.why ? ' — ' + a.why : ''}`, { who, st: a.status === 'active' ? 'ok' : 'fail' }); VB.cmd(s, 'notify', { title: a.status === 'active' ? 'Trading restored' : a.status === 'exitonly' ? 'Your account is exit-only' : 'Your account is blocked', body: a.status === 'active' ? 'You can place new orders again.' : `${a.why || 'Risk review'}. You can still close positions${a.status === 'blocked' ? ' by calling the desk' : ''}.`, kind: a.status === 'active' ? 'ok' : 'warn' }, who); }
    else if (type === 'rms.set') { Object.assign(s.rms, a.patch); VB.ev(s, 'RMS', 'rule.change', `Rule changed: ${a.label}`, { who }); }
    else if (type === 'flag.set') { Object.assign(s.flags, a.patch); VB.ev(s, 'ADMIN', 'flag.change', a.label, { who, st: a.patch.incident ? 'fail' : 'ok' }); }
    else if (type === 'seg.set') { s.client.seg[a.seg] = a.on; VB.ev(s, 'RMS', 'segment', `${a.seg.toUpperCase()} ${a.on ? 'enabled' : 'disabled'} for client`, { who }); VB.cmd(s, 'notify', { title: `${a.seg.toUpperCase()} ${a.on ? 'enabled' : 'disabled'}`, body: a.on ? 'You can trade this segment again.' : (a.why || 'Disabled after a risk review') + '. Existing positions can still be closed.', kind: a.on ? 'ok' : 'warn' }, who); }
    else if (type === 'payout') VB.decide.payout(s, a.id, a.ok, who, a.why);
    else if (type === 'request') VB.decide.request(s, a.id, a.ok, who, a.why);
    else if (type === 'credit') { VB.cmd(s, 'credit', { amt: a.amt, narr: a.narr }, who); s.ledger.unshift({ id: VB.id(s, 'LG'), ts: Date.now(), type: 'CREDIT', amt: a.amt, narr: a.narr, ref: a.ref || '' }); VB.ev(s, 'BO', 'credit', `Goodwill credit ${inr(a.amt)} — ${a.narr}`, { who }); }
    else if (type === 'squareoff') { VB.cmd(s, 'squareoff', { key: a.key, why: a.why }, who); VB.ev(s, 'RMS', 'squareoff', `Square-off sent: ${a.key || 'all positions'} — ${a.why}`, { who, st: 'fail' }); }
    else if (type === 'margin.set') { s.margin = Object.assign(s.margin || {}, a.patch); VB.ev(s, 'RMS', 'margin.plan', a.label, { who }); if (a.tell) VB.cmd(s, 'notify', { title: 'Margin requirement changed', body: a.tell, kind: 'warn' }, who); }
    else if (type === 'margin.scrip') { s.margin = s.margin || {}; const sc = (s.margin.scrips = Object.assign({}, s.margin.scrips)); if (a.pct) sc[a.sym] = a.pct; else delete sc[a.sym]; VB.ev(s, 'RMS', 'margin.plan', a.pct ? `Intraday margin for ${a.sym} set to ${a.pct}%` : `Intraday margin override for ${a.sym} removed`, { who }); }
    else if (type === 'sq.run') { VB.cmd(s, 'sqrun', { seg: a.seg || '', why: a.why || '' }, who); VB.ev(s, 'RMS', 'squareoff', `Intraday square-off run${a.seg ? ' for ' + a.seg : ''} by ${who}`, { who, st: 'fail' }); }
    else if (type === 'mf.order') VB.decide.mf(s, a.id, a.ok, who, a.why || '');
    else if (type === 'mandate') { if (a.cancel) { const m = mfInit(s).mandates.find((x) => x.id === a.id); if (m && m.status === 'ACTIVE') { m.status = 'CANCELLED'; m.by = who; m.why = a.why || ''; m.applied = false; VB.ev(s, 'BO', 'mandate', `Mandate ${a.id} cancelled by ${who}`, { who }); } } else VB.decide.mandate(s, a.id, a.ok, who, a.why || ''); }
    else if (type === 'mf.set') { Object.assign(mfInit(s).mfc, a.patch); VB.ev(s, 'BO', 'mf.control', a.label, { who }); }
    else if (type === 'dealer') { VB.cmd(s, 'dealer', a, who); VB.ev(s, 'OMS', 'dealer', `Call-and-trade order by ${who}: ${a.side} ${a.qty} ${a.id}`, { who }); }
  };

  // ---------- mutual funds: orders, bank mandates, and their life cycle through the exchange platform and the registrar ----------
  // An order is created by the app, checked here, then moves: payment → BSE StAR MF → clearing corporation (ICCL) → registrar (CAMS or KFintech) → units or payout.
  const mfInit = (s) => { s.mford = s.mford || []; s.mandates = s.mandates || []; s.mfc = s.mfc || { manual: false, bounce: false }; return s; };
  const MFWAIT = 6000;
  VB.mf = {
    init: mfInit,
    // o: { type: 'BUY' | 'SELL', src, fund, name, amc, amt, units, nav, navDate, allot, pay: 'balance' | 'mandate' | 'transfer', mid, plan, instant, to }
    order(o) {
      return VB.tx((s) => {
        mfInit(s); const c = s.client, buy = o.type === 'BUY', t = T.start(s, 'mf', `${o.src}: ${buy ? 'buy' : 'sell'} ${o.name}`), id = VB.id(s, 'MF');
        const rec = Object.assign({ id, ts: Date.now(), cid: VB.CID, status: 'PENDING', trace: t.id, applied: false }, o); t.ref = id;
        T.hop(s, t, 'APP', o.plan ? 'Instalment raised by the plan engine' : 'Order placed', 'ok', `${o.src} · ${buy ? inr(o.amt) : (o.units || 0).toFixed(3) + ' units'}`);
        const fail = (sys, what, why) => { rec.status = 'REJECTED'; rec.why = why; rec.by = 'Pre-checks'; T.hop(s, t, sys, what, 'fail', why); T.end(t, 'rejected'); s.mford.unshift(rec); VB.ev(s, 'BO', 'mf.reject', `${o.src} rejected: ${why}`, { st: 'fail', trace: t.id }); return { ok: false, id, why }; };
        if (c.status === 'blocked' && buy) return fail('RMS', 'Account status check', 'Account blocked by RMS');
        if (s.flags.mfund === false && buy) return fail('RMS', 'Mutual fund purchases are switched off', 'Mutual fund purchases are paused for all customers');
        T.hop(s, t, 'KYC', 'Investor checks passed', 'ok', 'KYC validated · bank verified · nominee on file · FATCA declared');
        if (buy && o.pay === 'mandate') {
          const m = s.mandates.find((x) => x.id === o.mid);
          if (!m || m.status !== 'ACTIVE') return fail('BANK', 'Mandate debit not presented', 'No active bank mandate');
          const day = new Date().toDateString(), used = V.sum(s.mford.filter((x) => x.mid === m.id && x.type === 'BUY' && x.status !== 'REJECTED' && new Date(x.ts).toDateString() === day), (x) => x.amt);
          if (used + o.amt > m.limit) return fail('BANK', 'Mandate debit not presented', `Debits today (${inr(used + o.amt)}) would exceed the mandate limit of ${inr(m.limit)}`);
          if (s.mfc.bounce) { s.mfc.bounce = false; return fail('BANK', 'Mandate debit returned by the bank', 'Insufficient balance in the bank account'); }
          T.hop(s, t, 'BANK', 'Mandate debit presented', 'ok', `${m.mode} · UMRN ${m.umrn} · ${inr(o.amt)}`);
        } else if (buy && o.pay === 'transfer') T.hop(s, t, 'BO', 'Funded by the transfer-out leg', 'ok', 'Same fund house: no money leaves the scheme account');
        else if (buy) T.hop(s, t, 'BO', 'Paid from the trading balance', 'ok', inr(o.amt) + ' moved to the clearing corporation account');
        else T.hop(s, t, 'DP', 'Units blocked for redemption', 'ok', (o.units || 0).toFixed(3) + ' units');
        T.hop(s, t, 'MFX', 'Order sent to BSE StAR MF', 'wait', `Cut-off ${o.cut} · NAV of ${o.navDate} applies`);
        s.mford.unshift(rec); return { ok: true, id };
      });
    },
    mandate(m) {
      return VB.tx((s) => { mfInit(s); const t = T.start(s, 'mandate', `Bank mandate ${inr(m.limit)} (${m.mode})`), id = VB.id(s, 'MD'); const rec = Object.assign({ id, ts: Date.now(), cid: VB.CID, status: 'PENDING', trace: t.id, applied: false, umrn: '' }, m); t.ref = id; s.mandates.unshift(rec);
        T.hop(s, t, 'APP', 'Mandate requested', 'ok', `${m.mode} · up to ${inr(m.limit)} per debit · ${m.bank}`); T.hop(s, t, 'BANK', 'Waiting for the customer to approve in the bank or UPI app', 'wait', m.mode === 'UPI AutoPay' ? 'Usually instant' : 'e-NACH takes 2 to 5 working days at the bank'); return id; });
    },
    cancelMandate(id, who = 'Customer') { VB.tx((s) => { mfInit(s); const m = s.mandates.find((x) => x.id === id); if (!m || m.status === 'CANCELLED') return; m.status = 'CANCELLED'; m.by = who; m.applied = who === 'Customer'; const t = T.get(s, m.trace); if (t) { T.hop(s, t, 'BANK', 'Mandate cancelled', 'info', who); T.end(t, 'cancelled'); } VB.ev(s, 'BO', 'mandate', `Mandate ${id} cancelled by ${who}`); }); },
    plan(text, st = 'ok') { VB.tx((s) => VB.ev(s, 'BO', 'mf.plan', text, { st })); },
  };
  VB.decide.mf = (s, id, ok, who, why = '') => {
    mfInit(s); const o = s.mford.find((x) => x.id === id); if (!o || o.status !== 'PENDING') return; const t = T.get(s, o.trace), buy = o.type === 'BUY'; o.by = who; o.dts = Date.now();
    if (!ok) { o.status = 'REJECTED'; o.why = why; T.hop(s, t, 'MFX', 'Order rejected', 'fail', `${who}: ${why}`); T.hop(s, t, 'BO', buy ? (o.pay === 'balance' ? 'Amount returned to the trading balance' : 'No money was taken') : 'Units released', 'ok', ''); T.hop(s, t, 'COMMS', 'Customer notified', 'ok', ''); T.end(t, 'rejected'); VB.ev(s, 'BO', 'mf.reject', `${o.src} ${id} rejected — ${why}`, { who, st: 'fail' }); return; }
    o.xref = 'BSE' + Math.floor(1e9 + Math.random() * 9e9); T.hop(s, t, 'MFX', 'Order accepted by the exchange platform', 'ok', 'Order number ' + o.xref);
    if (buy) {
      if (o.pay !== 'transfer') T.hop(s, t, 'BANK', 'Funds settled to the fund house through ICCL', 'ok', inr(o.amt));
      T.hop(s, t, 'RTA', `Units allotted by the registrar (${o.rta})`, 'ok', `${o.units.toFixed(3)} units at NAV ${o.nav.toFixed(2)} of ${o.navDate} · stamp duty ${inr(o.stamp || 0)}`);
      T.hop(s, t, 'DP', 'Units credited to the demat account', 'ok', 'Visible by ' + o.allot); o.status = 'ALLOTTED';
      s.ledger.unshift({ id: VB.id(s, 'LG'), ts: Date.now(), type: 'MF_BUY', amt: o.pay === 'balance' ? -r2(o.amt) : 0, narr: `${o.src} — ${o.name}${o.pay === 'mandate' ? ' (paid by bank mandate)' : o.pay === 'transfer' ? ' (transfer in)' : ''}`, ref: id });
    } else {
      T.hop(s, t, 'RTA', `Redemption processed by the registrar (${o.rta})`, 'ok', `${o.units.toFixed(3)} units at NAV ${o.nav.toFixed(2)} of ${o.navDate}${o.load ? ' · exit load ' + inr(o.load) : ''}${o.stt ? ' · STT ' + inr(o.stt) : ''}`);
      if (o.pay === 'transfer') T.hop(s, t, 'BO', 'Proceeds moved to the transfer-in scheme', 'ok', inr(o.net));
      else { o.utr = 'UTR' + Math.floor(1e11 + Math.random() * 9e11); T.hop(s, t, 'BANK', o.instant ? 'Instant payout sent by IMPS' : 'Payout sent to the verified bank account', 'ok', `${inr(o.net)} · ${o.utr} · ${o.instant ? 'within 30 minutes' : 'by ' + o.allot}`); }
      o.status = 'PAID'; s.ledger.unshift({ id: VB.id(s, 'LG'), ts: Date.now(), type: 'MF_SELL', amt: 0, narr: `${o.src} — ${o.name} · ${inr(o.net)} ${o.pay === 'transfer' ? 'transferred' : 'paid to bank'}`, ref: id });
    }
    T.hop(s, t, 'BO', 'Matched against the registrar feed', 'ok', 'Units and amount agree'); T.hop(s, t, 'COMMS', 'Customer notified', 'ok', 'In-app and email · statement from the registrar'); T.hop(s, t, 'CRM', 'Timeline updated', 'ok', ''); T.end(t, 'ok');
  };
  VB.decide.mandate = (s, id, ok, who, why = '') => { mfInit(s); const m = s.mandates.find((x) => x.id === id); if (!m || m.status !== 'PENDING') return; const t = T.get(s, m.trace); m.by = who; m.dts = Date.now(); if (ok) { m.status = 'ACTIVE'; m.umrn = (m.mode === 'UPI AutoPay' ? 'UPI' : 'NACH') + Math.floor(1e13 + Math.random() * 9e13); T.hop(s, t, 'BANK', 'Approved by the customer and registered', 'ok', 'UMRN ' + m.umrn); T.hop(s, t, 'MFX', 'Mandate linked to the investor on BSE StAR MF', 'ok', 'Can fund any number of SIPs within the limit'); T.hop(s, t, 'COMMS', 'Customer notified', 'ok', ''); T.end(t, 'ok'); } else { m.status = 'REJECTED'; m.why = why; T.hop(s, t, 'BANK', 'Mandate rejected', 'fail', `${who}: ${why}`); T.hop(s, t, 'COMMS', 'Customer notified', 'ok', ''); T.end(t, 'rejected'); } VB.ev(s, 'BO', 'mandate', `Mandate ${id} ${ok ? 'registered' : 'rejected — ' + why}`, { who, st: ok ? 'ok' : 'fail' }); };

  // straight-through processing: runs in the customer app's session each second
  VB.stp = () => {
    const s = VB.state(), now = Date.now();
    const po = s.payouts.filter((p) => p.status === 'PENDING' && now - p.ts > 12000 && !s.rms.manualPayout && p.amt <= s.rms.payoutStp && s.flags.payouts);
    const rq = s.requests.filter((q) => q.status === 'PENDING' && q.auto && now - q.ts > 10000);
    const mo = (s.mford || []).filter((o) => o.status === 'PENDING' && now - o.ts > MFWAIT && !(s.mfc && s.mfc.manual)), md = (s.mandates || []).filter((m) => m.status === 'PENDING' && now - m.ts > MFWAIT && !(s.mfc && s.mfc.manual));
    if (po.length || rq.length || mo.length || md.length) VB.tx((st) => { po.forEach((p) => VB.decide.payout(st, p.id, true, 'STP engine')); rq.forEach((q) => VB.decide.request(st, q.id, true, 'STP engine', 'Auto-checks passed')); mo.slice().reverse().forEach((o) => VB.decide.mf(st, o.id, true, 'STP engine')); md.forEach((m) => VB.decide.mandate(st, m.id, true, 'STP engine')); });
  };

  // clickstream: batched so a tap never waits on storage
  let buf = [], timer = null;
  VB.track = (type, name) => { buf.push({ ts: Date.now(), type, name }); if (!timer) timer = setTimeout(() => { timer = null; const b = buf; buf = []; VB.tx((s) => { b.forEach((c) => s.clicks.unshift(c)); /* oldest first, so the newest ends on top */ }); }, 1500); };
})();
