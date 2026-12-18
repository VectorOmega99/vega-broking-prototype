/* Vega prototype — core namespace, utilities, formatters, icons */
(function () {
  const V = (window.V = { views: {}, actions: {}, state: null });

  // deterministic helpers (so demo data is stable across reloads)
  V.hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  V.rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  V.gauss = (r) => { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
  V.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  V.r2 = (p) => Math.round(p * 20) / 20; // 5 paise tick
  V.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  V.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  V.sum = (a, f) => a.reduce((t, x) => t + (f ? f(x) : x), 0);

  const nfc = {};
  const N = (d) => nfc[d] || (nfc[d] = new Intl.NumberFormat('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }));
  V.fmt = {
    num: (n, d = 2) => N(d).format(n),
    inr: (n, d = 2) => (n < 0 ? '-' : '') + '₹' + N(d).format(Math.abs(n)),
    sinr: (n, d = 2) => (n < 0 ? '-' : '+') + '₹' + N(d).format(Math.abs(n)),
    pct: (n, d = 2) => (n < 0 ? '' : '+') + N(d).format(n) + '%',
    compact: (n) => { const a = Math.abs(n), s = n < 0 ? '-' : ''; if (a >= 1e7) return s + '₹' + N(2).format(a / 1e7) + ' Cr'; if (a >= 1e5) return s + '₹' + N(2).format(a / 1e5) + ' L'; if (a >= 1e3) return s + '₹' + N(1).format(a / 1e3) + 'K'; return s + '₹' + N(0).format(a); },
    cr: (n) => (n >= 1e5 ? '₹' + N(2).format(n / 1e5) + ' L Cr' : '₹' + N(0).format(n) + ' Cr'),
    qty: (n) => { const a = Math.abs(n); if (a >= 1e7) return N(2).format(n / 1e7) + ' Cr'; if (a >= 1e5) return N(2).format(n / 1e5) + ' L'; if (a >= 1e3) return N(1).format(n / 1e3) + 'K'; return N(0).format(n); },
    cls: (n) => (n > 0.00001 ? 'up' : n < -0.00001 ? 'down' : ''),
    time: (t) => new Date(t).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
    date: (t) => new Date(t).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
    dateY: (t) => new Date(t).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' }),
  };

  // tiny event bus
  const subs = {};
  V.on = (e, f) => { (subs[e] = subs[e] || []).push(f); };
  V.emit = (e, x) => (subs[e] || []).forEach((f) => f(x));

  // icon set (24x24 stroke icons, drawn for this prototype)
  const IC = {
    home: 'M3 11l9-8 9 8M5 10v10h14V10',
    list: 'M4 6h16M4 12h16M4 18h10',
    pie: 'M12 3v9h9A9 9 0 1 1 12 3zM15 3.5A9 9 0 0 1 20.5 9H15z',
    orders: 'M8 4h8v3H8zM8 5H5v16h14V5h-3M9 12h6M9 16h6',
    bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
    sprout: 'M12 21V10M12 10c0-4-3-6-7-6 0 4 3 6 7 6zM12 13c0-3 2.5-5 7-5 0 3.5-2.5 5-7 5z',
    search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.5-4.5',
    filter: 'M3 5h18l-7 8v6l-4 2v-8z',
    tools: 'M14 6a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-2-2z',
    spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
    book: 'M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 21V5',
    wallet: 'M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l12-4v4M16 13h2',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6',
    bell: 'M6 16v-5a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
    x: 'M6 6l12 12M18 6L6 18',
    plus: 'M12 5v14M5 12h14',
    minus: 'M5 12h14',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
    star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
    chev: 'M9 6l6 6-6 6',
    back: 'M15 6l-6 6 6 6',
    trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4c0 3 2 4 4 4M16 6h4c0 3-2 4-4 4M12 13v4M8 20h8',
    more: 'M4 6h16M4 12h16M4 18h16',
    flask: 'M9 3h6M10 3v6l-5 10a1 1 0 0 0 1 2h12a1 1 0 0 0 1-2l-5-10V3',
    check: 'M5 12l5 5 9-10',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.5',
    trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
    send: 'M4 12l16-8-6 16-3-6z',
    sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5',
    moon: 'M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z',
    trend: 'M3 17l6-6 4 4 8-9M15 6h6v6',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5',
    calc: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',
    globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.8c2.4.6 4 2.3 4 5.2',
    lock: 'M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3',
    download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
    edit: 'M4 20h4l11-11-4-4L4 16zM13.5 6.5l4 4',
  };
  V.icon = (n, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n] || IC.info}"/></svg>`;
})();
