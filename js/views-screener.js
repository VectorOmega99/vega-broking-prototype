/* Vega prototype — Screener: plain-English queries + filters, with the interpretation shown back to the user */
(function () {
  const F = V.fmt, ui = V.ui;
  const st = { q: '', f: {}, sort: { k: 'mcap', d: -1 } };
  const PRESETS = [['Quality at a fair price', 'high roe low debt pe under 30'], ['Dividend payers', 'dividend yield above 2 large cap'], ['Momentum leaders', 'momentum near 52 week high'], ['Oversold large caps', 'oversold large cap'], ['Cheap banks', 'banks pe under 20'], ['Fast growers', 'profit growth above 18']];
  const LABEL = { sector: (v) => v, peMax: (v) => 'P/E under ' + v, roeMin: (v) => 'ROE above ' + v + '%', deMax: (v) => 'Debt/equity under ' + v, dyMin: (v) => 'Dividend yield above ' + v + '%', cap: (v) => v + ' cap', retMin: (v) => '1Y return above ' + v + '%', rsiMax: (v) => 'RSI under ' + v, nearHigh: () => 'Within 5% of 52-week high', gMin: (v) => 'Profit growth above ' + v + '%' };

  function parse(q) {
    const s = q.toLowerCase(), f = {}; if (!s.trim()) return f;
    const sec = V.SECTORS.find((x) => new RegExp('\\b' + x.toLowerCase().replace(/s$/, '') + 's?\\b').test(s)); if (sec) f.sector = sec;
    const num = (re) => { const m = s.match(re); return m ? +m[1] : null; };
    const pe = num(/p\/?e (?:ratio )?(?:under|below|less than|<)\s*(\d+)/); if (pe) f.peMax = pe; else if (/cheap|undervalued|low pe|value/.test(s)) f.peMax = 20;
    const roe = num(/roe (?:above|over|more than|>)\s*(\d+)/); if (roe) f.roeMin = roe; else if (/high roe|quality|profitable/.test(s)) f.roeMin = 18;
    if (/low debt|debt free|no debt/.test(s)) f.deMax = /debt free|no debt/.test(s) ? 0.1 : 0.5;
    const dy = num(/dividend(?: yield)? (?:above|over|more than|>)\s*(\d+(?:\.\d+)?)/); if (dy) f.dyMin = dy; else if (/dividend/.test(s)) f.dyMin = 2;
    if (/large.?cap/.test(s)) f.cap = 'Large'; else if (/mid.?cap/.test(s)) f.cap = 'Mid';
    const g = num(/growth (?:above|over|more than|>)\s*(\d+)/); if (g) f.gMin = g; else if (/fast grow|high growth/.test(s)) f.gMin = 18;
    if (/momentum|outperform/.test(s)) f.retMin = 20;
    if (/oversold/.test(s)) f.rsiMax = 40;
    if (/52.?week high|all.?time high|near high/.test(s)) f.nearHigh = true;
    return f;
  }
  function run() {
    const f = st.f;
    return V.STOCKS.map((x) => { const c = V.mkt.closes(x.s, 60), r = V.mkt.range52(x.s), q = V.mkt.q(x.s); return { x, s: x.s, mcap: x.mcap, pe: x.pe, roe: x.roe, de: x.de, dy: x.dy, g: x.patG, ret: V.mkt.ret(x.s, 250), rsi: V.mkt.rsi(c).pop(), off: ((q.ltp - r.hi) / r.hi) * 100, ltp: q.ltp }; })
      .filter((r) => (!f.sector || r.x.sec === f.sector) && (!f.peMax || r.pe <= f.peMax) && (!f.roeMin || r.roe >= f.roeMin) && (f.deMax == null || r.de <= f.deMax) && (!f.dyMin || r.dy >= f.dyMin) && (!f.cap || (f.cap === 'Large' ? r.mcap >= 250000 : r.mcap < 250000)) && (!f.retMin || r.ret >= f.retMin) && (!f.rsiMax || r.rsi <= f.rsiMax) && (!f.nearHigh || r.off > -5) && (!f.gMin || r.g >= f.gMin))
      .sort((a, b) => (typeof a[st.sort.k] === 'string' ? a[st.sort.k].localeCompare(b[st.sort.k]) : a[st.sort.k] - b[st.sort.k]) * st.sort.d);
  }
  V.screen = (q) => { st.q = q; st.f = parse(q); return run(); };

  V.views.screener = {
    render() {
      if (V.screenerPreset) { st.f = V.screenerPreset; st.q = ''; V.screenerPreset = null; }
      const rows = run(), keys = Object.keys(st.f);
      const th = (k, l, r = true) => `<th class="sort ${r ? 'r' : ''}" data-act="scSort" data-k="${k}">${l}${st.sort.k === k ? (st.sort.d > 0 ? ' ↑' : ' ↓') : ''}</th>`;
      return `<div class="page"><div class="page-h"><div><h1>Screener</h1><p>Describe what you want in plain English — and see exactly how it was understood</p></div></div>
        <div class="card"><form class="row" data-sub="scRun"><input class="inp" id="sc-q" placeholder="e.g. low debt IT companies with ROE above 20 and PE under 30" value="${V.esc(st.q)}" autocomplete="off"><button class="btn primary">${V.icon('spark', 15)} Screen</button></form>
          <div class="chips" style="margin-top:10px">${PRESETS.map(([l, q]) => `<button class="chip" data-act="scPreset" data-q="${q}">${l}</button>`).join('')}</div>
          <div class="row wrap" style="margin-top:12px"><span class="small muted">${keys.length ? 'Understood as:' : 'No filters — showing everything.'}</span>${keys.map((k) => `<span class="chip on">${V.esc(LABEL[k](st.f[k]))} <button data-act="scDrop" data-k="${k}" aria-label="Remove">${V.icon('x', 12)}</button></span>`).join('')}${keys.length ? `<button class="btn xs" data-act="scClear">Clear</button>` : ''}</div>
          <div class="row wrap" style="margin-top:12px;gap:12px"><label class="fld" style="flex:1 1 150px">Sector<select class="inp" data-chg="scSet" data-k="sector"><option value="">Any</option>${V.SECTORS.map((s) => `<option ${st.f.sector === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label><label class="fld" style="flex:1 1 110px">Max P/E<input class="inp" type="number" value="${st.f.peMax || ''}" data-chg="scSet" data-k="peMax"></label><label class="fld" style="flex:1 1 110px">Min ROE %<input class="inp" type="number" value="${st.f.roeMin || ''}" data-chg="scSet" data-k="roeMin"></label><label class="fld" style="flex:1 1 110px">Max debt/equity<input class="inp" type="number" step="0.1" value="${st.f.deMax != null ? st.f.deMax : ''}" data-chg="scSet" data-k="deMax"></label><label class="fld" style="flex:1 1 110px">Min dividend %<input class="inp" type="number" step="0.5" value="${st.f.dyMin || ''}" data-chg="scSet" data-k="dyMin"></label></div></div>
        <div class="card" style="margin-top:14px"><div class="card-h"><h3>${rows.length} match${rows.length === 1 ? '' : 'es'}</h3><span class="small muted">A screen is a starting list for research, not a buy list</span></div>
          ${rows.length ? `<div class="tblwrap"><table class="tbl"><thead><tr>${th('s', 'Stock', false)}<th class="r">Price</th>${th('mcap', 'Mkt cap')}${th('pe', 'P/E')}${th('roe', 'ROE')}${th('de', 'D/E')}${th('dy', 'Div')}${th('g', 'Profit gr.')}${th('ret', '1Y')}${th('rsi', 'RSI')}<th></th></tr></thead><tbody>${rows.map((r) => `<tr><td data-act="go" data-to="stock/${r.s}" style="cursor:pointer"><b>${r.s}</b><small>${r.x.sec}</small></td><td class="r">${ui.q(r.s)}</td><td class="r">${F.cr(r.mcap)}</td><td class="r">${r.pe}</td><td class="r">${r.roe}%</td><td class="r">${r.de}</td><td class="r">${r.dy}%</td><td class="r">${r.g}%</td><td class="r">${ui.pc(r.ret, 0)}</td><td class="r">${r.rsi.toFixed(0)}</td><td class="r"><button class="btn xs" data-act="wlToggle" data-id="${r.s}">${V.icon('star', 12)}</button></td></tr>`).join('')}</tbody></table></div>` : ui.empty('Nothing matches', 'Loosen a filter or remove one above.')}</div></div>`;
    },
  };
  V.actions.scRun = () => { st.q = document.getElementById('sc-q').value; st.f = parse(st.q); V.app.refresh(); };
  V.actions.scPreset = (d) => { st.q = d.q; st.f = parse(d.q); V.app.refresh(); };
  V.actions.scDrop = (d) => { delete st.f[d.k]; V.app.refresh(); };
  V.actions.scClear = () => { st.f = {}; st.q = ''; V.app.refresh(); };
  V.actions.scSet = (d, el) => { if (el.value === '') delete st.f[d.k]; else st.f[d.k] = d.k === 'sector' ? el.value : +el.value; V.app.refresh(); };
  V.actions.scSort = (d) => { st.sort = { k: d.k, d: st.sort.k === d.k ? -st.sort.d : -1 }; V.app.refresh(); };
  V.screenF = () => st.f;
  V.screenLabels = (f) => Object.keys(f).map((k) => LABEL[k](f[k]));
})();
