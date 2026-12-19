/* Vega prototype — order ticket with all-in cost, break-even, margin and evidence-led nudges */
(function () {
  const F = V.fmt, ui = V.ui, S = V.store;
  let op = null;
  const $ = (s) => document.querySelector(s);

  function px() { const q = V.mkt.q(op.id); return op.type === 'MKT' || op.type === 'SLM' ? q.ltp : +op.price || q.ltp; }
  function order() { const o = { id: op.id, side: op.side, qty: +op.qty || 0, product: op.product, type: op.type, validity: op.validity }; if (op.type === 'LMT' || op.type === 'SL') o.price = +op.price; if (op.type === 'SL' || op.type === 'SLM') o.trigger = +op.trigger; if (op.bracket && op.side === 'BUY' && +op.sl > 0 && +op.tgt > 0) o.bracket = { sl: +op.sl, tgt: +op.tgt }; if (op.tag) o.tag = op.tag; return o; }

  function summary() {
    const o = order(), p = px(), inst = V.inst(op.id), val = p * o.qty, ch = V.charges(o, p), need = o.qty ? S.required(o, p) : 0, avail = S.avail();
    const rt = ch.total + V.charges({ ...o, side: o.side === 'BUY' ? 'SELL' : 'BUY' }, p).total, bePts = o.qty ? rt / o.qty : 0;
    const nudges = o.qty ? S.nudges(o, p) : [];
    const h = S.book().holdings.find((x) => x.s === op.id);
    let extra = '';
    if (op.side === 'SELL' && op.product === 'CNC' && h) { const pl = (p - h.avg) * Math.min(o.qty, h.qty); extra = ui.banner(pl >= 0 ? 'info' : 'warn', `You are booking ${ui.pl(pl, 0)} on this sale (avg ${F.inr(h.avg)}). <b>Would you buy ${op.id} today at ${F.inr(p)}?</b> If yes, the purchase price shouldn't decide the exit — investors tend to sell winners early and hold losers.`, 'info'); }
    if (inst.kind === 'OPT') { const q = V.mkt.q(op.id); extra += `<div class="kv" style="grid-template-columns:repeat(4,1fr)"><div><small>Delta</small><b>${q.delta.toFixed(2)}</b></div><div><small>Theta/day</small><b>${F.inr(q.theta * o.qty * (op.side === 'BUY' ? 1 : -1), 0)}</b></div><div><small>IV</small><b>${(q.iv * 100).toFixed(1)}%</b></div><div><small>Spread</small><b>${F.inr(q.spread)}</b></div></div>`; }
    if (inst.kind === 'FUT') { const q = V.mkt.q(op.id), rate = V.opt.fut.rate(inst.u); extra += `<div class="kv" style="grid-template-columns:repeat(4,1fr)"><div><small>Contract value</small><b>${F.inr(val, 0)}</b></div><div><small>Margin</small><b>${(rate * 100).toFixed(0)}%</b></div><div><small>Per ₹1 move</small><b>${F.inr(o.qty, 0)}</b></div><div><small>Vs spot</small><b>${F.sinr(q.basis)}</b></div></div>`; }
    if (inst.kind === 'COM') { const c = V.CMAP[inst.u]; extra += `<div class="kv" style="grid-template-columns:repeat(4,1fr)"><div><small>Lot</small><b>${c.lotTxt}</b></div><div><small>Price is per</small><b>${c.unit}</b></div><div><small>Per ₹1 move</small><b>${F.inr(o.qty, 0)}</b></div><div><small>Margin</small><b>${(V.com.rate(inst.u, op.id) * 100).toFixed(0)}%</b></div></div>`; }
    const maxLoss = inst.kind === 'OPT' && op.side === 'BUY' ? `<div class="dl"><span>Maximum loss</span><b class="down">${F.inr(val + ch.total, 0)}</b></div>` : o.bracket ? `<div class="dl"><span>Risk if stop-loss hits</span><b class="down">${F.inr((p - o.bracket.sl) * o.qty + rt, 0)}</b></div><div class="dl"><span>Reward at target</span><b class="up">${F.inr((o.bracket.tgt - p) * o.qty - rt, 0)}</b></div>` : '';
    return `${extra}
      <div class="card flat" style="padding:12px">
        <div class="dl"><span>Order value</span><b>${F.inr(val)}</b></div>
        <div class="dl"><span>${op.product === 'CNC' ? 'Funds needed' : 'Margin needed'}</span><b>${F.inr(need + ch.total)}</b></div>
        ${op.product === 'MTF' && op.side === 'BUY' && o.qty ? `<div class="dl"><span>You pay now (${Math.round(V.mtf.mp(op.id) * 100)}%)</span><b>${F.inr(val * V.mtf.mp(op.id), 0)}</b></div><div class="dl"><span>Vega lends you</span><b>${F.inr(val * (1 - V.mtf.mp(op.id)), 0)}</b></div><div class="dl"><span>Interest (${(V.mtf.rate * 100).toFixed(2)}% a year)</span><b class="down">${F.inr(val * (1 - V.mtf.mp(op.id)) * V.mtf.rate / 365)} a day</b></div><div class="dl"><span>Margin call if price falls to</span><b>${F.inr(V.mtf.callPx({ id: op.id, avg: p }))}</b></div>` : ''}
        <div class="dl"><span>Available</span><b class="${avail < need + ch.total ? 'down' : ''}">${F.inr(Math.max(0, avail))}</b></div>
        <details><summary class="dl" style="cursor:pointer"><span>All-in charges ▾</span><b>${F.inr(ch.total)}</b></summary>
          <div class="small" style="padding:4px 0 2px">${[['Brokerage', ch.brokerage], [inst.kind === 'COM' ? 'CTT' : 'STT', ch.stt], ['Exchange txn', ch.txn], ['SEBI fee', ch.sebi], ['Stamp duty', ch.stamp], ['GST', ch.gst], ['DP charge', ch.dp]].map(([l, v]) => `<div class="dl" style="padding:2px 0"><span>${l}</span><span>${F.inr(v)}</span></div>`).join('')}</div></details>
        <div class="dl"><span>Break-even after a round trip</span><b>${o.qty ? `${op.side === 'BUY' ? '+' : '−'}${F.num(bePts)} pts (${(bePts / p * 100).toFixed(2)}%)` : '—'}</b></div>
        ${maxLoss}
      </div>
      ${nudges.map((n) => ui.banner(n.k, n.t, n.k === 'warn' ? 'shield' : 'info')).join('')}`;
  }

  function render() {
    const inst = V.inst(op.id), q = V.mkt.q(op.id), pro = V.state.mode === 'pro', opt = inst.kind !== 'EQ' && inst.kind !== 'IDX', buy = op.side === 'BUY';
    const prods = opt ? [['NRML', pro ? 'NRML' : 'Carry forward'], ['MIS', 'Intraday']] : [['CNC', 'Delivery'], ['MIS', 'Intraday']].concat(V.mtf.eligible(op.id) ? [['MTF', `${pro ? 'MTF' : 'Pay later'} ${F.num(V.mtf.lev(op.id), 1).replace('.0', '')}×`]] : []);
    const types = pro ? [['MKT', 'Market'], ['LMT', 'Limit'], ['SL', 'SL'], ['SLM', 'SL-M']] : [['MKT', 'Market'], ['LMT', 'Limit']];
    const lots = opt ? Math.round((+op.qty || 0) / inst.lot) : 0;
    V.modal.open(`
      <div class="op-h ${buy ? 'buy' : 'sell'}">
        <div class="row sp"><div><h2>${opt ? V.esc(inst.name) : op.id}</h2><small class="muted">${inst.kind === 'COM' ? 'MCX · lot ' + inst.lotTxt : opt ? 'NFO · lot ' + inst.lot : 'NSE · ' + V.esc(inst.name)}${V.state.paper ? ' · <span class="badge paper">PAPER</span>' : ''}</small></div><button class="iconbtn" data-act="closeModal" aria-label="Close">${V.icon('x')}</button></div>
        <div class="row sp" style="margin-top:10px"><div><b style="font-size:20px">${ui.q(op.id)}</b> <small>${ui.q(op.id, 'chg')}</small></div>${ui.seg([['BUY', 'Buy'], ['SELL', 'Sell']], op.side, 'opSide', buy ? 'buy' : 'sell')}</div>
      </div>
      <div class="op-b">
        ${ui.seg(prods, op.product, 'opProd', 'full')}
        <div class="g2" style="gap:10px">
          <label class="fld">${opt ? `Quantity (${lots} lot${lots === 1 ? '' : 's'})` : 'Quantity'}<input class="inp" id="op-qty" type="number" inputmode="numeric" min="${opt ? inst.lot : 1}" step="${opt ? inst.lot : 1}" value="${op.qty}" data-inp="opIn" data-f="qty"></label>
          <label class="fld">${op.type === 'MKT' || op.type === 'SLM' ? 'Price (market)' : 'Limit price'}<input class="inp" id="op-price" type="number" step="0.05" value="${op.type === 'MKT' || op.type === 'SLM' ? '' : op.price}" placeholder="${F.num(q.ltp)}" ${op.type === 'MKT' || op.type === 'SLM' ? 'disabled' : ''} data-inp="opIn" data-f="price"></label>
        </div>
        ${!opt ? `<div class="chips">${[5000, 10000, 25000, 50000].map((a) => `<button class="chip" data-act="opAmt" data-a="${a}">≈ ${F.compact(a)}</button>`).join('')}</div>` : ''}
        ${ui.seg(types, op.type, 'opType', 'full')}
        ${op.type === 'SL' || op.type === 'SLM' ? `<label class="fld">Trigger price<input class="inp" id="op-trig" type="number" step="0.05" value="${op.trigger || ''}" data-inp="opIn" data-f="trigger"></label>` : ''}
        ${buy ? `<div class="row sp"><div><b>Protect this trade</b><br><small class="muted">Places a stop-loss and target together (OCO) once filled</small></div>${ui.sw(op.bracket, 'opBracket')}</div>
        ${op.bracket ? `<div class="g2" style="gap:10px"><label class="fld">Stop-loss<input class="inp" id="op-sl" type="number" step="0.05" value="${op.sl}" data-inp="opIn" data-f="sl"></label><label class="fld">Target<input class="inp" id="op-tgt" type="number" step="0.05" value="${op.tgt}" data-inp="opIn" data-f="tgt"></label></div>${!opt ? `<button class="btn sm" data-act="opSize">${V.icon('target', 14)} Size it so I risk only 1% of my capital</button>` : ''}` : ''}` : ''}
        ${pro ? `<div class="row sp"><span class="small muted">Validity</span>${ui.seg([['DAY', 'Day'], ['IOC', 'IOC']], op.validity, 'opVal')}</div>` : ''}
        <div id="op-sum" class="stack s">${summary()}</div>
        <div id="op-err"></div>
        ${V.guide.ticket()}
      </div>
      <div class="op-f"><button class="btn ${buy ? 'buy' : 'sell'} block" data-act="opPlace" id="op-go" style="padding:13px">${buy ? 'Buy' : 'Sell'} ${op.qty || 0} ${opt ? V.esc(inst.short) : op.id}${V.state.paper ? ' (paper)' : ''}</button>
      <div class="small muted c" style="margin-top:6px">${pro ? 'Enter to place · Esc to close' : 'No real order is placed in this prototype'}</div></div>`, 'drawer', () => (op = null));
  }

  V.orderpad = {
    open(o) {
      const inst = V.inst(o.id); if (inst.kind === 'IDX') { V.toast(`<b>${o.id} is an index</b><br>Trade it through options (F&O) or an index fund (Invest).`, 'info'); return; }
      const q = V.mkt.q(o.id);
      const der = inst.kind !== 'EQ' && inst.kind !== 'IDX', fut = inst.kind === 'FUT' || inst.kind === 'COM';
      op = Object.assign({ side: 'BUY', qty: der ? inst.lot : 1, product: der ? 'NRML' : 'CNC', type: 'MKT', price: q.ltp, trigger: '', validity: 'DAY', bracket: false, sl: V.r2(q.ltp * (fut ? 0.99 : der ? 0.7 : 0.97)), tgt: V.r2(q.ltp * (fut ? 1.02 : der ? 1.6 : 1.06)) }, o);
      if (o.price) op.type = 'LMT';
      render();
    },
    tick() { if (!op) return; const el = $('#op-sum'); if (el) el.innerHTML = summary(); },
    isOpen: () => !!op,
    place() { V.actions.opPlace(); },
  };
  const setQtyLabel = () => { const b = $('#op-go'); if (b) { const inst = V.inst(op.id); b.firstChild.textContent = `${op.side === 'BUY' ? 'Buy' : 'Sell'} ${op.qty || 0} ${inst.short && inst.kind !== 'EQ' && inst.kind !== 'IDX' ? inst.short : op.id}${V.state.paper ? ' (paper)' : ''}`; } };
  V.actions.opSide = (d) => { op.side = d.k; render(); };
  V.actions.opProd = (d) => { op.product = d.k; render(); };
  V.actions.opType = (d) => { op.type = d.k; if (!op.price) op.price = V.mkt.q(op.id).ltp; if ((d.k === 'SL' || d.k === 'SLM') && !op.trigger) op.trigger = V.r2(V.mkt.q(op.id).ltp * (op.side === 'BUY' ? 1.01 : 0.99)); render(); };
  V.actions.opVal = (d) => { op.validity = d.k; render(); };
  V.actions.opBracket = () => { op.bracket = !op.bracket; render(); };
  V.actions.opIn = (d, el) => { op[d.f] = el.value; $('#op-sum').innerHTML = summary(); $('#op-err').innerHTML = ''; setQtyLabel(); };
  V.actions.opAmt = (d) => { op.qty = Math.max(1, Math.floor(+d.a / px())); render(); };
  V.actions.opSize = () => { const risk = S.sum().total * 0.01, dist = px() - +op.sl; if (dist <= 0) { $('#op-err').innerHTML = ui.banner('bad', 'Stop-loss must be below the entry price.'); return; } op.qty = Math.max(1, Math.floor(risk / dist)); render(); V.toast(`<b>Sized to ${op.qty} shares</b><br>Risking about ${F.inr(risk, 0)} (1% of capital) if the stop-loss hits.`, 'ok'); };
  V.actions.opPlace = () => {
    if (!op) return; const r = S.place(order());
    if (r.ok) { V.modal.close(); return; }
    $('#op-err').innerHTML = ui.banner(r.risk ? 'warn' : 'bad', V.esc(r.msg) + (r.edis ? ` <button class="btn xs primary" data-act="edisAuth">Authorise with T-PIN</button> <button class="btn xs" data-act="ddpiStart">Activate DDPI instead</button>` : r.rms ? ` <button class="btn xs" data-act="supNew" data-o="${V.esc(r.oid || '')}">Ask support</button>` : r.funds ? ` <button class="btn xs" data-act="go" data-to="funds">Add funds</button>` : r.risk ? ` <button class="btn xs" data-act="go" data-to="${V.state.fnoOk ? 'tools/risk' : 'fno'}">Review</button>` : ''), 'shield');
  };
})();
