/* Vega prototype — Help & support: tickets that flow to the internal service desk, with the order's trace attached */
(function () {
  const F = V.fmt, ui = V.ui, S = V.store;
  const CATS = ['Order or trade', 'Funds', 'Account and KYC', 'Charges', 'MTF', 'IPO', 'App issue', 'Something else'];
  const mine = () => (window.VB ? VB.state().tickets.filter((t) => t.cid === VB.CID) : []);
  const badge = (t) => `<span class="badge ${t.status === 'OPEN' ? 'info' : t.status === 'WAITING' ? 'warn' : 'ok'}">${t.status === 'OPEN' ? 'With our team' : t.status === 'WAITING' ? 'Waiting for you' : 'Resolved'}</span>`;

  function thread(id) {
    const t = mine().find((x) => x.id === id); if (!t) return ui.empty('Ticket not found');
    const tr = t.trace && VB.state().traces.find((x) => x.id === t.trace);
    return `<div class="page-h">${ui.back('support', 'Help')}<div class="grow"><h1>${V.esc(t.subj)}</h1><p>${t.id} · ${V.esc(t.cat)} · opened ${F.date(t.ts)} ${F.time(t.ts)}</p></div>${badge(t)}</div>
      ${tr ? `<div class="card flat" style="margin-bottom:12px"><div class="row sp"><span class="small">About: <b>${V.esc(tr.title)}</b></span><button class="btn xs" data-act="ordTrack" data-o="${V.esc(tr.ref)}">Track order</button></div><div class="small muted">Our team can see every step of this order, so you do not need to explain it again.</div></div>` : ''}
      <div class="card"><div class="stack">${t.msgs.map((m) => `<div class="sup-m ${m.from}"><small>${m.from === 'client' ? 'You' : V.esc(m.who || 'Vega support')} · ${F.time(m.ts)}</small><div>${V.esc(m.text)}</div></div>`).join('')}</div>
        ${t.status === 'RESOLVED' ? `<div class="hr"></div><div class="row sp" style="flex-wrap:wrap"><span class="small">${t.csat ? 'Thanks for rating this conversation.' : 'Was this resolved well?'}</span><div class="row">${[1, 2, 3, 4, 5].map((n) => `<button class="chip ${t.csat === n ? 'on' : ''}" data-act="supCsat" data-id="${t.id}" data-n="${n}">${n}</button>`).join('')}</div></div>` : ''}
        <div class="hr"></div><form data-sub="supReply" data-id="${t.id}" class="row"><input class="inp" id="sup-r" placeholder="${t.status === 'RESOLVED' ? 'Reply to reopen' : 'Write a reply'}" autocomplete="off"><button class="btn primary">Send</button></form></div>`;
  }

  V.views.support = {
    render(p) {
      if (!window.VB) return `<div class="page">${ui.empty('Support is unavailable')}</div>`;
      if (p[0]) return `<div class="page">${thread(p[0])}</div>`;
      const ts = mine();
      return `<div class="page"><div class="page-h"><div class="grow"><h1>Help & support</h1><p>A person replies. Orders and funds within 4 working hours, everything else within a day.</p></div><button class="btn primary" data-act="supNew">${V.icon('plus', 15)} New request</button></div>
        <div class="g21"><div class="card"><div class="card-h"><h3>Your requests</h3></div>${ts.length ? ts.map((t) => `<div class="li click" data-act="go" data-to="support/${t.id}"><div class="t"><b>${V.esc(t.subj)}</b><small>${t.id} · ${V.esc(t.cat)} · ${F.date(t.ts)}${t.msgs[t.msgs.length - 1].from === 'agent' ? ' · new reply' : ''}</small></div>${badge(t)}</div>`).join('') : ui.empty('No requests yet', 'Raise one from here, or from any order using Track.')}</div>
          <div class="stack"><div class="card"><div class="card-h"><h3>Quick answers</h3></div>${[['Why was my order rejected?', 'Open Orders, tap Track on the order. It shows which check stopped it and why.'], ['When do I get shares or money after a trade?', 'One working day after the trade (T+1). The exact date is on the order tracker.'], ['Why do I need a T-PIN to sell?', 'Because DDPI is not active. Activate it once under Account and selling needs no T-PIN.'], ['Where is my withdrawal?', 'Funds shows each withdrawal and its bank reference once sent.']].map(([q, a]) => `<details class="faq"><summary>${q}</summary><p class="small muted">${a}</p></details>`).join('')}</div>
            <div class="card"><div class="card-h"><h3>Other ways to reach us</h3></div><div class="dl"><span>Call and trade desk</span><b>Recorded line, 9 am to 11:30 pm</b></div><div class="dl"><span>Not resolved in 21 days?</span><b>Escalate on SEBI SCORES or ODR</b></div><p class="small muted" style="margin-top:6px">We will never ask for your password, PIN or OTP.</p></div></div></div></div>`;
    },
  };
  V.actions.supNew = (d) => {
    const tr = d && d.o ? VB.state().traces.find((x) => x.ref === d.o) : null;
    V.modal.open(`<div class="modal-h"><h2>New request</h2><button class="iconbtn" data-act="closeModal">${V.icon('x')}</button></div><form class="stack" data-sub="supSend" data-t="${tr ? tr.id : ''}">
      ${tr ? ui.banner('info', `About <b>${V.esc(tr.title)}</b>. The full order journey is attached for our team.`) : ''}
      <label class="fld">What is it about?<select class="inp" id="sup-c">${CATS.map((c) => `<option ${tr && c === 'Order or trade' ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="fld">Subject<input class="inp" id="sup-s" value="${tr ? V.esc(tr.status === 'rejected' ? 'Why was this order rejected?' : 'Question about this order') : ''}" placeholder="One line" required></label>
      <label class="fld">Tell us more<textarea class="inp" id="sup-x" rows="4" placeholder="What happened, and what did you expect?" required></textarea></label>
      <button class="btn primary">Send to support</button></form>`);
  };
  V.actions.supSend = (d) => { const subj = document.getElementById('sup-s').value.trim(), text = document.getElementById('sup-x').value.trim(); if (!subj || !text) return; const id = VB.gw.ticket({ subj, text, cat: document.getElementById('sup-c').value, trace: d.t }); V.modal.close(); S.notify('Request received', `${id}: a person will reply here. You do not need to call.`, 'ok'); location.hash = '#/support/' + id; };
  V.actions.supReply = (d) => { const el = document.getElementById('sup-r'), text = el.value.trim(); if (!text) return; VB.gw.ticketMsg(d.id, text); el.value = ''; V.app.refresh(); };
  V.actions.supCsat = (d) => { VB.gw.csat(d.id, +d.n); V.app.refresh(); };
})();
