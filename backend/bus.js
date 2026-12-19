/* Vega backbone — shared event bus, state store and trace log used by the customer app and the internal console.
   Two ways to run, chosen by env.js:
   - Split mode (window.VEGA_ENV.api is set and answers): the app and the console are separate sites on separate
     ports. The record lives in the backend service and both sites read and write it over HTTP.
   - Single-site mode (no api, for example the static demo on GitHub Pages): both run on one origin and share
     browser storage. */
(function () {
  const KEY = 'vega.core.v1', SNAP = 'vega.snap.v1';
  const ch = 'BroadcastChannel' in window ? new BroadcastChannel('vega-bus') : null;
  const subs = [];
  let mem = null, cur = null, last = null; // last = the raw state this context last saw in storage

  // ---- split mode: talk to the backend service. Calls are synchronous so a transaction stays one read-modify-write.
  const ENV = window.VEGA_ENV || {}, ver = {};
  const call = (method, path, body, headers) => { const x = new XMLHttpRequest(); x.open(method, ENV.api + path, false); Object.keys(headers || {}).forEach((h) => x.setRequestHeader(h, headers[h])); x.send(body == null ? null : body); return x; };
  let api = false; if (ENV.api) { try { api = call('GET', '/health').status === 200; } catch (e) {} if (!api) console.warn('Vega: backend service at ' + ENV.api + ' did not answer. Falling back to browser storage; the app and console will not be linked.'); }
  let snapMem = null, snapSeen = false, conflicts = 0; const watchers = [];

  const fresh = () => ({
    v: 1, born: Date.now(), seq: 1000,
    events: [], traces: [], clicks: [], orders: [], trades: [], ledger: [], payouts: [], requests: [], tickets: [], alerts: [], audit: [], approvals: [], comms: [], notes: [], cmds: [], mford: [], mandates: [], mfc: { manual: false, bounce: false },
    rev: { brokerage: 0, mtf: 0, dp: 0, statutory: 0, fees: 0 }, margin: {}, sqlog: [],
    client: { status: 'active', statusWhy: '', seg: { intraday: true, fno: true, mtf: true, com: true }, rm: 'Ananya Rao', tags: [], dnd: false },
    rms: { maxOrderValue: 1000000, fatFinger: 5, maxOrdersMin: 20, banned: [], manualPayout: false, payoutStp: 200000 },
    flags: { incident: false, announce: '', mtf: true, fno: true, intraday: true, com: true, mfund: true, payouts: true },
    overrides: { leads: {}, tickets: {}, kyc: {}, alerts: {}, recon: {}, clients: {} },
  });

  const parse = (raw) => { try { const j = JSON.parse(raw); if (j && j.v === 1) { const f = fresh(); Object.keys(f).forEach((k) => { if (j[k] === undefined) j[k] = f[k]; }); return j; } } catch (e) {} return fresh(); };
  function load() {
    if (!api) return parse(localStorage.getItem(KEY));
    try {
      const x = call('GET', '/v1/kv/' + KEY, null, mem && ver[KEY] ? { 'If-None-Match': String(ver[KEY]) } : {});
      if (x.status === 304) return mem;
      ver[KEY] = +x.getResponseHeader('ETag') || 0;
      return x.status === 200 ? parse(x.responseText) : fresh();
    } catch (e) { return mem || fresh(); } // backend unreachable: keep working from memory
  }
  // split mode write: refused with 'conflict' if another site wrote since we read, unless force is set
  function push(s, force) {
    try {
      const x = call('PUT', '/v1/kv/' + KEY, JSON.stringify(s), force ? {} : { 'If-Match': String(ver[KEY] || 0) });
      if (x.status === 200) { ver[KEY] = +x.getResponseHeader('ETag') || 0; unsaved = false; return 'ok'; }
      if (x.status === 409) return 'conflict';
    } catch (e) {}
    unsaved = true; return 'fail';
  }
  let unsaved = false;
  function save(s) { if (api) return push(s); try { last = JSON.stringify(s); localStorage.setItem(KEY, last); } catch (e) { s.events = s.events.slice(0, 300); s.traces = s.traces.slice(0, 80); s.clicks = s.clicks.slice(0, 100); try { last = JSON.stringify(s); localStorage.setItem(KEY, last); } catch (e2) { unsaved = true; return; } } unsaved = false; } /* storage full: keep working from memory and retry on the next write */
  const cap = (a, n) => { if (a && a.length > n) a.length = n; };
  const LIMITS = { events: 900, traces: 220, clicks: 400, orders: 300, trades: 300, ledger: 400, audit: 400, comms: 200, alerts: 120, cmds: 60, tickets: 200, payouts: 200, requests: 200, approvals: 200, notes: 300, mford: 300, mandates: 60 };
  const trim = (s) => { Object.keys(LIMITS).forEach((k) => cap(s[k], LIMITS[k])); return s; };

  const VB = (window.VB = {
    CID: 'VG100001',
    SYS: { APP: 'Customer app', GW: 'API gateway', OMS: 'Order management', RMS: 'Risk management', EXCH: 'Exchange', BO: 'Back office', DP: 'Depository', BANK: 'Bank & payments', COMMS: 'Notifications', CRM: 'CRM', CX: 'Service desk', KYC: 'Account ops', MFX: 'MF platform (BSE StAR MF)', RTA: 'Registrar (CAMS / KFintech)', SURV: 'Surveillance', ADMIN: 'Admin' },
    state() { if (!mem) mem = load(); return mem; },
    // one read-modify-write per customer or staff action; nested calls share the same transaction
    tx(fn) {
      if (cur) return fn(cur);
      cur = unsaved && mem ? mem : load(); let r;
      try {
        r = fn(cur);
        // another site wrote between our read and our write: take its version and apply this action on top of it
        if (save(trim(cur)) === 'conflict') { conflicts++; mem = null; cur = load(); r = fn(cur); if (push(trim(cur)) === 'conflict') push(cur, true); }
      } catch (e) { save(trim(cur)); throw e; } finally { mem = cur; cur = null; }
      VB.ping(); return r;
    },
    ping() { subs.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); if (ch) ch.postMessage('chg'); },
    onChange(f) { subs.push(f); },
    // re-read storage: another tab or frame may have written since we last looked
    sync() {
      if (cur) return;
      if (api) {
        if (unsaved && mem) { push(mem, true); return; } // backend was unreachable: retry the pending write
        let v; try { v = JSON.parse(call('GET', '/v1/ver').responseText); } catch (e) { return; }
        if ((v[SNAP] || 0) !== (ver[SNAP] || 0)) { readSnap(); subs.forEach((f) => { try { f(true); } catch (e) { console.error(e); } }); }
        watchers.forEach(([k, f]) => { if ((v[k] || 0) !== (ver[k] || 0)) { try { f(); } catch (e) { console.error(e); } } });
        if ((v[KEY] || 0) !== (ver[KEY] || 0)) { mem = load(); return true; }
        return;
      }
      if (unsaved) return; const raw = localStorage.getItem(KEY); if (raw !== last) { last = raw; mem = load(); return true; }
    },
    mode: () => (api ? 'split' : 'single'), env: ENV, conflicts: () => conflicts,
    // other documents kept in the backend service in split mode, such as the customer's account shared by the mobile and desktop apps
    doc: {
      on: () => api,
      get(key) { try { const x = call('GET', '/v1/kv/' + key); ver[key] = +x.getResponseHeader('ETag') || 0; return x.status === 200 ? x.responseText : null; } catch (e) { return null; } },
      put(key, text) { try { const x = call('PUT', '/v1/kv/' + key, text); if (x.status === 200) ver[key] = +x.getResponseHeader('ETag') || 0; return x.status === 200; } catch (e) { return false; } },
      watch(key, fn) { watchers.push([key, fn]); }, // fn runs when another site has changed the document
    },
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
      put(o) {
        if (api) { snapMem = o; snapSeen = true; try { const x = new XMLHttpRequest(); x.open('PUT', ENV.api + '/v1/kv/' + SNAP); x.onload = () => { ver[SNAP] = +x.getResponseHeader('ETag') || ver[SNAP]; }; x.send(JSON.stringify(o)); } catch (e) {} return; }
        try { localStorage.setItem(SNAP, JSON.stringify(o)); } catch (e) {} if (ch) ch.postMessage('snap');
      },
      get() { if (api) { if (!snapSeen) readSnap(); return snapMem; } try { return JSON.parse(localStorage.getItem(SNAP)) || null; } catch (e) { return null; } },
      online() { const s = VB.snap.get(); return !!s && Date.now() - s.ts < 9000; },
    },
    reset() { if (api) { try { call('DELETE', '/v1/kv/' + KEY); call('DELETE', '/v1/kv/' + SNAP); } catch (e) {} ver[KEY] = ver[SNAP] = 0; snapMem = null; } else { localStorage.removeItem(KEY); localStorage.removeItem(SNAP); } mem = null; VB.ping(); },
  });

  function readSnap() { snapSeen = true; try { const x = call('GET', '/v1/kv/' + SNAP); ver[SNAP] = +x.getResponseHeader('ETag') || 0; snapMem = x.status === 200 ? JSON.parse(x.responseText) : null; } catch (e) {} }
  const remote = () => { if (cur) return; mem = load(); subs.forEach((f) => { try { f(true); } catch (e) { console.error(e); } }); };
  if (ch) ch.onmessage = remote;
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === SNAP) remote(); });
})();
