/* Vega prototype — mutual fund screens: fund sheet (one-time, SIP, withdraw, SWP, transfer), plans, bank mandate, fund orders */
(function () {
  const F = V.fmt, ui = V.ui, S = V.store, M = V.mfx, esc = V.esc, MV = (V.mfv = {});
  const $ = (id) => document.getElementById(id), dl = (a, b, c = '') => `<div class="dl"><span>${a}</span><b class="${c}" style="text-align:right;white-space:normal">${b}</b></div>`;
  const WD = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const sh = { id: '', tab: 'one', amt: 5000, freq: 'M', day: 5, pay: 'mandate', step: 10, total: 0, now: true, all: false, instant: false, to: '', mode: 'stp', n: 12 };
  const head = (t, sub = '') => `<div class="modal-h"><div><h2>${t}</h2>${sub ? `<small class="muted">${sub}</small>` : ''}</div><button class="iconbtn" data-act="closeModal" aria-label="Close">${V.icon('x')}</button></div>`;
  const stBadge = (o) => `<span class="badge ${o.status === 'ALLOTTED' || o.status === 'PAID' ? 'ok' : o.status === 'REJECTED' ? 'bad' : 'info'}">${{ PENDING: o.type === 'BUY' ? 'Processing' : 'Processing', ALLOTTED: 'Units allotted', PAID: o.pay === 'transfer' ? 'Transferred' : 'Paid out', REJECTED: 'Rejected' }[o.status]}</span>`;

  // ---------- bank mandate ----------
  MV.mandateCard = () => {
    const ms = M.mandates().filter((m) => m.status !== 'CANCELLED' && m.status !== 'REJECTED'), m = ms[0];
    return `<div class="card"><div class="card-h"><h3>${V.icon('wallet')} Bank mandate</h3>${m ? `<span class="badge ${m.status === 'ACTIVE' ? 'ok' : 'info'}">${m.status === 'ACTIVE' ? 'Active' : 'Waiting for bank'}</span>` : ''}</div>
      ${m ? `${dl('Type', m.mode)}${dl('Bank', m.bank)}${dl('Limit per debit', F.inr(m.limit, 0))}${m.umrn ? dl('Reference (UMRN)', `<span class="small">${m.umrn}</span>`) : ''}<p class="small muted" style="margin:8px 0">One mandate pays any number of SIPs, as long as the debits on one day stay within the limit. Cancelling a SIP does not cancel the mandate.</p><button class="btn sm" data-act="mfMdCancel" data-id="${m.id}">Cancel mandate</button>`
        : `<p class="small muted" style="margin-bottom:10px">Approve once in your bank or UPI app. After that every SIP instalment is collected from your bank on its date, with nothing for you to do. Without a mandate, SIPs are paid from your Vega balance and miss if it is short.</p><button class="btn primary sm" data-act="mfMdNew">Set up a mandate</button>`}</div>`;
  };
  V.actions.mfMdNew = () => V.modal.open(`${head('Set up a bank mandate', 'HDFC Bank ••4821 · your verified account')}<div class="stack">
      <div id="md-mode">${ui.seg([['UPI AutoPay', 'UPI AutoPay'], ['e-NACH', 'e-NACH']], 'UPI AutoPay', 'mfMdMode', 'full')}</div>
      <label class="fld">Most that can be debited at one time (₹)<input class="inp" id="md-limit" type="number" value="25000"></label>
      <div class="small muted" id="md-note">UPI AutoPay: approve with your UPI PIN, usually active in seconds. Up to ₹1,00,000 per debit for mutual funds.</div>
      ${ui.banner('info', 'The limit is a ceiling, not an amount. Only the SIPs you register are collected. Set it a little above your total monthly SIPs so that a step-up does not fail.', 'info')}
      <button class="btn primary" data-act="mfMdGo" data-mode="UPI AutoPay" id="md-go">Send to my bank for approval</button></div>`);
  V.actions.mfMdMode = (d) => { $('md-mode').innerHTML = ui.seg([['UPI AutoPay', 'UPI AutoPay'], ['e-NACH', 'e-NACH']], d.k, 'mfMdMode', 'full'); $('md-go').dataset.mode = d.k; $('md-note').textContent = d.k === 'UPI AutoPay' ? 'UPI AutoPay: approve with your UPI PIN, usually active in seconds. Up to ₹1,00,000 per debit for mutual funds.' : 'e-NACH: approve with net banking or debit card. Banks take 2 to 5 working days to register it. Up to ₹10,00,000 per debit, valid for up to 40 years.'; };
  V.actions.mfMdGo = (d) => { const r = M.addMandate({ mode: d.mode, limit: +$('md-limit').value }); if (!r.ok) { V.toast(esc(r.msg), 'bad'); return; } V.modal.close(); V.toast('<b>Mandate sent to your bank</b><br>You will be told as soon as it is active.', 'info'); V.app.refresh(); };
  V.actions.mfMdCancel = (d) => { const n = M.plans().filter((p) => p.on && p.pay === 'mandate').length; V.modal.open(`${head('Cancel the bank mandate?')}<p class="small" style="margin-bottom:12px">${n ? `<b>${n} plan${n > 1 ? 's are' : ' is'} paid by this mandate.</b> ${n > 1 ? 'They' : 'It'} will miss every instalment until a new mandate is set up, and stop after three misses.` : 'No plan uses this mandate at the moment.'}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-act="closeModal">Keep it</button><button class="btn danger" data-act="mfMdCancelGo" data-id="${d.id}">Cancel mandate</button></div>`); };
  V.actions.mfMdCancelGo = (d) => { M.cancelMandate(d.id); V.modal.close(); V.app.refresh(); V.toast('Mandate cancelled', 'info'); };

  // ---------- your funds ----------
  MV.mine = () => {
    if (!V.state.mf.length) return '';
    const tot = S.mfVal(), inv = S.mfInv();
    return `<div class="card"><div class="card-h"><h3>Your funds</h3><span class="small muted">${F.inr(tot, 0)} · ${ui.pl(tot - inv, 0)}</span></div>${V.state.mf.map((m) => { const f = M.fund(m.id), val = m.units * f.nav; return `<div class="li" style="flex-wrap:wrap"><div class="t" style="min-width:150px"><b>${esc(f.n)}</b><small>${f.cat} · Direct · ${F.num(m.units, 3)} units${f.lock ? ' · 3-year lock-in' : ''}</small></div><div class="r"><b>${F.inr(val, 0)}</b><br><small>${ui.pl(val - m.invested, 0)}</small></div><div class="row" style="gap:6px"><button class="btn xs primary" data-act="invMf" data-id="${f.id}" data-tab="one">Invest</button><button class="btn xs" data-act="invMf" data-id="${f.id}" data-tab="out">Withdraw</button><button class="btn xs" data-act="invMf" data-id="${f.id}" data-tab="swp">SWP</button><button class="btn xs" data-act="invMf" data-id="${f.id}" data-tab="move">Transfer</button></div></div>`; }).join('')}</div>`;
  };

  // ---------- fund sheet ----------
  function info() {
    const f = M.fund(sh.id), nd = M.navDate(f), md = M.mandate(), amt = +sh.amt || 0;
    if (sh.tab === 'one') { const stamp = amt * 0.00005; return `${dl('Paid from', `Vega balance (${F.inr(Math.max(0, S.avail()), 0)} available)`)}${dl('Price date (NAV)', `${M.dl(nd)} · order before ${f.cut} on a working day gets that day's NAV`)}${dl('Units in your account by', M.dl(M.allotDate(f, nd)))}${dl('Stamp duty (0.005%)', F.inr(stamp))}${dl('Units, at the last NAV of ' + F.num(f.nav), amt ? ((amt - stamp) / f.nav).toFixed(3) : '—')}${dl('If you leave early', f.lock ? 'Locked for 3 years from each purchase' : f.load ? `${f.load.p}% exit load within ${f.load.d} days` : 'No exit load')}`; }
    if (sh.tab === 'sip') { const per = { W: 52, M: 12, Q: 4 }[sh.freq], yr = amt * per, when = sh.freq === 'W' ? 'every ' + WD[sh.day] : `on day ${sh.day} of ${sh.freq === 'Q' ? 'every third month' : 'each month'}`;
      return `${dl('Collected', when + (sh.now ? ', starting with one instalment today' : ''))}${dl('Paid by', sh.pay === 'mandate' ? (md ? `${md.mode} · ${md.bank}` : '<span class="down">No active mandate yet</span>') : 'Vega balance on the day')}${dl('A year of instalments', F.inr(yr, 0))}${sh.step ? dl(`After the yearly ${sh.step}% raise`, F.inr(Math.round((amt * (1 + sh.step / 100)) / 100) * 100, 0) + ' an instalment in year 2') : ''}${dl('If an instalment cannot be collected', 'It is missed, not retried. Three misses in a row cancel the plan.')}${sh.pay === 'mandate' && md && amt > md.limit ? ui.banner('warn', `Your mandate allows up to ${F.inr(md.limit, 0)} per debit.`, 'shield') : ''}`; }
    const c = M.calc(sh.id, sh.all ? { all: true } : { amt }), val = M.value(sh.id);
    if (!c) return ui.banner('warn', f.lock ? 'All your units in this fund are still inside the three-year lock-in.' : 'You hold no units of this fund.', 'shield');
    const tax = f.tax === 'debt' ? `Gain of ${F.inr(Math.max(0, c.slab), 0)} is added to your income and taxed at your slab rate` : `${c.st > 0 ? `Short-term gain ${F.inr(c.st, 0)} at 20%. ` : ''}${c.lt > 0 ? `Long-term gain ${F.inr(c.lt, 0)} at 12.5%${f.tax === 'equity' ? ' above ₹1.25 lakh a year' : ''}. ` : ''}${c.slab > 0 ? `Gain of ${F.inr(c.slab, 0)} at your slab rate. ` : ''}${c.st <= 0 && c.lt <= 0 && c.slab <= 0 ? 'No gain on these units. ' : ''}Estimated tax ${F.inr(c.tax, 0)}`;
    const sale = `${dl('Units sold, oldest first', c.units.toFixed(3) + ' of ' + M.hold(sh.id).units.toFixed(3))}${dl('Value at the last NAV', F.inr(c.gross, 0))}${dl('Exit load', c.load ? F.inr(c.load) : 'None', c.load ? 'down' : '')}${c.stt ? dl('STT (0.001%)', F.inr(c.stt)) : ''}`;
    if (sh.tab === 'out') { const cap = Math.min(50000, val * 0.9); return `${sale}${dl('You receive', F.inr(c.net, 0), 'up')}${dl('Paid to', 'HDFC Bank ••4821, directly from the fund house')}${dl('In your bank by', sh.instant && f.liquid ? 'Within 30 minutes' : `${M.dl(M.payDate(f, M.navDate(f)))} (${f.payDays} working day${f.payDays > 1 ? 's' : ''} after the NAV date)`)}${dl('Tax', tax)}${sh.instant && c.gross > cap ? ui.banner('warn', `Instant withdrawal is limited to ${F.inr(cap, 0)} a day for this fund.`, 'shield') : ''}`; }
    if (sh.tab === 'swp') { const per = sh.freq === 'Q' ? 4 : 12, g = Math.min(12, Math.max(4, f.r3)) / 100 / per; let v = val, n = 0; while (v > 0 && n < 600) { v = v * (1 + g) - amt; n++; } const rate = val ? ((amt * per) / val) * 100 : 0;
      return `${dl('Fund value now', F.inr(val, 0))}${dl('You withdraw', `${F.inr(amt * per, 0)} a year (${rate.toFixed(1)}% of the fund)`)}${dl(`If the fund earns ${(g * per * 100).toFixed(0)}% a year`, n >= 600 ? 'The money is never used up' : `The money lasts about ${n >= per * 2 ? (n / per).toFixed(1) + ' years' : n + ' instalments'}`, n >= 600 ? 'up' : n < per * 10 ? 'down' : '')}${dl('First instalment', `${F.inr(Math.min(amt, c.net), 0)} to your bank; ${tax.toLowerCase()}`)}${dl('Each instalment', 'Sells the oldest units first. Only the gain in those units is taxed, not the whole amount.')}`; }
    const t = M.fund(sh.to), same = t && t.amc === f.amc;
    return `${sale}${dl('Moves into', t ? esc(t.n) : '—')}${dl('How it moves', same ? 'Inside the same fund house, in one step' : md ? 'Different fund houses: paid to your bank, then bought from your bank by mandate 1 to 2 days later' : '<span class="down">Different fund houses need an active bank mandate</span>')}${dl('Tax', 'Every transfer is a sale. ' + tax)}${sh.mode === 'stp' && !sh.all ? dl('Plan', `${F.inr(amt, 0)} ${sh.freq === 'W' ? 'every ' + WD[sh.day] : 'on day ' + sh.day + ' each month'}, ${sh.n} times (${F.inr(amt * sh.n, 0)} in all)`) : ''}`;
  }
  function sheet() {
    const f = M.fund(sh.id), held = !!M.hold(sh.id), md = M.mandate(), pend = M.mandates().some((m) => m.status === 'PENDING');
    const tabs = [['one', 'One-time'], ['sip', 'SIP']].concat(held ? [['out', 'Withdraw'], ['swp', 'SWP'], ['move', 'Transfer']] : []); if (!tabs.some((t) => t[0] === sh.tab)) sh.tab = 'one';
    const amtF = (label, min) => `<label class="fld">${label}<input class="inp" id="mfs-amt" type="number" min="${min}" value="${sh.amt}" data-inp="mfsInp" data-f="amt" ${sh.all ? 'disabled' : ''}></label>`;
    const dayF = () => (sh.freq === 'W' ? `<label class="fld">Day<select class="inp" data-chg="mfsSel" data-f="day">${[1, 2, 3, 4, 5].map((x) => `<option value="${x}" ${+sh.day === x ? 'selected' : ''}>${WD[x]}</option>`).join('')}</select></label>` : `<label class="fld">Date<select class="inp" data-chg="mfsSel" data-f="day">${[1, 5, 7, 10, 15, 20, 25, 28].map((x) => `<option ${+sh.day === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`);
    const row = (t, s, k) => `<div class="row sp" style="gap:12px"><div><b>${t}</b><br><small class="muted" style="white-space:normal">${s}</small></div>${ui.sw(sh[k], 'mfsTgl', `data-f="${k}" aria-label="${t}"`)}</div>`;
    let body, go;
    if (sh.tab === 'one') { body = amtF(`Amount (₹) · minimum ${F.inr(f.minL, 0)}`, f.minL); go = ['Invest now', 'mfsOne']; }
    else if (sh.tab === 'sip') {
      body = `<div class="g2">${amtF(`Each instalment (₹) · minimum ${F.inr(f.minS, 0)}`, f.minS)}<label class="fld">How often<select class="inp" data-chg="mfsSel" data-f="freq">${[['M', 'Monthly'], ['W', 'Weekly'], ['Q', 'Quarterly']].map(([k, l]) => `<option value="${k}" ${sh.freq === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>${dayF()}<label class="fld">Runs for<select class="inp" data-chg="mfsSel" data-f="total">${[[0, 'Until I stop it'], [12, '12 instalments'], [36, '36 instalments'], [60, '60 instalments'], [120, '120 instalments']].map(([k, l]) => `<option value="${k}" ${+sh.total === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
        <div><small class="muted">Paid by</small>${ui.seg([['mandate', 'Bank mandate (XSIP)'], ['balance', 'Vega balance']], sh.pay, 'mfsPay', 'full')}</div>
        ${sh.pay === 'mandate' && !md ? ui.banner('info', pend ? 'Your mandate is waiting for the bank. You can start the SIP as soon as it is active.' : 'An XSIP is collected from your bank on each date with nothing for you to do. It needs a one-time bank mandate. <button class="btn xs primary" data-act="mfMdNew" style="margin-left:6px">Set up a mandate</button>', 'wallet') : ''}
        ${row(`Raise it ${sh.step || 10}% every year`, 'Small yearly raises are the biggest driver of the final amount.', 'stepOn')}${row('First instalment today', 'Otherwise the first one is collected on the next date.', 'now')}`;
      go = ['Start SIP', 'mfsSip'];
    } else if (sh.tab === 'out') { body = `${amtF('Amount to withdraw (₹)', 1)}${row('Withdraw everything', 'Sells all units that are free to sell.', 'all')}${f.liquid ? row('Instant withdrawal', 'To your bank within 30 minutes, up to ₹50,000 or 90% of the fund a day.', 'instant') : ''}`; go = ['Withdraw', 'mfsOut']; }
    else if (sh.tab === 'swp') { body = `<div class="g2">${amtF('Each withdrawal (₹)', 500)}<label class="fld">How often<select class="inp" data-chg="mfsSel" data-f="freq">${[['M', 'Monthly'], ['Q', 'Quarterly']].map(([k, l]) => `<option value="${k}" ${sh.freq === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>${dayF()}</div>${row('First withdrawal today', 'Otherwise the first one is on the next date.', 'now')}`; go = ['Start SWP', 'mfsSwp']; }
    else {
      const others = V.FUNDS.filter((x) => x.id !== f.id).sort((a, b) => (b.amc === f.amc) - (a.amc === f.amc) || a.n.localeCompare(b.n)); if (!sh.to || sh.to === f.id) sh.to = others[0].id;
      body = `<label class="fld">Move into<select class="inp" data-chg="mfsSel" data-f="to">${others.map((x) => `<option value="${x.id}" ${sh.to === x.id ? 'selected' : ''}>${esc(x.n)}${x.amc === f.amc ? ' · same fund house' : ''}</option>`).join('')}</select></label>
        ${ui.seg([['stp', 'In instalments (STP)'], ['switch', 'All at once (switch)']], sh.mode, 'mfsMode', 'full')}
        ${sh.mode === 'stp' ? `<div class="g2">${amtF('Each transfer (₹)', 500)}<label class="fld">How often<select class="inp" data-chg="mfsSel" data-f="freq">${[['W', 'Weekly'], ['M', 'Monthly']].map(([k, l]) => `<option value="${k}" ${sh.freq === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>${dayF()}<label class="fld">How many times<select class="inp" data-chg="mfsSel" data-f="n">${[6, 12, 24, 36].map((x) => `<option ${+sh.n === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>${row('First transfer today', 'Otherwise the first one is on the next date.', 'now')}` : `${amtF('Amount to move (₹)', 1)}${row('Move everything', 'Moves all units that are free to sell.', 'all')}`}`;
      go = [sh.mode === 'stp' ? 'Start STP' : 'Switch now', 'mfsMove'];
    }
    return `${head(esc(f.n), `${f.cat} · Direct plan · ${f.amc} Mutual Fund · registrar ${f.rta}`)}<div class="stack">
      <div class="kv"><div><small>3-year return</small><b>${F.pct(f.r3, 1)}</b></div><div><small>Yearly fee</small><b>${f.er}%</b></div><div><small>Risk</small><b>${f.risk}</b></div><div><small>You hold</small><b>${held ? F.inr(M.value(f.id), 0) : '—'}</b></div></div>
      ${ui.seg(tabs, sh.tab, 'mfsTab', 'full')}${body}
      <div class="card flat" style="padding:12px" id="mfs-info">${info()}</div>
      <button class="btn primary" data-act="${go[1]}" id="mfs-go">${go[0]}</button>
      <div class="small muted">Fictional scheme and NAV. Mutual fund investments are subject to market risks; read the scheme documents before investing.</div></div>`;
  }
  const open = () => V.modal.open(sheet());
  V.actions.invMf = (d) => { const f = M.fund(d.id); Object.assign(sh, { id: d.id, tab: d.tab || 'one', amt: d.tab === 'swp' ? 5000 : d.tab === 'out' || d.tab === 'move' ? Math.max(1000, Math.round(M.value(d.id) / 12 / 500) * 500) : 5000, freq: 'M', day: 5, pay: M.mandate() ? 'mandate' : 'balance', stepOn: true, total: 0, now: true, all: false, instant: false, to: '', mode: f.liquid ? 'stp' : 'switch', n: 12 }); open(); };
  V.actions.mfsTab = (d) => { sh.tab = d.k; sh.all = false; sh.freq = sh.tab === 'move' ? 'W' : 'M'; sh.day = sh.freq === 'W' ? 1 : 5; open(); };
  V.actions.mfsInp = (d, el) => { sh[d.f] = +el.value; const i = $('mfs-info'); if (i) i.innerHTML = info(); };
  V.actions.mfsSel = (d, el) => { sh[d.f] = d.f === 'freq' || d.f === 'to' ? el.value : +el.value; if (d.f === 'freq') sh.day = sh.freq === 'W' ? 1 : 5; open(); };
  V.actions.mfsTgl = (d) => { sh[d.f] = !sh[d.f]; open(); };
  V.actions.mfsPay = (d) => { sh.pay = d.k; open(); };
  V.actions.mfsMode = (d) => { sh.mode = d.k; sh.all = false; open(); };
  const done = (to, msg) => { V.modal.close(); if (msg) V.toast(msg, 'ok'); if (location.hash === '#/' + to) V.app.refresh(); else location.hash = '#/' + to; };
  const bad = (r) => V.toast(esc(r.msg), 'bad');
  V.actions.mfsOne = () => { const f = M.fund(sh.id), r = M.buy({ fund: sh.id, amt: +sh.amt, src: 'One-time' }); if (!r.ok) return bad(r); done('invest/mford', `<b>Order placed</b><br>${F.inr(+sh.amt, 0)} in ${esc(f.n)}. NAV of ${M.dl(r.navDate)}; units by ${M.dl(r.allot)}.`); };
  V.actions.mfsSip = () => {
    const f = M.fund(sh.id), amt = +sh.amt; if (!(amt >= f.minS)) return bad({ msg: `Minimum instalment for this fund is ${F.inr(f.minS, 0)}.` });
    const r = M.addPlan({ kind: 'MF', type: 'SIP', ref: sh.id, amt, freq: sh.freq, day: +sh.day, pay: sh.pay, stepUp: sh.stepOn ? sh.step || 10 : 0, total: +sh.total }); if (!r.ok) return bad(r);
    if (sh.now) M.run(r.p, true);
    done('invest/sips', `<b>${sh.pay === 'mandate' ? 'XSIP' : 'SIP'} started</b><br>${F.inr(amt, 0)} ${M.FREQ[sh.freq].toLowerCase()} into ${esc(f.n)}. Next on ${M.dl(r.p.next)}.`);
  };
  V.actions.mfsOut = () => { const r = M.sell({ fund: sh.id, amt: +sh.amt, all: sh.all, instant: sh.instant && M.fund(sh.id).liquid, src: 'Redemption' }); if (!r.ok) return bad(r); done('invest/mford', `<b>Withdrawal placed</b><br>${F.inr(r.net, 0)} to your bank ${sh.instant && M.fund(sh.id).liquid ? 'within 30 minutes' : 'by ' + M.dl(r.payDate)}.`); };
  V.actions.mfsSwp = () => { const amt = +sh.amt; if (!(amt >= 500)) return bad({ msg: 'Minimum withdrawal is ₹500.' }); if (!M.calc(sh.id, { amt })) return bad({ msg: 'There are no units free to withdraw in this fund.' }); const r = M.addPlan({ kind: 'MF', type: 'SWP', ref: sh.id, amt, freq: sh.freq, day: +sh.day, pay: 'bank' }); if (!r.ok) return bad(r); if (sh.now) M.run(r.p, true); done('invest/sips', `<b>SWP started</b><br>${F.inr(amt, 0)} ${M.FREQ[sh.freq].toLowerCase()} to your bank. Next on ${M.dl(r.p.next)}.`); };
  V.actions.mfsMove = () => {
    const a = M.fund(sh.id), b = M.fund(sh.to), amt = +sh.amt;
    if (a.amc !== b.amc && !M.mandate()) return bad({ msg: 'Moving between two fund houses needs an active bank mandate. Set one up first.' });
    if (sh.mode === 'switch') { const r = M.transfer({ from: sh.id, to: sh.to, amt, all: sh.all, src: 'Switch' }); if (!r.ok) return bad(r); return done('invest/mford', `<b>Switch placed</b><br>${F.inr(r.out.net, 0)} from ${esc(a.n)} into ${esc(b.n)}.`); }
    if (!(amt >= 500)) return bad({ msg: 'Minimum transfer is ₹500.' }); if (!M.calc(sh.id, { amt })) return bad({ msg: 'There are no units free to transfer in this fund.' });
    const r = M.addPlan({ kind: 'MF', type: 'STP', ref: sh.id, to: sh.to, amt, freq: sh.freq, day: +sh.day, pay: 'transfer', total: +sh.n }); if (!r.ok) return bad(r); if (sh.now) M.run(r.p, true);
    done('invest/sips', `<b>STP started</b><br>${F.inr(amt, 0)} ${M.FREQ[sh.freq].toLowerCase()} from ${esc(a.n)} into ${esc(b.n)}, ${sh.n} times.`);
  };

  // ---------- plans ----------
  const ss = { by: 'amt', freq: 'M', pay: 'balance' };
  function planRow(p) {
    const k = M.kindName(p), paused = M.paused(p), state = p.cancelled ? ['bad', 'Cancelled'] : p.ended ? ['', 'Finished'] : !p.on ? ['warn', 'Stopped'] : paused ? ['warn', 'Paused'] : p.fails ? ['warn', `${p.fails} missed`] : ['ok', 'Active'];
    const what = p.kind === 'STK' && p.by === 'qty' ? `${p.qty} share${p.qty > 1 ? 's' : ''}` : F.inr(p.amt, 0), paid = p.type === 'SWP' ? 'to your bank' : p.type === 'STP' ? 'between funds' : p.pay === 'mandate' ? 'from your bank' : 'from Vega balance', h = p.hist[0];
    return `<div class="li" style="flex-wrap:wrap;align-items:flex-start"><div class="avatar" style="font-size:10px">${k === 'Stock SIP' ? p.ref.slice(0, 3) : k}</div><div class="t" style="min-width:170px"><b style="white-space:normal">${esc(M.planName(p))}${p.to ? ' → ' + esc(M.fund(p.to).n) : ''}</b><small style="white-space:normal">${what} ${M.FREQ[p.freq].toLowerCase()} · ${paid}${p.stepUp ? ` · +${p.stepUp}% a year` : ''}${p.total ? ` · ${p.done} of ${p.total} done` : p.done ? ` · ${p.done} done` : ''}</small><small style="white-space:normal">${p.cancelled ? esc(p.cancelled) : p.ended ? esc(p.ended) : paused ? 'Resumes after ' + M.dl(p.pauseUntil) : p.skip ? `Skipping ${M.dl(p.next)}` : 'Next ' + M.dl(p.next)}${h ? ` · last: ${h.ok ? '' : 'missed, '}${esc(h.note)}` : ''}</small></div>
      <div class="row wrap" style="gap:6px;justify-content:flex-end"><span class="badge ${state[0]}">${state[1]}</span>${p.on && !paused ? `<button class="btn xs" data-act="mfpRun" data-s="${p.sid}" title="Prototype shortcut: runs the next instalment now">Run now</button><button class="btn xs" data-act="mfpPause" data-s="${p.sid}">Pause</button><button class="btn xs" data-act="mfpSkip" data-s="${p.sid}">${p.skip ? 'Unskip' : 'Skip next'}</button>` : p.ended ? '' : `<button class="btn xs primary" data-act="mfpResume" data-s="${p.sid}">${p.cancelled ? 'Restart' : 'Resume'}</button>`}<button class="iconbtn" data-act="mfpDel" data-s="${p.sid}" aria-label="Cancel this plan">${V.icon('trash', 15)}</button></div></div>`;
  }
  MV.plans = () => {
    const ps = M.plans(), act = ps.filter((p) => p.on && !M.paused(p)), per = (p) => ({ D: 21, W: 4.33, M: 1, Q: 1 / 3 }[p.freq]), out = V.sum(act.filter((p) => p.type === 'SIP'), (p) => (p.amt || p.qty * V.mkt.q(p.ref).ltp) * per(p)), inn = V.sum(act.filter((p) => p.type === 'SWP'), (p) => p.amt * per(p));
    const grp = (t, list) => (list.length ? `<div class="small muted" style="margin:10px 0 2px;text-transform:uppercase;letter-spacing:.04em">${t}</div>${list.map(planRow).join('')}` : '');
    return `<div class="g21"><div class="stack"><div class="g3"><div class="card">${ui.kpi('Invested each month', F.inr(out, 0), act.filter((p) => p.type === 'SIP').length + ' active SIPs')}</div><div class="card">${ui.kpi('Withdrawn each month', F.inr(inn, 0), act.filter((p) => p.type === 'SWP').length + ' active SWPs')}</div><div class="card">${ui.kpi('Transfers running', act.filter((p) => p.type === 'STP').length, 'STPs between funds')}</div></div>
        <div class="card"><div class="card-h"><h3>Your plans</h3><span class="small muted">Run now is a prototype shortcut</span></div>${ps.length ? grp('Fund SIPs', ps.filter((p) => p.kind === 'MF' && p.type === 'SIP')) + grp('Stock SIPs', ps.filter((p) => p.kind === 'STK')) + grp('Transfers (STP)', ps.filter((p) => p.type === 'STP')) + grp('Withdrawals (SWP)', ps.filter((p) => p.type === 'SWP')) : ui.empty('No plans yet', '<br><span class="small">Start a SIP from Mutual funds, a stock SIP here, or an SWP or STP from a fund you hold.</span>')}</div>
        ${ui.banner('info', '<b>Pause, don\'t cancel.</b> Stopping a SIP during a fall locks in the worst moment to stop buying. Pausing keeps the plan, and it restarts by itself.', 'clock')}</div>
      <div class="stack">${MV.mandateCard()}
        <div class="card"><div class="card-h"><h3>Add a stock SIP</h3></div><div class="stack s">
          <label class="fld">Stock<select class="inp" id="ss-sym">${V.STOCKS.filter((x) => !x.idx).map((x) => `<option value="${x.s}">${x.s} · ${F.num(V.mkt.q(x.s).ltp)}</option>`).join('')}</select></label>
          ${ui.seg([['amt', 'By amount'], ['qty', 'By quantity']], ss.by, 'ssBy', 'full')}
          <div class="g2"><label class="fld">${ss.by === 'amt' ? 'Amount each time (₹)' : 'Shares each time'}<input class="inp" id="ss-amt" type="number" value="${ss.by === 'amt' ? 5000 : 1}"></label><label class="fld">How often<select class="inp" id="ss-freq">${[['M', 'Monthly'], ['W', 'Weekly'], ['D', 'Every trading day']].map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label></div>
          <div><small class="muted">Paid by</small>${ui.seg([['balance', 'Vega balance'], ['mandate', 'Bank mandate']], ss.pay, 'ssPay', 'full')}</div>
          <div class="small muted">${ss.by === 'amt' ? 'Buys as many whole shares as the amount covers; the rest stays in your balance.' : 'Buys exactly this many shares each time, whatever the price.'} ${ss.pay === 'mandate' ? 'The shortfall is pulled from your bank by mandate just before the order.' : 'If the balance is short that day, the instalment is missed, not retried.'} Orders go at the market price as delivery buys.</div>
          <button class="btn primary" data-act="invSipAdd">Start stock SIP</button></div></div></div></div>`;
  };
  const P = (d) => M.plans().find((p) => p.sid === d.s);
  V.actions.ssBy = (d) => { ss.by = d.k; V.app.refresh(); }; V.actions.ssPay = (d) => { ss.pay = d.k; V.app.refresh(); };
  V.actions.invSipAdd = () => { const v = +$('ss-amt').value, sym = $('ss-sym').value, freq = $('ss-freq').value; if (ss.by === 'amt' ? !(v >= 100) : !(v >= 1)) return bad({ msg: ss.by === 'amt' ? 'Minimum is ₹100.' : 'Enter at least 1 share.' }); const r = M.addPlan(Object.assign({ kind: 'STK', type: 'SIP', ref: sym, freq, day: freq === 'W' ? 1 : 5, pay: ss.pay, by: ss.by, stepUp: 0 }, ss.by === 'amt' ? { amt: v } : { qty: Math.floor(v), amt: 0 })); if (!r.ok) return bad(r); V.app.refresh(); V.toast(`<b>Stock SIP started</b><br>${esc(sym)} ${M.FREQ[freq].toLowerCase()}. First order on ${M.dl(r.p.next)}.`, 'ok'); };
  V.actions.mfpRun = (d) => { const p = P(d), r = M.run(p, true); V.app.refresh(); if (r.ok) V.toast(`<b>Instalment placed</b><br>${esc(M.planName(p))}`, 'ok'); };
  V.actions.mfpSkip = (d) => { const p = P(d); p.skip = p.skip ? 0 : 1; S.save(); V.app.refresh(); };
  V.actions.mfpPause = (d) => V.modal.open(`${head('Pause this plan', esc(M.planName(P(d))))}<p class="small muted" style="margin-bottom:12px">No instalments are collected while it is paused. It restarts by itself afterwards. Fund houses allow pauses of one to six months.</p><div class="row wrap">${[1, 2, 3, 6].map((m) => `<button class="btn" data-act="mfpPauseGo" data-s="${d.s}" data-m="${m}">${m} month${m > 1 ? 's' : ''}</button>`).join('')}</div>`);
  V.actions.mfpPauseGo = (d) => { M.pause(P(d), +d.m); V.modal.close(); V.app.refresh(); V.toast('Plan paused', 'info'); };
  V.actions.mfpResume = (d) => { M.resume(P(d)); V.app.refresh(); V.toast('Plan is active again', 'ok'); };
  V.actions.mfpDel = (d) => { const p = P(d); V.modal.open(`${head('Cancel this plan?', esc(M.planName(p)))}<p class="small" style="margin-bottom:12px">${p.type === 'SIP' && p.on ? 'A pause keeps the plan and restarts by itself. Cancelling stops it for good; an instalment already due in the next two working days may still be collected.' : 'This removes the plan. Units you hold are not affected.'}</p><div class="row wrap" style="justify-content:flex-end">${p.type === 'SIP' && p.on && !M.paused(p) ? `<button class="btn primary" data-act="mfpPause" data-s="${p.sid}">Pause instead</button>` : ''}<button class="btn" data-act="closeModal">Keep it</button><button class="btn danger" data-act="mfpDelGo" data-s="${p.sid}">Cancel plan</button></div>`); };
  V.actions.mfpDelGo = (d) => { M.cancel(P(d)); V.modal.close(); V.app.refresh(); V.toast('Plan cancelled', 'info'); };

  // ---------- fund orders ----------
  MV.orders = () => {
    const os = V.state.mfo || [];
    return `<div class="card"><div class="card-h"><h3>Fund orders</h3><span class="small muted">Tap an order to follow it through the exchange and the registrar</span></div>${os.length ? `<div class="tblwrap"><table class="tbl"><thead><tr><th>Placed</th><th>Fund</th><th>Type</th><th class="r">Amount</th><th class="r">Units</th><th>NAV date</th><th>Status</th></tr></thead><tbody>${os.map((o) => `<tr data-act="mfoTrack" data-id="${o.id}" style="cursor:pointer"><td>${F.date(o.ts)} ${F.time(o.ts)}</td><td><b>${esc(o.name)}</b></td><td>${esc(o.src)}</td><td class="r">${F.inr(o.type === 'BUY' ? o.amt : o.net, 0)}</td><td class="r">${o.units.toFixed(3)}</td><td>${M.dl(o.navDate)}</td><td>${stBadge(o)}<small style="white-space:normal">${o.status === 'REJECTED' ? esc(o.why || '') : o.type === 'BUY' ? 'Units by ' + M.dl(o.allot) : o.pay === 'transfer' ? 'Into the other fund' : o.instant ? 'Bank within 30 minutes' : 'Bank by ' + M.dl(o.allot)}</small></td></tr>`).join('')}</tbody></table></div>` : ui.empty('No fund orders yet', '<br><span class="small">One-time purchases, SIP instalments, withdrawals and transfers appear here with their status.</span>')}</div>`;
  };
  V.actions.mfoTrack = (d) => {
    const o = (V.state.mfo || []).find((x) => x.id === d.id), t = VB.state().traces.find((x) => x.ref === d.id); if (!o) return;
    if (!t) { V.toast('Tracking is no longer stored for this order.', 'info'); return; }
    const fail = t.hops.find((h) => h.st === 'fail');
    V.modal.open(`${head('Track fund order', esc(o.src + ' · ' + o.name))}${fail ? ui.banner('warn', `<b>Not completed.</b> ${esc(fail.note)}`, 'shield') : ''}
      <div class="track">${t.hops.map((h) => `<div class="trk ${h.st === 'fail' ? 'stop' : h.st === 'wait' && o.status === 'PENDING' ? '' : 'done'}"><i>${h.st === 'fail' ? '!' : V.icon('check', 12)}</i><div><b>${esc(h.step)}</b><small style="white-space:normal">${F.time(h.ts)} · ${esc(VB.SYS[h.sys] || h.sys)}${h.note ? ' · ' + esc(h.note) : ''}</small></div></div>`).join('')}</div>
      <div class="small muted" style="margin:10px 0">In real life the registrar allots units after the day's NAV is declared, so this takes one to two working days. The prototype completes it in a few seconds. Reference ${t.id}${o.xref ? ' · exchange order ' + o.xref : ''}.</div>
      <button class="btn block" data-act="supNew" data-o="${esc(o.id)}">Ask support about this order</button>`);
  };
})();
