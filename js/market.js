/* Vega prototype — simulated market data engine (quotes, candles, depth, ticks) */
(function () {
  const M = (V.mkt = {});
  const Q = {}, daily = {}, intra = {};
  const dayKey = new Date().toISOString().slice(0, 10);
  const all = V.STOCKS.concat(V.INDICES);
  let ticks = 0;

  function sessionStart() { const t = new Date(); t.setHours(9, 15, 0, 0); return t.getTime(); }

  function init(x) {
    const r = V.rng(V.hash(x.s + dayKey));
    const prev = x.p;
    const sig = x.vix ? 0.03 : x.idx ? 0.006 : 0.012;
    const chg = V.clamp(V.gauss(r) * sig, -0.06, 0.06);
    const open = V.r2(prev * (1 + V.gauss(r) * sig * 0.3));
    const last = V.r2(prev * (1 + chg));
    // random bridge from open to last over 60 five-minute candles
    const n = 60, path = [open]; let p = open;
    for (let i = 1; i <= n * 4; i++) { p = p * (1 + V.gauss(r) * sig * 0.045); path.push(p); }
    const drift = last - path[path.length - 1];
    const pts = path.map((v, i) => v + (drift * i) / (path.length - 1));
    const t0 = sessionStart(), cs = [];
    const baseVol = x.idx ? 0 : Math.max(2000, (x.mcap * 1e7 * 0.0011) / x.p / 75);
    for (let i = 0; i < n; i++) {
      const seg = pts.slice(i * 4, i * 4 + 5);
      cs.push({ t: t0 + i * 300000, o: V.r2(seg[0]), h: V.r2(Math.max(...seg)), l: V.r2(Math.min(...seg)), c: V.r2(seg[4]), v: Math.round(baseVol * (0.4 + r() * 1.6) * (i < 6 || i > 52 ? 1.8 : 1)) });
    }
    intra[x.s] = cs;
    Q[x.s] = { s: x.s, ltp: cs[n - 1].c, prev, open, high: Math.max(...cs.map((c) => c.h)), low: Math.min(...cs.map((c) => c.l)), vol: V.sum(cs, (c) => c.v), dir: 0, anchor: cs[n - 1].c, sig: x.vix ? 0.0012 : x.idx ? 0.00022 : 0.00055, baseVol };
  }
  all.forEach(init);

  function genDaily(sym) {
    const x = V.SMAP[sym], r = V.rng(V.hash('d' + sym)), n = 1250;
    const vol = x.vix ? 0.045 : x.idx ? 0.0085 : 0.014 + r() * 0.008, drift = x.vix ? 0 : 0.00045 + (r() - 0.45) * 0.0006;
    const rets = []; for (let i = 0; i < n; i++) rets.push(drift + vol * V.gauss(r));
    const closes = new Array(n); closes[n - 1] = x.p;
    for (let i = n - 1; i > 0; i--) closes[i - 1] = closes[i] / (1 + rets[i]);
    const dates = []; const d = new Date(); d.setHours(15, 30, 0, 0);
    while (dates.length < n) { d.setDate(d.getDate() - 1); const w = d.getDay(); if (w !== 0 && w !== 6) dates.unshift(d.getTime()); }
    const bv = x.idx ? 0 : (x.mcap * 1e7 * 0.0011) / x.p;
    const out = [];
    for (let i = 0; i < n; i++) {
      const c = closes[i], o = i ? closes[i - 1] * (1 + V.gauss(r) * vol * 0.25) : c, a = Math.abs(V.gauss(r)) * vol * 0.5, b = Math.abs(V.gauss(r)) * vol * 0.5;
      out.push({ t: dates[i], o: V.r2(o), h: V.r2(Math.max(o, c) * (1 + a)), l: V.r2(Math.min(o, c) * (1 - b)), c: V.r2(c), v: Math.round(bv * (0.5 + r() * 1.4)) });
    }
    return out;
  }
  M.daily = (sym) => daily[sym] || (daily[sym] = genDaily(sym));
  const todayCandle = (sym) => { const q = Q[sym]; return { t: Date.now(), o: q.open, h: q.high, l: q.low, c: q.ltp, v: q.vol }; };

  function agg(arr, k) { const out = []; for (let i = 0; i < arr.length; i += k) { const g = arr.slice(i, i + k); out.push({ t: g[g.length - 1].t, o: g[0].o, h: Math.max(...g.map((c) => c.h)), l: Math.min(...g.map((c) => c.l)), c: g[g.length - 1].c, v: V.sum(g, (c) => c.v) }); } return out; }

  M.candles = (sym, tf) => {
    if (tf === '1D') return intra[sym];
    const d = M.daily(sym).concat([todayCandle(sym)]);
    const n = { '1W': 6, '1M': 22, '3M': 66, '6M': 132, '1Y': 250, '5Y': 1250 }[tf] || 250;
    const arr = d.slice(-n);
    return tf === '5Y' ? agg(arr, 5) : arr;
  };

  // quote for any instrument id (equity / index here; options are resolved in options.js)
  M.q = (id) => {
    if (id && id.startsWith('OPT:')) return V.opt.quote(id);
    if (id && id.startsWith('FUT:')) return V.opt.fut.quote(id);
    const q = Q[id]; if (!q) return null;
    q.chg = q.ltp - q.prev; q.chgp = (q.chg / q.prev) * 100;
    return q;
  };
  M.ret = (sym, days) => { const d = M.daily(sym); const a = d[Math.max(0, d.length - days)].c; return ((Q[sym].ltp - a) / a) * 100; };
  M.range52 = (sym) => { const d = M.daily(sym).slice(-250); return { hi: Math.max(Q[sym].high, ...d.map((c) => c.h)), lo: Math.min(Q[sym].low, ...d.map((c) => c.l)) }; };
  M.closes = (sym, n) => M.daily(sym).slice(-n).map((c) => c.c).concat([Q[sym].ltp]);

  M.depth = (sym, levels = 5) => {
    const q = M.q(sym), r = V.rng(V.hash(sym + 'dp') + Math.floor(ticks / 2));
    const tick = q.ltp > 5000 ? 0.5 : q.ltp > 1000 ? 0.1 : 0.05, bids = [], asks = [];
    const base = Math.max(20, Math.round((Q[sym] ? Q[sym].baseVol || 4000 : 3000) / 40));
    for (let i = 0; i < levels; i++) {
      bids.push({ p: +(q.ltp - tick * (i + 1)).toFixed(2), q: Math.round(base * (0.3 + r() * 2.2) * (1 + i * 0.25)), o: 1 + Math.floor(r() * 14) });
      asks.push({ p: +(q.ltp + tick * (i + 1)).toFixed(2), q: Math.round(base * (0.3 + r() * 2.2) * (1 + i * 0.25)), o: 1 + Math.floor(r() * 14) });
    }
    return { bids, asks, tb: V.sum(bids, (b) => b.q), ta: V.sum(asks, (a) => a.q) };
  };

  // technical indicators on a close series
  M.sma = (a, n) => a.map((_, i) => (i < n - 1 ? null : V.sum(a.slice(i - n + 1, i + 1)) / n));
  M.ema = (a, n) => { const k = 2 / (n + 1), out = []; let e = a[0]; a.forEach((v, i) => { e = i ? v * k + e * (1 - k) : v; out.push(i < n - 1 ? null : e); }); return out; };
  M.rsi = (a, n = 14) => { const out = [null]; let g = 0, l = 0; for (let i = 1; i < a.length; i++) { const d = a[i] - a[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0); if (i <= n) { g += up / n; l += dn / n; out.push(i === n ? 100 - 100 / (1 + g / (l || 1e-9)) : null); } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; out.push(100 - 100 / (1 + g / (l || 1e-9))); } } return out; };

  M.breadth = () => { let a = 0; V.STOCKS.forEach((s) => { if (Q[s.s].ltp >= Q[s.s].prev) a++; }); return { adv: a, dec: V.STOCKS.length - a }; };
  M.mood = () => { const n = M.q('NIFTY'), b = M.breadth(), vix = Q.VIX.ltp; const score = V.clamp(50 + n.chgp * 14 + (b.adv / V.STOCKS.length - 0.5) * 50 + (14 - vix) * 2.2 + M.ret('NIFTY', 22) * 1.5, 3, 97); return { score, label: score < 25 ? 'Extreme fear' : score < 42 ? 'Fear' : score < 58 ? 'Neutral' : score < 75 ? 'Greed' : 'Extreme greed' }; };

  function step() {
    ticks++;
    for (const x of all) {
      const q = Q[x.s];
      const g = Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random());
      q.anchor *= 1 + g * q.sig * 0.25;
      let p = q.ltp * (1 + g * q.sig + ((q.anchor - q.ltp) / q.ltp) * 0.02);
      p = V.clamp(V.r2(p), V.r2(q.prev * 0.9), V.r2(q.prev * 1.1)); if (p <= 0) p = 0.05;
      q.dir = p > q.ltp ? 1 : p < q.ltp ? -1 : q.dir; q.ltp = p;
      if (p > q.high) q.high = p; if (p < q.low) q.low = p;
      const dv = Math.round((q.baseVol || 0) * Math.random() * 0.02); q.vol += dv;
      const cs = intra[x.s]; let lc = cs[cs.length - 1];
      if (ticks % 30 === 0) { lc = { t: lc.t + 300000, o: p, h: p, l: p, c: p, v: 0 }; cs.push(lc); if (cs.length > 110) cs.shift(); }
      lc.c = p; if (p > lc.h) lc.h = p; if (p < lc.l) lc.l = p; lc.v += dv;
    }
    V.emit('tick', ticks);
  }
  M.start = () => setInterval(step, 1000);
  M.ticks = () => ticks;
})();
