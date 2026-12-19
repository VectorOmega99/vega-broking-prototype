/* Vega prototype — margin plan, square-off (manual, timed, margin-based, the customer's own rules) and the overall profit and loss */
(function () {
  const S = V.store, F = V.fmt, DAY = 864e5;
  const R = (V.rk = {});
  // The firm's margin plan. The console changes it (Margin and square-off); the app only reads it.
  R.DEF = { mis: 20, futAdd: 0, optAdd: 0, comAdd: 0, warn: 70, sq: 80, misTime: '15:20', fnoTime: '15:25', comMins: 25, fee: 50, auto: true, grace: 30, scrips: {} };
  R.cfg = () => Object.assign({}, R.DEF, (window.VB && VB.state().margin) || {});
  // The customer's own settings. They can only make things safer than the firm's plan.
  R.MY = { lev: 0, pct: 0, posLoss: 0, dayProfit: 0, time: '' };
  R.my = () => Object.assign({}, R.MY, V.state.auto || {});
  R.setMy = (patch) => { V.state.auto = Object.assign(R.my(), patch); S.save(); };

  // ---------- margin rates ----------
  R.firmMis = (id) => Math.max(R.cfg().mis, +(R.cfg().scrips || {})[id] || 0);
  R.misPct = (id) => { const my = R.my(); return Math.min(100, Math.max(R.firmMis(id), my.lev ? 100 / my.lev : 0)); };
  R.misRate = (id) => R.misPct(id) / 100;
  R.add = (k) => (R.cfg()[k] || 0) / 100;
  R.rows = () => { const c = R.cfg(); return [
    ['Stocks, delivery', '100%', 'Paid in full. No leverage.'],
    ['Stocks, intraday', c.mis + '%', `Up to ${(100 / c.mis).toFixed(c.mis === 20 ? 0 : 1)} times. The regulator's floor is 20%.`],
    ['Stocks, MTF', '20% to 40%', 'Your share, by size of company. Vega lends the rest.'],
    ['Index futures', (12 + c.futAdd) + '%', 'Exchange margin' + (c.futAdd ? ` plus ${c.futAdd}% added by Vega` : '')],
    ['Stock futures', (20 + c.futAdd) + '%', 'Exchange margin' + (c.futAdd ? ` plus ${c.futAdd}% added by Vega` : '')],
    ['Options bought', 'Premium', 'You pay the full premium. Nothing more can be lost.'],
    ['Options sold', c.optAdd ? `Exchange margin + ${c.optAdd}%` : 'Exchange margin', 'Lower when the position is hedged.'],
    ['Commodity futures', `${7 + c.comAdd}% to ${11 + c.comAdd}%`, 'Gold lowest; energy rises in the last five days.'],
  ]; };

  // ---------- positions under margin ----------
  const live = (fn) => { const was = V.state.paper; V.state.paper = false; try { return fn(); } finally { V.state.paper = was; } };
  R.open = () => S.book().positions.filter((p) => p.qty && p.product !== 'MTF');
  R.mtm = (p) => p.qty * (V.mkt.q(p.id).ltp - p.avg);
  R.name = (p) => { const i = V.inst(p.id); return i.kind === 'EQ' ? p.id : i.name; };
  R.seg = (p) => { const k = V.inst(p.id).kind; return k === 'COM' ? 'com' : k === 'EQ' ? 'eq' : 'fno'; };
  R.state = () => {
    const ps = R.open(), c = R.cfg(), my = R.my(), margin = S.marginFor(ps), loss = Math.max(0, -V.sum(ps, R.mtm)), used = margin ? (loss / margin) * 100 : 0, sq = my.pct && my.pct < c.sq ? my.pct : c.sq, warn = Math.min(c.warn, sq - 5), avail = S.avail();
    return { ps, margin, loss, used, warn, sq, own: sq !== c.sq, avail, short: avail < -1 ? -avail : 0, level: used >= sq ? 'sq' : used >= warn ? 'warn' : 'ok' };
  };

  // ---------- intraday cut-off ----------
  const at = (hm, d = new Date()) => { const [h, m] = hm.split(':').map(Number), x = new Date(d); x.setHours(h, m, 0, 0); return x; };
  R.cutFirm = (p) => { const c = R.cfg(), g = R.seg(p); if (g === 'com') { const x = at(V.com.session().close); x.setMinutes(x.getMinutes() - c.comMins); return x; } return at(g === 'eq' ? c.misTime : c.fnoTime); };
  R.cut = (p) => { if (p.product !== 'MIS') return null; const firm = R.cutFirm(p), my = R.my(); if (my.time) { const mine = at(my.time); if (mine < firm) return { t: mine, own: true }; } return { t: firm, own: false }; };
  R.due = (p, now = Date.now()) => { const c = R.cut(p); if (!c) return false; const d0 = new Date(now); d0.setHours(0, 0, 0, 0); return (p.ts || 0) < d0.getTime() || ((p.ts || 0) < c.t.getTime() && now >= c.t.getTime()); };
  R.left = (p) => { const c = R.cut(p); if (!c) return ''; const ms = c.t.getTime() - Date.now(); if (ms <= 0) return (p.ts || 0) < c.t.getTime() ? 'due now' : 'next session'; const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : m + ' min'; };
  R.hm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

  // ---------- closing a position ----------
  const KIND = { manual: 'You', time: 'Intraday cut-off', margin: 'Margin', short: 'Margin shortfall', own: 'Your rule', rms: 'Risk desk' };
  R.KIND = KIND;
  R.log = () => V.state.sqlog || (V.state.sqlog = []);
  // kind: manual | time | margin | short | own | rms. A fee applies only when the firm had to act (time, margin, short).
  R.close = (key, kind, reason) => live(() => {
    const b = S.book(), p = b.positions.find((x) => x.key === key); if (!p || !p.qty) return { ok: false, msg: 'Position is already closed' };
    const qty = Math.abs(p.qty), nm = R.name(p), feeable = kind === 'time' || kind === 'margin' || kind === 'short', tag = kind === 'manual' ? 'Exit' : kind === 'own' ? 'My square-off rule' : kind === 'rms' ? 'RMS square-off' : 'Auto square-off';
    const r = S.place({ id: p.id, side: p.qty > 0 ? 'SELL' : 'BUY', qty, product: p.product, type: 'MKT', tag });
    if (!r.ok) return r;
    const t = b.trades[b.trades.length - 1], pnl = t && t.pnl != null ? t.pnl : 0, c = R.cfg(), fee = feeable && c.fee ? V.r2(c.fee * 1.18) : 0;
    if (fee) { b.cash -= fee; b.ledger.push({ ts: Date.now(), t: `Auto square-off fee — ${nm}`, a: -fee }); }
    const rec = { ts: Date.now(), key, name: nm, product: p.product, qty, kind, reason, pnl: V.r2(pnl), fee };
    R.log().unshift(rec); if (R.log().length > 80) R.log().length = 80;
    if (window.VB && kind !== 'manual') VB.tx((s) => { s.sqlog = s.sqlog || []; s.sqlog.unshift(Object.assign({ cid: VB.CID }, rec)); if (s.sqlog.length > 200) s.sqlog.length = 200; if (fee) { s.rev.fees = (s.rev.fees || 0) + c.fee; s.ledger.unshift({ id: VB.id(s, 'LG'), ts: Date.now(), type: 'FEE', amt: -fee, narr: 'Auto square-off fee — ' + nm, ref: '' }); } VB.ev(s, 'RMS', 'auto.sq', `${KIND[kind]} square-off: ${qty} ${nm} — ${reason}`, { st: 'fail' }); });
    S.save(); return { ok: true, rec };
  });
  R.closeAll = (kind, reason, filter) => R.open().filter(filter || (() => true)).sort((a, b) => a.qty - b.qty).map((p) => R.close(p.key, kind, reason)).filter((r) => r.ok).length;

  // ---------- intraday to carry-forward ----------
  R.canConvert = (p) => { if (p.product !== 'MIS') return ''; const i = V.inst(p.id); if (i.kind === 'EQ') return p.qty > 0 ? 'CNC' : ''; return 'NRML'; };
  R.convertCost = (p) => { const to = R.canConvert(p); if (!to) return null; const now = S.marginFor([p]); return to === 'CNC' ? Math.abs(p.qty) * p.avg - now : Math.max(0, S.marginFor([Object.assign({}, p, { product: 'NRML' })]) - now); };
  R.convert = (key) => live(() => {
    const b = S.book(), p = b.positions.find((x) => x.key === key); if (!p || !p.qty) return { ok: false, msg: 'Position is closed' };
    const to = R.canConvert(p); if (!to) return { ok: false, msg: 'A short intraday position in a stock cannot be carried overnight. Close it before the cut-off.' };
    const extra = R.convertCost(p); if (extra > S.avail() + 0.5) return { ok: false, msg: `Converting needs ${F.inr(extra, 0)} more, and ${F.inr(Math.max(0, S.avail()), 0)} is available. Add funds or close the position.` };
    const nm = R.name(p), qty = p.qty;
    if (to === 'CNC') { b.cash -= qty * p.avg; const h = b.holdings.find((x) => x.s === p.id); if (h) { h.avg = (h.avg * h.qty + p.avg * qty) / (h.qty + qty); h.qty += qty; } else b.holdings.push({ s: p.id, qty, avg: p.avg, ts: Date.now() }); p.qty = 0; }
    else { const nk = p.id + '|NRML', q = b.positions.find((x) => x.key === nk); if (q && q !== p) { if (!q.qty || Math.sign(q.qty) === Math.sign(qty)) { q.avg = (q.avg * Math.abs(q.qty) + p.avg * Math.abs(qty)) / (Math.abs(q.qty) + Math.abs(qty)); q.qty += qty; p.qty = 0; } else return { ok: false, msg: 'You hold the opposite carry-forward position. Close one of them instead.' }; } else { p.key = nk; p.product = 'NRML'; } }
    S.notify(`${nm} converted to ${to === 'CNC' ? 'delivery' : 'carry forward'}`, to === 'CNC' ? 'The shares move to your holdings and are paid for in full.' : 'The position stays open overnight at full margin.', 'ok');
    if (window.VB) VB.tx((s) => VB.ev(s, 'OMS', 'convert', `Position converted: ${Math.abs(qty)} ${nm} intraday → ${to}`, {}));
    S.save(); V.emit('book'); return { ok: true, to };
  });

  // ---------- the engine: runs every tick in the live session ----------
  const day = () => new Date().toDateString();
  R.runTime = (force, seg, who) => live(() => { let n = 0; R.open().filter((p) => p.product === 'MIS' && (!seg || R.seg(p) === seg) && (force || R.due(p))).sort((a, b) => a.qty - b.qty).forEach((p) => { const c = R.cut(p), own = c.own && !force; const r = R.close(p.key, who ? 'rms' : own ? 'own' : 'time', who ? `intraday square-off run by ${who}` : own ? `your own cut-off time ${R.hm(c.t)}` : `intraday positions are closed at ${R.hm(R.cutFirm(p))}`); if (r.ok) { n++; S.notify(`Intraday position closed: ${r.rec.name}`, `${own ? 'Closed at the time you set' : who ? 'Closed by the risk desk' : 'Closed at the intraday cut-off'} · P&L ${F.sinr(r.rec.pnl, 0)}${r.rec.fee ? ` · fee ${F.inr(r.rec.fee)} including GST` : ''}`, 'warn'); } }); return n; });
  R.tick = () => live(() => {
    const c = R.cfg(), my = R.my(), st0 = V.state; if (!R.open().length) { st0.mwarn = ''; st0.mshort = 0; return; }
    if (c.auto) R.runTime(false);
    else if (my.time) R.open().filter((p) => p.product === 'MIS' && R.cut(p).own && R.due(p)).forEach((p) => { const r = R.close(p.key, 'own', `your own cut-off time ${my.time}`); if (r.ok) S.notify(`Intraday position closed: ${r.rec.name}`, `Closed at the time you set · P&L ${F.sinr(r.rec.pnl, 0)}`, 'warn'); });
    // the customer's own rules
    if (my.posLoss > 0) R.open().filter((p) => R.mtm(p) <= -my.posLoss).forEach((p) => { const r = R.close(p.key, 'own', `loss on this position reached your limit of ${F.inr(my.posLoss, 0)}`); if (r.ok) S.notify(`Closed by your rule: ${r.rec.name}`, `Loss reached ${F.inr(my.posLoss, 0)} · P&L ${F.sinr(r.rec.pnl, 0)} · no fee`, 'warn'); });
    if (my.dayProfit > 0 && R.open().length && S.posPnl() >= my.dayProfit) { const n = R.closeAll('own', `day's profit reached your target of ${F.inr(my.dayProfit, 0)}`); if (n) S.notify('Profit target reached: positions closed', `${n} position${n === 1 ? '' : 's'} closed at your target of ${F.inr(my.dayProfit, 0)} · no fee`, 'ok'); }
    // margin: warn, then close the worst position, one per pass, until the account is back inside the line
    const s = R.state(); if (!s.ps.length) return;
    if (s.level === 'sq') { const worst = s.ps.slice().sort((a, b) => R.mtm(a) - R.mtm(b))[0], r = R.close(worst.key, s.own ? 'own' : 'margin', `losses reached ${Math.round(s.used)}% of the margin held (${s.own ? 'your' : 'the'} limit is ${s.sq}%)`); if (r.ok) S.notify(`Squared off on margin: ${r.rec.name}`, `Losses used ${Math.round(s.used)}% of your margin · P&L ${F.sinr(r.rec.pnl, 0)}${r.rec.fee ? ` · fee ${F.inr(r.rec.fee)} including GST` : ''}`, 'warn'); }
    else if (s.level === 'warn' && st0.mwarn !== day()) { st0.mwarn = day(); S.notify('Margin warning', `Losses have used ${Math.round(s.used)}% of your margin. At ${s.sq}% positions are closed automatically. Add funds or reduce positions.`, 'warn'); if (window.VB) VB.tx((x) => VB.ev(x, 'RMS', 'margin.warn', `Margin warning sent: losses at ${Math.round(s.used)}% of margin`, { st: 'fail' })); }
    // shortfall: margin needed is more than the money in the account (for example after a margin increase)
    if (s.short > 0) { if (!st0.mshort) { st0.mshort = Date.now(); S.notify('Margin shortfall', `Your positions need ${F.inr(s.short, 0)} more margin. Add funds or reduce positions; otherwise the largest position is closed.`, 'warn'); if (window.VB) VB.tx((x) => VB.ev(x, 'RMS', 'margin.call', `Margin call: shortfall ${F.inr(s.short, 0)}`, { st: 'fail' })); } else if (Date.now() - st0.mshort > c.grace * 1000) { const big = s.ps.slice().sort((a, b) => S.marginFor([b]) - S.marginFor([a]))[0], r = R.close(big.key, 'short', `margin shortfall of ${F.inr(s.short, 0)} was not covered`); if (r.ok) S.notify(`Squared off on shortfall: ${r.rec.name}`, `Margin was short by ${F.inr(s.short, 0)} · P&L ${F.sinr(r.rec.pnl, 0)}${r.rec.fee ? ` · fee ${F.inr(r.rec.fee)} including GST` : ''}`, 'warn'); } }
    else st0.mshort = 0;
  });

  // ---------- overall profit and loss ----------
  const SEGS = [['eqd', 'Stocks, delivery'], ['eqi', 'Stocks, intraday'], ['mtf', 'Stocks, MTF'], ['opt', 'Options'], ['fut', 'Futures'], ['com', 'Commodities'], ['mf', 'Mutual funds']];
  R.SEGS = SEGS;
  const segOf = (id, product) => { const k = V.inst(id).kind; return k === 'OPT' ? 'opt' : k === 'FUT' ? 'fut' : k === 'COM' ? 'com' : product === 'MTF' ? 'mtf' : product === 'CNC' ? 'eqd' : 'eqi'; };
  const split = (t) => { try { const c = V.charges({ id: t.id, side: t.side, qty: t.qty, product: t.product }, t.price), k = c.total ? (t.charges || 0) / c.total : 0; return { brokerage: c.brokerage * k, dp: (c.dp || 0) * k, gst: (c.gst || 0) * k, stat: (c.total - c.brokerage - (c.dp || 0) - (c.gst || 0)) * k }; } catch (e) { return { brokerage: 0, dp: 0, gst: 0, stat: t.charges || 0 }; } };
  R.pnl = (days) => live(() => {
    const b = S.book(), from = days ? Date.now() - days * DAY : 0, seg = {}; SEGS.forEach(([k, n]) => { seg[k] = { k, n, real: 0, unreal: 0, charges: 0, trades: 0, turn: 0, open: 0 }; });
    const cost = { brokerage: 0, dp: 0, gst: 0, stat: 0, interest: 0, fees: 0 }; let dividends = 0;
    b.trades.filter((t) => t.ts >= from).forEach((t) => { const g = seg[segOf(t.id, t.product)], c = split(t); g.real += t.pnl || 0; g.charges += t.charges || 0; g.trades++; g.turn += t.qty * t.price; cost.brokerage += c.brokerage; cost.dp += c.dp; cost.gst += c.gst; cost.stat += c.stat; });
    b.ledger.filter((l) => l.ts >= from).forEach((l) => { if (/^MTF interest/.test(l.t)) cost.interest += -l.a; else if (/fee/i.test(l.t) && l.a < 0) cost.fees += -l.a; else if (/^Dividend/.test(l.t)) dividends += l.a; });
    b.holdings.forEach((h) => { seg.eqd.unreal += h.qty * (V.mkt.q(h.s).ltp - h.avg); seg.eqd.open++; });
    b.positions.filter((p) => p.qty).forEach((p) => { const g = seg[segOf(p.id, p.product)]; g.unreal += R.mtm(p); g.open++; });
    seg.mf.unreal = S.mfVal() - S.mfInv(); seg.mf.open = (V.state.mf || []).length;
    (V.state.mfo || []).filter((o) => o.ts >= from && o.type === 'SELL' && o.status === 'PAID').forEach((o) => { seg.mf.real += o.gain || 0; seg.mf.charges += (o.load || 0) + (o.stt || 0); seg.mf.trades++; seg.mf.turn += o.amt || 0; cost.stat += o.stt || 0; cost.fees += 0; });
    (V.state.mfo || []).filter((o) => o.ts >= from && o.type === 'BUY' && o.status === 'ALLOTTED').forEach((o) => { seg.mf.charges += o.stamp || 0; cost.stat += o.stamp || 0; seg.mf.trades++; });
    const rows = SEGS.map(([k]) => seg[k]).map((g) => Object.assign(g, { net: g.real + g.unreal - g.charges }));
    const real = V.sum(rows, (g) => g.real), unreal = V.sum(rows, (g) => g.unreal), charges = V.sum(rows, (g) => g.charges), toVega = cost.brokerage + cost.dp + cost.interest + cost.fees / 1.18, toGovt = charges - cost.brokerage - cost.dp + (cost.fees - cost.fees / 1.18);
    return { rows, real, unreal, charges, cost, dividends, toVega, toGovt, net: real + unreal - charges - cost.interest - cost.fees + dividends, realNet: real - charges - cost.interest - cost.fees + dividends, trades: V.sum(rows, (g) => g.trades), turn: V.sum(rows, (g) => g.turn) };
  });
  // net result per calendar day from closed trades, newest last
  R.daily = (n = 35) => live(() => { const b = S.book(), by = {}; b.trades.forEach((t) => { const k = new Date(t.ts).toDateString(); by[k] = by[k] || { pnl: 0, ch: 0, n: 0 }; by[k].pnl += t.pnl || 0; by[k].ch += t.charges || 0; by[k].n++; }); const out = []; for (let i = n - 1; i >= 0; i--) { const d = new Date(Date.now() - i * DAY), x = by[d.toDateString()]; out.push({ d, n: x ? x.n : 0, net: x ? x.pnl - x.ch : 0 }); } return out; });
  R.snap = () => { const s = R.state(), p = R.pnl(0), c = R.cfg(), my = R.my(); return { margin: s.margin, loss: s.loss, used: Math.round(s.used), sq: s.sq, warn: s.warn, short: s.short, level: s.level, my, rows: s.ps.map((x) => ({ key: x.key, name: R.name(x), product: x.product, qty: x.qty, seg: R.seg(x), mtm: R.mtm(x), margin: S.marginFor([x]), cut: x.product === 'MIS' ? R.hm(R.cut(x).t) : '', left: R.left(x), own: x.product === 'MIS' && R.cut(x).own })), pnl: { rows: p.rows.map((g) => ({ n: g.n, real: g.real, unreal: g.unreal, charges: g.charges, net: g.net, trades: g.trades })), real: p.real, unreal: p.unreal, charges: p.charges, net: p.net, toVega: p.toVega, toGovt: p.toGovt, interest: p.cost.interest, fees: p.cost.fees, brokerage: p.cost.brokerage, turn: p.turn }, log: R.log().slice(0, 30), misPct: c.mis }; };
})();
