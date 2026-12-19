/* Vega Console — framework: shell, router, roles, maker-checker, shared widgets */
(function () {
  const $ = (s) => document.querySelector(s), F = V.fmt, esc = V.esc;
  const K = (window.K = { views: {}, actions: {}, cur: { name: 'control', p: [] }, reveal: {} });

  // ---------- staff, roles, permissions ----------
  const ME = 'vega.console.me';
  K.me = () => VB.seed.STAFF.find((u) => u.id === (localStorage.getItem(ME) || 'u1')) || VB.seed.STAFF[0];
  K.PERM = {
    'lead.edit': ['Sales'], 'comms.send': ['Sales', 'CX'], 'note.add': ['Sales', 'CX', 'Dealer', 'Ops', 'RMS', 'Compliance'], 'ticket.work': ['CX', 'Dealer'], 'credit.raise': ['CX'], 'dealer.order': ['Dealer'],
    'rms.act': ['RMS'], 'rms.rules': ['RMS'], 'payout.decide': ['Ops', 'Finance'], 'request.decide': ['Ops'], 'kyc.work': ['Ops'], 'recon.work': ['Ops', 'Finance'], 'alert.work': ['Compliance'], 'flags.set': ['RMS'], 'pii.reveal': ['CX', 'Ops', 'Compliance', 'Dealer'], 'report.export': ['Sales', 'CX', 'Ops', 'RMS', 'Compliance', 'Finance'],
  };
  K.can = (p) => K.me().role === 'Admin' || (K.PERM[p] || []).includes(K.me().role);
  K.gate = (p) => (K.can(p) ? '' : `disabled title="Your role (${K.me().role}) cannot do this"`);
  K.audit = (action, target, detail) => VB.tx((s) => VB.audit(s, `${K.me().name} (${K.me().role})`, action, target, detail));
  // every state-changing action type is tied to a permission and checked here, not only on the button
  const NEED = { 'client.status': ['rms.act'], 'seg.set': ['rms.act'], squareoff: ['rms.act'], 'sq.run': ['rms.act'], 'margin.set': ['rms.rules'], 'margin.scrip': ['rms.rules'], 'rms.set': ['rms.rules', 'payout.decide'], 'flag.set': ['flags.set'], payout: ['payout.decide'], request: ['request.decide'], 'mf.order': ['request.decide'], mandate: ['request.decide'], 'mf.set': ['request.decide'], credit: ['credit.raise'], dealer: ['dealer.order'], 'campaign.send': ['comms.send'], 'alert.set': ['alert.work'] };
  K.allowed = (type) => !NEED[type] || NEED[type].some(K.can);
  const deny = (label) => { K.toast(`<b>Not permitted</b><br>${esc(K.me().title)} cannot do this: ${esc(label)}`, 'bad'); VB.tx((s) => VB.audit(s, `${K.me().name} (${K.me().role})`, 'Blocked: no permission', 'Console', label)); return false; };
  // low-risk action: run now, write the audit entry
  K.run = (type, args, label, target = VB.CID) => K.allowed(type) ? VB.tx((s) => { VB.exec(s, type, args, K.me().name); VB.audit(s, `${K.me().name} (${K.me().role})`, label, target, JSON.stringify(args)); return true; }) : deny(label);
  // high-risk action: needs a second person with one of the checker roles
  K.mc = (type, args, label, checkers, why = '') => { if (!K.allowed(type)) return deny(label); VB.tx((s) => { s.approvals.unshift({ id: VB.id(s, 'MC'), ts: Date.now(), type, args, label, why, checkers, maker: K.me().id, makerName: K.me().name, status: 'PENDING' }); VB.audit(s, `${K.me().name} (${K.me().role})`, 'Raised for approval: ' + label, VB.CID, why); }); K.toast(`<b>Sent for approval</b><br>${esc(label)}. A second person (${checkers.join(' or ')}) must approve it under Approvals.`, 'info'); };

  // ---------- navigation ----------
  const ALL = ['Admin', 'Sales', 'CX', 'Dealer', 'Ops', 'RMS', 'Compliance', 'Finance'];
  K.NAV = [
    ['Overview', [['control', 'Mission control', 'bolt', ALL], ['journey', 'Customer journey', 'trend', ALL]]],
    ['CRM and sales', [['clients', 'Customers', 'users', ALL], ['leads', 'Sales pipeline', 'target', ['Admin', 'Sales']], ['comms', 'Campaigns and messages', 'send', ['Admin', 'Sales', 'CX', 'Compliance']]]],
    ['Customer service', [['desk', 'Service desk', 'info', ['Admin', 'CX', 'Dealer', 'Ops']], ['complaints', 'Complaints register', 'shield', ['Admin', 'CX', 'Compliance']], ['dealer', 'Call and trade', 'edit', ['Admin', 'Dealer', 'CX']]]],
    ['Trading operations', [['oms', 'Order flow (OMS)', 'orders', ['Admin', 'Dealer', 'RMS', 'Ops', 'CX']], ['rms', 'Risk (RMS)', 'shield', ['Admin', 'RMS', 'Dealer']], ['sqdesk', 'Margin and square-off', 'clock', ['Admin', 'RMS', 'Dealer', 'CX']], ['mtfbook', 'MTF book', 'layers', ['Admin', 'RMS', 'Finance']], ['comdesk', 'Commodities desk', 'globe', ['Admin', 'RMS', 'Dealer', 'Ops']]]],
    ['Back office', [['trades', 'Trades and settlement', 'list', ['Admin', 'Ops', 'Finance', 'CX']], ['payouts', 'Funds and payouts', 'wallet', ['Admin', 'Ops', 'Finance', 'CX']], ['mfdesk', 'Mutual funds desk', 'sprout', ['Admin', 'Ops', 'Finance', 'CX', 'Compliance']], ['ledger', 'Ledger', 'book', ['Admin', 'Ops', 'Finance', 'CX']], ['recon', 'Reconciliation', 'check', ['Admin', 'Ops', 'Finance']], ['accounts', 'Account operations', 'user', ['Admin', 'Ops', 'CX', 'Compliance']], ['corp', 'Corporate actions and IPO', 'star', ['Admin', 'Ops']]]],
    ['Control', [['surv', 'Surveillance', 'search', ['Admin', 'Compliance', 'RMS']], ['approvals', 'Approvals', 'lock', ALL], ['audit', 'Audit trail', 'clock', ['Admin', 'Compliance']], ['regcal', 'Regulatory calendar', 'target', ['Admin', 'Compliance', 'Ops', 'RMS', 'Finance', 'CX']]]],
    ['Insight', [['mis', 'Business dashboard', 'pie', ['Admin', 'Finance', 'Sales', 'CX', 'RMS', 'Ops', 'Compliance']], ['reports', 'Reports', 'download', ALL], ['firmpnl', 'Profit and loss', 'target', ['Admin', 'Finance', 'Compliance', 'RMS']], ['revenue', 'Revenue quality', 'calc', ['Admin', 'Finance', 'Compliance']]]],
    ['Admin', [['flags', 'Switches and incidents', 'tools', ['Admin', 'RMS']], ['health', 'System health', 'spark', ['Admin', 'RMS', 'Ops']], ['access', 'Roles and access', 'users', ['Admin', 'Compliance']], ['about', 'How it fits together', 'globe', ALL]]],
  ];
  const allowed = (name) => { for (const [, items] of K.NAV) for (const it of items) if (it[0] === name) return it[3].includes(K.me().role); return true; };

  K.shell = () => {
    const me = K.me(), s = VB.state(), on = VB.snap.online(), pend = s.approvals.filter((a) => a.status === 'PENDING').length, tk = s.tickets.filter((t) => t.status === 'OPEN').length, po = s.payouts.filter((p) => p.status === 'PENDING').length, al = s.alerts.filter((a) => a.status === 'OPEN').length;
    const cnt = { approvals: pend, desk: tk, payouts: po, surv: al };
    $('#kside').innerHTML = `<div class="brand"><i>V</i>Vega<small>CONSOLE</small></div>` + K.NAV.map(([g, items]) => { const vis = items.filter((it) => it[3].includes(me.role)); return vis.length ? `<div class="kgrp">${g}</div>` + vis.map(([k, l, ic]) => `<button class="nav ${K.cur.name === k || (k === 'clients' && K.cur.name === 'c360') || (k === 'desk' && K.cur.name === 'ticket') ? 'on' : ''}" data-act="go" data-to="${k}">${V.icon(ic)}<span>${l}</span>${cnt[k] ? `<span class="tag hot">${cnt[k]}</span>` : ''}</button>`).join('') : ''; }).join('') + `<div class="side-note">Internal prototype. One live demo client; every other client, lead and ticket is generated sample data.</div>`;
    $('#ktop').innerHTML = `<button class="iconbtn only-m" data-act="kmenu" aria-label="Menu">${V.icon('more')}</button><div class="grow"><b id="ktitle"></b></div>
      <span class="pill ${on ? 'live' : ''}" title="Whether the customer app is open in this browser">${on ? '● Customer app online' : '○ Customer app not open'}</span>
      ${s.flags.incident ? `<span class="pill bad">Incident mode</span>` : ''}
      <a class="pill" href="${VB.env.app ? VB.env.app + '/' : '../'}" target="_blank" rel="noopener">Desktop app</a><a class="pill" href="${VB.env.mobile ? VB.env.mobile + '/mobile/' : '../mobile/'}" target="_blank" rel="noopener">Mobile app</a>
      <label class="pill who">${V.icon('user', 14)}<select data-chg="who" aria-label="Signed-in staff member">${VB.seed.STAFF.map((u) => `<option value="${u.id}" ${u.id === me.id ? 'selected' : ''}>${u.name} · ${u.role}</option>`).join('')}</select></label>
      <button class="iconbtn" data-act="theme" aria-label="Toggle theme">${V.icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button>`;
  };

  // ---------- router and rendering ----------
  const main = $('#kmain');
  function parse() { const h = (location.hash || '#/control').replace(/^#\/?/, '').split('/').map(decodeURIComponent); return { name: K.views[h[0]] ? h[0] : 'control', p: h.slice(1) }; }
  K.render = (keep) => {
    const v = K.views[K.cur.name], top = main.scrollTop;
    if (!allowed(K.cur.name)) { main.innerHTML = K.page('Not available to your role', `${K.me().title} cannot open this module.`, K.empty('Access is least-privilege by role', 'Switch the signed-in staff member at the top right to see this module. Every switch in a real system would be a separate login.')); return; }
    main.innerHTML = v.render(K.cur.p); if (v.mount) v.mount(K.cur.p);
    main.scrollTop = keep ? top : 0;
  };
  K.refresh = () => { const v = K.views[K.cur.name]; if (v.update && allowed(K.cur.name)) v.update(K.cur.p); else K.render(true); };
  function route() { const prev = K.views[K.cur.name]; if (prev && prev.unmount) prev.unmount(); K.cur = parse(); K.shell(); K.render(false); document.body.classList.remove('menu'); }
  let q = null;
  K.changed = () => { if (q) return; q = setTimeout(() => { q = null; K.shell(); const typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') && main.contains(document.activeElement); if (!K.modalOpen() && !typing) K.refresh(); }, 180); };

  // ---------- modal, toast ----------
  K.modal = (html, cls = '') => { const o = $('#overlay'); o.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div>`; o.hidden = false; };
  K.close = () => { const o = $('#overlay'); o.hidden = true; o.innerHTML = ''; };
  K.modalOpen = () => !$('#overlay').hidden;
  K.toast = (html, kind = 'info') => { const t = document.createElement('div'); t.className = 'toast ' + kind; t.innerHTML = html; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 4600); };
  K.mh = (title, sub = '') => `<div class="modal-h"><div><h2>${title}</h2>${sub ? `<small class="muted">${sub}</small>` : ''}</div><button class="iconbtn" data-act="close" aria-label="Close">${V.icon('x')}</button></div>`;

  // ---------- widgets ----------
  K.page = (title, sub, body, right = '') => `<div class="page"><div class="page-h"><div class="grow"><h1>${title}</h1><p>${sub}</p></div>${right}</div>${body}</div>`;
  K.card = (title, body, right = '', cls = '') => `<div class="card ${cls}">${title ? `<div class="card-h"><h3>${title}</h3>${right}</div>` : ''}${body}</div>`;
  K.kpi = (label, val, sub = '') => `<div class="card"><div class="kpi"><small>${label}</small><b>${val}</b>${sub ? `<div><span class="muted">${sub}</span></div>` : ''}</div></div>`;
  K.kpis = (items) => `<div class="g4" style="margin-bottom:14px">${items.map((i) => K.kpi(...i)).join('')}</div>`;
  K.b = (t, c = '') => `<span class="badge ${c}">${t}</span>`;
  K.st = (s) => K.b(s, { OPEN: 'info', PENDING: 'info', EXECUTED: 'ok', APPROVED: 'ok', RESOLVED: 'ok', CLOSED: 'ok', ok: 'ok', REJECTED: 'bad', rejected: 'bad', WAITING: 'warn', ESCALATED: 'warn', CANCELLED: '', cancelled: '', open: 'info' }[s] || '');
  K.sys = (k) => `<span class="sys s-${k}">${VB.SYS[k] || k}</span>`;
  K.tbl = (heads, rows, empty = 'Nothing here yet') => (rows.length ? `<div class="tblwrap"><table class="tbl"><thead><tr>${heads.map((h) => `<th class="${/^>/.test(h) ? 'r' : ''}">${h.replace(/^>/, '')}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr ${r.attr || ''}>${(r.cells || r).map((c, i) => `<td class="${/^>/.test(heads[i] || '') ? 'r' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : K.empty(empty));
  K.empty = (t, s = '') => `<div class="empty"><b>${t}</b>${s}</div>`;
  K.banner = (kind, html, icon = 'info') => `<div class="banner ${kind}">${V.icon(icon, 16)}<div>${html}</div></div>`;
  K.tabs = (items, on, base) => `<div class="tabs">${items.map(([k, l]) => `<button class="${k === on ? 'on' : ''}" data-act="go" data-to="${base}/${k}">${l}</button>`).join('')}</div>`;
  K.chips = (items, on, act) => `<div class="chips">${items.map(([k, l]) => `<button class="chip ${k === on ? 'on' : ''}" data-act="${act}" data-k="${k}">${l}</button>`).join('')}</div>`;
  K.bars = (items, h) => V.bars(items.map((i) => Object.assign({ l: i.label }, i)), h);
  K.dl = (rows) => rows.map(([a, b]) => `<div class="dl"><span>${a}</span><b>${b}</b></div>`).join('');
  K.t = (ts) => new Date(ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  K.dt = (ts) => F.date(ts) + ' ' + F.time(ts);
  K.ago = (ts) => { const s = Math.max(0, (Date.now() - ts) / 1000); return s < 60 ? Math.floor(s) + 's ago' : s < 3600 ? Math.floor(s / 60) + 'm ago' : s < 86400 ? Math.floor(s / 3600) + 'h ago' : Math.floor(s / 86400) + 'd ago'; };
  K.left = (ts) => { const m = (ts - Date.now()) / 6e4; return m < 0 ? `<span class="down">Breached ${Math.abs(m) > 90 ? Math.round(-m / 60) + 'h' : Math.round(-m) + 'm'} ago</span>` : m < 60 ? `<span class="warnc">${Math.round(m)}m left</span>` : `${Math.round(m / 60)}h left`; };
  K.inr = (n, d = 0) => F.inr(n, d);
  K.cr = (n) => (Math.abs(n) >= 1e7 ? '₹' + (n / 1e7).toFixed(2) + ' Cr' : Math.abs(n) >= 1e5 ? '₹' + (n / 1e5).toFixed(2) + ' L' : F.inr(n, 0));
  K.client = (id, name) => `<a href="#/c360/${id}"><b>${esc(name || id)}</b></a>${id === VB.CID ? ' ' + K.b('Live', 'ok') : ''}`;
  // personal data is masked until a permitted person reveals it, and each reveal is logged
  K.pii = (cid, field) => { const r = V.rng(V.hash(cid + field)), val = field === 'PAN' ? 'ABCDE'.split('').map(() => String.fromCharCode(65 + Math.floor(r() * 26))).join('') + String(Math.floor(1000 + r() * 8999)) + String.fromCharCode(65 + Math.floor(r() * 26)) : field === 'Mobile' ? '9' + String(Math.floor(r() * 1e9)).padStart(9, '0') : field === 'Email' ? 'client' + cid.slice(-4).toLowerCase() + '@example.com' : 'XXXX' + String(Math.floor(1000 + r() * 8999)); const k = cid + field; return K.reveal[k] ? `<b>${val}</b>` : `<b>${field === 'Email' ? 'c•••••@example.com' : val.slice(0, 2) + '••••••' + val.slice(-2)}</b> <button class="btn xs" data-act="reveal" data-c="${cid}" data-f="${field}" ${K.gate('pii.reveal')}>Reveal</button>`; };
  K.csv = (name, heads, rows) => { if (!K.can('report.export')) return; const q = (v) => { let t = String(v == null ? '' : v).replace(/<[^>]+>/g, ''); if (typeof v !== 'number' && /^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }; K.csvLast = { name, heads, text: null }; const text = [heads.map(q).join(','), ...rows.map((r) => r.map(q).join(','))].join('\n'); K.csvLast.text = text; const blob = new Blob([text], { type: 'text/csv' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.csv'; a.click(); K.audit('Exported report', name, rows.length + ' rows'); };

  // one customer action across every system it touched
  K.hops = (t) => { let cum = 0; return `<div class="lane">${t.hops.map((h, i) => { cum += h.ms; return `<div class="hop ${h.st}"><span class="n">${i + 1}</span>${K.sys(h.sys)}<div class="grow"><b>${esc(h.step)}</b>${h.note ? `<small>${esc(h.note)}</small>` : ''}</div><span class="ms">${h.ms < 1 ? h.ms.toFixed(2) : Math.round(h.ms)} ms<small>${cum < 1000 ? Math.round(cum) + ' ms' : (cum / 1000).toFixed(1) + ' s'} total</small></span></div>`; }).join('')}</div>`; };
  K.actions.trace = (d) => {
    const s = VB.state(), t = s.traces.find((x) => x.id === d.id || (d.ref && x.ref === d.ref)); if (!t) { K.toast('No journey recorded for this item.', 'info'); return; }
    const rec = s.orders.find((o) => o.trace === t.id), fail = t.hops.find((h) => h.st === 'fail'), tk = s.tickets.filter((x) => x.trace === t.id), systems = [...new Set(t.hops.map((h) => h.sys))];
    K.modal(K.mh(esc(t.title), `${t.id} · ${K.dt(t.ts)} · ${systems.length} systems · ${t.hops.length} steps`) + `<div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:10px">${K.st(t.status)}${rec ? K.b(rec.src) + (rec.exch ? K.b('Exchange ' + rec.exch) : '') : ''}${tk.map((x) => `<a class="badge warn" href="#/ticket/${x.id}" data-act="close">Ticket ${x.id}</a>`).join('')}</div>
      ${fail ? K.banner('warn', `<b>Stopped at ${VB.SYS[fail.sys]}: ${esc(fail.step)}.</b> ${esc(fail.note)}<br><span class="muted">The customer saw this same reason on their screen.</span>`, 'shield') : ''}
      ${rec && rec.checks ? `<details style="margin:10px 0"><summary class="small" style="cursor:pointer"><b>Central risk checks (${rec.checks.filter((c) => c.ok).length} of ${rec.checks.length} passed)</b></summary>${rec.checks.map((c) => `<div class="dl"><span>${c.ok ? '✓' : '✕'} ${esc(c.name)}</span><span class="small ${c.ok ? 'muted' : 'down'}">${esc(c.note)}</span></div>`).join('')}</details>` : ''}
      ${K.hops(t)}<div class="row" style="margin-top:12px;flex-wrap:wrap"><a class="btn sm" href="#/c360/${t.cid}" data-act="close">Open customer</a><a class="btn sm" href="#/journey" data-act="close">Full journey</a></div>`, 'wide');
  };

  // ---------- global actions and events ----------
  K.actions.go = (d) => { K.close(); location.hash = '#/' + d.to; };
  K.actions.close = () => K.close();
  K.actions.who = (d, el) => { localStorage.setItem(ME, el.value); K.reveal = {}; K.audit('Signed in', 'Console', K.me().title); K.shell(); K.render(false); };
  K.actions.theme = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('vega.console.theme', r.dataset.theme); K.shell(); };
  K.actions.kmenu = () => document.body.classList.toggle('menu');
  K.actions.reveal = (d) => K.modal(K.mh('Reveal ' + d.f, 'Personal data is masked by default. Each reveal is logged against your name.') + `<form class="stack" data-sub="revealGo" data-c="${d.c}" data-f="${d.f}"><label class="fld">Reason<select class="inp" id="rv-why"><option>Customer on a call: identity check</option><option>Working a service ticket</option><option>Regulatory or audit request</option><option>Payment or KYC verification</option></select></label><button class="btn primary">Reveal and log</button></form>`);
  K.actions.revealGo = (d) => { K.reveal[d.c + d.f] = true; K.audit('Revealed personal data', d.c, d.f + ' — ' + document.getElementById('rv-why').value); K.close(); K.render(true); };

  document.addEventListener('click', (e) => { if (e.target.id === 'overlay') { K.close(); return; } const el = e.target.closest('[data-act]'); if (!el) return; const f = K.actions[el.dataset.act]; if (!f) return; if (el.tagName === 'A' && el.dataset.act !== 'close') e.preventDefault(); if (el.tagName !== 'A') e.stopPropagation(); f(el.dataset, el, e); });
  document.addEventListener('change', (e) => { const el = e.target.closest('[data-chg]'); if (el && K.actions[el.dataset.chg]) K.actions[el.dataset.chg](el.dataset, el, e); });
  document.addEventListener('input', (e) => { const el = e.target.closest('[data-inp]'); if (el && K.actions[el.dataset.inp]) K.actions[el.dataset.inp](el.dataset, el, e); });
  document.addEventListener('submit', (e) => { const el = e.target.closest('[data-sub]'); if (el) { e.preventDefault(); if (K.actions[el.dataset.sub]) K.actions[el.dataset.sub](el.dataset, el, e); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') K.close(); });
  K.boot = () => { document.documentElement.dataset.theme = localStorage.getItem('vega.console.theme') || 'dark'; window.addEventListener('hashchange', route); VB.onChange(K.changed); V.mkt.start(); V.on('tick', () => { if (VB.sync()) K.changed(); const v = K.views[K.cur.name]; if (v && v.tick && !K.modalOpen()) v.tick(); }); route(); };
})();
