/* Vega prototype — account state, persistence, order engine, GTT, alerts, risk guardrails */
(function () {
  const S = (V.store = {});
  const KEY = 'vega.proto.v1';
  const DAY = 864e5;

  function fresh() {
    const now = Date.now(), ago = (d) => now - d * DAY;
    const H = (s, qty, avg, d) => ({ s, qty, avg, ts: ago(d) });
    const demoTrades = [];
    const r = V.rng(77);
    const syms = ['RELIANCE', 'SBIN', 'INFY', 'BEL', 'TATAPOWER', 'ICICIBANK'];
    for (let i = 0; i < 22; i++) {
      const s = syms[Math.floor(r() * syms.length)], px = V.SMAP[s].p, qty = Math.ceil(20000 / px);
      const win = r() < 0.45, pnl = Math.round((win ? 1 : -1) * (150 + r() * (win ? 700 : 1100)));
      const t = ago(1 + Math.floor(r() * 24)); const d = new Date(t); d.setHours(9 + Math.floor(r() * 6), Math.floor(r() * 60));
      demoTrades.push({ ts: d.getTime(), id: s, side: 'SELL', qty, price: px, pnl, product: 'MIS', charges: 38, tag: ['Breakout', 'News', 'Impulse', 'Plan', 'Revenge'][Math.floor(r() * 5)], demo: true });
    }
    demoTrades.sort((a, b) => a.ts - b.ts);
    return {
      v: 1, onboarded: false, persona: null, mode: 'lite', theme: 'dark', paper: false,
      fnoOk: false, comOk: false, kill: false, killUntil: 0, risk: { maxLoss: 5000, maxOrders: 25, cooloff: true, mtfCap: 30 },
      acct: {
        live: {
          cash: 184250.4,
          holdings: [H('RELIANCE', 40, 1310, 420), H('HDFCBANK', 120, 905, 510), H('INFY', 60, 1540, 300), H('ITC', 300, 436, 200), H('TCS', 15, 3610, 150), H('BEL', 200, 298, 460), H('TATAPOWER', 150, 412, 90), H('SBIN', 80, 760, 380), H('TITAN', 10, 3420, 610), H('COALINDIA', 100, 410, 45)],
          positions: [{ key: 'HAL|MTF', id: 'HAL', product: 'MTF', qty: 12, avg: 4480, realized: 0, ts: ago(9), its: ago(9), int0: 0 }], orders: [], trades: demoTrades, gtts: [], ledger: [{ ts: ago(30), t: 'Funds added via UPI', a: 150000 }, { ts: ago(12), t: 'Dividend — ITC', a: 1950 }, { ts: ago(5), t: 'Funds added via UPI', a: 50000 }],
        },
        paper: { cash: 1000000, holdings: [], positions: [], orders: [], trades: [], gtts: [], ledger: [] },
      },
      watch: [
        { name: 'My list', items: ['NIFTY', 'RELIANCE', 'HDFCBANK', 'INFY', 'TCS', 'ITC', 'SBIN', 'BEL', 'ETERNAL', 'TATAPOWER', 'HAL', 'TITAN'] },
        { name: 'Banks', items: ['BANKNIFTY', 'HDFCBANK', 'ICICIBANK', 'SBIN', 'KOTAKBANK', 'AXISBANK', 'BAJFINANCE'] },
        { name: 'Ideas', items: ['DIXON', 'PERSISTENT', 'TRENT', 'SUZLON', 'IRCTC'] },
      ], wl: 0,
      alerts: [{ aid: 'a1', id: 'RELIANCE', op: 'above', val: 1500, note: 'Breakout level', on: true }],
      notifs: [{ ts: now - 36e5, title: 'Welcome to Vega', body: 'This is a prototype with simulated prices. Explore freely — no real money moves.', kind: 'info', read: false }],
      baskets: [], goals: [{ gid: 'g1', n: 'Home down-payment', target: 2500000, years: 6, ret: 12 }],
      sips: [{ sid: 's1', kind: 'MF', ref: 'mf1', amt: 10000, day: 5, stepUp: 10, on: true }, { sid: 's2', kind: 'MF', ref: 'mf2', amt: 5000, day: 10, stepUp: 10, on: true }],
      mf: [{ id: 'mf1', units: 1490.2, invested: 280000 }, { id: 'mf2', units: 1810.5, invested: 135000 }, { id: 'mf14', units: 36.34, invested: 142000 }], mfo: [], mandates: [],
      ddpi: 'none', edis: '', lessons: {}, ipo: {}, global: [], bonds: [], chat: [], notifPrefs: { orders: true, risk: true, portfolio: true, price: false, promo: false }, lang: 'English',
    };
  }

  // When the backend service is in use, the account lives there, so the mobile app and the desktop app are the same account.
  const ACCT = 'vega.acct.v1', shared = () => !!(window.VB && VB.doc && VB.doc.on());
  const adopt = (raw) => { try { const j = JSON.parse(raw); if (j && j.v === 1) { V.state = Object.assign(fresh(), j); return true; } } catch (e) {} return false; };
  S.load = () => { if (shared() && adopt(VB.doc.get(ACCT))) return; let local = null; try { local = localStorage.getItem(KEY); } catch (e) {} if (!adopt(local)) V.state = fresh(); };
  let st = null;
  const flush = () => { st = null; const raw = JSON.stringify(V.state); try { localStorage.setItem(KEY, raw); } catch (e) {} if (shared()) VB.doc.put(ACCT, raw); };
  S.save = () => { clearTimeout(st); st = setTimeout(flush, 300); };
  S.reset = () => { try { localStorage.removeItem(KEY); } catch (e) {} V.state = fresh(); if (shared()) VB.doc.put(ACCT, JSON.stringify(V.state)); };
  // the customer did something on their other device: take that account state and redraw (unless a change of our own is about to be saved)
  if (window.VB && VB.doc) VB.doc.watch(ACCT, () => { if (st) return; if (adopt(VB.doc.get(ACCT)) && V.app) { if (V.shell && V.shell.render) V.shell.render(); if (!(V.modal && V.modal.isOpen())) V.app.render(); if (V.app.demoBar) V.app.demoBar(); } });
  S.book = () => V.state.acct[V.state.paper ? 'paper' : 'live'];

  S.notify = (title, body, kind = 'info') => { V.state.notifs.unshift({ ts: Date.now(), title, body, kind, read: false }); V.state.notifs = V.state.notifs.slice(0, 40); S.save(); if (V.toast) V.toast(`<b>${V.esc(title)}</b><br>${V.esc(body)}`, kind); V.emit('notif'); };

  // ---------- charges (statutory rates as commonly published; simplified) ----------
  V.charges = (o, px) => {
    const inst = V.inst(o.id), val = px * o.qty, buy = o.side === 'BUY';
    let brokerage = 0, stt = 0, txn = 0, stamp = 0, dp = 0;
    if (inst.kind === 'OPT') { brokerage = 15; stt = buy ? 0 : val * 0.001; txn = val * 0.0003503; stamp = buy ? val * 0.00003 : 0; }
    else if (inst.kind === 'COM') { brokerage = Math.min(20, val * 0.0003); stt = buy ? 0 : val * 0.0001; txn = val * 0.000021; stamp = buy ? val * 0.00002 : 0; } /* stt holds CTT here: 0.01% on the sell side of non-farm commodity futures */
    else if (inst.kind === 'FUT') { brokerage = Math.min(15, val * 0.0003); stt = buy ? 0 : val * 0.0002; txn = val * 0.0000173; stamp = buy ? val * 0.00002 : 0; }
    else if (o.product === 'CNC' || o.product === 'MTF') { brokerage = o.product === 'MTF' ? Math.min(15, val * 0.0003) : 0; stt = val * 0.001; txn = val * 0.0000297; stamp = buy ? val * 0.00015 : 0; dp = buy ? 0 : 15.34; }
    else { brokerage = Math.min(15, val * 0.0003); stt = buy ? 0 : val * 0.00025; txn = val * 0.0000297; stamp = buy ? val * 0.00003 : 0; }
    const sebi = val * 0.000001, gst = 0.18 * (brokerage + txn + sebi);
    return { brokerage, stt, txn, sebi, stamp, gst, dp, total: brokerage + stt + txn + sebi + stamp + gst + dp };
  };

  // ---------- MTF (margin trading facility): simplified model ----------
  const DAYMS = 864e5;
  V.mtf = {
    rate: 0.1299, // flat, per year, on the funded amount only
    eligible: (id) => { const x = V.SMAP[id]; return !!x && V.inst(id).kind === 'EQ'; },
    mp: (id) => { const m = (V.SMAP[id] || {}).mcap || 0; return m >= 500000 ? 0.2 : m >= 100000 ? 0.25 : m >= 30000 ? 0.3 : 0.4; }, // your share of the purchase
    lev: (id) => 1 / V.mtf.mp(id),
    funded: (p) => Math.abs(p.qty) * p.avg * (1 - V.mtf.mp(p.id)),
    own: (p) => Math.abs(p.qty) * p.avg * V.mtf.mp(p.id),
    perDay: (p) => (V.mtf.funded(p) * V.mtf.rate) / 365,
    days: (p) => (Date.now() - (p.its || p.ts || Date.now())) / DAYMS,
    accrued: (p) => (p.int0 || 0) + V.mtf.perDay(p) * V.mtf.days(p),
    callPx: (p) => { const m = V.mtf.mp(p.id); return (p.avg * (1 - m)) / (1 - m / 2); }, // your equity falls to half the initial margin
    list: () => S.book().positions.filter((p) => p.product === 'MTF' && p.qty > 0),
    sum: () => { const ps = V.mtf.list(); return { n: ps.length, funded: V.sum(ps, V.mtf.funded), own: V.sum(ps, V.mtf.own), perDay: V.sum(ps, V.mtf.perDay), accrued: V.sum(ps, V.mtf.accrued), value: V.sum(ps, (p) => p.qty * V.mkt.q(p.id).ltp), pnl: V.sum(ps, (p) => p.qty * (V.mkt.q(p.id).ltp - p.avg)) }; },
    cap: () => { const r = V.state.risk; if (r.mtfCapNext && Date.now() >= r.mtfCapNext.at) { r.mtfCap = r.mtfCapNext.v; delete r.mtfCapNext; S.save(); } return r.mtfCap == null ? 30 : r.mtfCap; },
    limit: () => (S.sum().total * V.mtf.cap()) / 100,
    setCap: (v) => { const r = V.state.risk, cur = V.mtf.cap(); if (v <= cur) { r.mtfCap = v; delete r.mtfCapNext; } else r.mtfCapNext = { v, at: Date.now() + DAYMS }; S.save(); return v <= cur; },
    convert: (key) => {
      const b = S.book(), p = b.positions.find((x) => x.key === key); if (!p || p.qty <= 0) return { ok: false, msg: 'Position not found.' };
      const cost = p.qty * p.avg, int = V.mtf.accrued(p), free = S.avail() + V.mtf.own(p);
      if (cost + int > free + 0.01) return { ok: false, msg: `You need ${V.fmt.inr(cost + int, 0)} to take delivery; ${V.fmt.inr(Math.max(0, free), 0)} is free.` };
      b.cash -= cost + int; const h = b.holdings.find((x) => x.s === p.id);
      if (h) { h.avg = (h.avg * h.qty + cost) / (h.qty + p.qty); h.qty += p.qty; } else b.holdings.push({ s: p.id, qty: p.qty, avg: p.avg, ts: p.ts || Date.now() });
      if (int > 0.005) b.ledger.push({ ts: Date.now(), t: `MTF interest — ${p.id}`, a: -V.r2(int) });
      b.ledger.push({ ts: Date.now(), t: `MTF converted to delivery — ${p.id}`, a: -V.r2(cost) });
      b.positions = b.positions.filter((x) => x !== p);
      S.notify(`${p.id} converted to delivery`, `Paid ${V.fmt.inr(cost + int, 0)} including ${V.fmt.inr(int)} interest. No further interest is charged.`, 'ok'); S.save(); V.emit('book'); return { ok: true };
    },
  };

  // ---------- margin ----------
  S.marginFor = (positions) => {
    let m = 0; const groups = {}, add = (k) => (V.rk ? V.rk.add(k) : 0);
    positions.forEach((p) => {
      if (!p.qty) return; const inst = V.inst(p.id);
      if (inst.kind === 'OPT') (groups[inst.u] = groups[inst.u] || []).push({ id: p.id, side: Math.sign(p.qty), qty: Math.abs(p.qty), price: p.avg });
      else if (inst.kind === 'FUT') m += Math.abs(p.qty) * p.avg * (V.opt.fut.rate(inst.u) + add('futAdd'));
      else if (inst.kind === 'COM') m += Math.abs(p.qty) * p.avg * (V.com.rate(inst.u, p.id) + add('comAdd'));
      else m += Math.abs(p.qty) * p.avg * (p.product === 'MTF' ? V.mtf.mp(p.id) : V.rk ? V.rk.misRate(p.id) : 0.2);
    });
    Object.values(groups).forEach((legs) => { m += V.opt.analyze(legs).required * (1 + add('optAdd')); });
    return m;
  };
  S.margin = () => S.marginFor(S.book().positions);
  S.blocked = () => V.sum(S.book().orders.filter((o) => o.status === 'OPEN' && o.side === 'BUY' && o.product === 'CNC'), (o) => (o.price || V.mkt.q(o.id).ltp) * o.qty);
  S.avail = () => S.book().cash - S.margin() - S.blocked();

  function applyTo(positions, o, px) {
    const ps = positions.map((p) => ({ ...p })); const key = o.id + '|' + o.product;
    let p = ps.find((x) => x.key === key); if (!p) { p = { key, id: o.id, product: o.product, qty: 0, avg: 0, realized: 0 }; ps.push(p); }
    const sq = o.side === 'BUY' ? o.qty : -o.qty;
    if (p.qty === 0 || Math.sign(p.qty) === Math.sign(sq)) { p.avg = (p.avg * Math.abs(p.qty) + px * o.qty) / (Math.abs(p.qty) + o.qty); p.qty += sq; }
    else { const closing = Math.min(Math.abs(p.qty), o.qty); p.qty += sq; if (o.qty > closing) p.avg = px; }
    return ps;
  }
  S.required = (o, px) => {
    if (o.product === 'CNC') return o.side === 'BUY' ? px * o.qty : 0;
    const b = S.book(); return Math.max(0, S.marginFor(applyTo(b.positions, o, px)) - S.marginFor(b.positions));
  };

  // ---------- summaries ----------
  S.holdVal = () => V.sum(S.book().holdings, (h) => h.qty * V.mkt.q(h.s).ltp);
  S.invested = () => V.sum(S.book().holdings, (h) => h.qty * h.avg);
  S.holdDay = () => V.sum(S.book().holdings, (h) => h.qty * (V.mkt.q(h.s).ltp - V.mkt.q(h.s).prev));
  S.posPnl = () => V.sum(S.book().positions, (p) => p.qty * (V.mkt.q(p.id).ltp - p.avg) + p.realized);
  S.posDay = () => { const d0 = new Date(); d0.setHours(0, 0, 0, 0); return V.sum(S.book().positions, (p) => { const q = V.mkt.q(p.id); return (p.ts || 0) < d0.getTime() ? p.qty * (q.ltp - q.prev) : p.qty * (q.ltp - p.avg) + p.realized; }); };
  S.mfVal = () => (V.state.paper ? 0 : V.sum(V.state.mf, (m) => { const f = V.FUNDS.find((x) => x.id === m.id); return f ? m.units * f.nav : 0; }));
  S.mfInv = () => (V.state.paper ? 0 : V.sum(V.state.mf, (m) => m.invested));
  S.todayTrades = () => { const d0 = new Date(); d0.setHours(0, 0, 0, 0); return S.book().trades.filter((t) => t.ts >= d0.getTime() && !t.demo); };
  S.todayOrders = () => { const d0 = new Date(); d0.setHours(0, 0, 0, 0); return S.book().orders.filter((o) => o.ts >= d0.getTime()); };
  S.sum = () => { const hv = S.holdVal(), inv = S.invested(), b = S.book(); return { hv, inv, pnl: hv - inv, pnlp: inv ? ((hv - inv) / inv) * 100 : 0, day: S.holdDay(), dayp: hv ? (S.holdDay() / (hv - S.holdDay())) * 100 : 0, pos: S.posPnl(), cash: b.cash, avail: S.avail(), margin: S.margin(), mf: S.mfVal(), total: hv + b.cash + S.mfVal() + V.sum(b.positions, (p) => p.qty * (V.mkt.q(p.id).ltp - p.avg)) }; };

  // ---------- risk guardrails ----------
  S.riskBlock = (o) => {
    const stt = V.state, inst = V.inst(o.id), b = S.book();
    const pos = b.positions.find((p) => p.key === o.id + '|' + o.product);
    const closing = (o.product === 'CNC' && o.side === 'SELL') || (pos && pos.qty && Math.sign(pos.qty) !== (o.side === 'BUY' ? 1 : -1) && o.qty <= Math.abs(pos.qty));
    if (closing) return null; // exits are never blocked
    if (stt.paper) return null;
    const der = inst.kind === 'OPT' || inst.kind === 'FUT';
    if (inst.kind === 'COM') {
      const pos = S.book().positions.find((p) => p.id === o.id && p.product === o.product), closing = pos && pos.qty && Math.sign(pos.qty) !== (o.side === 'BUY' ? 1 : -1) && o.qty <= Math.abs(pos.qty);
      if (stt.kill && !closing) return 'Kill switch is on. New commodity trades are blocked for today.';
      if (!stt.comOk && !stt.paper) return 'The commodity segment is not active on your account. Activate it from Commodities.';
      if (o.qty / inst.lot > V.CMAP[inst.u].maxLots) return `MCX accepts at most ${V.CMAP[inst.u].maxLots} lots of ${inst.u} in one order. Split it into smaller orders.`;
      if (!closing && V.com.tender(o.id) && !stt.paper) return `${inst.name} is in its delivery (tender) period. Vega does not allow new positions in the last ${V.com.TENDER_DAYS} trading days; pick the next contract.`;
    }
    if (stt.kill && (der || o.product === 'MIS')) return 'Kill switch is ON — new intraday and F&O positions are blocked. Exits are always allowed.';
    if (der && !stt.fnoOk) return 'F&O is not activated. Open the F&O tab and complete the risk check first.';
    if (o.product === 'MTF' && o.side === 'BUY') { const px = o.price || V.mkt.q(o.id).ltp, add = px * o.qty * (1 - V.mtf.mp(o.id)), lim = V.mtf.limit(), cur = V.mtf.sum().funded; if (cur + add > lim + 1) return `MTF borrowing cap reached (your own guardrail): ${V.fmt.inr(cur + add, 0)} would exceed ${V.mtf.cap()}% of your account (${V.fmt.inr(lim, 0)}).`; }
    if (stt.risk.maxOrders && S.todayOrders().length >= stt.risk.maxOrders) return `Daily order limit of ${stt.risk.maxOrders} reached (your own guardrail). Exits are still allowed.`;
    if (stt.risk.maxLoss && o.product !== 'CNC' && S.posPnl() <= -stt.risk.maxLoss) return `Daily loss limit of ${V.fmt.inr(stt.risk.maxLoss, 0)} hit (your own guardrail). New positions unlock tomorrow.`;
    return null;
  };

  // pre-trade nudges (evidence-led, never block)
  S.nudges = (o, px) => {
    const out = [], inst = V.inst(o.id), sm = S.sum(), val = px * o.qty;
    if (inst.kind === 'EQ' && o.side === 'BUY' && o.product === 'CNC' && sm.total > 0) { const h = S.book().holdings.find((x) => x.s === o.id); const w = ((h ? h.qty * px : 0) + val) / (sm.total) * 100; if (w > 25) out.push({ k: 'warn', t: `This would make ${o.id} about ${w.toFixed(0)}% of your portfolio. Concentration raises risk.` }); }
    if (inst.kind === 'OPT') {
      const q = V.mkt.q(o.id), dte = V.opt.dte(inst.exp), spot = V.mkt.q(inst.u).ltp;
      const otm = inst.t === 'CE' ? inst.k > spot : inst.k < spot;
      if (o.side === 'BUY' && dte <= 1 && otm) out.push({ k: 'warn', t: `Expires ${dte === 0 ? 'today' : 'tomorrow'} and is out of the money — it needs a ${Math.abs((inst.k - spot) / spot * 100).toFixed(1)}% move just to have value at expiry.` });
      if (o.side === 'BUY') out.push({ k: 'info', t: `Time decay costs about ${V.fmt.inr(Math.abs(q.theta) * o.qty, 0)} a day on this position.` });
      if (o.side === 'SELL') { const pos = S.book().positions.find((p) => p.id === o.id && p.qty > 0); if (!pos) out.push({ k: 'warn', t: 'Selling options has unlimited or very large risk unless hedged. Consider a spread — margin drops sharply too.' }); }
      if (o.type === 'MKT' && q.spread / q.ltp > 0.02) out.push({ k: 'warn', t: `Wide bid-ask spread (~${(q.spread / q.ltp * 100).toFixed(1)}% of premium, ≈ ${V.fmt.inr(q.spread * o.qty, 0)}). A limit order is safer.` });
    }
    if (inst.kind === 'COM') {
      const c = V.CMAP[inst.u], mg = val * V.com.rate(inst.u, o.id), td = V.com.tdays(inst.exp), pos = S.book().positions.find((p) => p.id === o.id && p.product === o.product), closing = pos && pos.qty && Math.sign(pos.qty) !== (o.side === 'BUY' ? 1 : -1);
      if (!closing) {
        out.push({ k: 'info', t: `One lot is ${c.lotTxt}. Every ₹1 move per ${c.unit} changes this position by ${V.fmt.inr(o.qty, 0)}. You control ${V.fmt.inr(val, 0)} with about ${V.fmt.inr(mg, 0)} of margin.` });
        out.push({ k: 'warn', t: 'Commodity prices move on global news, often late in the evening. Loss is not capped and is settled to your cash every day.' });
        if (c.deliv === 'cash' && td <= 5) out.push({ k: 'warn', t: `Expires in ${td} trading day${td === 1 ? '' : 's'}. The exchange adds extra margin on crude oil and natural gas in the last five trading days, so this needs ${(V.com.rate(inst.u, o.id) * 100).toFixed(0)}% instead of ${(c.mr * 100).toFixed(0)}%.` });
        if (c.deliv === 'both' && td <= V.com.TENDER_DAYS + 5) out.push({ k: 'warn', t: `Delivery contract with ${td} trading day${td === 1 ? '' : 's'} left. Vega closes open positions before the last ${V.com.TENDER_DAYS} trading days, because holding into them means giving or taking physical delivery.` });
      }
    }
    if (inst.kind === 'FUT') {
      const dte = V.opt.dte(inst.exp), mg = val * V.opt.fut.rate(inst.u), pos = S.book().positions.find((p) => p.id === o.id && p.product === o.product), closing = pos && pos.qty && Math.sign(pos.qty) !== (o.side === 'BUY' ? 1 : -1);
      if (!closing) {
        out.push({ k: 'info', t: `Every ₹1 move in ${inst.u} changes this position by ${V.fmt.inr(o.qty, 0)}. You control ${V.fmt.inr(val, 0)} with about ${V.fmt.inr(mg, 0)} of margin, so a 1% move is about ${(1 / V.opt.fut.rate(inst.u)).toFixed(0)}% of that margin.` });
        out.push({ k: 'warn', t: 'A future has no maximum loss. Profit and loss is settled to your cash every day, and you must top up if margin falls short.' });
        if (dte <= 3) out.push({ k: 'warn', t: `This contract expires in ${dte} day${dte === 1 ? '' : 's'}. ${V.SMAP[inst.u].idx ? 'It is settled in cash at expiry.' : 'Stock futures held to expiry are settled by delivery of shares, which needs the full contract value.'}` });
      }
    }
    if (o.product === 'MTF' && o.side === 'BUY') { const f = val * (1 - V.mtf.mp(o.id)); out.push({ k: 'info', t: `You are borrowing ${V.fmt.inr(f, 0)}. Interest is ${V.fmt.inr(f * V.mtf.rate / 365)} a day until you sell or take delivery, and gains and losses on your own money are multiplied ${V.fmt.num(V.mtf.lev(o.id), 1)}×.` }); }
    if (o.product === 'MIS' && inst.kind === 'EQ') out.push({ k: 'info', t: 'SEBI study: 7 in 10 intraday equity traders lost money in FY23. Intraday positions are closed automatically at the cut-off (see Margin and square-off).' });
    const tr = S.todayTrades(); const hr = tr.filter((t) => t.ts > Date.now() - 36e5).length;
    if (hr >= 6) out.push({ k: 'warn', t: `${hr} trades in the last hour. Overtrading is the most common reason active traders underperform.` });
    const closed = tr.filter((t) => t.pnl != null).slice(-3);
    if (closed.length === 3 && closed.every((t) => t.pnl < 0) && o.product !== 'CNC') out.push({ k: 'warn', t: 'Three losing trades in a row. A short break often beats a revenge trade.' });
    return out;
  };

  // ---------- order placement ----------
  function fill(b, o, px) {
    const ch = V.charges(o, px); let pnl = null;
    o.status = 'EXECUTED'; o.avg = px; o.fts = Date.now(); o.charges = ch.total;
    if (o.product === 'CNC') {
      let h = b.holdings.find((x) => x.s === o.id);
      if (o.side === 'BUY') { b.cash -= px * o.qty; if (h) { h.avg = (h.avg * h.qty + px * o.qty) / (h.qty + o.qty); h.qty += o.qty; } else b.holdings.push({ s: o.id, qty: o.qty, avg: px, ts: Date.now() }); }
      else { pnl = (px - h.avg) * o.qty; b.cash += px * o.qty; h.qty -= o.qty; if (h.qty <= 0) b.holdings = b.holdings.filter((x) => x !== h); }
    } else {
      const key = o.id + '|' + o.product; let p = b.positions.find((x) => x.key === key);
      if (!p) { p = { key, id: o.id, product: o.product, qty: 0, avg: 0, realized: 0, ts: Date.now() }; b.positions.push(p); }
      const sq = o.side === 'BUY' ? o.qty : -o.qty;
      if (o.product === 'MTF') { const acc = p.qty > 0 ? V.mtf.accrued(p) : 0, part = o.side === 'SELL' && p.qty > 0 ? acc * Math.min(1, o.qty / p.qty) : 0; if (part > 0.005) { b.cash -= part; b.ledger.push({ ts: Date.now(), t: `MTF interest — ${o.id}`, a: -V.r2(part) }); o.interest = part; } p.int0 = acc - part; p.its = Date.now(); }
      if (p.qty === 0 || Math.sign(p.qty) === Math.sign(sq)) { p.avg = (p.avg * Math.abs(p.qty) + px * o.qty) / (Math.abs(p.qty) + o.qty); p.qty += sq; }
      else { const closing = Math.min(Math.abs(p.qty), o.qty); pnl = (px - p.avg) * closing * Math.sign(p.qty); p.realized += pnl; b.cash += pnl; p.qty += sq; if (o.qty > closing) p.avg = px; }
    }
    b.cash -= ch.total;
    b.trades.push({ ts: Date.now(), id: o.id, side: o.side, qty: o.qty, price: px, pnl, product: o.product, charges: ch.total, tag: o.tag || '' });
    const nm = V.inst(o.id).name;
    S.notify(`${o.side === 'BUY' ? 'Bought' : 'Sold'} ${o.qty} ${V.isDer(o.id) ? nm : o.id}`, `Filled at ${V.fmt.inr(px)} · charges ${V.fmt.inr(ch.total)}${pnl != null ? ' · P&L ' + V.fmt.sinr(pnl) : ''}${V.state.paper ? ' · paper' : ''}`, pnl != null && pnl < 0 ? 'warn' : 'ok');
    if (V.link) V.link.fill(b, o, px, ch, pnl);
    if (o.bracket && o.side === 'BUY') S.addGtt({ id: o.id, side: 'SELL', qty: o.qty, product: o.product, kind: 'oco', trig: o.bracket.sl, trig2: o.bracket.tgt });
    S.save(); V.emit('book');
  }

  S.place = (o) => {
    const b = S.book(), q = V.mkt.q(o.id), inst = V.inst(o.id);
    o = Object.assign({ oid: V.uid(), ts: Date.now(), type: 'MKT', product: 'CNC', validity: 'DAY', status: 'OPEN' }, o);
    if (!o.qty || o.qty <= 0 || o.qty % 1) return { ok: false, msg: 'Enter a valid quantity.' };
    if ((inst.kind === 'OPT' || inst.kind === 'FUT' || inst.kind === 'COM') && o.qty % inst.lot) return { ok: false, msg: `Quantity must be a multiple of the lot size (${inst.lot}).` };
    if (inst.kind === 'IDX') return { ok: false, msg: 'Indices cannot be traded directly — use options or an index fund.' };
    const blk = S.riskBlock(o); if (blk) return { ok: false, msg: blk, risk: true };
    const px = o.type === 'MKT' || o.type === 'SLM' ? q.ltp : o.price;
    if ((o.type === 'LMT' || o.type === 'SL') && !(o.price > 0)) return { ok: false, msg: 'Enter a limit price.' };
    if ((o.type === 'SL' || o.type === 'SLM') && !(o.trigger > 0)) return { ok: false, msg: 'Enter a trigger price.' };
    if (o.product === 'CNC' && o.side === 'SELL') { const h = b.holdings.find((x) => x.s === o.id); const pend = V.sum(b.orders.filter((x) => x.status === 'OPEN' && x.id === o.id && x.side === 'SELL' && x.product === 'CNC'), (x) => x.qty); if (!h || h.qty - pend < o.qty) return { ok: false, msg: `You hold ${h ? h.qty - pend : 0} free shares of ${o.id}. To short-sell, use Intraday.` }; }
    if (o.product === 'MTF') { if (!V.mtf.eligible(o.id)) return { ok: false, msg: 'MTF is available on eligible stocks only.' }; const mp = b.positions.find((x) => x.key === o.id + '|MTF'); if (o.side === 'SELL' && (!mp || mp.qty < o.qty)) return { ok: false, msg: `You hold ${mp ? Math.max(0, mp.qty) : 0} MTF shares of ${o.id}. MTF cannot be used to short-sell.` }; }
    const req = S.required(o, px), need = req + V.charges(o, px).total; /* an order that needs no new margin (an exit) is never stopped for funds */
    if (req > 0 && need > S.avail() + 0.01) return { ok: false, msg: `Insufficient funds. Need ${V.fmt.inr(need)}, available ${V.fmt.inr(Math.max(0, S.avail()))}.`, funds: true };
    if (V.link) V.link.accepted(b, o, need);
    b.orders.push(o);
    if (o.type === 'MKT') fill(b, o, q.ltp);
    else if (o.type === 'LMT') { const mk = o.side === 'BUY' ? q.ltp <= o.price : q.ltp >= o.price; if (mk) fill(b, o, q.ltp); else if (o.validity === 'IOC') { o.status = 'CANCELLED'; o.note = 'IOC — not filled immediately'; } }
    if (o.status === 'OPEN') S.notify('Order placed', `${o.side} ${o.qty} ${V.inst(o.id).name} · ${o.type}${o.price ? ' @ ' + V.fmt.inr(o.price) : ''} is open`, 'info');
    S.save(); V.emit('book');
    return { ok: true, order: o };
  };
  S.cancel = (oid) => { const o = S.book().orders.find((x) => x.oid === oid); if (o && o.status === 'OPEN') { o.status = 'CANCELLED'; if (V.link) V.link.cancel(S.book(), o); S.save(); V.emit('book'); } };
  S.exit = (key) => { const p = S.book().positions.find((x) => x.key === key); if (!p || !p.qty) return; return S.place({ id: p.id, side: p.qty > 0 ? 'SELL' : 'BUY', qty: Math.abs(p.qty), product: p.product, type: 'MKT', tag: 'Exit' }); };
  S.exitAll = () => S.book().positions.filter((p) => p.qty).sort((a, c) => a.qty - c.qty).forEach((p) => S.exit(p.key)); // close shorts first

  S.addGtt = (g) => { const q = V.mkt.q(g.id); g = Object.assign({ gid: V.uid(), ts: Date.now(), status: 'ACTIVE', kind: 'single', dir: g.trig < q.ltp ? 'below' : 'above' }, g); S.book().gtts.push(g); S.save(); V.emit('book'); return g; };
  S.addAlert = (a) => { V.state.alerts.push(Object.assign({ aid: V.uid(), on: true }, a)); S.save(); };

  // ---------- per-tick processing ----------
  S.onTick = () => {
    const b = S.book();
    b.orders.forEach((o) => {
      if (o.status !== 'OPEN') return; const q = V.mkt.q(o.id);
      if (o.type === 'LMT') { if (o.side === 'BUY' ? q.ltp <= o.price : q.ltp >= o.price) fill(b, o, o.price); }
      else if (o.type === 'SL' || o.type === 'SLM') { const hit = o.side === 'BUY' ? q.ltp >= o.trigger : q.ltp <= o.trigger; if (hit) { if (o.type === 'SLM') fill(b, o, q.ltp); else { o.type = 'LMT'; o.note = 'SL triggered'; } } }
    });
    b.gtts.forEach((g) => {
      if (g.status !== 'ACTIVE') return; const q = V.mkt.q(g.id); let hit = false, why = '';
      if (g.kind === 'oco') { if (q.ltp <= g.trig) { hit = true; why = 'stop-loss'; } else if (q.ltp >= g.trig2) { hit = true; why = 'target'; } }
      else hit = g.dir === 'below' ? q.ltp <= g.trig : q.ltp >= g.trig;
      if (hit) { g.status = 'TRIGGERED'; const r = S.place({ id: g.id, side: g.side, qty: g.qty, product: g.product || 'CNC', type: 'MKT', tag: 'GTT' + (why ? ' ' + why : '') }); if (!r.ok) S.notify('GTT triggered but order failed', r.msg, 'warn'); }
    });
    V.state.alerts.forEach((a) => { if (!a.on) return; const q = V.mkt.q(a.id); if (a.op === 'above' ? q.ltp >= a.val : q.ltp <= a.val) { a.on = false; S.notify(`Alert: ${a.id} ${a.op} ${V.fmt.num(a.val)}`, `Now ${V.fmt.num(q.ltp)}${a.note ? ' · ' + a.note : ''}`, 'info'); } });
    if (V.state.kill && V.state.killUntil && Date.now() > V.state.killUntil) { V.state.kill = false; V.state.killUntil = 0; S.save(); }
  };

  // ---------- analytics ----------
  S.health = () => {
    const hs = S.book().holdings; if (!hs.length) return null;
    const tot = S.holdVal(), w = hs.map((h) => ({ s: h.s, w: (h.qty * V.mkt.q(h.s).ltp) / tot, x: V.SMAP[h.s] }));
    const hhi = V.sum(w, (a) => a.w * a.w), eff = 1 / hhi, top = w.slice().sort((a, c) => c.w - a.w)[0];
    const sec = {}; w.forEach((a) => (sec[a.x.sec] = (sec[a.x.sec] || 0) + a.w));
    const topSec = Object.entries(sec).sort((a, c) => c[1] - a[1])[0];
    const quality = V.sum(w, (a) => a.w * V.clamp(a.x.roe / 25, 0, 1) * (a.x.de < 1 ? 1 : 0.7));
    const beta = V.sum(w, (a) => a.w * a.x.beta);
    const div = V.clamp(eff / 12, 0, 1), conc = V.clamp(1 - (top.w - 0.1) / 0.3, 0, 1), secS = V.clamp(1 - (topSec[1] - 0.25) / 0.4, 0, 1), vol = V.clamp(1 - (beta - 0.8) / 0.8, 0, 1);
    const score = Math.round((div * 0.25 + conc * 0.2 + secS * 0.2 + quality * 0.2 + vol * 0.15) * 100);
    return { score, parts: [['Diversification', div, `${eff.toFixed(1)} effective holdings across ${hs.length} stocks`], ['Single-stock risk', conc, `${top.s} is ${(top.w * 100).toFixed(0)}% of equity`], ['Sector balance', secS, `${topSec[0]} is ${(topSec[1] * 100).toFixed(0)}%`], ['Business quality', quality, 'Weighted by ROE and leverage'], ['Volatility', vol, `Portfolio beta ${beta.toFixed(2)}`]], sec, w, top, topSec, beta };
  };
  S.tax = () => {
    const now = Date.now(), fyStart = new Date(new Date().getMonth() >= 3 ? new Date().getFullYear() : new Date().getFullYear() - 1, 3, 1).getTime();
    const b = S.book(); let stU = 0, ltU = 0; const harvest = [];
    b.holdings.forEach((h) => { const pl = (V.mkt.q(h.s).ltp - h.avg) * h.qty, lt = now - h.ts > 365 * DAY; if (lt) ltU += pl; else stU += pl; if (pl < -500) harvest.push({ s: h.s, pl, lt }); });
    const real = V.sum(b.trades.filter((t) => t.ts >= fyStart && t.pnl != null && t.product === 'CNC'), (t) => t.pnl);
    const spec = V.sum(b.trades.filter((t) => t.ts >= fyStart && t.pnl != null && t.product !== 'CNC'), (t) => t.pnl);
    const ltHeadroom = Math.max(0, 125000 - Math.max(0, 0));
    const gainers = b.holdings.filter((h) => now - h.ts > 365 * DAY && V.mkt.q(h.s).ltp > h.avg).map((h) => ({ s: h.s, pl: (V.mkt.q(h.s).ltp - h.avg) * h.qty }));
    return { stU, ltU, real, spec, harvest, gainers, ltHeadroom, estTax: Math.max(0, stU) * 0.2 + Math.max(0, ltU - 125000) * 0.125 };
  };
  S.journal = () => {
    const tr = S.book().trades.filter((t) => t.pnl != null); if (!tr.length) return null;
    const wins = tr.filter((t) => t.pnl > 0), loss = tr.filter((t) => t.pnl <= 0);
    const net = V.sum(tr, (t) => t.pnl), ch = V.sum(S.book().trades, (t) => t.charges || 0);
    const byHour = {}; tr.forEach((t) => { const h = new Date(t.ts).getHours(); byHour[h] = (byHour[h] || 0) + t.pnl; });
    const byTag = {}; tr.forEach((t) => { const k = t.tag || 'Untagged'; (byTag[k] = byTag[k] || { n: 0, pnl: 0 }).n++; byTag[k].pnl += t.pnl; });
    const days = {}; tr.forEach((t) => { const d = new Date(t.ts).toDateString(); (days[d] = days[d] || []).push(t); });
    const busy = Object.values(days).filter((d) => d.length >= 3), calm = Object.values(days).filter((d) => d.length < 3);
    const avgDay = (ds) => (ds.length ? V.sum(ds, (d) => V.sum(d, (t) => t.pnl)) / ds.length : 0);
    let eq = 0; const curve = tr.map((t) => (eq += t.pnl));
    return { n: tr.length, winRate: wins.length / tr.length, avgWin: wins.length ? V.sum(wins, (t) => t.pnl) / wins.length : 0, avgLoss: loss.length ? V.sum(loss, (t) => t.pnl) / loss.length : 0, net, ch, byHour, byTag, busyAvg: avgDay(busy), calmAvg: avgDay(calm), curve, tr };
  };
})();
