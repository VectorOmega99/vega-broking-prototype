/* Vega Console — Mission control (app and systems side by side) and the customer journey view */
(function () {
  const esc = V.esc, ORDER = ['APP', 'GW', 'OMS', 'RMS', 'EXCH', 'BO', 'DP', 'BANK', 'COMMS', 'CX', 'KYC', 'CRM', 'SURV'];
  const evRow = (e) => `<div class="evt ${e.trace ? 'click' : ''} ${e.st === 'fail' ? 'fail' : ''}" ${e.trace ? `data-act="trace" data-id="${e.trace}"` : ''}><time>${K.t(e.ts)}</time>${K.sys(e.sys)}<span class="x">${esc(e.text)}${e.who ? ` <span class="muted">· ${esc(e.who)}</span>` : ''}</span></div>`;

  function parts() {
    const s = VB.state(), sn = VB.snap.get(), now = Date.now(), day = s.orders.filter((o) => now - o.ts < 864e5), rej = day.filter((o) => o.status === 'REJECTED').length, lt = s.traces.find((t) => t.kind === 'order' && t.status === 'ok');
    return {
      kpi: K.kpis([['Orders from the app today', day.length, `${rej} rejected · ${day.filter((o) => o.status === 'EXECUTED').length} executed`], ['Last order, click to booked', lt ? Math.round(V.sum(lt.hops, (h) => h.ms)) + ' ms' : '—', lt ? `${lt.hops.length} steps across ${new Set(lt.hops.map((h) => h.sys)).size} systems` : 'Place an order in the phone'], ['Waiting on staff', s.payouts.filter((p) => p.status === 'PENDING').length + s.requests.filter((q) => q.status === 'PENDING').length + s.approvals.filter((a) => a.status === 'PENDING').length + s.tickets.filter((t) => t.status === 'OPEN').length, 'Payouts, requests, approvals, tickets'], ['Customer is on', sn && VB.snap.online() ? esc(sn.screen) : 'Offline', sn ? `${sn.device} · ${sn.paper ? 'paper mode (not sent to systems)' : 'live account'}` : 'Open the app to begin']]),
      pipe: ORDER.map((k) => { const e = s.events.find((x) => x.sys === k), n = s.events.filter((x) => x.sys === k && now - x.ts < 3e5).length, hot = e && now - e.ts < 4000; return `<div class="pn ${hot ? 'hot' : ''} ${hot && e.st === 'fail' ? 'fail' : ''}">${K.sys(k)}<span class="txt">${e ? esc(e.text) : 'No activity yet'}</span><b>${n || ''}</b></div>`; }).join(''),
      last: s.traces[0] ? `<div class="row sp" style="margin-bottom:6px"><b>${esc(s.traces[0].title)}</b>${K.st(s.traces[0].status)}</div>${K.hops(s.traces[0])}` : K.empty('No journey yet', 'Buy a share in the phone on the left.'),
      stream: s.events.slice(0, 60).map(evRow).join('') || K.empty('Waiting for the first event'),
    };
  }

  K.views.control = {
    render() {
      const p = parts();
      return K.page('Mission control', 'The customer app on the left is live. Everything you do in it flows through the systems on the right as it happens.', `
        <div id="mc-kpi">${p.kpi}</div>
        <div class="mc"><div><div class="phone"><iframe src="${VB.env.mobile ? VB.env.mobile + '/index.html' : VB.env.app ? VB.env.app + '/index.html' : '../index.html'}" title="Customer app"></iframe></div></div>
          <div class="stack">${K.card('Systems the action passes through', `<div class="pipe" id="mc-pipe">${p.pipe}</div><div class="small muted" style="margin-top:8px">A system lights up when it handles something. The number is its events in the last five minutes.</div>`)}
            ${K.card('Latest journey, step by step', `<div id="mc-last">${p.last}</div>`)}</div>
          <div class="stack c3">${K.card('Live event stream', `<div class="stream" id="mc-stream">${p.stream}</div>`, `<span class="small muted">Click a row for its full journey</span>`)}
            ${K.card('Things to try in the phone', [['Buy any share', 'Gateway, OMS, RMS, exchange, back office, notifications and CRM light up in order.'], ['Sell a holding', 'Without DDPI the depository step asks for a T-PIN. Activate DDPI under Account and try again.'], ['Withdraw money from Funds', 'It waits in Funds and payouts for 12 seconds; approve or reject it there before it auto-approves.'], ['Buy 400 TCS', 'RMS rejects it on the single-order limit. Change the limit under Risk and retry.'], ['Raise a request under Help', 'It lands in Service desk with the order journey attached. Reply and watch it arrive in the phone.'], ['Switch on Incident mode under Switches', 'The app shows a banner and only accepts exits.']].map(([a, b]) => `<div class="li"><div class="t"><b style="white-space:normal">${a}</b><small style="white-space:normal">${b}</small></div></div>`).join(''))}</div></div>`);
    },
    update() { const p = parts(), set = (id, h) => { const el = document.getElementById(id); if (el && el.innerHTML !== h) el.innerHTML = h; }; set('mc-kpi', p.kpi); set('mc-pipe', p.pipe); set('mc-last', p.last); set('mc-stream', p.stream); },
    tick() { this.update(); },
  };

  // ---------- customer journey ----------
  let filt = 'all';
  const FILT = [['all', 'Everything'], ['clicks', 'Screens and taps'], ['orders', 'Orders'], ['money', 'Money'], ['service', 'Service'], ['risk', 'Risk and control'], ['staff', 'Staff actions']];
  const match = (e) => filt === 'all' || (filt === 'clicks' && e.click) || (filt === 'orders' && !e.click && /^order\./.test(e.type)) || (filt === 'money' && !e.click && (/payin|payout|credit/.test(e.type) || e.sys === 'BANK')) || (filt === 'service' && !e.click && (e.sys === 'CX' || e.sys === 'COMMS')) || (filt === 'risk' && !e.click && (e.sys === 'RMS' || e.sys === 'SURV' || e.st === 'fail')) || (filt === 'staff' && !!e.who);

  K.views.journey = {
    render(p) {
      const tab = p[0] || 'timeline', s = VB.state(), sn = VB.snap.get() || { sum: {}, mtf: { funded: 0, rows: [] } };
      const stages = [['Account opened', true, 'KYC verified'], ['Set up', !!sn.persona, sn.persona ? 'Persona: ' + sn.persona : 'Persona not chosen'], ['Funded', true, K.cr(sn.sum.cash || 0) + ' cash'], ['Trading', s.trades.length > 0, s.trades.length + ' trades this session'], ['DDPI', sn.ddpi === 'active', sn.ddpi === 'active' ? 'Active' : sn.ddpi === 'pending' ? 'Being verified' : 'Not active'], ['F&O', !!sn.fnoOk, sn.fnoOk ? 'Activated' : 'Locked'], ['MTF', sn.mtf.funded > 0, sn.mtf.funded > 0 ? K.cr(sn.mtf.funded) + ' borrowed' : 'Not used'], ['Investing habit', sn.sips > 0, (sn.sips || 0) + ' SIPs running'], ['Service', s.tickets.some((t) => t.cid === VB.CID), s.tickets.filter((t) => t.cid === VB.CID).length + ' requests']];
      let body = '';
      if (tab === 'timeline') {
        const rows = s.events.filter((e) => e.cid === VB.CID).concat(s.clicks.map((c) => ({ ts: c.ts, sys: 'APP', click: true, type: c.type, text: (c.type === 'view' ? 'Opened screen: ' : 'Tapped: ') + c.name }))).sort((a, b) => b.ts - a.ts).filter(match).slice(0, 220);
        body = K.card('Everything this customer did, and everything our systems did in response', K.chips(FILT, filt, 'jFilt') + `<div style="margin-top:10px">${rows.map(evRow).join('') || K.empty('Nothing matches this filter')}</div>`);
      } else if (tab === 'journeys') {
        body = K.card('Journeys', K.tbl(['Time', 'What the customer did', 'Type', '>Systems', '>Steps', '>Time taken', 'Outcome'], s.traces.map((t) => ({ attr: `data-act="trace" data-id="${t.id}" style="cursor:pointer"`, cells: [K.dt(t.ts), `<b>${esc(t.title)}</b>`, t.kind, new Set(t.hops.map((h) => h.sys)).size, t.hops.length, Math.round(V.sum(t.hops, (h) => h.ms)) + ' ms', K.st(t.status)] })), 'No journeys yet. Place an order in the customer app.'), `<span class="small muted">Click a row to see each system step</span>`);
      } else {
        const views = {}, taps = {}; s.clicks.forEach((c) => { const k = c.name.split('/')[0].split(':')[0]; (c.type === 'view' ? views : taps)[k] = ((c.type === 'view' ? views : taps)[k] || 0) + 1; });
        const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 10), nView = s.clicks.filter((c) => c.type === 'view' && /^stock/.test(c.name)).length, nTicket = s.clicks.filter((c) => c.type === 'tap' && /^(buy|sell|mtfBuy)/.test(c.name)).length, nPlace = s.clicks.filter((c) => c.type === 'tap' && /^opPlace/.test(c.name)).length, nDone = s.orders.filter((o) => o.status === 'EXECUTED').length;
        body = `<div class="g2">${K.card('Screens opened', top(views).map(([k, n]) => `<div class="dl"><span>${esc(k)}</span><b>${n}</b></div>`).join('') || K.empty('No screens yet'))}${K.card('Most used actions', top(taps).map(([k, n]) => `<div class="dl"><span>${esc(k)}</span><b>${n}</b></div>`).join('') || K.empty('No taps yet'))}</div>
          <div style="margin-top:14px">${K.card('Order funnel for this customer', K.bars([{ label: 'Stock pages', v: nView, txt: nView }, { label: 'Tickets opened', v: nTicket, txt: nTicket }, { label: 'Confirm tapped', v: nPlace, txt: nPlace }, { label: 'Executed', v: nDone, txt: nDone }], 130) + `<div class="small muted" style="margin-top:8px">Where customers stop between looking and trading shows which step needs work. A drop between Confirm and Executed means rejections.</div>`)}</div>`;
      }
      return K.page('Customer journey', 'One customer, end to end: lifecycle stage, every screen and tap, and every system step behind them.', `
        <div class="card" style="margin-bottom:14px"><div class="card-h"><h3>${K.client(VB.CID, 'Demo client')} <span class="muted small">${VB.CID}</span></h3><span class="small muted">${VB.snap.online() ? 'On ' + esc(sn.screen || '') + ' now' : 'App not open'}</span></div><div class="stages">${stages.map(([n, done, sub]) => `<div class="stg ${done ? 'done' : ''}"><b>${n}</b><small>${esc(sub)}</small></div>`).join('')}</div></div>
        ${K.tabs([['timeline', 'Timeline'], ['journeys', `Journeys (${s.traces.length})`], ['behaviour', 'Behaviour']], tab, 'journey')}${body}`);
    },
  };
  K.actions.jFilt = (d) => { filt = d.k; K.render(true); };
})();
