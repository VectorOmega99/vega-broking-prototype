/* Vega prototype — options engine: Black-Scholes pricing, Greeks, chains, strategy analytics */
(function () {
  const O = (V.opt = {});
  O.R = 0.065;
  const LOTS = { NIFTY: 65, BANKNIFTY: 30, FINNIFTY: 60 };
  O.lot = (u) => LOTS[u] || V.SMAP[u].lot;
  O.step = (u) => { if (u === 'NIFTY' || u === 'FINNIFTY') return 50; if (u === 'BANKNIFTY') return 100; const p = V.SMAP[u].p; return p < 150 ? 2.5 : p < 400 ? 5 : p < 900 ? 10 : p < 2000 ? 20 : p < 4500 ? 50 : p < 9000 ? 100 : 250; };

  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const expTime = (e) => { const [y, m, d] = e.split('-').map(Number); return new Date(y, m - 1, d, 15, 30).getTime(); };
  function lastTue(y, m) { const d = new Date(y, m + 1, 0); while (d.getDay() !== 2) d.setDate(d.getDate() - 1); return d; }
  const expCache = {};
  O.expiries = (u) => {
    if (expCache[u]) return expCache[u];
    const now = new Date(), out = [];
    if (u === 'NIFTY') { const d = new Date(now); d.setHours(0, 0, 0, 0); while (out.length < 4) { if (d.getDay() === 2 && expTime(iso(d)) > now.getTime()) out.push(iso(d)); d.setDate(d.getDate() + 1); } }
    else { let y = now.getFullYear(), m = now.getMonth(); while (out.length < 3) { const e = iso(lastTue(y, m)); if (expTime(e) > now.getTime()) out.push(e); m++; if (m > 11) { m = 0; y++; } } }
    return (expCache[u] = out);
  };
  O.T = (e) => Math.max((expTime(e) - Date.now()) / (365 * 864e5), 0.0004);
  O.dte = (e) => Math.max(0, Math.ceil((expTime(e) - Date.now()) / 864e5));
  O.expLabel = (e) => { const [y, m, d] = e.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }); };

  function cnd(x) { const s = x < 0 ? -1 : 1; x = Math.abs(x) / Math.SQRT2; const t = 1 / (1 + 0.3275911 * x); const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return 0.5 * (1 + s * y); }
  O.cnd = cnd;
  const pdf = (x) => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
  O.bs = (S, K, T, r, v, type) => {
    const sq = v * Math.sqrt(T), d1 = (Math.log(S / K) + (r + 0.5 * v * v) * T) / sq, d2 = d1 - sq, df = Math.exp(-r * T);
    const call = type === 'CE';
    const price = call ? S * cnd(d1) - K * df * cnd(d2) : K * df * cnd(-d2) - S * cnd(-d1);
    const delta = call ? cnd(d1) : cnd(d1) - 1;
    const gamma = pdf(d1) / (S * sq);
    const theta = ((-S * pdf(d1) * v) / (2 * Math.sqrt(T)) - (call ? 1 : -1) * r * K * df * cnd(call ? d2 : -d2)) / 365;
    const vega = (S * pdf(d1) * Math.sqrt(T)) / 100;
    return { price: Math.max(price, 0), delta, gamma, theta, vega };
  };
  O.baseIv = (u) => { const x = V.SMAP[u]; if (x.idx) return (V.mkt.q('VIX').ltp / 100) * (u === 'BANKNIFTY' ? 1.12 : 1); return 0.2 + (V.hash('iv' + u) % 200) / 1000; };
  O.iv = (u, K, S, T) => { const m = Math.log(K / S); return O.baseIv(u) * V.clamp(1 - 1.6 * m + 40 * m * m, 0.6, 2.6) * (1 + 0.02 / Math.sqrt(T * 365 + 1)); };

  O.id = (u, e, k, t) => `OPT:${u}:${e}:${k}:${t}`;
  O.parse = (id) => { const [, u, exp, k, t] = id.split(':'); return { u, exp, k: +k, t }; };
  O.oi = (i, S) => { const st = O.step(i.u), atm = Math.round(S / st) * st, c = atm + (i.t === 'CE' ? 2 : -2) * st, w = st * 7, r = V.rng(V.hash(i.u + i.exp + i.k + i.t)); const round = i.k % (st * 5) === 0 ? 1.7 : 1; const base = (V.SMAP[i.u].idx ? 9e6 : 1.2e6) * Math.exp(-Math.pow((i.k - c) / w, 2)) * round * (0.6 + r() * 0.8); return { oi: Math.round(base / 100) * 100, chg: +((r() - 0.42) * 30).toFixed(1) }; };

  O.quote = (id) => {
    const i = O.parse(id), uq = V.mkt.q(i.u), T = O.T(i.exp);
    const iv = O.iv(i.u, i.k, uq.ltp, T), g = O.bs(uq.ltp, i.k, T, O.R, iv, i.t);
    const ltp = Math.max(0.05, V.r2(g.price));
    const prev = Math.max(0.05, V.r2(O.bs(uq.prev, i.k, T + 1 / 365, O.R, O.iv(i.u, i.k, uq.prev, T), i.t).price));
    const oi = O.oi(i, uq.ltp);
    const spread = Math.max(0.05, V.r2(ltp * (0.002 + 0.03 * Math.min(1, Math.abs(Math.log(i.k / uq.ltp)) * 12))));
    return { s: id, ltp, prev, open: prev, high: Math.max(ltp, prev), low: Math.min(ltp, prev), chg: ltp - prev, chgp: ((ltp - prev) / prev) * 100, iv, delta: g.delta, gamma: g.gamma, theta: g.theta, vega: g.vega, oi: oi.oi, oichg: oi.chg, spread, vol: Math.round(oi.oi * 0.6), dir: uq.dir * (i.t === 'CE' ? 1 : -1) };
  };

  O.chain = (u, exp, span = 10) => {
    const S = V.mkt.q(u).ltp, st = O.step(u), atm = Math.round(S / st) * st, rows = [];
    for (let k = atm - span * st; k <= atm + span * st + 1e-9; k += st) { const kk = +k.toFixed(2); if (kk <= 0) continue; rows.push({ k: kk, ce: O.quote(O.id(u, exp, kk, 'CE')), pe: O.quote(O.id(u, exp, kk, 'PE')) }); }
    const ceOi = V.sum(rows, (r) => r.ce.oi), peOi = V.sum(rows, (r) => r.pe.oi);
    let mp = atm, best = Infinity;
    rows.forEach((r) => { const pain = V.sum(rows, (x) => Math.max(0, r.k - x.k) * x.ce.oi + Math.max(0, x.k - r.k) * x.pe.oi); if (pain < best) { best = pain; mp = r.k; } });
    const a = rows.find((r) => r.k === atm);
    return { spot: S, atm, st, rows, pcr: peOi / ceOi, maxPain: mp, atmIv: a ? (a.ce.iv + a.pe.iv) / 2 : O.baseIv(u), maxOi: Math.max(...rows.map((r) => Math.max(r.ce.oi, r.pe.oi))), straddle: a ? a.ce.ltp + a.pe.ltp : 0 };
  };

  // legs: [{id, side:+1|-1, qty, price}]
  O.payoffAt = (legs, S) => V.sum(legs, (l) => { const i = O.parse(l.id); const intr = i.t === 'CE' ? Math.max(0, S - i.k) : Math.max(0, i.k - S); return l.side * l.qty * (intr - l.price); });
  O.valueAt = (legs, S, daysFwd = 0, ivShift = 0) => V.sum(legs, (l) => { const i = O.parse(l.id), T = Math.max(O.T(i.exp) - daysFwd / 365, 0.0003); const p = O.bs(S, i.k, T, O.R, Math.max(0.03, O.iv(i.u, i.k, S, T) + ivShift), i.t).price; return l.side * l.qty * (p - l.price); });
  O.nakedMargin = (l, S) => { const i = O.parse(l.id); const otm = i.t === 'CE' ? Math.max(0, i.k - S) : Math.max(0, S - i.k); const idx = V.SMAP[i.u].idx; return l.qty * (l.price + Math.max((idx ? 0.065 : 0.17) * S - otm, (idx ? 0.035 : 0.09) * S)); };

  O.analyze = (legs, spot) => {
    if (!legs.length) return null;
    const u = O.parse(legs[0].id).u, S = spot || V.mkt.q(u).ltp;
    const lo = S * 0.75, hi = S * 1.25, n = 500, xs = [], ys = [];
    for (let i = 0; i <= n; i++) { const x = lo + ((hi - lo) * i) / n; xs.push(x); ys.push(O.payoffAt(legs, x)); }
    const netCalls = V.sum(legs, (l) => (O.parse(l.id).t === 'CE' ? l.side * l.qty : 0));
    const ends = [O.payoffAt(legs, 0.01), O.payoffAt(legs, S * 3)];
    const strikesPay = legs.map((l) => O.payoffAt(legs, O.parse(l.id).k));
    const allv = ys.concat(strikesPay, [ends[0]]);
    const unlimitedLoss = netCalls < 0, unlimitedProfit = netCalls > 0;
    const maxLoss = unlimitedLoss ? -Infinity : Math.min(...allv, netCalls === 0 ? ends[1] : Infinity);
    const maxProfit = unlimitedProfit ? Infinity : Math.max(...allv, netCalls === 0 ? ends[1] : -Infinity);
    const be = []; for (let i = 1; i <= n; i++) if ((ys[i - 1] < 0) !== (ys[i] < 0)) be.push(xs[i - 1] + ((xs[i] - xs[i - 1]) * (0 - ys[i - 1])) / (ys[i] - ys[i - 1]));
    // probability of profit under lognormal with ATM IV
    const T = Math.min(...legs.map((l) => O.T(O.parse(l.id).exp))), v = O.baseIv(u), cdf = (x) => cnd((Math.log(x / S) - (O.R - 0.5 * v * v) * T) / (v * Math.sqrt(T)));
    let pop = 0; for (let i = 1; i <= n; i++) if ((ys[i - 1] + ys[i]) / 2 > 0) pop += cdf(xs[i]) - cdf(xs[i - 1]);
    if (ys[0] > 0) pop += cdf(xs[0]); if (ys[n] > 0) pop += 1 - cdf(xs[n]);
    const netPrem = V.sum(legs, (l) => -l.side * l.qty * l.price); // +credit / -debit
    const longPrem = V.sum(legs, (l) => (l.side > 0 ? l.qty * l.price : 0));
    const naked = V.sum(legs, (l) => (l.side < 0 ? O.nakedMargin(l, S) : 0)) + longPrem;
    const shortQty = V.sum(legs, (l) => (l.side < 0 ? l.qty : 0));
    const required = unlimitedLoss ? naked : Math.min(naked, Math.max(longPrem, Math.abs(Math.min(maxLoss, 0)) + 0.01 * S * shortQty));
    const gk = { delta: 0, gamma: 0, theta: 0, vega: 0 };
    legs.forEach((l) => { const q = O.quote(l.id); ['delta', 'gamma', 'theta', 'vega'].forEach((k) => (gk[k] += l.side * l.qty * q[k])); });
    return { S, xs, ys, maxLoss, maxProfit, unlimitedLoss, unlimitedProfit, be, pop: V.clamp(pop, 0, 1), netPrem, naked, required, saving: naked - required, gk };
  };

  O.strategies = (u, exp) => {
    const S = V.mkt.q(u).ltp, st = O.step(u), a = Math.round(S / st) * st, L = (k, t, side) => ({ k: +(a + k * st).toFixed(2), t, side });
    return [
      { n: 'Long Call', view: 'Bullish', legs: [L(0, 'CE', 1)], d: 'Simple upside bet. Loss capped at premium.' },
      { n: 'Bull Call Spread', view: 'Bullish', legs: [L(0, 'CE', 1), L(3, 'CE', -1)], d: 'Cheaper than a call; profit and loss both capped.' },
      { n: 'Bull Put Spread', view: 'Bullish', legs: [L(-1, 'PE', -1), L(-4, 'PE', 1)], d: 'Collect premium if the market holds above support.' },
      { n: 'Long Put', view: 'Bearish', legs: [L(0, 'PE', 1)], d: 'Simple downside bet or portfolio hedge.' },
      { n: 'Bear Put Spread', view: 'Bearish', legs: [L(0, 'PE', 1), L(-3, 'PE', -1)], d: 'Defined-risk bearish trade.' },
      { n: 'Bear Call Spread', view: 'Bearish', legs: [L(1, 'CE', -1), L(4, 'CE', 1)], d: 'Collect premium if the market stays below resistance.' },
      { n: 'Iron Condor', view: 'Neutral', legs: [L(-3, 'PE', -1), L(-6, 'PE', 1), L(3, 'CE', -1), L(6, 'CE', 1)], d: 'Range-bound view with defined risk on both sides.' },
      { n: 'Iron Fly', view: 'Neutral', legs: [L(0, 'PE', -1), L(0, 'CE', -1), L(-4, 'PE', 1), L(4, 'CE', 1)], d: 'Higher credit than a condor; narrower profit zone.' },
      { n: 'Short Strangle', view: 'Neutral', legs: [L(-4, 'PE', -1), L(4, 'CE', -1)], d: 'Undefined risk. For experienced traders only.' },
      { n: 'Long Straddle', view: 'Volatile', legs: [L(0, 'CE', 1), L(0, 'PE', 1)], d: 'Profit from a big move either way; needs volatility.' },
      { n: 'Long Strangle', view: 'Volatile', legs: [L(3, 'CE', 1), L(-3, 'PE', 1)], d: 'Cheaper than a straddle; needs a bigger move.' },
    ].map((s) => ({ ...s, legs: s.legs.map((l) => { const id = O.id(u, exp, l.k, l.t); return { id, side: l.side, qty: O.lot(u), price: O.quote(id).ltp }; }) }));
  };

  // ---------- futures: monthly contracts priced at spot plus cost of carry ----------
  const FU = (O.fut = {});
  let monthly = null;
  FU.expiries = () => { if (monthly) return monthly; const now = new Date(), out = []; let y = now.getFullYear(), m = now.getMonth(); while (out.length < 3) { const e = iso(lastTue(y, m)); if (expTime(e) > now.getTime()) out.push(e); m++; if (m > 11) { m = 0; y++; } } return (monthly = out); };
  FU.id = (u, e) => `FUT:${u}:${e}`;
  FU.parse = (id) => { const [, u, exp] = id.split(':'); return { u, exp }; };
  FU.rate = (u) => (V.SMAP[u].idx ? 0.12 : 0.2); // margin as a share of contract value (SPAN plus exposure, simplified)
  FU.quote = (id) => {
    const i = FU.parse(id), uq = V.mkt.q(i.u), T = O.T(i.exp), n = Math.max(0, FU.expiries().indexOf(i.exp)), r = V.rng(V.hash('fut' + i.u + i.exp));
    const tilt = 1 + (r() - 0.45) * 0.0008, tick = (x) => Math.max(0.05, Math.round(x * 20) / 20);
    const ltp = tick(uq.ltp * Math.exp(O.R * T) * tilt), prev = tick(uq.prev * Math.exp(O.R * (T + 1 / 365)) * tilt), lot = O.lot(i.u);
    const oi = Math.round(((V.SMAP[i.u].idx ? 1.4e7 : 2.2e7 / Math.sqrt(uq.ltp)) * [1, 0.22, 0.05][n] * (0.7 + r() * 0.6)) / lot) * lot;
    return { s: id, ltp, prev, open: prev, high: Math.max(ltp, prev), low: Math.min(ltp, prev), chg: ltp - prev, chgp: ((ltp - prev) / prev) * 100, spot: uq.ltp, basis: ltp - uq.ltp, carry: (Math.log(ltp / uq.ltp) / T) * 100, oi, oichg: +((r() - 0.45) * 14).toFixed(1), spread: tick(ltp * 0.0002), vol: Math.round(oi * 0.35), dir: uq.dir, delta: 1 };
  };
  V.isDer = (id) => { const k = V.inst(id).kind; return k === 'OPT' || k === 'FUT'; };

  // generic instrument resolver
  V.inst = (id) => {
    if (id.startsWith('FUT:')) { const i = FU.parse(id); return { id, kind: 'FUT', u: i.u, exp: i.exp, lot: O.lot(i.u), name: `${i.u} ${O.expLabel(i.exp)} FUT`, short: `${i.u} FUT` }; }
    if (id.startsWith('OPT:')) { const i = O.parse(id); return { id, kind: 'OPT', u: i.u, exp: i.exp, k: i.k, t: i.t, lot: O.lot(i.u), name: `${i.u} ${O.expLabel(i.exp)} ${i.k} ${i.t}`, short: `${i.k} ${i.t}` }; }
    const s = V.SMAP[id]; return { id, kind: s.idx ? 'IDX' : 'EQ', name: s.n, lot: 1, short: s.s, sec: s.sec };
  };
})();
