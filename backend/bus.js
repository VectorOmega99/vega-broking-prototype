/* Vega backbone — shared event bus, state store and trace log used by the customer app and the internal console.
   In production these would be separate services on a message bus. In this prototype they share browser storage
   (same origin), so anything done in the app is visible in the console, and console decisions reach the app. */
(function () {
  const KEY = 'vega.core.v1', SNAP = 'vega.snap.v1';
  const ch = 'BroadcastChannel' in window ? new BroadcastChannel('vega-bus') : null;
  const subs = [];
  let mem = null, cur = null, last = null; // last = the raw state this context last saw in storage

  const fresh = () => ({
    v: 1, born: Date.now(), seq: 1000,
    events: [], traces: [], clicks: [], orders: [], trades: [], ledger: [], payouts: [], requests: [], tickets: [], alerts: [], audit: [], approvals: [], comms: [], notes: [], cmds: [],
    rev: { brokerage: 0, mtf: 0, dp: 0, statutory: 0 },
    client: { status: 'active', statusWhy: '', seg: { intraday: true, fno: true, mtf: true }, rm: 'Ananya Rao', tags: [], dnd: false },
    rms: { maxOrderValue: 1000000, fatFinger: 5, maxOrdersMin: 20, banned: [], manualPayout: false, payoutStp: 200000 },
    flags: { incident: false, announce: '', mtf: true, fno: true, intraday: true, payouts: true },
    overrides: { leads: {}, tickets: {}, kyc: {}, alerts: {}, recon: {}, clients: {} },
  });

  function load() { try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v === 1) { const f = fresh(); Object.keys(f).forEach((k) => { if (j[k] === undefined) j[k] = f[k]; }); return j; } } catch (e) {} return fresh(); }
  let unsaved = false;
  function save(s) { try { last = JSON.stringify(s); localStorage.setItem(KEY, last); } catch (e) { s.events = s.events.slice(0, 300); s.traces = s.traces.slice(0, 80); s.clicks = s.clicks.slice(0, 100); try { last = JSON.stringify(s); localStorage.setItem(KEY, last); } catch (e2) { unsaved = true; return; } } unsaved = false; } /* storage full: keep working from memory and retry on the next write */
  const cap = (a, n) => { if (a.length > n) a.length = n; };

  const VB = (window.VB = {
    CID: 'VG100001',
    SYS: { APP: 'Customer app', GW: 'API gateway', OMS: 'Order management', RMS: 'Risk management', EXCH: 'Exchange', BO: 'Back office', DP: 'Depository', BANK: 'Bank & payments', COMMS: 'Notifications', CRM: 'CRM', CX: 'Service desk', KYC: 'Account ops', SURV: 'Surveillance', ADMIN: 'Admin' },
    state() { if (!mem) mem = load(); return mem; },
    // one read-modify-write per customer or staff action; nested calls share the same transaction
    tx(fn) {
      if (cur) return fn(cur);
      cur = unsaved && mem ? mem : load(); let r;
      try { r = fn(cur); } finally { cap(cur.events, 900); cap(cur.traces, 220); cap(cur.clicks, 400); cap(cur.orders, 300); cap(cur.trades, 300); cap(cur.ledger, 400); cap(cur.audit, 400); cap(cur.comms, 200); cap(cur.alerts, 120); cap(cur.cmds, 60); cap(cur.tickets, 200); cap(cur.payouts, 200); cap(cur.requests, 200); cap(cur.approvals, 200); cap(cur.notes, 300); save(cur); mem = cur; cur = null; }
      VB.ping(); return r;
    },
    ping() { subs.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); if (ch) ch.postMessage('chg'); },
    onChange(f) { subs.push(f); },
    // re-read storage: another tab or frame may have written since we last looked
    sync() { if (cur || unsaved) return; const raw = localStorage.getItem(KEY); if (raw !== last) { last = raw; mem = load(); return true; } },
    id: (s, p) => p + (++s.seq),
    ev(s, sys, type, text, o = {}) { const e = { id: ++s.seq, ts: Date.now(), sys, type, text, cid: o.cid || VB.CID }; if (o.trace) e.trace = o.trace; if (o.st) e.st = o.st; if (o.who) e.who = o.who; s.events.unshift(e); return e; },
    trace: {
      start(s, kind, title, ref) { const t = { id: 'TR' + (++s.seq), ts: Date.now(), kind, title, ref: ref || '', status: 'open', cid: VB.CID, hops: [] }; s.traces.unshift(t); return t; },
      get: (s, id) => s.traces.find((t) => t.id === id),
      byRef: (s, ref) => s.traces.find((t) => t.ref === ref),
      hop(s, t, sys, step, st = 'ok', note = '') {
        const base = { APP: 12, GW: 3, OMS: 0.8, RMS: 0.5, EXCH: 9, BO: 45, DP: 320, BANK: 1400, COMMS: 110, CRM: 60, KYC: 200, CX: 80, SURV: 150 }[sys] || 20;
        const ms = +(base * (0.6 + Math.random() * 0.9)).toFixed(base < 2 ? 2 : 0);
        if (t) t.hops.push({ sys, step, st, note, ms, ts: Date.now() });
        VB.ev(s, sys, (t ? t.kind : 'sys') + '.' + st, step + (note ? ' — ' + note : ''), { trace: t && t.id, st });
      },
      end(t, status) { if (t) t.status = status; },
    },
    audit(s, who, action, target, detail = '') { const prev = s.audit[0] ? s.audit[0].h : 'genesis'; let h = 2166136261; const str = prev + who + action + target + detail; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } s.audit.unshift({ id: ++s.seq, ts: Date.now(), who, action, target, detail, prev, h: (h >>> 0).toString(16).padStart(8, '0') }); },
    cmd(s, type, payload, who) { const c = { id: 'CM' + (++s.seq), ts: Date.now(), type, payload, who: who || '', done: false }; s.cmds.unshift(c); return c; },
    snap: {
      put(o) { try { localStorage.setItem(SNAP, JSON.stringify(o)); } catch (e) {} if (ch) ch.postMessage('snap'); },
      get() { try { return JSON.parse(localStorage.getItem(SNAP)) || null; } catch (e) { return null; } },
      online() { const s = VB.snap.get(); return !!s && Date.now() - s.ts < 9000; },
    },
    reset() { localStorage.removeItem(KEY); localStorage.removeItem(SNAP); mem = null; VB.ping(); },
  });

  const remote = () => { if (cur) return; mem = load(); subs.forEach((f) => { try { f(true); } catch (e) { console.error(e); } }); };
  if (ch) ch.onmessage = remote;
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === SNAP) remote(); });
})();
