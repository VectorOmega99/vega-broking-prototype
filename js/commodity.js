/* Vega prototype — commodities engine: MCX-style futures contracts, simulated prices, tender-period rules.
   Contract sizes follow the public MCX contract specifications; prices are simulated. */
(function () {
  const C = (V.com = {}), O = V.opt;
  // s: symbol · n: name · grp: group · unit: what the price is quoted for · mult: quote units in one lot · lotTxt: lot in plain words
  // p: starting price · tick: smallest price step · mr: margin as a share of contract value · band: first daily price limit, % · maxLots: largest single order · sig: per-tick volatility
  // deliv: 'both' compulsory delivery, 'cash' cash settled · months: expiry months (0 = January) · day: usual expiry day
  V.COMS = [
    { s: 'GOLD', n: 'Gold', grp: 'Bullion', unit: '10 g', mult: 100, lotTxt: '1 kg', p: 132400, tick: 1, mr: 0.07, band: 3, maxLots: 10, sig: 0.00035, deliv: 'both', months: [1, 3, 5, 7, 9, 11], day: 5 },
    { s: 'GOLDM', n: 'Gold Mini', grp: 'Bullion', unit: '10 g', mult: 10, lotTxt: '100 g', p: 132250, tick: 1, mr: 0.07, band: 3, maxLots: 100, sig: 0.00035, deliv: 'both', months: 'all', day: 5 },
    { s: 'GOLDGUINEA', n: 'Gold Guinea', grp: 'Bullion', unit: '8 g', mult: 1, lotTxt: '8 g', p: 106300, tick: 1, mr: 0.07, band: 3, maxLots: 1000, sig: 0.00035, deliv: 'both', months: 'all', day: 'last' },
    { s: 'GOLDPETAL', n: 'Gold Petal', grp: 'Bullion', unit: '1 g', mult: 1, lotTxt: '1 g', p: 13290, tick: 1, mr: 0.07, band: 3, maxLots: 5000, sig: 0.00035, deliv: 'both', months: 'all', day: 'last' },
    { s: 'SILVER', n: 'Silver', grp: 'Bullion', unit: '1 kg', mult: 30, lotTxt: '30 kg', p: 186500, tick: 1, mr: 0.11, band: 4, maxLots: 20, sig: 0.0006, deliv: 'both', months: [2, 4, 6, 8, 11], day: 5 },
    { s: 'SILVERM', n: 'Silver Mini', grp: 'Bullion', unit: '1 kg', mult: 5, lotTxt: '5 kg', p: 186650, tick: 1, mr: 0.11, band: 4, maxLots: 120, sig: 0.0006, deliv: 'both', months: [1, 3, 5, 7, 10], day: 'last' },
    { s: 'SILVERMIC', n: 'Silver Micro', grp: 'Bullion', unit: '1 kg', mult: 1, lotTxt: '1 kg', p: 186700, tick: 1, mr: 0.11, band: 4, maxLots: 600, sig: 0.0006, deliv: 'both', months: [1, 3, 5, 7, 10], day: 'last' },
    { s: 'CRUDEOIL', n: 'Crude Oil', grp: 'Energy', unit: '1 barrel', mult: 100, lotTxt: '100 barrels', p: 5640, tick: 1, mr: 0.11, band: 4, maxLots: 100, sig: 0.0009, deliv: 'cash', months: 'all', day: 19 },
    { s: 'CRUDEOILM', n: 'Crude Oil Mini', grp: 'Energy', unit: '1 barrel', mult: 10, lotTxt: '10 barrels', p: 5642, tick: 1, mr: 0.11, band: 4, maxLots: 1000, sig: 0.0009, deliv: 'cash', months: 'all', day: 19 },
    { s: 'NATURALGAS', n: 'Natural Gas', grp: 'Energy', unit: '1 mmBtu', mult: 1250, lotTxt: '1,250 mmBtu', p: 342.6, tick: 0.1, mr: 0.11, band: 4, maxLots: 48, sig: 0.0013, deliv: 'cash', months: 'all', day: 25 },
    { s: 'NATGASMINI', n: 'Natural Gas Mini', grp: 'Energy', unit: '1 mmBtu', mult: 250, lotTxt: '250 mmBtu', p: 342.8, tick: 0.1, mr: 0.11, band: 4, maxLots: 240, sig: 0.0013, deliv: 'cash', months: 'all', day: 25 },
    { s: 'COPPER', n: 'Copper', grp: 'Base metals', unit: '1 kg', mult: 2500, lotTxt: '2,500 kg', p: 1048.5, tick: 0.05, mr: 0.1, band: 4, maxLots: 40, sig: 0.0005, deliv: 'both', months: 'all', day: 'last' },
    { s: 'ZINC', n: 'Zinc', grp: 'Base metals', unit: '1 kg', mult: 5000, lotTxt: '5,000 kg', p: 302.4, tick: 0.05, mr: 0.1, band: 4, maxLots: 40, sig: 0.0005, deliv: 'both', months: 'all', day: 'last' },
    { s: 'ZINCMINI', n: 'Zinc Mini', grp: 'Base metals', unit: '1 kg', mult: 1000, lotTxt: '1,000 kg', p: 302.5, tick: 0.05, mr: 0.1, band: 4, maxLots: 200, sig: 0.0005, deliv: 'both', months: 'all', day: 'last' },
    { s: 'ALUMINIUM', n: 'Aluminium', grp: 'Base metals', unit: '1 kg', mult: 5000, lotTxt: '5,000 kg', p: 271.3, tick: 0.05, mr: 0.1, band: 4, maxLots: 40, sig: 0.0005, deliv: 'both', months: 'all', day: 'last' },
    { s: 'ALUMINI', n: 'Aluminium Mini', grp: 'Base metals', unit: '1 kg', mult: 1000, lotTxt: '1,000 kg', p: 271.4, tick: 0.05, mr: 0.1, band: 4, maxLots: 200, sig: 0.0005, deliv: 'both', months: 'all', day: 'last' },
    { s: 'LEAD', n: 'Lead', grp: 'Base metals', unit: '1 kg', mult: 5000, lotTxt: '5,000 kg', p: 184.2, tick: 0.05, mr: 0.1, band: 4, maxLots: 40, sig: 0.0004, deliv: 'both', months: 'all', day: 'last' },
  ];
  V.CMAP = Object.fromEntries(V.COMS.map((c) => [c.s, c]));
  C.TENDER_DAYS = 5; // delivery contracts: the last five trading days are the tender period

  // ---------- contracts ----------
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const wk = (d) => { while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() - 1); return d; }; // an expiry on a weekend moves to the Friday before
  const cache = {};
  C.expiries = (sym) => {
    if (cache[sym]) return cache[sym];
    const c = V.CMAP[sym], now = new Date(), out = []; let y = now.getFullYear(), m = now.getMonth();
    for (let i = 0; i < 30 && out.length < 3; i++) {
      if (c.months === 'all' || c.months.includes(m)) { const d = wk(c.day === 'last' ? new Date(y, m + 1, 0) : new Date(y, m, c.day)); d.setHours(23, 30, 0, 0); if (d.getTime() > now.getTime()) out.push(iso(d)); }
      m++; if (m > 11) { m = 0; y++; }
    }
    return (cache[sym] = out);
  };
  C.id = (sym, e) => `COM:${sym}:${e}`;
  C.near = (sym) => C.id(sym, C.expiries(sym)[0]);
  C.parse = (id) => { const [, u, exp] = id.split(':'); return { u, exp }; };
  // margin as a share of contract value. Cash-settled energy contracts carry an extra 5% to 25% over their last five trading days;
  // delivery contracts carry an extra tender margin in the delivery period.
  C.rate = (sym, id) => { const c = V.CMAP[sym]; if (!id) return c.mr; const td = C.tdays(C.parse(id).exp); if (c.deliv === 'cash') return c.mr + (td <= 5 ? [0.25, 0.25, 0.2, 0.15, 0.1, 0.05][Math.max(0, td)] : 0); return td <= C.TENDER_DAYS ? C.tenderRate(sym) : c.mr; };
  // trading days left before expiry, and whether the contract is in its tender period
  C.tdays = (e) => { let n = 0; const d = new Date(), end = new Date(e + 'T23:30:00'); d.setHours(0, 0, 0, 0); while (d < end) { d.setDate(d.getDate() + 1); if (d <= end && d.getDay() !== 0 && d.getDay() !== 6) n++; } return n; };
  C.tender = (id) => { const i = C.parse(id), c = V.CMAP[i.u]; return c.deliv === 'both' && C.tdays(i.exp) <= C.TENDER_DAYS; };
  // extra margin charged during the tender period, as a share of contract value
  C.tenderRate = (sym) => V.CMAP[sym].mr + 0.05;

  // ---------- simulated spot prices ----------
  const Q = {}; let last = -1;
  const rt = (c, x) => Math.max(c.tick, Math.round(x / c.tick) * c.tick);
  V.COMS.forEach((c) => { const r = V.rng(V.hash('com' + c.s + new Date().toDateString())), prev = rt(c, c.p * (1 + (r() - 0.5) * 0.012)), ltp = rt(c, prev * (1 + (r() - 0.5) * 0.014)); Q[c.s] = { ltp, prev, open: rt(c, prev * (1 + (r() - 0.5) * 0.004)), high: Math.max(ltp, prev), low: Math.min(ltp, prev), anchor: ltp, dir: 0, hist: [] }; const q = Q[c.s]; let p = prev; for (let i = 0; i < 40; i++) { p = rt(c, p + (ltp - p) / (40 - i) + V.gauss(r) * p * c.sig * 3); q.hist.push(p); } q.hist.push(ltp); });
  function roll() {
    const t = V.mkt.ticks(); if (t === last) return; const n = Math.min(5, last < 0 ? 1 : t - last); last = t;
    for (let k = 0; k < n; k++) V.COMS.forEach((c) => {
      const q = Q[c.s], g = Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random());
      let p = rt(c, q.ltp * (1 + g * c.sig + ((q.anchor - q.ltp) / q.ltp) * 0.02));
      p = V.clamp(p, q.prev * (1 - c.band / 100), q.prev * (1 + c.band / 100)); q.dir = p > q.ltp ? 1 : p < q.ltp ? -1 : q.dir; q.ltp = p; if (p > q.high) q.high = p; if (p < q.low) q.low = p;
      if (t % 20 === 0 && k === 0) { q.hist.push(p); if (q.hist.length > 60) q.hist.shift(); }
    });
  }
  C.spot = (sym) => { roll(); const q = Q[sym]; q.chg = q.ltp - q.prev; q.chgp = (q.chg / q.prev) * 100; return q; };
  C.hist = (sym) => { roll(); return Q[sym].hist.concat([Q[sym].ltp]); };
  C.quote = (id) => {
    const i = C.parse(id), c = V.CMAP[i.u], sq = C.spot(i.u), T = O.T(i.exp), n = Math.max(0, C.expiries(i.u).indexOf(i.exp)), r = V.rng(V.hash('comq' + id));
    const carry = c.grp === 'Bullion' ? 0.062 : c.grp === 'Energy' ? 0.02 : 0.045, tilt = 1 + (r() - 0.5) * 0.0006;
    const ltp = rt(c, sq.ltp * Math.exp(carry * T) * tilt), prev = rt(c, sq.prev * Math.exp(carry * (T + 1 / 365)) * tilt);
    const oi = Math.round((c.grp === 'Energy' ? 22000 : c.grp === 'Bullion' ? 14000 : 6000) * [1, 0.25, 0.06][n] * (0.7 + r() * 0.6));
    return { s: id, ltp, prev, open: prev, high: Math.max(ltp, rt(c, sq.high * Math.exp(carry * T) * tilt)), low: Math.min(ltp, rt(c, sq.low * Math.exp(carry * T) * tilt)), chg: ltp - prev, chgp: ((ltp - prev) / prev) * 100, spot: sq.ltp, oi, oichg: +((r() - 0.45) * 12).toFixed(1), spread: c.tick * 2, vol: Math.round(oi * 0.6), dir: sq.dir, delta: 1 };
  };
  // exchange session for today, in local time; the close moves to 23:55 while the US is on winter time (November to March)
  C.session = () => { const d = new Date(), k = (d.getMonth() + 1) * 100 + d.getDate(), late = k >= 1102 || k <= 312; return { open: '09:00', close: late ? '23:55' : '23:30', late }; };

  // plug into the generic instrument and quote resolvers
  const inst0 = V.inst, q0 = V.mkt.q, der0 = V.isDer;
  V.inst = (id) => { if (!id.startsWith('COM:')) return inst0(id); const i = C.parse(id), c = V.CMAP[i.u]; return { id, kind: 'COM', u: i.u, exp: i.exp, lot: c.mult, name: `${i.u} ${O.expLabel(i.exp)} FUT`, short: `${i.u} FUT`, exch: 'MCX', unit: c.unit, lotTxt: c.lotTxt, deliv: c.deliv }; };
  V.mkt.q = (id) => (id && id.startsWith('COM:') ? C.quote(id) : q0(id));
  V.isDer = (id) => (id.startsWith('COM:') ? true : der0(id));
})();
