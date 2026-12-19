/* Vega prototype — F&O: comprehension gate, option chain, futures, strategy builder with payoff/POP/margin, pulse, scalper */
(function () {
  const F = V.fmt, ui = V.ui, S = V.store, O = V.opt;
  const f = { u: 'NIFTY', exp: null, legs: [], days: 0, view: 'All', quiz: {}, limit: 5000 };
  let pay = null;
  const UNDER = ['NIFTY', 'BANKNIFTY', 'FINNIFTY', 'RELIANCE', 'HDFCBANK', 'ICICIBANK', 'INFY', 'TCS', 'SBIN', 'ITC', 'BHARTIARTL'];
  const QUIZ = [
    { q: 'SEBI studied every individual F&O trader in FY26. Out of 10, about how many lost money?', a: ['2', '5', '9'], c: 2, why: '87.7% lost money in FY26; the average loss was about ₹1.17 lakh.' },
    { q: 'You buy an option and the market does not move for three days. Your option…', a: ['Keeps its value', 'Loses value every day', 'Gains value'], c: 1, why: 'Time decay (theta) erodes an option every day, even if the price stands still.' },
    { q: 'You sell a call option without owning anything against it. Your maximum loss is…', a: ['The premium received', 'Unlimited', 'Zero'], c: 1, why: 'A naked short call has unlimited loss. A spread caps it.' },
  ];

  function ensure() { if (V.fnoU) { f.u = V.fnoU; V.fnoU = null; f.exp = null; f.legs = []; } const ex = O.expiries(f.u); if (!ex.includes(f.exp)) f.exp = ex[0]; }
  const live = () => f.legs.map((l) => (l.fixed ? l : { ...l, price: O.quote(l.id).ltp }));

  function gate() {
    const done = QUIZ.every((q, i) => f.quiz[i] === q.c);
    return `<div class="page" style="max-width:820px"><div class="page-h"><h1>${V.icon('bolt', 22)} Before you trade F&O</h1></div>
      <div class="card"><h3 style="margin-bottom:10px">What the data says</h3>
        <div class="g3"><div class="card flat">${ui.kpi('Lost money in FY26', '87.7%', 'of individual F&O traders', 'big')}</div><div class="card flat">${ui.kpi('Average loss', '₹1.17 lakh', 'per trader, FY26', 'big')}</div><div class="card flat">${ui.kpi('Under-30s who lost', '88.5%', 'options were 92% of losses', 'big')}</div></div>
        <div class="small muted" style="margin-top:8px">Source: SEBI study of equity derivatives, August 2026 (as reported). Earlier studies: 91% lost in FY25, 93% over FY22–24.</div></div>
      <div class="card" style="margin-top:14px"><h3 style="margin-bottom:4px">A 3-question check, not a tick-box</h3><p class="small muted" style="margin-bottom:12px">Answer all three correctly to activate F&O. It takes under a minute.</p>
        ${QUIZ.map((q, i) => `<div style="margin-bottom:14px"><b>${i + 1}. ${q.q}</b><div class="chips" style="margin-top:8px">${q.a.map((a, j) => `<button class="chip ${f.quiz[i] === j ? 'on' : ''}" data-act="fnoQuiz" data-i="${i}" data-j="${j}">${a}</button>`).join('')}</div>${f.quiz[i] != null ? `<div class="small ${f.quiz[i] === q.c ? 'up' : 'down'}" style="margin-top:6px">${f.quiz[i] === q.c ? '✓ ' : '✗ Not quite. '}${q.why}</div>` : ''}</div>`).join('')}
        <div class="hr"></div><label class="fld">Your daily loss limit — Vega blocks new positions once it is hit (exits always work)<input class="inp" type="number" id="fno-limit" value="${f.limit}" data-inp="fnoLimit" style="max-width:220px"></label>
        <div class="row wrap" style="margin-top:14px"><button class="btn primary" data-act="fnoActivate" ${done ? '' : 'disabled'}>Activate F&O with a ${F.inr(f.limit, 0)} daily loss limit</button><button class="btn" data-act="fnoPaper">${V.icon('flask', 15)} Practise in paper mode first</button></div></div></div>`;
  }

  function stats(ch) { const dte = O.dte(f.exp), mv = (ch.straddle / ch.spot) * 100; return `<div class="card">${ui.kpi('Spot', ui.q(f.u), ui.q(f.u, 'chgp'))}</div><div class="card">${ui.kpi('PCR', ch.pcr.toFixed(2), ch.pcr > 1.2 ? 'Put-heavy' : ch.pcr < 0.8 ? 'Call-heavy' : 'Balanced')}</div><div class="card">${ui.kpi('Max pain', F.num(ch.maxPain, 0), `${F.pct(((ch.maxPain - ch.spot) / ch.spot) * 100, 1)} from spot`)}</div><div class="card">${ui.kpi('ATM IV', (ch.atmIv * 100).toFixed(1) + '%', `${dte} day${dte === 1 ? '' : 's'} to expiry`)}</div><div class="card">${ui.kpi('Market expects', '±' + mv.toFixed(1) + '%', `ATM straddle ${F.inr(ch.straddle)}`)}</div>`; }
  function chainRows(ch) {
    const pro = V.state.mode === 'pro'; let out = '', spotDone = false;
    ch.rows.forEach((r) => {
      if (!spotDone && r.k > ch.spot) { out += `<tr class="spotline"><td colspan="${pro ? 9 : 5}"><div>Spot ${F.num(ch.spot)}</div></td></tr>`; spotDone = true; }
      const side = (q, t) => { const itm = t === 'ce' ? r.k < ch.spot : r.k > ch.spot, cls = `${t} ${itm ? 'itm' : ''}`; const oi = `<td class="${cls}">${F.qty(q.oi)}<div class="oib" style="width:${(q.oi / ch.maxOi) * 100}%"></div></td>`, iv = pro ? `<td class="${cls} muted">${(q.iv * 100).toFixed(1)}</td><td class="${cls} muted">${q.delta.toFixed(2)}</td>` : '', bs = `<span class="bs"><button class="bb" data-act="fnoLeg" data-id="${q.s}" data-s="1" title="Add buy leg">B</button><button class="ss" data-act="fnoLeg" data-id="${q.s}" data-s="-1" title="Add sell leg">S</button></span>`, px = `<td class="${cls}">${t === 'ce' ? bs : ''}<span class="px ${F.cls(q.chg)}" data-act="fnoPx" data-id="${q.s}">${F.num(q.ltp)}</span>${t === 'pe' ? bs : ''}</td>`; return t === 'ce' ? oi + iv + px : px + (pro ? `<td class="${cls} muted">${q.delta.toFixed(2)}</td><td class="${cls} muted">${(q.iv * 100).toFixed(1)}</td>` : '') + oi; };
      out += `<tr class="${r.k === ch.atm ? 'atm' : ''}">${side(r.ce, 'ce')}<td class="k">${F.num(r.k, r.k % 1 ? 1 : 0)}</td>${side(r.pe, 'pe')}</tr>`;
    });
    return out;
  }
  function chain() {
    const ch = O.chain(f.u, f.exp), pro = V.state.mode === 'pro';
    return `<div class="g4" id="oc-stats" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:14px">${stats(ch)}</div>
      <div class="card" style="padding:0;overflow:hidden"><div style="max-height:62vh;overflow:auto"><table class="oc"><thead><tr><th>OI</th>${pro ? '<th>IV</th><th>Delta</th>' : ''}<th>Call price</th><th style="text-align:center">Strike</th><th>Put price</th>${pro ? '<th>Delta</th><th>IV</th>' : ''}<th>OI</th></tr></thead><tbody id="oc-body">${chainRows(ch)}</tbody></table></div></div>
      <div class="small muted" style="margin-top:8px">Tap a price to open the order ticket. Use <b>B</b>/<b>S</b> to collect legs into the strategy builder${f.legs.length ? ` — <a href="#/fno/builder">${f.legs.length} leg${f.legs.length > 1 ? 's' : ''} ready, analyse →</a>` : ''}. Shaded cells are in the money.</div>`;
  }

  function builderStats() {
    const legs = live(); if (!legs.length) return ''; const an = O.analyze(legs), lot = O.lot(f.u);
    const rr = !an.unlimitedLoss && !an.unlimitedProfit && an.maxLoss < 0 ? (an.maxProfit / -an.maxLoss).toFixed(2) + ' : 1' : '—';
    return `<div class="g4" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">
        <div class="card flat">${ui.kpi('Max profit', an.unlimitedProfit ? '<span class="up">Unlimited</span>' : ui.pl(an.maxProfit, 0))}</div>
        <div class="card flat">${ui.kpi('Max loss', an.unlimitedLoss ? '<span class="down">Unlimited</span>' : ui.pl(an.maxLoss, 0))}</div>
        <div class="card flat">${ui.kpi('Chance of profit', (an.pop * 100).toFixed(0) + '%', 'at expiry, model estimate')}</div>
        <div class="card flat">${ui.kpi('Break-even', an.be.length ? an.be.map((b) => F.num(b, 0)).join(' / ') : '—', an.be.length ? an.be.map((b) => F.pct(((b - an.S) / an.S) * 100, 1)).join(' / ') : '')}</div>
        <div class="card flat">${ui.kpi(an.netPrem >= 0 ? 'Net credit' : 'Net debit', F.inr(Math.abs(an.netPrem), 0), 'Reward : risk ' + rr)}</div>
        <div class="card flat">${ui.kpi('Funds needed', F.inr(an.required, 0), an.saving > 1 ? `<span class="up">Hedge saves ${F.compact(an.saving)}</span>` : '')}</div>
      </div>
      <div class="row wrap small" style="margin-top:10px;gap:16px"><span class="muted">Net Greeks</span><span>Delta <b>${an.gk.delta.toFixed(1)}</b></span><span>Theta <b class="${F.cls(an.gk.theta)}">${F.sinr(an.gk.theta, 0)}/day</b></span><span>Vega <b>${F.inr(an.gk.vega, 0)}</b></span><span>Gamma <b>${an.gk.gamma.toFixed(3)}</b></span></div>
      ${an.unlimitedLoss ? ui.banner('bad', '<b>This position has unlimited risk.</b> Add a further out-of-the-money buy leg to cap the loss — it also cuts the margin sharply.', 'shield') : ''}`;
  }
  function builder() {
    const strats = O.strategies(f.u, f.exp).filter((s) => f.view === 'All' || s.view === f.view), legs = live();
    return `<div class="g21"><div class="stack">
        <div class="card"><div class="card-h"><h3>Start from your market view</h3>${ui.seg(['All', 'Bullish', 'Bearish', 'Neutral', 'Volatile'].map((v) => [v, v]), f.view, 'fnoView')}</div><div class="chips">${strats.map((s) => `<button class="chip" data-act="fnoStrat" data-n="${s.n}" title="${V.esc(s.d)}">${s.n}</button>`).join('')}</div></div>
        <div class="card"><div class="card-h"><h3>Payoff</h3><span class="small muted">Solid: at expiry · Dashed: ${f.days ? 'in ' + f.days + ' day' + (f.days > 1 ? 's' : '') : 'today'}</span></div>
          ${legs.length ? `<div style="height:280px"><canvas id="fno-pay" style="width:100%;height:100%"></canvas></div><label class="fld" style="margin-top:8px">What if ${f.days} day${f.days === 1 ? '' : 's'} pass?<input type="range" min="0" max="${Math.max(1, O.dte(f.exp))}" value="${f.days}" data-inp="fnoDays" id="fno-days"></label><div id="fno-stats" style="margin-top:12px">${builderStats()}</div>` : ui.empty('No legs yet', 'Pick a ready-made strategy above, or add legs from the option chain with B / S.')}</div>
      </div>
      <div class="card" style="align-self:start"><div class="card-h"><h3>Legs (${legs.length})</h3>${legs.length ? `<button class="btn xs" data-act="fnoClear">Clear</button>` : ''}</div>
        ${legs.map((l, i) => { const inst = V.inst(l.id); return `<div class="leg"><button class="badge ${l.side > 0 ? 'info' : 'bad'}" data-act="fnoFlip" data-i="${i}" title="Flip side">${l.side > 0 ? 'BUY' : 'SELL'}</button><div><b class="nowrap">${inst.k} ${inst.t}</b><div class="small muted nowrap">${l.qty / inst.lot} lot · ${ui.q(l.id)}</div></div><div class="stepper"><button data-act="fnoLots" data-i="${i}" data-d="-1">${V.icon('minus', 13)}</button><span>${l.qty / inst.lot}</span><button data-act="fnoLots" data-i="${i}" data-d="1">${V.icon('plus', 13)}</button></div><button class="iconbtn" style="width:26px;height:26px" data-act="fnoDel" data-i="${i}">${V.icon('trash', 14)}</button></div>`; }).join('') || '<div class="small muted">Empty</div>'}
        ${legs.length ? `<div class="stack s" style="margin-top:14px"><button class="btn primary block" data-act="fnoPlace">Place ${legs.length} leg${legs.length > 1 ? 's' : ''}${V.state.paper ? ' (paper)' : ''}</button><div class="small muted">Buy legs are sent first so the hedge is in place before any short leg — that is what earns the lower margin.</div>${!V.state.paper ? `<button class="btn block" data-act="fnoPaperPlace">${V.icon('flask', 15)} Try it in paper mode</button>` : ''}</div>` : ''}
        <div class="hr"></div><button class="btn sm block" data-act="fnoLoadPos">Analyse my open ${f.u} positions</button></div></div>`;
  }

  // ---------- futures ----------
  const FU = O.fut, futPos = () => S.book().positions.filter((p) => p.qty && V.inst(p.id).kind === 'FUT');
  function futRows() {
    const lot = O.lot(f.u), rate = FU.rate(f.u);
    return FU.expiries().map((e, n) => { const id = FU.id(f.u, e), q = V.mkt.q(id), val = q.ltp * lot; return `<tr><td><b>${O.expLabel(e)}</b><small>${['Near', 'Next', 'Far'][n]} month · ${O.dte(e)} days</small></td><td class="r"><b>${F.num(q.ltp)}</b><small class="${F.cls(q.chg)}">${F.pct(q.chgp)}</small></td><td class="r" style="white-space:nowrap"><button class="btn xs buy" data-act="buy" data-id="${id}">Buy</button> <button class="btn xs sell" data-act="sell" data-id="${id}">Sell</button></td><td class="r ${F.cls(q.basis)}">${F.sinr(q.basis)}<small>${q.carry.toFixed(1)}% a year</small></td><td class="r">${F.num(q.oi / 1e5, 1)} L<small class="${F.cls(q.oichg)}">${q.oichg > 0 ? '+' : ''}${q.oichg}%</small></td><td class="r">${F.inr(val, 0)}</td><td class="r">${F.inr(val * rate, 0)}</td></tr>`; }).join('');
  }
  function futKpis() {
    const q = V.mkt.q(FU.id(f.u, FU.expiries()[0])), lot = O.lot(f.u);
    return [['Spot', F.num(q.spot), ''], ['Near-month future', F.num(q.ltp), F.cls(q.chg)], ['Future minus spot', F.sinr(q.basis), F.cls(q.basis)], ['Lot size', F.num(lot, 0), ''], ['One lot, per ₹1 move', F.inr(lot, 0), '']].map(([l, v, c]) => `<div class="kpi"><small>${l}</small><b class="${c}">${v}</b></div>`).join('');
  }
  function futMine() {
    const ps = futPos(); if (!ps.length) return ui.empty('No open futures positions', '<br><span class="small">Buy if you expect a rise, sell if you expect a fall. Either way the position is settled to your cash every day.</span>');
    const ex = FU.expiries();
    return `<div class="tblwrap"><table class="tbl"><thead><tr><th>Contract</th><th class="r">Lots</th><th class="r">P&L</th><th></th><th class="r">Avg</th><th class="r">LTP</th><th class="r">Margin held</th></tr></thead><tbody>${ps.map((p) => { const i = V.inst(p.id), q = V.mkt.q(p.id), pl = p.qty * (q.ltp - p.avg), nx = ex[ex.indexOf(i.exp) + 1]; return `<tr><td><b>${V.esc(i.name)}</b><small>${p.product === 'MIS' ? 'Intraday' : 'Carry forward'} · ${O.dte(i.exp)} days left</small></td><td class="r ${F.cls(p.qty)}">${p.qty > 0 ? '+' : ''}${p.qty / i.lot}</td><td class="r ${F.cls(pl)}"><b>${F.sinr(pl, 0)}</b></td><td class="r" style="white-space:nowrap"><button class="btn xs" data-act="pfExit" data-k="${V.esc(p.key)}">Exit</button>${nx ? ` <button class="btn xs" data-act="futRoll" data-k="${V.esc(p.key)}">Roll</button>` : ''}</td><td class="r">${F.num(p.avg)}</td><td class="r">${F.num(q.ltp)}</td><td class="r">${F.inr(Math.abs(p.qty) * p.avg * FU.rate(i.u), 0)}</td></tr>`; }).join('')}</tbody></table></div>`;
  }
  function futMoves() {
    const q = V.mkt.q(FU.id(f.u, FU.expiries()[0])), lot = O.lot(f.u), val = q.ltp * lot, mg = val * FU.rate(f.u);
    return `<div class="tblwrap"><table class="tbl"><thead><tr><th>If ${f.u} moves</th><th class="r">Long 1 lot</th><th class="r">Short 1 lot</th><th class="r">Share of margin</th></tr></thead><tbody>${[5, 2, 1, -1, -2, -5].map((m) => { const pl = (val * m) / 100; return `<tr><td>${m > 0 ? '+' : ''}${m}%</td><td class="r ${F.cls(pl)}">${F.sinr(pl, 0)}</td><td class="r ${F.cls(-pl)}">${F.sinr(-pl, 0)}</td><td class="r">${Math.abs((pl / mg) * 100).toFixed(0)}%</td></tr>`; }).join('')}</tbody></table></div><p class="small muted" style="margin-top:8px">One lot is ${F.inr(val, 0)} of ${f.u} held with about ${F.inr(mg, 0)} of margin. Charges not included.</p>`;
  }
  function futures() {
    const idx = !!V.SMAP[f.u].idx;
    return `<div class="stack"><div class="card"><div class="fu-kpis" id="fu-kpis">${futKpis()}</div></div>
      <div class="card"><div class="card-h"><h3>${f.u} futures</h3><span class="small muted">Monthly contracts · expire on the last Tuesday</span></div><div class="tblwrap"><table class="tbl"><thead><tr><th>Expiry</th><th class="r">Price</th><th></th><th class="r">Vs spot</th><th class="r">Open interest</th><th class="r">Contract value</th><th class="r">Margin / lot</th></tr></thead><tbody id="fu-body">${futRows()}</tbody></table></div></div>
      <div class="card"><div class="card-h"><h3>Your futures positions</h3></div><div id="fu-mine">${futMine()}</div></div>
      <div class="g2"><div class="card"><div class="card-h"><h3>What a move does to one lot</h3></div><div id="fu-moves">${futMoves()}</div></div>
        <div class="card"><div class="card-h"><h3>Before you trade a future</h3></div>
          ${[['No ceiling on loss', 'An option buyer can lose only the premium. A future gains or loses rupee for rupee with the price, in both directions.'], ['Settled every day', 'Each day\'s profit or loss moves into or out of your cash. If margin falls short you must add funds or the position is squared off.'], ['Price sits above spot', 'The gap is the cost of carrying the position to expiry. It shrinks to zero on expiry day.'], [idx ? 'Cash settled' : 'Delivery at expiry', idx ? 'Index futures are settled in cash at the closing index value on expiry.' : 'A stock future held to expiry is settled by delivering shares, which needs the full contract value. Exit or roll before expiry week.'], ['Rolling over', 'To stay in after expiry you close this month and open the next. You pay charges twice and the price gap between the two months.']].map(([a, b]) => `<div class="li"><div class="t"><b>${a}</b><small style="white-space:normal">${b}</small></div></div>`).join('')}</div></div></div>`;
  }

  function pulse() {
    const ch = O.chain(f.u, f.exp, 8), r = V.rng(V.hash('fii' + new Date().getDate()));
    const flows = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d) => ({ l: d, v: Math.round((r() - 0.5) * 6000), }));
    const mine = S.book().trades.filter((t) => V.isDer(t.id)), pnl = V.sum(mine, (t) => t.pnl || 0), chg = V.sum(mine, (t) => t.charges || 0);
    const ivp = 20 + (V.hash('ivp' + f.u) % 60);
    return `<div class="g2">
      <div class="card"><div class="card-h"><h3>Open interest by strike</h3><span class="small muted"><span class="down">■</span> Calls <span class="up">■</span> Puts</span></div>${ch.rows.filter((_, i) => i % 2 === 0).map((x) => `<div class="row small" style="gap:6px;margin:3px 0"><div class="grow" style="display:flex;justify-content:flex-end"><div style="height:9px;border-radius:3px;background:var(--down);width:${(x.ce.oi / ch.maxOi) * 100}%"></div></div><b style="width:58px;text-align:center" class="${x.k === ch.atm ? 'warnc' : ''}">${F.num(x.k, 0)}</b><div class="grow"><div style="height:9px;border-radius:3px;background:var(--up);width:${(x.pe.oi / ch.maxOi) * 100}%"></div></div></div>`).join('')}<div class="small muted" style="margin-top:8px">Big call OI often acts as resistance, big put OI as support.</div></div>
      <div class="stack">
        <div class="card"><div class="card-h"><h3>${V.icon('user')} Your F&O mirror</h3></div>${mine.length ? `<div class="g2"><div>${ui.kpi('Your F&O result (net of charges)', ui.pl(pnl - chg, 0))}</div><div>${ui.kpi('Charges paid', F.inr(chg, 0), `${mine.length} trades`)}</div></div>` : '<p class="small muted">Once you trade options, this shows your real result after every charge — lifetime, not just today.</p>'}<div class="hr"></div><p class="small">For reference: <b>87.7%</b> of individual F&O traders lost money in FY26 (SEBI). The few who profit mostly trade defined-risk strategies and trade less.</p></div>
        <div class="card"><div class="card-h"><h3>Is volatility cheap or expensive?</h3></div><div class="row sp"><span>IV percentile (1 year)</span><b>${ivp}</b></div><div class="prog" style="margin:6px 0"><i style="width:${ivp}%;background:${ivp > 65 ? 'var(--down)' : ivp < 35 ? 'var(--up)' : 'var(--warn)'}"></i></div><p class="small muted">${ivp > 65 ? 'Options are expensive compared with the past year — buyers overpay, defined-risk selling is favoured.' : ivp < 35 ? 'Options are cheap compared with the past year — buying is less costly than usual.' : 'Option prices are near their usual level.'}</p></div>
        <div class="card"><div class="card-h"><h3>FII cash flows (₹ cr)</h3><span class="badge">Sample</span></div>${V.bars(flows.map((x) => ({ ...x, txt: (x.v > 0 ? '+' : '') + x.v })), 120, true)}</div>
      </div></div>`;
  }

  function scalper() {
    const ch = O.chain(f.u, f.exp, 1), a = ch.rows.find((r) => r.k === ch.atm), lot = O.lot(f.u);
    const ps = S.book().positions.filter((p) => p.qty && V.inst(p.id).kind === 'OPT' && V.inst(p.id).u === f.u);
    const card = (q, t) => `<div class="card"><div class="row sp"><div><small class="muted">ATM ${t === 'CE' ? 'Call' : 'Put'}</small><h2>${ch.atm} ${t}</h2></div><div class="r"><b style="font-size:22px">${ui.q(q.s)}</b><br>${ui.q(q.s, 'chgp', 'small')}</div></div><div class="row" style="margin-top:12px"><button class="btn buy grow" data-act="fnoScalp" data-id="${q.s}" data-s="BUY">Buy 1 lot (${lot})</button><button class="btn sell grow" data-act="fnoScalp" data-id="${q.s}" data-s="SELL">Sell 1 lot</button></div><div class="small muted" style="margin-top:8px">Theta ${F.inr(q.theta * lot, 0)}/day · spread ${F.inr(q.spread)} · ≈ ${F.inr(q.ltp * lot, 0)} per lot</div></div>`;
    return `${ui.banner('warn', 'One-tap market orders, intraday product. Your daily loss limit and kill switch still apply — scalping without a hard stop is how most accounts are lost.', 'shield')}
      <div class="g2" style="margin-top:14px">${card(a.ce, 'CE')}${card(a.pe, 'PE')}</div>
      <div class="card" style="margin-top:14px"><div class="card-h"><h3>Open ${f.u} positions</h3>${ps.length ? `<button class="btn sm danger" data-act="pfExitAll">Exit all</button>` : ''}</div><div id="sc-pos">${scPos(ps)}</div></div>`;
  }
  const scPos = (ps) => ps.map((p) => { const q = V.mkt.q(p.id), pl = p.qty * (q.ltp - p.avg); return `<div class="li"><div class="t"><b>${V.esc(V.inst(p.id).name)}</b><small>${p.qty > 0 ? '+' : ''}${p.qty} @ ${F.num(p.avg)} · ${p.product}</small></div><b class="${F.cls(pl)}">${F.sinr(pl, 0)}</b><button class="btn xs" data-act="pfExit" data-k="${V.esc(p.key)}">Exit</button></div>`; }).join('') || '<div class="small muted">None</div>';

  V.views.fno = {
    render(p) {
      if (!V.state.fnoOk && !V.state.paper) return gate();
      ensure(); const pro = V.state.mode === 'pro', tabs = [['chain', 'Option chain'], ['futures', 'Futures'], ['builder', `Strategy builder${f.legs.length ? ' (' + f.legs.length + ')' : ''}`], ['pulse', 'Pulse']].concat(pro ? [['scalper', 'Scalper']] : []);
      const tab = tabs.some((t) => t[0] === p[0]) ? p[0] : 'chain'; this.tab = tab;
      return `<div class="page"><div class="page-h"><div class="grow"><h1>F&O</h1><p>${V.state.paper ? 'Paper mode — practise freely' : `Daily loss limit ${V.state.risk.maxLoss ? F.inr(V.state.risk.maxLoss, 0) : 'off'} · kill switch ${V.state.kill ? 'ON' : 'off'}`}</p></div>
        <select class="inp" style="width:auto" data-chg="fnoU">${UNDER.map((u) => `<option ${u === f.u ? 'selected' : ''}>${u}</option>`).join('')}</select>${tab === 'futures' ? '' : ui.seg(O.expiries(f.u).map((e) => [e, O.expLabel(e)]), f.exp, 'fnoExp')}</div>
        <div class="tabs">${tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-act="go" data-to="fno/${k}">${l}</button>`).join('')}</div>
        ${tab === 'chain' ? chain() : tab === 'futures' ? futures() : tab === 'builder' ? builder() : tab === 'pulse' ? pulse() : scalper()}</div>`;
    },
    mount() { pay = null; const c = document.getElementById('fno-pay'); if (c) { pay = new V.Payoff(c); const legs = live(); pay.set(legs, O.analyze(legs), f.days); } },
    tick() {
      if (!V.state.fnoOk && !V.state.paper) return;
      if (this.tab === 'chain') { const ch = O.chain(f.u, f.exp), b = document.getElementById('oc-body'), s = document.getElementById('oc-stats'); if (b && !b.matches(':hover')) b.innerHTML = chainRows(ch); if (s) s.innerHTML = stats(ch); }
      else if (this.tab === 'futures') { const set = (id, h) => { const el = document.getElementById(id); if (el && !el.matches(':hover') && !el.querySelector(':active')) el.innerHTML = h; }; /* do not swap a button out from under a tap */ set('fu-body', futRows()); set('fu-kpis', futKpis()); set('fu-mine', futMine()); }
      else if (this.tab === 'builder' && pay && V.mkt.ticks() % 2 === 0) { const legs = live(); pay.set(legs, O.analyze(legs), f.days); const s = document.getElementById('fno-stats'); if (s) s.innerHTML = builderStats(); }
      else if (this.tab === 'scalper') { const el = document.getElementById('sc-pos'); if (el) el.innerHTML = scPos(S.book().positions.filter((p) => p.qty && V.inst(p.id).kind === 'OPT' && V.inst(p.id).u === f.u)); }
    },
    resize() { if (pay) pay.draw(); },
    unmount() { pay = null; },
  };

  V.actions.fnoQuiz = (d) => { f.quiz[+d.i] = +d.j; V.app.refresh(); };
  V.actions.fnoLimit = (d, el) => { f.limit = Math.max(500, +el.value || 0); const b = document.querySelector('[data-act="fnoActivate"]'); if (b) b.textContent = `Activate F&O with a ${F.inr(f.limit, 0)} daily loss limit`; };
  V.actions.fnoActivate = () => { V.state.fnoOk = true; V.state.risk.maxLoss = f.limit; S.save(); V.shell.side(); V.app.refresh(); V.toast(`<b>F&O activated</b><br>Daily loss limit set to ${F.inr(f.limit, 0)}. Change it under Tools → Guardrails.`, 'ok'); };
  V.actions.fnoPaper = () => { if (!V.state.paper) V.actions.togglePaper(); };
  // roll a futures position to the next month: close this contract, then open the same size in the next one
  V.actions.futRoll = (d) => {
    const p = S.book().positions.find((x) => x.key === d.k); if (!p || !p.qty) return;
    const i = V.inst(p.id), ex = FU.expiries(), nx = ex[ex.indexOf(i.exp) + 1]; if (!nx) { V.toast('There is no later contract to roll into.', 'warn'); return; }
    const qty = Math.abs(p.qty), long = p.qty > 0, to = FU.id(i.u, nx), gap = V.mkt.q(to).ltp - V.mkt.q(p.id).ltp;
    V.modal.open(`<div class="row sp"><h2>Roll ${V.esc(i.name)}</h2><button class="iconbtn" data-act="closeModal" aria-label="Close">${V.icon('x')}</button></div>
      <p class="small muted" style="margin:8px 0 12px">This closes ${qty / i.lot} lot${qty / i.lot === 1 ? '' : 's'} in ${O.expLabel(i.exp)} and opens the same in ${O.expLabel(nx)}, as two market orders.</p>
      <div class="dl"><span>${O.expLabel(nx)} price minus ${O.expLabel(i.exp)}</span><b>${F.sinr(gap)}</b></div><div class="dl"><span>Roll cost on this position</span><b class="${F.cls(long ? -gap : gap)}">${F.sinr((long ? -gap : gap) * qty, 0)}</b></div>
      <div class="dl"><span>Charges (both orders, about)</span><b>${F.inr(V.charges({ id: p.id, side: long ? 'SELL' : 'BUY', qty, product: p.product }, V.mkt.q(p.id).ltp).total + V.charges({ id: to, side: long ? 'BUY' : 'SELL', qty, product: p.product }, V.mkt.q(to).ltp).total, 0)}</b></div>
      <div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="futRollGo" data-k="${V.esc(d.k)}">Roll over</button></div>`);
  };
  V.actions.futRollGo = (d) => {
    const p = S.book().positions.find((x) => x.key === d.k); if (!p || !p.qty) return;
    const i = V.inst(p.id), ex = FU.expiries(), nx = ex[ex.indexOf(i.exp) + 1], qty = Math.abs(p.qty), long = p.qty > 0, product = p.product;
    const out = S.place({ id: p.id, side: long ? 'SELL' : 'BUY', qty, product, tag: 'Rollover' });
    if (!out.ok) { V.modal.close(); V.toast(V.esc(out.msg), 'warn'); return; }
    const inn = S.place({ id: FU.id(i.u, nx), side: long ? 'BUY' : 'SELL', qty, product, tag: 'Rollover' });
    V.modal.close(); if (!inn.ok) V.toast(`Closed ${V.esc(i.name)}, but the new position was not opened: ${V.esc(inn.msg)}`, 'warn'); V.app.refresh();
  };
  V.actions.fnoU = (d, el) => { f.u = el.value; f.exp = null; f.legs = []; V.app.refresh(); };
  V.actions.fnoExp = (d) => { f.exp = d.k; f.legs = []; f.days = 0; V.app.refresh(); };
  V.actions.fnoPx = (d) => V.orderpad.open({ id: d.id, side: 'BUY' });
  V.actions.fnoLeg = (d) => { const ex = f.legs.find((l) => l.id === d.id && l.side === +d.s); if (ex) ex.qty += O.lot(f.u); else f.legs.push({ id: d.id, side: +d.s, qty: O.lot(f.u), price: O.quote(d.id).ltp }); V.toast(`<b>${+d.s > 0 ? 'Buy' : 'Sell'} ${V.inst(d.id).short}</b> added · ${f.legs.length} leg${f.legs.length > 1 ? 's' : ''} in builder`, 'info'); V.app.refresh(); };
  V.actions.fnoView = (d) => { f.view = d.k; V.app.refresh(); };
  V.actions.fnoStrat = (d) => { const s = O.strategies(f.u, f.exp).find((x) => x.n === d.n); f.legs = s.legs; f.days = 0; V.app.refresh(); };
  V.actions.fnoClear = () => { f.legs = []; V.app.refresh(); };
  V.actions.fnoFlip = (d) => { f.legs[+d.i].side *= -1; V.app.refresh(); };
  V.actions.fnoDel = (d) => { f.legs.splice(+d.i, 1); V.app.refresh(); };
  V.actions.fnoLots = (d) => { const l = f.legs[+d.i], lot = V.inst(l.id).lot; l.qty = Math.max(lot, l.qty + +d.d * lot); V.app.refresh(); };
  V.actions.fnoDays = (d, el) => { f.days = +el.value; el.previousSibling.textContent = `What if ${f.days} day${f.days === 1 ? '' : 's'} pass?`; if (pay) { const legs = live(); pay.set(legs, O.analyze(legs), f.days); } };
  V.actions.fnoLoadPos = () => { const ps = S.book().positions.filter((p) => p.qty && V.inst(p.id).kind === 'OPT' && V.inst(p.id).u === f.u); if (!ps.length) { V.toast(`No open ${f.u} option positions`, 'info'); return; } f.legs = ps.map((p) => ({ id: p.id, side: Math.sign(p.qty), qty: Math.abs(p.qty), price: p.avg, fixed: true })); V.app.refresh(); };
  function placeAll() { const legs = live().slice().sort((a, b) => b.side - a.side); let ok = 0, err = ''; legs.forEach((l) => { const r = S.place({ id: l.id, side: l.side > 0 ? 'BUY' : 'SELL', qty: l.qty, product: 'NRML', type: 'MKT', tag: 'Strategy' }); if (r.ok) ok++; else err = r.msg; }); if (err) V.toast(`<b>${ok} of ${legs.length} legs placed</b><br>${V.esc(err)}`, 'bad'); else { f.legs = []; location.hash = '#/portfolio/positions'; } }
  V.actions.fnoPlace = placeAll;
  V.actions.fnoPaperPlace = () => { if (!V.state.paper) V.actions.togglePaper(); placeAll(); };
  V.actions.fnoScalp = (d) => { const r = S.place({ id: d.id, side: d.s, qty: O.lot(f.u), product: 'MIS', type: 'MKT', tag: 'Scalp' }); if (!r.ok) V.toast(V.esc(r.msg), 'bad'); };
})();
