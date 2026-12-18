/* Vega prototype — MTF (margin trading facility / pay later): positions, interest, margin-call levels, planner, eligible stocks */
(function () {
  const F = V.fmt, ui = V.ui, S = V.store, M = V.mtf;
  const pl = { s: 'RELIANCE', own: 25000, days: 30 };
  let query = '';
  const x1 = (n) => F.num(n, 1).replace(/\.0$/, '') + '×';
  const pctOf = (id) => Math.round(M.mp(id) * 100);

  function live() {
    const sm = M.sum(), cap = M.cap(), lim = M.limit(), used = lim ? V.clamp((sm.funded / lim) * 100, 0, 100) : 0, ps = M.list(), next = V.state.risk.mtfCapNext;
    const rows = ps.map((p) => {
      const q = V.mkt.q(p.id), pnl = p.qty * (q.ltp - p.avg), int = M.accrued(p), call = M.callPx(p), buf = ((q.ltp - call) / q.ltp) * 100, net = pnl - int;
      return `<tr><td><b>${p.id}</b><small>${p.qty} @ ${F.num(p.avg)} · ${x1(M.lev(p.id))} · ${Math.max(0, Math.floor(M.days(p)))} days</small></td>
        <td class="r">${F.num(q.ltp)}</td>
        <td class="r">${F.inr(M.funded(p), 0)}<small>you put in ${F.inr(M.own(p), 0)}</small></td>
        <td class="r"><span class="down">${F.inr(int)}</span><small>${F.inr(M.perDay(p))} a day</small></td>
        <td class="r ${F.cls(net)}"><b>${F.sinr(net, 0)}</b><small>${F.pct((net / M.own(p)) * 100)} on your money</small></td>
        <td class="r">${F.num(call)}<small class="${buf < 8 ? 'down' : ''}">${buf.toFixed(1)}% away</small></td>
        <td class="r" style="white-space:normal;min-width:120px;line-height:2"><button class="btn xs" data-act="mtfSl" data-k="${p.key}">Stop-loss</button> <button class="btn xs" data-act="mtfConv" data-k="${p.key}">Take delivery</button> <button class="btn xs" data-act="mtfExit" data-k="${p.key}">Sell</button></td></tr>`;
    }).join('');
    return `<div class="g4" style="margin-bottom:14px">
        <div class="card">${ui.kpi('Borrowed from Vega', F.inr(sm.funded, 0), sm.n ? `${sm.n} position${sm.n > 1 ? 's' : ''}` : 'Nothing borrowed')}</div>
        <div class="card">${ui.kpi('Your own money in', F.inr(sm.own, 0), sm.n ? `P&L ${ui.pl(sm.pnl, 0)}` : '')}</div>
        <div class="card">${ui.kpi('Interest per day', `<span class="${sm.perDay ? 'down' : ''}">${F.inr(sm.perDay)}</span>`, `${(M.rate * 100).toFixed(2)}% a year, flat`)}</div>
        <div class="card">${ui.kpi('Interest accrued', `<span class="${sm.accrued ? 'down' : ''}">${F.inr(sm.accrued)}</span>`, 'Charged when you sell or take delivery')}</div></div>
      <div class="card flat" style="margin-bottom:14px"><div class="row sp small"><span>Borrowing cap you set: <b>${cap}%</b> of your account</span><span>${F.inr(sm.funded, 0)} of ${F.inr(lim, 0)}</span></div><div class="prog" style="margin:6px 0 8px"><i style="width:${used}%;background:${used > 80 ? 'var(--down)' : 'var(--accent)'}"></i></div>
        <div class="row" style="flex-wrap:wrap;gap:6px"><span class="small muted">Change cap:</span>${[10, 20, 30, 50].map((v) => `<button class="chip ${v === cap ? 'on' : ''}" data-act="mtfCap" data-k="${v}">${v}%</button>`).join('')}<span class="small muted">${next ? `Rises to ${next.v}% on ${F.date(next.at)} · ` : ''}Lowering is instant; raising takes 24 hours.</span></div></div>
      <div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Your MTF positions</h3><a class="small" href="#/portfolio/positions">All positions</a></div>
        ${ps.length ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>Stock</th><th class="r">LTP</th><th class="r">Borrowed</th><th class="r">Interest so far</th><th class="r">Net of interest</th><th class="r">Margin call at</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : ui.empty('No MTF positions', 'Shares bought with MTF appear here with the interest running on them.')}</div>`;
  }

  function planner() {
    const q = V.mkt.q(pl.s), mp = M.mp(pl.s), buy = pl.own / mp, qty = Math.max(1, Math.floor(buy / q.ltp)), val = qty * q.ltp, own = val * mp, funded = val - own, int = (funded * M.rate * pl.days) / 365;
    const ch = V.charges({ id: pl.s, side: 'BUY', qty, product: 'MTF' }, q.ltp).total + V.charges({ id: pl.s, side: 'SELL', qty, product: 'MTF' }, q.ltp).total;
    const dq = Math.max(1, Math.floor(own / q.ltp)), dch = V.charges({ id: pl.s, side: 'BUY', qty: dq, product: 'CNC' }, q.ltp).total + V.charges({ id: pl.s, side: 'SELL', qty: dq, product: 'CNC' }, q.ltp).total;
    const call = M.callPx({ id: pl.s, avg: q.ltp }), rows = [20, 10, 5, 0, -5, -10, -20].map((m) => { const a = (val * m) / 100 - int - ch, d = (dq * q.ltp * m) / 100 - dch; return `<tr><td>${m > 0 ? '+' : ''}${m}%</td><td class="r ${F.cls(a)}"><b>${F.sinr(a, 0)}</b><small>${F.pct((a / own) * 100, 1)}</small></td><td class="r ${F.cls(d)}">${F.sinr(d, 0)}<small>${F.pct((d / own) * 100, 1)}</small></td></tr>`; }).join('');
    return `<div class="card"><div class="card-h"><h3>Plan before you borrow</h3><span class="badge info">Planner</span></div>
      <div class="g2"><label class="fld">Stock<select class="inp" data-chg="mtfPl" data-k="s">${V.STOCKS.map((x) => `<option ${x.s === pl.s ? 'selected' : ''}>${x.s}</option>`).join('')}</select></label><label class="fld">Your own money (₹)<input class="inp" type="number" step="1000" value="${pl.own}" data-chg="mtfPl" data-k="own"></label></div>
      <label class="fld" style="margin-top:10px">Days you plan to hold: <b style="color:var(--text)">${pl.days}</b><input type="range" min="1" max="180" value="${pl.days}" data-chg="mtfPl" data-k="days"></label>
      <div class="card flat" style="padding:12px;margin-top:10px">
        <div class="dl"><span>You can buy</span><b>${qty} shares · ${F.inr(val, 0)} (${x1(M.lev(pl.s))})</b></div>
        <div class="dl"><span>You pay now (${pctOf(pl.s)}%)</span><b>${F.inr(own, 0)}</b></div>
        <div class="dl"><span>Vega lends you</span><b>${F.inr(funded, 0)}</b></div>
        <div class="dl"><span>Interest over ${pl.days} days</span><b class="down">${F.inr(int, 0)} (${F.inr((funded * M.rate) / 365)} a day)</b></div>
        <div class="dl"><span>Stock must rise just to break even</span><b>${(((int + ch) / val) * 100).toFixed(2)}%</b></div>
        <div class="dl"><span>Margin call if the price falls</span><b>${((1 - call / q.ltp) * 100).toFixed(1)}% to ${F.inr(call)}</b></div></div>
      <div class="tblwrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>If the stock moves</th><th class="r">With MTF</th><th class="r">Same money, no borrowing</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="small muted" style="margin-top:8px">After interest and all charges. Percentages are returns on your own ${F.inr(own, 0)}.</div>
      <button class="btn primary block" style="margin-top:12px" data-act="mtfBuy" data-id="${pl.s}" data-q="${qty}">Open ticket: buy ${qty} ${pl.s} with MTF</button></div>`;
  }

  const list = () => {
    const xs = V.STOCKS.filter((x) => !query || (x.s + ' ' + x.n).toLowerCase().includes(query)).sort((a, b) => M.mp(a.s) - M.mp(b.s) || b.mcap - a.mcap);
    return xs.length ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>Stock</th><th class="r">Price</th><th class="r">You pay</th><th class="r">Leverage</th><th class="r">Interest a day per ₹1 lakh bought</th><th></th></tr></thead><tbody>${xs.map((x) => `<tr><td><a href="#/stock/${x.s}"><b>${x.s}</b></a><small>${V.esc(x.n)}</small></td><td class="r">${ui.q(x.s)}</td><td class="r">${pctOf(x.s)}%</td><td class="r"><b>${x1(M.lev(x.s))}</b></td><td class="r">${F.inr((100000 * (1 - M.mp(x.s)) * M.rate) / 365)}</td><td class="r"><button class="btn xs" data-act="mtfBuy" data-id="${x.s}">Buy with MTF</button></td></tr>`).join('')}</tbody></table></div>` : ui.empty('No stock matches', 'Try a different name.');
  };

  V.views.mtf = {
    render() {
      const li = (b, t) => `<div class="li"><span class="badge ok">${V.icon('check', 12)}</span><div class="t"><b style="white-space:normal">${b}</b><small style="white-space:normal">${t}</small></div></div>`;
      const rev = (b, t) => `<div class="dl"><span>${b}</span><span class="small" style="text-align:right;max-width:60%">${t}</span></div>`;
      return `<div class="page"><div class="page-h"><div class="grow"><h1>MTF · Pay later</h1><p>Buy delivery shares with part of the money now. Vega lends the rest at ${(M.rate * 100).toFixed(2)}% a year${V.state.paper ? ' · paper account' : ''}</p></div></div>
        ${ui.banner('warn', '<b>MTF is a loan against the shares you buy.</b> It multiplies losses as much as gains, and interest runs every day you hold, including weekends and holidays. If the price falls to the margin-call level you must add money or the shares are sold.', 'shield')}
        <div id="mtf-live" style="margin-top:14px">${live()}</div>
        <div class="g2" style="margin-bottom:14px"><div id="mtf-plan">${planner()}</div>
          <div class="stack">
            <div class="card"><div class="card-h"><h3>How MTF works here</h3></div>
              ${[['1', 'Pick an eligible stock', 'Choose Pay later / MTF on the order ticket. You pay 20% to 40% of the value depending on the stock.'], ['2', 'Vega funds the rest', 'The shares are yours but pledged to Vega until the loan is cleared. Dividends and bonus shares still come to you.'], ['3', 'Interest runs daily', `${(M.rate * 100).toFixed(2)}% a year on the borrowed amount only, one flat rate with no slabs. It is shown in rupees a day before you confirm.`], ['4', 'Close it your way', 'Sell any time, or take delivery by paying the borrowed amount: the shares move to your holdings and interest stops.']].map(([n, b, t]) => `<div class="li"><span class="badge info">${n}</span><div class="t"><b style="white-space:normal">${b}</b><small style="white-space:normal">${t}</small></div></div>`).join('')}</div>
            <div class="card"><div class="card-h"><h3>Safeguards on by default</h3></div>
              ${li('A borrowing cap you set', 'New MTF buys are blocked once borrowing passes your cap. Raising the cap takes 24 hours.')}${li('Margin-call price on every position', 'You see the exact price, and how far away it is, from the first day.')}${li('Interest in rupees, before and after', 'Per day on the ticket, running total on this screen, and deducted from the result so P&L is never flattering.')}${li('Counts towards your daily loss limit', 'MTF losses use the same loss limit as intraday and F&O.')}${li('No interest-free teaser', 'Free-for-30-days offers encourage borrowing first and thinking later.')}</div>
          </div></div>
        <div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Eligible stocks</h3><input class="inp" style="max-width:240px" placeholder="Search a stock" value="${V.esc(query)}" data-inp="mtfQ" id="mtf-q"></div><div id="mtf-list">${list()}</div>
          <div class="small muted" style="margin-top:8px">Leverage here is a simplified model based on company size. Real margins follow the exchange's VaR and ELM figures for each stock and change daily.</div></div>
        <div class="card"><div class="card-h"><h3>How Vega earns from MTF</h3><span class="badge">Stated openly</span></div>
          <p class="small" style="margin-bottom:8px">Lending is one of the largest income lines for a broker, and it grows when customers borrow more and hold longer. That is a conflict of interest with you, so here is what Vega would earn:</p>
          ${rev('Interest spread', `You pay ${(M.rate * 100).toFixed(2)}% a year. Vega keeps the difference between that and its own cost of funds.`)}${rev('Brokerage on MTF orders', '₹15 or 0.03% per order, whichever is lower — the same as intraday.')}${rev('Pledge and unpledge fees', '₹0. Many brokers charge per pledge request.')}${rev('Penalty on margin shortfall', 'None in this prototype; a real product would pass on exchange penalties at cost.')}
          <p class="small muted" style="margin-top:8px">Because Vega earns more when you borrow more, MTF is never promoted in notifications, never pre-selected on the ticket, and the borrowing cap is on from day one.</p></div></div>`;
    },
    tick() { if (V.mkt.ticks() % 2) return; const el = document.getElementById('mtf-live'); if (el && !el.matches(':hover') && !V.modal.isOpen()) el.innerHTML = live(); },
  };

  V.actions.mtfPl = (d, el) => { pl[d.k] = d.k === 's' ? el.value : Math.max(d.k === 'days' ? 1 : 1000, +el.value || 0); document.getElementById('mtf-plan').innerHTML = planner(); };
  V.actions.mtfQ = (d, el) => { query = el.value.trim().toLowerCase(); document.getElementById('mtf-list').innerHTML = list(); };
  V.actions.mtfBuy = (d) => V.orderpad.open({ id: d.id, side: 'BUY', product: 'MTF', qty: +d.q || 1 });
  V.actions.mtfExit = (d) => { const p = S.book().positions.find((x) => x.key === d.k); if (p) V.orderpad.open({ id: p.id, side: 'SELL', product: 'MTF', qty: p.qty }); };
  V.actions.mtfCap = (d) => { const v = +d.k, now = M.setCap(v); V.toast(now ? `<b>Borrowing cap set to ${v}%</b>` : `<b>Cap rises to ${v}% in 24 hours</b><br>Raising a limit is delayed so it is not done mid-trade.`, now ? 'ok' : 'info'); V.app.refresh(); };
  V.actions.mtfConv = (d) => {
    const p = S.book().positions.find((x) => x.key === d.k); if (!p) return; const cost = p.qty * p.avg, int = M.accrued(p);
    V.modal.open(`<div class="modal-h"><h2>Take delivery of ${p.id}</h2><button class="iconbtn" data-act="closeModal">${V.icon('x')}</button></div>
      <p class="small muted" style="margin-bottom:10px">Pay off the loan. The ${p.qty} shares move to your holdings and interest stops.</p>
      <div class="card flat" style="padding:12px"><div class="dl"><span>Purchase value</span><b>${F.inr(cost, 0)}</b></div><div class="dl"><span>Of which you already set aside</span><b>${F.inr(M.own(p), 0)}</b></div><div class="dl"><span>Loan to repay</span><b>${F.inr(M.funded(p), 0)}</b></div><div class="dl"><span>Interest to date</span><b class="down">${F.inr(int)}</b></div><div class="dl"><span>Free funds</span><b>${F.inr(Math.max(0, S.avail()), 0)}</b></div></div>
      <div id="mtf-err" style="margin-top:8px"></div><button class="btn primary block" style="margin-top:12px" data-act="mtfConvGo" data-k="${p.key}">Pay ${F.inr(M.funded(p) + int, 0)} and take delivery</button>`);
  };
  V.actions.mtfConvGo = (d) => { const r = M.convert(d.k); if (r.ok) { V.modal.close(); V.app.refresh(); } else document.getElementById('mtf-err').innerHTML = ui.banner('bad', V.esc(r.msg) + ` <button class="btn xs" data-act="go" data-to="funds">Add funds</button>`, 'shield'); };
  V.actions.mtfSl = (d) => {
    const p = S.book().positions.find((x) => x.key === d.k); if (!p) return; const q = V.mkt.q(p.id), call = M.callPx(p), sug = V.r2(Math.max(call * 1.06, q.ltp * 0.93));
    V.modal.open(`<div class="modal-h"><h2>Stop-loss for ${p.id} (MTF)</h2><button class="iconbtn" data-act="closeModal">${V.icon('x')}</button></div>
      <p class="small muted" style="margin-bottom:10px">Sells all ${p.qty} shares if the price falls to your trigger. Set it above the margin-call price of ${F.inr(call)} so you exit on your terms, not on a forced sale.</p>
      <label class="fld">Trigger price (now ${F.inr(q.ltp)})<input class="inp" type="number" step="0.05" id="mtf-sl" value="${sug}"></label>
      <div id="mtf-err" style="margin-top:8px"></div><button class="btn primary block" style="margin-top:12px" data-act="mtfSlGo" data-k="${p.key}">Set stop-loss</button>`);
  };
  V.actions.mtfSlGo = (d) => {
    const p = S.book().positions.find((x) => x.key === d.k), t = +document.getElementById('mtf-sl').value, q = V.mkt.q(p.id);
    if (!(t > 0) || t >= q.ltp) { document.getElementById('mtf-err').innerHTML = ui.banner('bad', 'The trigger must be below the current price.'); return; }
    S.addGtt({ id: p.id, side: 'SELL', qty: p.qty, product: 'MTF', kind: 'single', trig: t }); V.modal.close(); V.toast(`<b>Stop-loss set at ${F.inr(t)}</b><br>See it under Orders → GTT.`, 'ok');
  };
})();
