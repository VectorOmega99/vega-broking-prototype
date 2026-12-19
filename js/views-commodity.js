/* Vega prototype — Commodities (MCX): activation gate, market, contract page, positions and rollover */
(function () {
  const F = V.fmt, ui = V.ui, S = V.store, C = V.com, O = V.opt;
  const TABS = [['market', 'Market'], ['contract', 'Contract'], ['positions', 'Positions']];
  const st = { grp: 'All', sym: 'GOLDM', ack: [false, false, false] };
  const live = (sym) => { const ex = C.expiries(sym).find((e) => !C.tender(C.id(sym, e))) || C.expiries(sym)[0]; return C.id(sym, ex); }; // nearest contract that still accepts new positions
  const px = (c, v) => F.num(v, c.tick < 1 ? 2 : 0), lots = (p) => p.qty / V.inst(p.id).lot;
  const myPos = () => S.book().positions.filter((p) => p.qty && V.inst(p.id).kind === 'COM');
  const sess = () => { const s = C.session(); return `MCX · ${s.open} to ${s.close}`; };

  // ---------- activation ----------
  const ACK = ['I understand one lot can be worth several lakh rupees, and that I can lose more than the margin I put up.', 'I understand prices move on global news until late evening, and that losses are settled to my cash every day.', 'I understand Vega closes delivery contracts before their last five trading days, and I will not hold for physical delivery.'];
  function gate() {
    return `<div class="page narrow"><div class="page-h"><div><h1>Commodities</h1><p>Gold, silver, crude oil, natural gas and base metals on MCX</p></div></div>
      <div class="card"><h3 style="margin-bottom:6px">Commodities are a separate segment</h3><p class="small muted" style="margin-bottom:12px">Commodity futures trade on a different exchange (MCX) with their own hours, lot sizes and delivery rules. Exchanges ask brokers to hold proof of income before enabling any derivatives segment; yours is already on file from F&O or account opening.</p>
        <div class="g3"><div class="card flat">${ui.kpi('Trading hours', C.session().open + ' – ' + C.session().close, 'Monday to Friday', 'big')}</div><div class="card flat">${ui.kpi('Smallest gold contract', '1 g', 'Gold Petal', 'big')}</div><div class="card flat">${ui.kpi('Largest gold contract', '1 kg', 'about ' + F.compact(C.spot('GOLD').ltp * 100), 'big')}</div></div></div>
      <div class="card" style="margin-top:14px"><h3 style="margin-bottom:10px">Confirm three things</h3>
        ${ACK.map((t, i) => `<div class="row sp" style="padding:8px 0;gap:14px"><span class="small" style="white-space:normal">${t}</span>${ui.sw(st.ack[i], 'comAck', `data-i="${i}" aria-label="Confirm statement ${i + 1}"`)}</div>`).join('')}
        <div class="row wrap" style="margin-top:14px"><button class="btn primary" data-act="comActivate" ${st.ack.every(Boolean) ? '' : 'disabled'}>Activate commodities</button><button class="btn" data-act="fnoPaper">${V.icon('flask', 15)} Practise in paper mode first</button></div>
        <p class="small muted" style="margin-top:10px">Activation is checked by account operations and usually completes in seconds. Your daily loss limit and kill switch also apply to commodities.</p></div></div>`;
  }
  V.actions.comAck = (d) => { st.ack[+d.i] = !st.ack[+d.i]; V.app.refresh(); };
  V.actions.comActivate = () => { if (!st.ack.every(Boolean)) return; V.state.comOk = true; S.save(); V.app.refresh(); V.toast('<b>Commodities activated</b><br>Start with a mini or micro contract; the lot sizes differ a lot.', 'ok'); };

  // ---------- market ----------
  function marketRows() {
    return V.COMS.filter((c) => st.grp === 'All' || c.grp === st.grp).map((c) => { const id = live(c.s), q = V.mkt.q(id), val = q.ltp * c.mult;
      return `<tr><td data-act="go" data-to="commodity/contract/${c.s}" style="cursor:pointer"><b>${c.n}</b><small>${c.lotTxt} · ${O.expLabel(V.inst(id).exp)}</small></td><td class="r"><b>${px(c, q.ltp)}</b><small class="${F.cls(q.chg)}">${F.pct(q.chgp)}</small></td><td class="r" style="white-space:nowrap"><button class="btn xs buy" data-act="buy" data-id="${id}">Buy</button> <button class="btn xs sell" data-act="sell" data-id="${id}">Sell</button></td><td class="r hide-m">${V.spark(C.hist(c.s), 70, 22)}</td><td class="r">${F.inr(val, 0)}<small>per ${c.unit}</small></td><td class="r">${F.inr(val * C.rate(c.s, id), 0)}<small>${(C.rate(c.s, id) * 100).toFixed(0)}%</small></td></tr>`; }).join('');
  }
  function market() {
    return `<div class="stack">${ui.chips(['All', 'Bullion', 'Energy', 'Base metals'].map((x) => [x, x]), st.grp, 'comGrp')}
      <div class="card"><div class="card-h"><h3>Commodity futures</h3><span class="small muted">${sess()} · simulated prices</span></div><div class="tblwrap"><table class="tbl"><thead><tr><th>Contract</th><th class="r">Price</th><th></th><th class="r hide-m">Today</th><th class="r">One lot is worth</th><th class="r">Margin / lot</th></tr></thead><tbody id="cm-body">${marketRows()}</tbody></table></div>
        <p class="small muted" style="margin-top:8px">Each row is the nearest contract that still accepts new positions. Tap a name for all expiries and the contract rules.</p></div>
      ${ui.banner('info', '<b>Same metal, very different sizes.</b> Gold comes as 1 kg, 100 g, 8 g and 1 g contracts. A ₹100 move in gold is ₹10,000 on the 1 kg contract and ₹10 on Gold Petal. Check the lot before the price.', 'info')}</div>`;
  }
  V.actions.comGrp = (d) => { st.grp = d.k; V.app.refresh(); };

  // ---------- contract page ----------
  function conRows(c) {
    return C.expiries(c.s).map((e) => { const id = C.id(c.s, e), q = V.mkt.q(id), val = q.ltp * c.mult, td = C.tdays(e), tn = C.tender(id);
      return `<tr><td><b>${O.expLabel(e)}</b><small>${td} trading day${td === 1 ? '' : 's'} left${tn ? ' · <span class="down">delivery period</span>' : ''}</small></td><td class="r"><b>${px(c, q.ltp)}</b><small class="${F.cls(q.chg)}">${F.pct(q.chgp)}</small></td><td class="r" style="white-space:nowrap">${tn ? '<span class="badge warn">Exit only</span>' : `<button class="btn xs buy" data-act="buy" data-id="${id}">Buy</button> <button class="btn xs sell" data-act="sell" data-id="${id}">Sell</button>`}</td><td class="r">${F.num(q.oi, 0)} lots<small class="${F.cls(q.oichg)}">${q.oichg > 0 ? '+' : ''}${q.oichg}%</small></td><td class="r">${F.inr(val, 0)}</td><td class="r">${F.inr(val * C.rate(c.s, id), 0)}<small>${(C.rate(c.s, id) * 100).toFixed(0)}%</small></td></tr>`; }).join('');
  }
  function conKpis(c) { const q = V.mkt.q(live(c.s)); return [['Price per ' + c.unit, px(c, q.ltp), F.cls(q.chg)], ['Today', F.pct(q.chgp), F.cls(q.chg)], ['One lot', c.lotTxt, ''], ['One lot, per ₹1 move', F.inr(c.mult, 0), ''], ['Smallest move (1 tick)', F.inr(c.tick * c.mult, 0), '']].map(([l, v, k]) => `<div class="kpi"><small>${l}</small><b class="${k}">${v}</b></div>`).join(''); }
  function conMoves(c) { const q = V.mkt.q(live(c.s)), val = q.ltp * c.mult, mg = val * c.mr; return `<div class="tblwrap"><table class="tbl"><thead><tr><th>If ${c.n} moves</th><th class="r">Long 1 lot</th><th class="r">Short 1 lot</th><th class="r">Share of margin</th></tr></thead><tbody>${[3, 1, 0.5, -0.5, -1, -3].map((m) => { const pl = (val * m) / 100; return `<tr><td>${m > 0 ? '+' : ''}${m}%</td><td class="r ${F.cls(pl)}">${F.sinr(pl, 0)}</td><td class="r ${F.cls(-pl)}">${F.sinr(-pl, 0)}</td><td class="r">${Math.abs((pl / mg) * 100).toFixed(0)}%</td></tr>`; }).join('')}</tbody></table></div>`; }
  function contract() {
    const c = V.CMAP[st.sym], sib = V.COMS.filter((x) => x.grp === c.grp && x.unit === c.unit && x.s !== c.s && x.n.split(' ')[0] === c.n.split(' ')[0]);
    return `<div class="stack"><div class="row wrap" style="gap:10px"><select class="inp" style="width:auto" data-chg="comSym" aria-label="Commodity">${V.COMS.map((x) => `<option value="${x.s}" ${x.s === c.s ? 'selected' : ''}>${x.n} (${x.lotTxt})</option>`).join('')}</select><span class="small muted">${sess()}</span></div>
      <div class="card"><div class="fu-kpis" id="cc-kpis">${conKpis(c)}</div></div>
      <div class="card"><div class="card-h"><h3>${c.n} contracts</h3><span class="small muted">${c.deliv === 'both' ? 'Settled by delivery' : 'Settled in cash'}</span></div><div class="tblwrap"><table class="tbl"><thead><tr><th>Expiry</th><th class="r">Price</th><th></th><th class="r">Open interest</th><th class="r">Contract value</th><th class="r">Margin / lot</th></tr></thead><tbody id="cc-body">${conRows(c)}</tbody></table></div>
        ${sib.length ? `<p class="small muted" style="margin-top:8px">Smaller or larger sizes of the same commodity: ${sib.map((x) => `<a href="#/commodity/contract/${x.s}">${x.n} (${x.lotTxt})</a>`).join(' · ')}</p>` : ''}</div>
      <div class="g2"><div class="card"><div class="card-h"><h3>What a move does to one lot</h3></div><div id="cc-moves">${conMoves(c)}</div></div>
        <div class="card"><div class="card-h"><h3>Contract rules</h3></div>
          ${[['Price is quoted for', c.unit], ['One lot', c.lotTxt + ` (${F.num(c.mult, 0)} × the quoted price)`], ['Tick size', '₹' + c.tick + ` = ${F.inr(c.tick * c.mult, 0)} per lot`], ['Margin', `about ${(c.mr * 100).toFixed(0)}% of contract value; ${c.deliv === 'both' ? `about ${(C.tenderRate(c.s) * 100).toFixed(0)}% in the delivery period` : 'an extra 5% to 25% is added over the last five trading days'}`], ['Daily price limit', `${c.band}% from the previous close, widened in steps if the market keeps moving`], ['Largest single order', `${F.num(c.maxLots, 0)} lot${c.maxLots === 1 ? '' : 's'}`], ['At expiry', c.deliv === 'both' ? 'Compulsory delivery through exchange warehouses' : 'Cash settled at the due-date rate'], ['Vega rule', c.deliv === 'both' ? `No new positions in the last ${C.TENDER_DAYS} trading days; open positions are closed before then` : 'Positions are closed on expiry day if still open'], ['Tax on sale', 'CTT 0.01% of sell value']].map(([a, b]) => `<div class="dl"><span>${a}</span><b style="text-align:right;white-space:normal">${b}</b></div>`).join('')}</div></div></div>`;
  }
  V.actions.comSym = (d, el) => { location.hash = '#/commodity/contract/' + el.value; };

  // ---------- positions and rollover ----------
  function posBody() {
    const ps = myPos(); if (!ps.length) return ui.empty('No open commodity positions', '<br><span class="small">Positions you open on MCX contracts appear here with the days left before the delivery period.</span>');
    return `<div class="tblwrap"><table class="tbl"><thead><tr><th>Contract</th><th class="r">Lots</th><th class="r">P&L</th><th></th><th class="r">Avg</th><th class="r">Price</th><th class="r">Margin held</th></tr></thead><tbody>${ps.map((p) => { const i = V.inst(p.id), c = V.CMAP[i.u], q = V.mkt.q(p.id), pl = p.qty * (q.ltp - p.avg), ex = C.expiries(i.u), nx = ex[ex.indexOf(i.exp) + 1], td = C.tdays(i.exp), left = c.deliv === 'both' ? td - C.TENDER_DAYS : td;
      return `<tr><td><b>${V.esc(i.name)}</b><small>${p.product === 'MIS' ? 'Intraday' : 'Carry forward'} · ${left <= 0 ? '<span class="down">must be closed now</span>' : `${left} trading day${left === 1 ? '' : 's'} before Vega closes it`}</small></td><td class="r ${F.cls(p.qty)}">${p.qty > 0 ? '+' : ''}${lots(p)}</td><td class="r ${F.cls(pl)}"><b>${F.sinr(pl, 0)}</b></td><td class="r" style="white-space:nowrap"><button class="btn xs" data-act="pfExit" data-k="${V.esc(p.key)}">Exit</button>${nx ? ` <button class="btn xs" data-act="comRoll" data-k="${V.esc(p.key)}">Roll</button>` : ''}</td><td class="r">${px(c, p.avg)}</td><td class="r">${px(c, q.ltp)}</td><td class="r">${F.inr(S.marginFor([p]), 0)}</td></tr>`; }).join('')}</tbody></table></div>`;
  }
  function positions() {
    const ps = myPos(), pl = V.sum(ps, (p) => p.qty * (V.mkt.q(p.id).ltp - p.avg)), mg = S.marginFor(ps);
    return `<div class="stack"><div class="g3"><div class="card">${ui.kpi('Open commodity P&L', `<span id="cp-pl" class="${F.cls(pl)}">${F.sinr(pl, 0)}</span>`)}</div><div class="card">${ui.kpi('Margin held', F.inr(mg, 0))}</div><div class="card">${ui.kpi('Session', C.session().close, 'MCX closes tonight')}</div></div>
      <div class="card"><div class="card-h"><h3>Your commodity positions</h3></div><div id="cp-body">${posBody()}</div></div>
      ${ui.banner('info', '<b>Evening risk.</b> MCX trades long after the stock market shuts. A stop-loss or a GTT keeps working while you are away; your daily loss limit covers commodities too.', 'clock')}</div>`;
  }
  V.actions.comRoll = (d) => {
    const p = S.book().positions.find((x) => x.key === d.k); if (!p || !p.qty) return;
    const i = V.inst(p.id), ex = C.expiries(i.u), nx = ex[ex.indexOf(i.exp) + 1]; if (!nx) { V.toast('There is no later contract to roll into.', 'warn'); return; }
    const qty = Math.abs(p.qty), long = p.qty > 0, to = C.id(i.u, nx), gap = V.mkt.q(to).ltp - V.mkt.q(p.id).ltp, n = qty / i.lot;
    V.modal.open(`<div class="row sp"><h2>Roll ${V.esc(i.name)}</h2><button class="iconbtn" data-act="closeModal" aria-label="Close">${V.icon('x')}</button></div>
      <p class="small muted" style="margin:8px 0 12px">This closes ${n} lot${n === 1 ? '' : 's'} in ${O.expLabel(i.exp)} and opens the same in ${O.expLabel(nx)}, as two market orders.</p>
      <div class="dl"><span>${O.expLabel(nx)} price minus ${O.expLabel(i.exp)}</span><b>${F.sinr(gap)}</b></div><div class="dl"><span>Roll cost on this position</span><b class="${F.cls(long ? -gap : gap)}">${F.sinr((long ? -gap : gap) * qty, 0)}</b></div>
      <div class="dl"><span>Charges (both orders, about)</span><b>${F.inr(V.charges({ id: p.id, side: long ? 'SELL' : 'BUY', qty, product: p.product }, V.mkt.q(p.id).ltp).total + V.charges({ id: to, side: long ? 'BUY' : 'SELL', qty, product: p.product }, V.mkt.q(to).ltp).total, 0)}</b></div>
      <div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="comRollGo" data-k="${V.esc(d.k)}">Roll over</button></div>`);
  };
  V.actions.comRollGo = (d) => {
    const p = S.book().positions.find((x) => x.key === d.k); if (!p || !p.qty) return;
    const i = V.inst(p.id), ex = C.expiries(i.u), nx = ex[ex.indexOf(i.exp) + 1], qty = Math.abs(p.qty), long = p.qty > 0, product = p.product;
    const out = S.place({ id: p.id, side: long ? 'SELL' : 'BUY', qty, product, tag: 'Rollover' });
    if (!out.ok) { V.modal.close(); V.toast(V.esc(out.msg), 'warn'); return; }
    const inn = S.place({ id: C.id(i.u, nx), side: long ? 'BUY' : 'SELL', qty, product, tag: 'Rollover' });
    V.modal.close(); if (!inn.ok) V.toast(`Closed ${V.esc(i.name)}, but the new position was not opened: ${V.esc(inn.msg)}`, 'warn'); V.app.refresh();
  };

  // Vega closes delivery contracts before the tender period, and any contract on its expiry day. Runs in the live account only.
  C.sweep = () => {
    if (V.state.paper) return 0; let n = 0;
    S.book().positions.filter((p) => p.qty && p.id.startsWith('COM:')).forEach((p) => { const i = V.inst(p.id), due = i.deliv === 'both' ? C.tender(p.id) : C.tdays(i.exp) <= 0; if (!due) return; const r = S.place({ id: p.id, side: p.qty > 0 ? 'SELL' : 'BUY', qty: Math.abs(p.qty), product: p.product, type: 'MKT', tag: 'RMS square-off' }); if (r.ok) { n++; S.notify('Commodity position closed before delivery', `${i.name} entered its ${i.deliv === 'both' ? 'delivery period' : 'expiry day'}, so Vega closed it. Roll earlier next time to stay in the trade.`, 'warn'); } });
    return n;
  };

  V.views.commodity = {
    render(p) {
      if (!V.state.comOk && !V.state.paper) { this.tab = 'gate'; return gate(); }
      const tab = TABS.some((t) => t[0] === p[0]) ? p[0] : 'market'; this.tab = tab; if (p[1] && V.CMAP[p[1]]) st.sym = p[1];
      const n = myPos().length;
      return `<div class="page"><div class="page-h"><div><h1>Commodities</h1><p>${sess()} · your daily loss limit ${V.state.risk.maxLoss ? F.inr(V.state.risk.maxLoss, 0) : 'is off'}</p></div></div>
        <div class="tabs">${TABS.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-act="go" data-to="commodity/${k}${k === 'contract' ? '/' + st.sym : ''}">${l}${k === 'positions' && n ? ` <span class="badge">${n}</span>` : ''}</button>`).join('')}</div>
        ${tab === 'market' ? market() : tab === 'contract' ? contract() : positions()}</div>`;
    },
    tick() {
      const set = (id, h) => { const el = document.getElementById(id); if (el && !el.matches(':hover') && !el.querySelector(':active')) el.innerHTML = h; };
      if (this.tab === 'market') set('cm-body', marketRows());
      else if (this.tab === 'contract') { const c = V.CMAP[st.sym]; set('cc-body', conRows(c)); set('cc-kpis', conKpis(c)); }
      else if (this.tab === 'positions') { set('cp-body', posBody()); const el = document.getElementById('cp-pl'), pl = V.sum(myPos(), (p) => p.qty * (V.mkt.q(p.id).ltp - p.avg)); if (el) { el.textContent = F.sinr(pl, 0); el.className = F.cls(pl); } }
    },
  };
})();
