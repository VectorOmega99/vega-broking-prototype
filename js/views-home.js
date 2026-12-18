/* Vega prototype — Home: portfolio-first dashboard that adapts to persona and Lite/Pro mode */
(function () {
  const F = V.fmt, ui = V.ui, S = V.store;
  let mv = 'gain';

  function pfSeries() { const hs = S.book().holdings; if (!hs.length) return null; const n = 23, out = new Array(n).fill(0); hs.forEach((h) => V.mkt.closes(h.s, n - 1).forEach((c, i) => (out[i] += c * h.qty))); return out; }

  function brief() {
    const n = V.mkt.q('NIFTY'), hs = S.book().holdings, out = [];
    out.push(`Markets are <b class="${F.cls(n.chg)}">${n.chg >= 0 ? 'up' : 'down'} ${Math.abs(n.chgp).toFixed(2)}%</b> with ${V.mkt.breadth().adv} of ${V.STOCKS.length} tracked stocks advancing. Volatility (VIX) is at ${F.num(V.mkt.q('VIX').ltp)} — ${V.mkt.q('VIX').ltp < 14 ? 'calm' : 'elevated'}.`);
    if (hs.length) {
      const mvs = hs.map((h) => ({ s: h.s, d: (V.mkt.q(h.s).ltp - V.mkt.q(h.s).prev) * h.qty, p: V.mkt.q(h.s).chgp })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
      out.push(`Your biggest mover is <a href="#/stock/${mvs[0].s}">${mvs[0].s}</a> (${ui.pc(mvs[0].p)}), moving your portfolio by ${ui.pl(mvs[0].d, 0)} today.`);
      const hl = S.health(); if (hl && hl.topSec[1] > 0.35) out.push(`${hl.topSec[0]} makes up ${(hl.topSec[1] * 100).toFixed(0)}% of your equity — one sector driving that much is worth a look.`);
      const ev = V.eventsList().find((e) => e.s && hs.some((h) => h.s === e.s)); if (ev) out.push(`Coming up for you: <b>${ev.t}</b> on ${F.date(ev.d)}.`);
    } else out.push('You have no holdings yet. A low-cost index fund SIP is the evidence-backed place to start.');
    return out;
  }

  function movers() {
    const rows = V.STOCKS.map((s) => ({ s: s.s, p: V.mkt.q(s.s).chgp })).sort((a, b) => (mv === 'gain' ? b.p - a.p : a.p - b.p)).slice(0, 5);
    return rows.map((r) => ui.symRow(r.s)).join('');
  }
  function heat() {
    const sec = {}; V.STOCKS.forEach((s) => { const q = V.mkt.q(s.s); (sec[s.sec] = sec[s.sec] || []).push(q.chgp); });
    return `<div class="heat">${Object.entries(sec).map(([k, a]) => { const v = V.sum(a) / a.length, al = Math.min(1, 0.35 + Math.abs(v) / 2); return `<div data-act="heatGo" data-k="${V.esc(k)}" style="background:${v >= 0 ? `rgba(18,160,104,${al})` : `rgba(214,58,88,${al})`}">${V.esc(k)}<small>${F.pct(v)}</small></div>`; }).join('')}</div>`;
  }
  V.actions.heatGo = (d) => { V.screenerPreset = { sector: d.k }; location.hash = '#/screener'; };
  V.actions.homeMv = (d) => { mv = d.k; V.app.refresh(); };

  function pfCard() {
    const s = S.sum(), ser = pfSeries();
    return `<div class="row sp wrap" style="align-items:flex-start"><div>${ui.kpi(V.state.paper ? 'Paper account value' : 'Total account value', F.inr(s.total), '', 'big')}
      <div class="row wrap" style="margin-top:8px;gap:18px"><div class="kpi"><small>Today</small><span class="b ${F.cls(s.day + S.posDay())}">${F.sinr(s.day + S.posDay(), 0)} (${F.pct(((s.day + S.posDay()) / Math.max(1, s.total - s.day - S.posDay())) * 100)})</span></div><div class="kpi"><small>Overall return</small><span class="b ${F.cls(s.pnl)}">${F.sinr(s.pnl, 0)} (${F.pct(s.pnlp)})</span></div><div class="kpi"><small>Invested</small><span class="b">${F.compact(s.inv + S.mfInv())}</span></div><div class="kpi"><small>Cash available</small><span class="b">${F.compact(s.avail)}</span></div></div></div>
      <div>${ser ? V.spark(ser, 170, 64) + '<div class="small muted r">Equity, last month</div>' : ''}</div></div>`;
  }

  V.views.home = {
    render() {
      const st = V.state, pro = st.mode === 'pro', hl = S.health(), md = V.mkt.mood(), hr = new Date().getHours();
      const goal = st.goals[0], gp = goal ? Math.min(100, (S.sum().total / goal.target) * 100) : 0;
      const quick = pro
        ? [['fno', 'bolt', 'Option chain', 'Greeks, OI, PCR, max pain'], ['fno/builder', 'layers', 'Strategy builder', 'Payoff, POP and margin'], ['screener', 'filter', 'Screener', 'Plain-English stock scans'], ['tools/journal', 'edit', 'Journal', 'See your trading patterns']]
        : [['invest', 'sprout', 'Start a SIP', 'Index funds from ₹500'], ['invest/baskets', 'layers', 'Ready baskets', 'Diversified themes'], ['invest/ipo', 'trend', 'IPOs', 'Apply with a UPI mandate'], ['tools/goals', 'target', 'Plan a goal', 'How much to invest monthly']];
      const first = st.persona === 'beginner' ? `<div class="card"><div class="card-h"><h3>${V.icon('check')} Your first steps</h3><span class="badge info">Guided</span></div>
        ${[['Take the 3-minute "Start here" lesson', 'learn', Object.keys(st.lessons).length > 0], ['Practise a trade with virtual money', 'tools/paper', st.acct.paper.trades.length > 0], ['Set up an index-fund SIP', 'invest', st.sips.length > 2], ['Set a goal so every rupee has a job', 'tools/goals', st.goals.length > 1]].map(([t, to, done]) => `<div class="li click" data-act="go" data-to="${to}"><span class="badge ${done ? 'ok' : ''}">${done ? V.icon('check', 12) : '○'}</span><div class="t"><b>${t}</b></div>${V.icon('chev', 15)}</div>`).join('')}</div>` : '';
      return `<div class="page">
        <div class="page-h"><div><h1>Good ${hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening'}</h1><p>${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} · simulated market, always open</p></div></div>
        <div class="g21">
          <div class="card hero" id="home-pf">${pfCard()}</div>
          <div class="card"><div class="card-h"><h3>${V.icon('spark')} Your brief</h3><button class="btn xs" data-act="go" data-to="copilot">Ask Copilot</button></div><div class="stack s small" style="line-height:1.55">${brief().map((b) => `<p>${b}</p>`).join('')}</div><div class="small muted" style="margin-top:8px">Generated from your holdings and market data. Explains, never recommends.</div></div>
        </div>
        <div class="g4" style="margin-top:14px">${quick.map(([to, ic, t, s]) => `<button class="tile" data-act="go" data-to="${to}"><span class="ti">${V.icon(ic)}</span><b>${t}</b><small>${s}</small></button>`).join('')}</div>
        <div class="grid" style="margin-top:14px">
          ${first}
          <div class="card"><div class="card-h"><h3>${V.icon('shield')} Portfolio health</h3><button class="btn xs" data-act="go" data-to="portfolio/analytics">Details</button></div>
            ${hl ? `<div class="row">${V.ring(hl.score, 68)}<div class="stack s grow">${hl.parts.slice(0, 3).map(([n, v, t]) => `<div><div class="row sp small"><span>${n}</span><span class="muted">${t}</span></div><div class="prog"><i style="width:${v * 100}%;background:${v > 0.66 ? 'var(--up)' : v > 0.4 ? 'var(--warn)' : 'var(--down)'}"></i></div></div>`).join('')}</div></div>` : ui.empty('No holdings yet', 'Health score appears once you invest.')}</div>
          ${goal ? `<div class="card"><div class="card-h"><h3>${V.icon('target')} ${V.esc(goal.n)}</h3><button class="btn xs" data-act="go" data-to="tools/goals">Goals</button></div><div class="row sp"><b style="font-size:20px">${gp.toFixed(0)}%</b><span class="muted small">${F.compact(S.sum().total)} of ${F.compact(goal.target)}</span></div><div class="prog" style="margin:8px 0"><i style="width:${gp}%"></i></div><div class="small muted">${st.sips.filter((x) => x.on).length} SIPs running · ${F.inr(V.sum(st.sips.filter((x) => x.on), (x) => x.amt), 0)}/month · auto step-up ${st.sips[0] ? st.sips[0].stepUp : 10}% a year</div></div>` : ''}
          <div class="card"><div class="card-h"><h3>Market mood</h3><span class="badge ${md.score > 58 ? 'ok' : md.score < 42 ? 'bad' : ''}">${md.label}</span></div><div class="c">${V.gauge(md.score, Math.round(md.score) + ' / 100')}</div><div class="small muted c">Blend of trend, breadth and volatility. Extreme greed is when caution pays.</div></div>
        </div>
        <div class="g4" style="margin-top:14px">${['NIFTY', 'SENSEX', 'BANKNIFTY', 'MIDCAP'].map((s) => `<button class="tile" data-act="go" data-to="stock/${s}"><small>${V.SMAP[s].n}</small><b style="font-size:16px">${ui.q(s)}</b><span class="row sp">${ui.q(s, 'chgp', 'small')}${V.spark(V.mkt.candles(s, '1D').map((c) => c.c), 70, 22)}</span></button>`).join('')}</div>
        <div class="g2" style="margin-top:14px">
          <div class="card"><div class="card-h"><h3>Sectors today</h3><span class="small muted">Tap to screen</span></div>${heat()}</div>
          <div class="card"><div class="card-h"><h3>${V.icon('clock')} Coming up</h3></div>${V.eventsList().slice(0, 6).map((e) => `<div class="li ${e.s ? 'click' : ''}" ${e.s ? `data-act="go" data-to="stock/${e.s}"` : ''}><div class="avatar" style="font-size:10px;line-height:1.1;text-align:center">${F.date(e.d).replace(' ', '<br>')}</div><div class="t"><b>${V.esc(e.t)}</b></div><span class="badge ${e.k === 'Results' ? 'info' : e.k === 'Dividend' ? 'ok' : ''}">${e.k}</span></div>`).join('')}</div>
        </div>
        ${pro ? `<div class="card" style="margin-top:14px"><div class="card-h"><h3>Movers</h3>${ui.seg([['gain', 'Gainers'], ['lose', 'Losers']], mv, 'homeMv')}</div><div id="home-mv">${movers()}</div><div class="small muted" style="margin-top:8px">Shown in Pro mode only. Research (Barber, Huang, Odean & Schwarz, 2022) finds stocks bought off "top mover" lists tend to underperform afterwards — treat this as information, not a shortlist.</div></div>` : ''}
      </div>`;
    },
    tick() { const el = document.getElementById('home-pf'); if (el) el.innerHTML = pfCard(); },
  };
})();
