/* Vega prototype — Portfolio (holdings, positions, analytics, tax, family), Orders, Funds */
(function () {
  const F = V.fmt, ui = V.ui, S = V.store;
  const TABS = [['holdings', 'Holdings'], ['positions', 'Positions'], ['analytics', 'Analytics'], ['tax', 'Tax'], ['family', 'Family']];
  let sort = { k: 'val', d: -1 };

  function holdings() {
    const b = S.book(), s = S.sum();
    if (!b.holdings.length && !S.mfVal()) return ui.empty('No holdings yet', V.state.paper ? 'Buy something with your virtual ₹10 lakh to practise.' : 'Your investments will appear here.', `<button class="btn primary" data-act="go" data-to="invest">Explore ways to invest</button>`);
    const rows = b.holdings.map((h) => { const q = V.mkt.q(h.s), val = h.qty * q.ltp, inv = h.qty * h.avg; return { h, q, val, inv, pl: val - inv, plp: ((q.ltp - h.avg) / h.avg) * 100, day: (q.ltp - q.prev) * h.qty, s: h.s }; }).sort((a, c) => (typeof a[sort.k] === 'string' ? a[sort.k].localeCompare(c[sort.k]) : a[sort.k] - c[sort.k]) * sort.d);
    const th = (k, l, r = true) => `<th class="sort ${r ? 'r' : ''}" data-act="pfSort" data-k="${k}">${l}${sort.k === k ? (sort.d > 0 ? ' ↑' : ' ↓') : ''}</th>`;
    return `<div class="g4" style="margin-bottom:14px"><div class="card">${ui.kpi('Current value', F.inr(s.hv + s.mf, 0))}</div><div class="card">${ui.kpi('Invested', F.inr(s.inv + S.mfInv(), 0))}</div><div class="card">${ui.kpi('Total return', ui.pl(s.pnl + s.mf - S.mfInv(), 0), ui.pc(s.pnlp))}</div><div class="card">${ui.kpi("Today's change", ui.pl(s.day, 0), ui.pc(s.dayp))}</div></div>
      <div class="card"><div class="card-h"><h3>Stocks (${rows.length})</h3><button class="btn xs" data-act="pfCsv">${V.icon('download', 13)} CSV</button></div><div class="tblwrap"><table class="tbl"><thead><tr>${th('s', 'Stock', false)}${th('val', 'Value')}<th class="r">Qty · Avg</th><th class="r">LTP</th>${th('pl', 'Return')}${th('day', 'Today')}<th></th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td data-act="go" data-to="stock/${r.s}" style="cursor:pointer"><b>${r.s}</b><small>${Date.now() - r.h.ts > 365 * 864e5 ? 'Long-term' : 'Short-term'}</small></td><td class="r">${F.inr(r.val, 0)}<small>${((r.val / s.hv) * 100).toFixed(1)}% of equity</small></td><td class="r">${r.h.qty}<small>${F.num(r.h.avg)}</small></td><td class="r">${F.num(r.q.ltp)}<small class="${F.cls(r.q.chg)}">${F.pct(r.q.chgp)}</small></td><td class="r ${F.cls(r.pl)}">${F.sinr(r.pl, 0)}<small class="${F.cls(r.pl)}">${F.pct(r.plp)}</small></td><td class="r ${F.cls(r.day)}">${F.sinr(r.day, 0)}</td><td class="r"><button class="btn xs" data-act="buy" data-id="${r.s}">Add</button> <button class="btn xs" data-act="sell" data-id="${r.s}">Exit</button></td></tr>`).join('')}</tbody></table></div></div>
      ${!V.state.paper && V.state.mf.length ? `<div class="card" style="margin-top:14px"><div class="card-h"><h3>Mutual funds</h3><button class="btn xs" data-act="go" data-to="invest">Invest more</button></div>${V.state.mf.map((m) => { const f = V.FUNDS.find((x) => x.id === m.id), val = m.units * f.nav; return `<div class="li"><div class="avatar">MF</div><div class="t"><b>${V.esc(f.n)}</b><small>${f.cat} · Direct · ${F.num(m.units, 1)} units</small></div><div class="r"><b>${F.inr(val, 0)}</b><br><small>${ui.pl(val - m.invested, 0)}</small></div></div>`; }).join('')}</div>` : ''}`;
  }

  function positions() {
    const b = S.book(), ps = b.positions.filter((p) => p.qty || p.realized);
    if (!ps.length) return ui.empty('No open positions', 'Intraday, MTF and F&O trades appear here while they are open.');
    const mtm = S.posPnl(), open = ps.filter((p) => p.qty);
    return `<div class="g4" style="margin-bottom:14px"><div class="card">${ui.kpi('Positions P&L today', ui.pl(mtm, 0))}</div><div class="card">${ui.kpi('Margin in use', F.inr(S.margin(), 0))}</div><div class="card">${ui.kpi('Available', F.inr(Math.max(0, S.avail()), 0))}</div><div class="card">${ui.kpi('Daily loss limit', V.state.risk.maxLoss ? F.inr(V.state.risk.maxLoss, 0) : 'Off', `<a href="#/tools/risk">Guardrails</a>`)}</div></div>
      ${V.state.risk.maxLoss && !V.state.paper ? `<div class="card flat" style="margin-bottom:14px"><div class="row sp small"><span>Loss limit used</span><span>${F.inr(Math.max(0, -mtm), 0)} of ${F.inr(V.state.risk.maxLoss, 0)}</span></div><div class="prog" style="margin-top:6px"><i style="width:${V.clamp((-mtm / V.state.risk.maxLoss) * 100, 0, 100)}%;background:var(--down)"></i></div></div>` : ''}
      <div class="card"><div class="card-h"><h3>Positions (${open.length} open)</h3>${open.length ? `<button class="btn sm danger" data-act="pfExitAll">Exit all</button>` : ''}</div><div class="tblwrap"><table class="tbl"><thead><tr><th>Instrument</th><th class="r">Qty</th><th class="r">Avg</th><th class="r">LTP</th><th class="r">P&L</th><th></th></tr></thead><tbody>
      ${ps.map((p) => { const q = V.mkt.q(p.id), inst = V.inst(p.id), pl = p.qty * (q.ltp - p.avg) + p.realized; return `<tr style="${p.qty ? '' : 'opacity:.55'}"><td><b>${V.esc(inst.kind === 'OPT' ? inst.name : p.id)}</b><small>${p.product}${p.qty ? '' : ' · closed'}</small></td><td class="r ${F.cls(p.qty)}">${p.qty > 0 ? '+' : ''}${p.qty}</td><td class="r">${F.num(p.avg)}</td><td class="r">${F.num(q.ltp)}</td><td class="r ${F.cls(pl)}"><b>${F.sinr(pl, 0)}</b></td><td class="r">${p.qty ? `<button class="btn xs" data-act="pfExit" data-k="${V.esc(p.key)}">Exit</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div></div>`;
  }

  function analytics() {
    const hl = S.health(); if (!hl) return ui.empty('Nothing to analyse yet', 'Analytics appear once you hold stocks.');
    const b = S.book(), tot = S.holdVal(), n = 250;
    const pf = new Array(n + 1).fill(0); b.holdings.forEach((h) => V.mkt.closes(h.s, n).forEach((c, i) => (pf[i] += c * h.qty)));
    const nf = V.mkt.closes('NIFTY', n), norm = (a) => a.map((v) => (v / a[0] - 1) * 100);
    const alloc = hl.w.slice().sort((a, c) => c.w - a.w), top = alloc.slice(0, 7), rest = V.sum(alloc.slice(7), (a) => a.w);
    const ap = top.map((a) => ({ label: a.s, v: a.w, txt: (a.w * 100).toFixed(1) + '%' })).concat(rest > 0 ? [{ label: 'Others', v: rest, txt: (rest * 100).toFixed(1) + '%', c: '#8b96ab' }] : []);
    const sp = Object.entries(hl.sec).sort((a, c) => c[1] - a[1]).map(([k, v]) => ({ label: k, v, txt: (v * 100).toFixed(1) + '%' }));
    const cagr = V.sum(b.holdings, (h) => { const yrs = Math.max(0.25, (Date.now() - h.ts) / (365 * 864e5)); return ((h.qty * V.mkt.q(h.s).ltp) / tot) * (Math.pow(V.mkt.q(h.s).ltp / h.avg, 1 / yrs) - 1) * 100; });
    const insights = [];
    if (hl.top.w > 0.25) insights.push(['warn', `${hl.top.s} alone is ${(hl.top.w * 100).toFixed(0)}% of your equity. A single bad quarter there would dominate your returns.`]);
    if (hl.topSec[1] > 0.35) insights.push(['warn', `${hl.topSec[0]} is ${(hl.topSec[1] * 100).toFixed(0)}% of your equity. Stocks in one sector tend to fall together.`]);
    if (Object.keys(hl.sec).length >= 5) insights.push(['ok', `You are spread across ${Object.keys(hl.sec).length} sectors — good breadth.`]);
    const mfShare = S.mfVal() / (S.mfVal() + tot); insights.push([mfShare > 0.3 ? 'ok' : 'info', `${(mfShare * 100).toFixed(0)}% of your investments sit in diversified funds. Most active large-cap funds trail their index over 10 years (SPIVA India), so an index core is a sound base.`]);
    const ch = V.sum(b.trades, (t) => t.charges || 0); insights.push(['info', `Trading charges paid so far: ${F.inr(ch, 0)}. Frequent trading is the largest avoidable drag on returns (Barber & Odean, 2000).`]);
    const stress = [['Market −10%', -10 * hl.beta], ['Market −20% (2020-style)', -20 * hl.beta], [`${hl.topSec[0]} sector −15%`, -15 * hl.topSec[1]], ['Market +10%', 10 * hl.beta]];
    return `<div class="g2">
      <div class="card"><div class="card-h"><h3>${V.icon('shield')} Health score</h3></div><div class="row" style="align-items:flex-start;gap:16px">${V.ring(hl.score, 84)}<div class="stack s grow">${hl.parts.map(([nn, v, t]) => `<div><div class="row sp small"><b>${nn}</b><span class="muted">${t}</span></div><div class="prog"><i style="width:${v * 100}%;background:${v > 0.66 ? 'var(--up)' : v > 0.4 ? 'var(--warn)' : 'var(--down)'}"></i></div></div>`).join('')}</div></div></div>
      <div class="card"><div class="card-h"><h3>What stands out</h3></div><div class="stack s">${insights.map(([k, t]) => ui.banner(k, t, k === 'ok' ? 'check' : 'info')).join('')}</div></div>
      <div class="card"><div class="card-h"><h3>You vs NIFTY 50 — 1 year</h3><span class="badge info">Annualised ≈ ${F.pct(cagr, 1)}</span></div>${V.lines([{ n: 'Your current stocks', v: norm(pf), c: '#5b8cff', txt: F.pct(norm(pf)[n], 1) }, { n: 'NIFTY 50', v: norm(nf), c: '#8b96ab', txt: F.pct(norm(nf)[n], 1) }], 190)}<div class="small muted" style="margin-top:6px">Uses today's holdings backwards in time — an approximation, not your actual XIRR.</div></div>
      <div class="card"><div class="card-h"><h3>Stress test</h3><span class="small muted">Estimated from beta & sector weights</span></div>${stress.map(([l, p]) => `<div class="dl"><span>${l}</span><b class="${F.cls(p)}">${F.sinr((tot * p) / 100, 0)} (${F.pct(p, 1)})</b></div>`).join('')}<div class="hr"></div><div class="small muted">Ask yourself whether you could sit through the second line without selling. If not, the mix is too aggressive for you.</div></div>
      <div class="card"><div class="card-h"><h3>By stock</h3></div><div class="row">${V.donut(ap, 140, b.holdings.length + ' stocks')}${V.legend(ap)}</div></div>
      <div class="card"><div class="card-h"><h3>By sector</h3></div><div class="row">${V.donut(sp, 140, sp.length + ' sectors')}${V.legend(sp)}</div></div>
    </div>`;
  }

  function tax() {
    const t = S.tax(), gainTot = V.sum(t.gainers, (g) => g.pl), harvestTot = V.sum(t.harvest, (h) => h.pl);
    return `<div class="g4" style="margin-bottom:14px"><div class="card">${ui.kpi('Realised (delivery), this FY', ui.pl(t.real, 0))}</div><div class="card">${ui.kpi('Intraday / F&O, this FY', ui.pl(t.spec, 0), 'Taxed as business income')}</div><div class="card">${ui.kpi('Unrealised short-term', ui.pl(t.stU, 0), 'Taxed at 20% if sold')}</div><div class="card">${ui.kpi('Unrealised long-term', ui.pl(t.ltU, 0), '12.5% above ₹1.25L a year')}</div></div>
      <div class="g2">
        <div class="card"><div class="card-h"><h3>Use your ₹1.25 lakh tax-free limit</h3><span class="badge ok">Gain harvesting</span></div><p class="small muted" style="margin-bottom:10px">Long-term gains up to ₹1.25 lakh a year are tax-free. Selling and re-buying long-term winners before 31 March resets your cost higher at no tax.</p>
          <div class="row sp small"><span>Long-term gains available to book</span><b>${F.inr(Math.min(gainTot, 125000), 0)} of ${F.inr(125000, 0)}</b></div><div class="prog" style="margin:6px 0 12px"><i style="width:${Math.min(100, (gainTot / 125000) * 100)}%;background:var(--up)"></i></div>
          ${t.gainers.sort((a, c) => c.pl - a.pl).slice(0, 4).map((g) => `<div class="li"><div class="t"><b>${g.s}</b><small>Long-term gain</small></div>${ui.pl(g.pl, 0)}<button class="btn xs" data-act="sell" data-id="${g.s}">Book</button></div>`).join('') || '<div class="small muted">No long-term gains yet.</div>'}
          <div class="small muted" style="margin-top:8px">Potential tax saved in future: about ${F.inr(Math.min(gainTot, 125000) * 0.125, 0)}.</div></div>
        <div class="card"><div class="card-h"><h3>Losses you could set off</h3><span class="badge warn">Loss harvesting</span></div><p class="small muted" style="margin-bottom:10px">Booked losses reduce tax on gains this year and can be carried forward for eight years.</p>
          ${t.harvest.sort((a, c) => a.pl - c.pl).map((h) => `<div class="li"><div class="t"><b>${h.s}</b><small>${h.lt ? 'Long-term' : 'Short-term'} loss · offsets about ${F.inr(Math.abs(h.pl) * (h.lt ? 0.125 : 0.2), 0)} of tax</small></div>${ui.pl(h.pl, 0)}<button class="btn xs" data-act="sell" data-id="${h.s}">Book</button></div>`).join('') || '<div class="small muted">No meaningful unrealised losses right now.</div>'}
          ${t.harvest.length ? `<div class="small muted" style="margin-top:8px">Total harvestable: ${F.inr(Math.abs(harvestTot), 0)}.</div>` : ''}</div>
      </div>
      <div class="card" style="margin-top:14px"><div class="row sp wrap"><div><b>Tax-ready reports</b><div class="small muted">Capital-gains statement in the ITR format, with every charge itemised.</div></div><button class="btn sm" data-act="pfCsv">${V.icon('download', 14)} Download holdings CSV</button></div></div>
      <div class="small muted" style="margin-top:10px">Estimates under FY 2025-26 equity rules (STCG 20%, LTCG 12.5% above ₹1.25 lakh). Not tax advice — confirm with a tax professional.</div>`;
  }

  function family() {
    const me = S.sum().hv + S.mfVal() + S.book().cash;
    const mem = [['You', me, 'Self', true], ['Ananya', 1284000, 'Spouse · view + invest', false], ['Father', 2650000, 'Parent · view only', false], ['Kabir (minor)', 186000, 'Child · goal: education 2038', false]];
    const tot = V.sum(mem, (m) => m[1]);
    return `<div class="g21"><div class="card"><div class="card-h"><h3>${V.icon('users')} Family net worth</h3><span class="badge">Demo members</span></div>${ui.kpi('Combined', F.inr(tot, 0), '', 'big')}<div style="margin-top:12px">${mem.map((m, i) => `<div class="li"><div class="avatar">${m[0].slice(0, 2).toUpperCase()}</div><div class="t"><b>${m[0]}</b><small>${m[2]}</small></div><div class="r"><b>${F.inr(m[1], 0)}</b><br><small class="muted">${((m[1] / tot) * 100).toFixed(0)}%</small></div></div>`).join('')}</div></div>
      <div class="card"><div class="card-h"><h3>How it works</h3></div><div class="stack s small"><p>Link family accounts with each person's consent. Everyone keeps a separate demat and login.</p><p>Set what each link allows: view only, or view and invest. Trading and withdrawals always stay with the account owner.</p><p>See one combined allocation, plan goals together, and make sure every account has a nominee.</p>${ui.banner('ok', 'All 4 accounts have a nominee registered.', 'check')}</div></div></div>`;
  }

  V.views.portfolio = {
    render(p) { const tab = TABS.some((t) => t[0] === p[0]) ? p[0] : 'holdings'; this.tab = tab; return `<div class="page"><div class="page-h"><div class="grow"><h1>Portfolio</h1><p>${V.state.paper ? 'Paper account' : 'Demo account'} · updates live</p></div></div><div class="tabs">${TABS.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-act="go" data-to="portfolio/${k}">${l}</button>`).join('')}</div><div id="pf-live">${tab === 'holdings' ? holdings() : tab === 'positions' ? positions() : tab === 'analytics' ? analytics() : tab === 'tax' ? tax() : family()}</div></div>`; },
    tick() { if (this.tab !== 'holdings' && this.tab !== 'positions') return; if (V.app.cur.p[0] && V.app.cur.p[0] !== this.tab) return; const el = document.getElementById('pf-live'); if (el && V.mkt.ticks() % 2 === 0) el.innerHTML = this.tab === 'holdings' ? holdings() : positions(); },
  };
  V.actions.pfSort = (d) => { sort = { k: d.k, d: sort.k === d.k ? -sort.d : -1 }; V.app.refresh(); };
  V.actions.pfExit = (d) => { const r = S.exit(d.k); if (r && !r.ok) V.toast(V.esc(r.msg), 'bad'); };
  V.actions.pfExitAll = () => { S.exitAll(); };
  V.actions.pfCsv = () => { const rows = [['Symbol', 'Qty', 'Avg', 'LTP', 'Value', 'P&L']].concat(S.book().holdings.map((h) => { const l = V.mkt.q(h.s).ltp; return [h.s, h.qty, h.avg.toFixed(2), l.toFixed(2), (h.qty * l).toFixed(2), ((l - h.avg) * h.qty).toFixed(2)]; })); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' })); a.download = 'vega-holdings.csv'; a.click(); V.toast('<b>Holdings exported</b>', 'ok'); };

  // ---------- Orders ----------
  let otab = 'open';
  function ordersBody() {
    const b = S.book();
    if (otab === 'gtt') { const g = b.gtts.slice().reverse(); return g.length ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>Instrument</th><th>Type</th><th class="r">Trigger</th><th class="r">Qty</th><th class="r">LTP</th><th>Status</th><th></th></tr></thead><tbody>${g.map((x) => `<tr><td><b>${V.esc(V.inst(x.id).kind === 'OPT' ? V.inst(x.id).name : x.id)}</b><small>${x.side}</small></td><td>${x.kind === 'oco' ? 'OCO (SL + target)' : 'Single'}</td><td class="r">${F.num(x.trig)}${x.kind === 'oco' ? ' / ' + F.num(x.trig2) : ''}</td><td class="r">${x.qty}</td><td class="r">${ui.q(x.id)}</td><td><span class="badge ${x.status === 'ACTIVE' ? 'info' : x.status === 'TRIGGERED' ? 'ok' : ''}">${x.status}</span></td><td class="r">${x.status === 'ACTIVE' ? `<button class="btn xs" data-act="gtDel" data-g="${x.gid}">Cancel</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : ui.empty('No GTT orders', 'Create one from any stock page — it waits up to a year for your price.'); }
    if (otab === 'trades') { const t = b.trades.filter((x) => !x.demo).slice().reverse(); return t.length ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>Time</th><th>Instrument</th><th>Side</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Charges</th><th class="r">P&L</th></tr></thead><tbody>${t.map((x) => `<tr><td>${F.date(x.ts)} ${F.time(x.ts)}</td><td><b>${V.esc(V.inst(x.id).kind === 'OPT' ? V.inst(x.id).name : x.id)}</b><small>${x.product}</small></td><td><span class="badge ${x.side === 'BUY' ? 'info' : 'bad'}">${x.side}</span></td><td class="r">${x.qty}</td><td class="r">${F.num(x.price)}</td><td class="r">${F.inr(x.charges)}</td><td class="r">${x.pnl != null ? ui.pl(x.pnl, 0) : '—'}</td></tr>`).join('')}</tbody></table></div>` : ui.empty('No trades yet'); }
    const os = b.orders.filter((o) => (otab === 'open' ? o.status === 'OPEN' : o.status !== 'OPEN')).slice().reverse();
    return os.length ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>Time</th><th>Instrument</th><th>Side</th><th class="r">Qty</th><th class="r">Price</th><th class="r">LTP</th><th>Status</th><th></th></tr></thead><tbody>${os.map((o) => `<tr><td>${F.time(o.ts)}</td><td><b>${V.esc(V.inst(o.id).kind === 'OPT' ? V.inst(o.id).name : o.id)}</b><small>${o.product} · ${o.type}${o.tag ? ' · ' + V.esc(o.tag) : ''}</small></td><td><span class="badge ${o.side === 'BUY' ? 'info' : 'bad'}">${o.side}</span></td><td class="r">${o.qty}</td><td class="r">${o.status === 'EXECUTED' ? F.num(o.avg) : o.price ? F.num(o.price) : o.trigger ? 'Trig ' + F.num(o.trigger) : 'Market'}</td><td class="r">${ui.q(o.id)}</td><td><span class="badge ${o.status === 'EXECUTED' ? 'ok' : o.status === 'OPEN' ? 'info' : ''}">${o.status}</span>${o.note ? `<small>${V.esc(o.note)}</small>` : ''}</td><td class="r">${o.status === 'OPEN' ? `<button class="btn xs" data-act="ordCancel" data-o="${o.oid}">Cancel</button>` : `<button class="btn xs" data-act="${o.side === 'BUY' ? 'buy' : 'sell'}" data-id="${V.esc(o.id)}">Repeat</button>`}${V.link && !V.state.paper ? ` <button class="btn xs" data-act="ordTrack" data-o="${o.oid}">Track</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : ui.empty(otab === 'open' ? 'No open orders' : 'No orders yet', otab === 'open' ? 'Limit and stop-loss orders wait here until they fill.' : 'Press ⌘K and type “buy 10 infy” to try one.');
  }
  V.views.orders = { render() { const b = S.book(); return `<div class="page"><div class="page-h"><h1>Orders</h1></div>${ui.tabs([['open', `Open (${b.orders.filter((o) => o.status === 'OPEN').length})`], ['done', 'Executed'], ['gtt', `GTT (${b.gtts.filter((g) => g.status === 'ACTIVE').length})`], ['trades', 'Trade book']], otab, 'ordTab')}<div class="card">${ordersBody()}</div></div>`; } };
  V.actions.ordTab = (d) => { otab = d.k; V.app.refresh(); };
  V.actions.ordCancel = (d) => { S.cancel(d.o); V.toast('Order cancelled'); };
  V.actions.gtDel = (d) => { const g = S.book().gtts.find((x) => x.gid === d.g); if (g) g.status = 'CANCELLED'; S.save(); V.app.refresh(); };

  // ---------- Funds ----------
  V.views.funds = {
    render() {
      const b = S.book(), s = S.sum();
      return `<div class="page"><div class="page-h"><h1>Funds</h1></div>
        <div class="g21"><div class="card hero">${ui.kpi('Available to trade', F.inr(Math.max(0, s.avail)), '', 'big')}<div class="row wrap" style="gap:22px;margin-top:10px"><div class="kpi"><small>Cash balance</small><b>${F.inr(b.cash, 0)}</b></div><div class="kpi"><small>Margin in use</small><b>${F.inr(s.margin, 0)}</b></div><div class="kpi"><small>Blocked for open orders</small><b>${F.inr(S.blocked(), 0)}</b></div></div>
          <div class="row" style="margin-top:14px"><button class="btn primary" data-act="fundsDlg" data-k="add">${V.icon('plus', 15)} Add funds</button><button class="btn" data-act="fundsDlg" data-k="out">Withdraw</button></div></div>
          <div class="card"><div class="card-h"><h3>Keep money in your bank</h3><span class="badge ok">UPI block</span></div><p class="small muted">With UPI block (like ASBA for IPOs) the amount is only blocked in your bank account and keeps earning interest. It is debited when a trade actually settles.</p><div class="row sp" style="margin-top:12px"><b>Trade using UPI block</b>${ui.sw(V.state.upiBlock, 'fundsUpi')}</div></div></div>
        ${V.link ? V.link.payoutsHtml() : ''}
        <div class="card" style="margin-top:14px"><div class="card-h"><h3>Ledger</h3></div>${b.ledger.slice().reverse().map((l) => `<div class="li"><div class="t"><b>${V.esc(l.t)}</b><small>${F.dateY(l.ts)}</small></div>${ui.pl(l.a, 0)}</div>`).join('') || ui.empty('No entries yet')}</div></div>`;
    },
  };
  V.actions.fundsUpi = () => { V.state.upiBlock = !V.state.upiBlock; S.save(); V.app.refresh(); };
  V.actions.fundsDlg = (d) => V.modal.open(`<div class="modal-h"><h2>${d.k === 'add' ? 'Add funds' : 'Withdraw'}</h2><button class="iconbtn" data-act="closeModal">${V.icon('x')}</button></div><div class="stack"><label class="fld">Amount (₹)<input class="inp" id="fd-amt" type="number" value="${d.k === 'add' ? 25000 : 5000}" autofocus></label>${d.k === 'add' ? `<div class="chips">${[10000, 25000, 50000, 100000].map((a) => `<button class="chip" data-act="fundsSet" data-a="${a}">${F.compact(a)}</button>`).join('')}</div>${ui.banner('info', 'UPI, free and instant. Simulated in this prototype — no money moves.')}` : ui.banner('info', 'Instant withdrawal to your verified bank account, free. Simulated here.')}<button class="btn primary" data-act="fundsGo" data-k="${d.k}">${d.k === 'add' ? 'Add via UPI' : 'Withdraw'}</button></div>`);
  V.actions.fundsSet = (d) => (document.getElementById('fd-amt').value = d.a);
  V.actions.fundsGo = (d) => { const a = +document.getElementById('fd-amt').value, b = S.book(); if (!(a > 0)) return; if (d.k === 'out' && a > S.avail()) { V.toast('Amount exceeds withdrawable balance', 'bad'); return; } b.cash += d.k === 'add' ? a : -a; b.ledger.push({ ts: Date.now(), t: d.k === 'add' ? 'Funds added via UPI' : 'Withdrawal to bank', a: d.k === 'add' ? a : -a }); S.save(); V.modal.close(); V.shell.top(); V.app.refresh(); V.toast(`<b>${F.inr(a, 0)} ${d.k === 'add' ? 'added' : 'withdrawn'}</b>`, 'ok'); };
})();
