/* Vega prototype — dependency-free charts (canvas candles + payoff, SVG helpers) */
(function () {
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  V.PAL = ['#5b8cff', '#19c37d', '#f5a524', '#b072ff', '#22c3e6', '#f0506e', '#8b96ab', '#e879b9', '#7dd3a8', '#c9a227'];

  function setup(c) { const dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); return { g, w, h }; }

  // ---------- price chart ----------
  V.Chart = function (canvas, opts) {
    this.c = canvas; this.o = Object.assign({ type: 'candle', sma: false, ema: false, bb: false, vwap: false, rsi: false, vol: true, lines: [], intraday: true, onPick: null }, opts);
    this.d = []; this.hov = null;
    canvas.addEventListener('mousemove', (e) => { const r = canvas.getBoundingClientRect(); this.hov = { x: e.clientX - r.left, y: e.clientY - r.top }; this.draw(); });
    canvas.addEventListener('mouseleave', () => { this.hov = null; this.draw(); });
    canvas.addEventListener('click', (e) => { if (!this.o.onPick || !this._y) return; const r = canvas.getBoundingClientRect(); const y = e.clientY - r.top; if (y > this._ph) return; this.o.onPick(V.r2(this._inv(y)), e); });
  };
  V.Chart.prototype.set = function (d) { this.d = d; this.draw(); };
  V.Chart.prototype.draw = function () {
    const { g, w, h } = setup(this.c), d = this.d, o = this.o; if (!d.length || w < 40) return;
    const up = css('--up'), dn = css('--down'), mut = css('--muted'), bd = css('--border'), tx = css('--text'), acc = css('--accent');
    const padR = 58, padT = 22, axB = 18, rsiH = o.rsi ? Math.round(h * 0.2) : 0, volH = o.vol ? Math.round(h * 0.14) : 0;
    const ph = h - axB - rsiH - volH, pw = w - padR, n = d.length, bw = pw / n;
    const cl = d.map((c) => c.c);
    const ov = [];
    if (o.sma) ov.push({ v: V.mkt.sma(cl, 20), c: '#f5a524', n: 'SMA 20' });
    if (o.ema) ov.push({ v: V.mkt.ema(cl, 50), c: '#b072ff', n: 'EMA 50' });
    if (o.vwap) { let pv = 0, vv = 0; ov.push({ v: d.map((c) => { pv += ((c.h + c.l + c.c) / 3) * (c.v || 1); vv += c.v || 1; return pv / vv; }), c: '#22c3e6', n: 'VWAP' }); }
    if (o.bb) { const m = V.mkt.sma(cl, 20); const sd = cl.map((_, i) => (i < 19 ? null : Math.sqrt(V.sum(cl.slice(i - 19, i + 1), (x) => (x - m[i]) ** 2) / 20))); ov.push({ v: m.map((x, i) => (x == null ? null : x + 2 * sd[i])), c: '#8b96ab', n: 'BB' }, { v: m.map((x, i) => (x == null ? null : x - 2 * sd[i])), c: '#8b96ab' }); }
    let lo = Math.min(...d.map((c) => c.l)), hi = Math.max(...d.map((c) => c.h));
    const rg0 = hi - lo; o.lines.forEach((l) => { if (l.p > lo - rg0 * 0.5 && l.p < hi + rg0 * 0.5) { lo = Math.min(lo, l.p); hi = Math.max(hi, l.p); } });
    const pad = (hi - lo) * 0.07 || 1; lo -= pad; hi += pad;
    const Y = (p) => padT + (1 - (p - lo) / (hi - lo)) * (ph - padT - 4), X = (i) => (i + 0.5) * bw;
    this._y = Y; this._ph = ph; this._inv = (y) => lo + (1 - (y - padT) / (ph - padT - 4)) * (hi - lo);
    g.font = '11px ui-sans-serif,system-ui,sans-serif'; g.textBaseline = 'middle';
    // grid
    g.strokeStyle = bd; g.fillStyle = mut; g.lineWidth = 1;
    for (let i = 0; i <= 4; i++) { const p = lo + ((hi - lo) * i) / 4, y = Math.round(Y(p)) + 0.5; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(0, y); g.lineTo(pw, y); g.stroke(); g.globalAlpha = 1; g.fillText(V.fmt.num(p, p > 5000 ? 0 : 2), pw + 6, y); }
    // time labels
    g.textAlign = 'center'; const stepL = Math.max(1, Math.round(n / 6));
    for (let i = Math.floor(stepL / 2); i < n; i += stepL) g.fillText(o.intraday ? V.fmt.time(d[i].t) : V.fmt.date(d[i].t), X(i), h - 8);
    g.textAlign = 'left';
    // volume
    if (o.vol) { const mv = Math.max(...d.map((c) => c.v || 0)) || 1; d.forEach((c, i) => { const bh = ((c.v || 0) / mv) * (volH - 4); g.fillStyle = c.c >= c.o ? up : dn; g.globalAlpha = 0.35; g.fillRect(X(i) - Math.max(1, bw * 0.32), ph + rsiH + volH - bh, Math.max(1, bw * 0.64), bh); }); g.globalAlpha = 1; }
    // price
    if (o.type === 'candle') {
      d.forEach((c, i) => { const col = c.c >= c.o ? up : dn, x = X(i); g.strokeStyle = col; g.fillStyle = col; g.beginPath(); g.moveTo(Math.round(x) + 0.5, Y(c.h)); g.lineTo(Math.round(x) + 0.5, Y(c.l)); g.stroke(); const y1 = Y(Math.max(c.o, c.c)), y2 = Y(Math.min(c.o, c.c)); g.fillRect(x - Math.max(1, bw * 0.33), y1, Math.max(1.5, bw * 0.66), Math.max(1, y2 - y1)); });
    } else {
      const col = cl[n - 1] >= cl[0] ? up : dn; g.beginPath(); cl.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)))); g.strokeStyle = col; g.lineWidth = 1.8; g.stroke(); g.lineWidth = 1;
      g.lineTo(X(n - 1), ph); g.lineTo(X(0), ph); g.closePath(); const gr = g.createLinearGradient(0, padT, 0, ph); gr.addColorStop(0, col + '44'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fill();
    }
    ov.forEach((s) => { g.beginPath(); let st = false; s.v.forEach((v, i) => { if (v == null) return; if (!st) { g.moveTo(X(i), Y(v)); st = true; } else g.lineTo(X(i), Y(v)); }); g.strokeStyle = s.c; g.lineWidth = 1.2; g.stroke(); });
    // horizontal lines (avg price, orders, alerts)
    o.lines.forEach((l) => { if (l.p < lo || l.p > hi) return; const y = Math.round(Y(l.p)) + 0.5; g.setLineDash([5, 4]); g.strokeStyle = l.c || acc; g.beginPath(); g.moveTo(0, y); g.lineTo(pw, y); g.stroke(); g.setLineDash([]); g.fillStyle = l.c || acc; const t = l.t; const tw = g.measureText(t).width + 10; g.fillRect(4, y - 9, tw, 18); g.fillStyle = '#fff'; g.fillText(t, 9, y); });
    // last price tag
    const last = cl[n - 1], ly = Y(last), lc = last >= d[n - 1].o ? up : dn; g.fillStyle = lc; g.fillRect(pw + 1, ly - 9, padR - 2, 18); g.fillStyle = '#fff'; g.fillText(V.fmt.num(last, last > 5000 ? 0 : 2), pw + 6, ly);
    // RSI pane
    if (o.rsi) { const rs = V.mkt.rsi(cl), top = ph + 2, hh = rsiH - 6, RY = (v) => top + (1 - v / 100) * hh; g.strokeStyle = bd; [30, 70].forEach((v) => { g.setLineDash([3, 3]); g.beginPath(); g.moveTo(0, RY(v)); g.lineTo(pw, RY(v)); g.stroke(); g.setLineDash([]); g.fillStyle = mut; g.fillText(v, pw + 6, RY(v)); }); g.beginPath(); let st = false; rs.forEach((v, i) => { if (v == null) return; if (!st) { g.moveTo(X(i), RY(v)); st = true; } else g.lineTo(X(i), RY(v)); }); g.strokeStyle = '#e879b9'; g.stroke(); g.fillStyle = mut; g.fillText('RSI 14', 6, top + 8); }
    // legend + crosshair
    let idx = n - 1;
    if (this.hov && this.hov.x < pw) { idx = V.clamp(Math.floor(this.hov.x / bw), 0, n - 1); g.strokeStyle = mut; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(idx), padT); g.lineTo(X(idx), h - axB); g.stroke(); if (this.hov.y < ph) { g.beginPath(); g.moveTo(0, this.hov.y); g.lineTo(pw, this.hov.y); g.stroke(); g.setLineDash([]); g.fillStyle = tx; g.fillRect(pw + 1, this.hov.y - 9, padR - 2, 18); g.fillStyle = css('--bg'); g.fillText(V.fmt.num(this._inv(this.hov.y), last > 5000 ? 0 : 2), pw + 6, this.hov.y); } g.setLineDash([]); }
    const c = d[idx]; g.fillStyle = mut; let lx = 6;
    const put = (t, col) => { g.fillStyle = col || mut; g.fillText(t, lx, 11); lx += g.measureText(t).width + 8; };
    put(o.intraday ? V.fmt.time(c.t) : V.fmt.dateY(c.t)); put('O ' + V.fmt.num(c.o)); put('H ' + V.fmt.num(c.h)); put('L ' + V.fmt.num(c.l)); put('C ' + V.fmt.num(c.c), c.c >= c.o ? up : dn);
    if (w > 520) ov.forEach((s) => s.n && put(s.n, s.c));
  };

  // ---------- options payoff ----------
  V.Payoff = function (canvas) { this.c = canvas; this.hov = null; canvas.addEventListener('mousemove', (e) => { const r = canvas.getBoundingClientRect(); this.hov = e.clientX - r.left; this.draw(); }); canvas.addEventListener('mouseleave', () => { this.hov = null; this.draw(); }); };
  V.Payoff.prototype.set = function (legs, an, days) { this.legs = legs; this.an = an; this.days = days || 0; this.draw(); };
  V.Payoff.prototype.draw = function () {
    const { g, w, h } = setup(this.c), an = this.an; if (!an) return;
    const up = css('--up'), dn = css('--down'), mut = css('--muted'), bd = css('--border'), tx = css('--text'), acc = css('--accent');
    const S = an.S, ks = this.legs.map((l) => V.opt.parse(l.id)), u = ks[0].u, T = Math.min(...ks.map((k) => V.opt.T(k.exp))), em = S * V.opt.baseIv(u) * Math.sqrt(T) * 2.6, kmin = Math.min(...ks.map((k) => k.k)), kmax = Math.max(...ks.map((k) => k.k)), kp = (kmax - kmin) * 0.35 + S * 0.004;
    const lo = Math.min(S - em, kmin - kp), hi = Math.max(S + em, kmax + kp), n = 160, xs = [], ex = [], t0 = [];
    for (let i = 0; i <= n; i++) { const x = lo + ((hi - lo) * i) / n; xs.push(x); ex.push(V.opt.payoffAt(this.legs, x)); t0.push(V.opt.valueAt(this.legs, x, this.days)); }
    let mn = Math.min(...ex, ...t0), mx = Math.max(...ex, ...t0); if (mn === mx) { mn -= 1; mx += 1; } const pd = (mx - mn) * 0.12; mn -= pd; mx += pd;
    const pl = 8, pr = 62, pt = 10, pb = 20, X = (x) => pl + ((x - lo) / (hi - lo)) * (w - pl - pr), Y = (y) => pt + (1 - (y - mn) / (mx - mn)) * (h - pt - pb), y0 = Y(0);
    g.font = '11px ui-sans-serif,system-ui,sans-serif'; g.textBaseline = 'middle';
    // fill profit / loss areas
    const fillPart = (col, pos) => { g.save(); g.beginPath(); g.rect(pl, pos ? pt : y0, w - pl - pr, pos ? y0 - pt : h - pb - y0); g.clip(); g.beginPath(); g.moveTo(X(xs[0]), y0); ex.forEach((v, i) => g.lineTo(X(xs[i]), Y(v))); g.lineTo(X(xs[n]), y0); g.closePath(); g.fillStyle = col + '2e'; g.fill(); g.restore(); };
    fillPart(up, true); fillPart(dn, false);
    g.strokeStyle = bd; g.beginPath(); g.moveTo(pl, y0); g.lineTo(w - pr, y0); g.stroke();
    g.fillStyle = mut; [mn + pd, 0, mx - pd].forEach((v) => g.fillText(V.fmt.compact(v), w - pr + 6, Y(v)));
    g.textAlign = 'center'; for (let i = 0; i <= 4; i++) { const x = lo + ((hi - lo) * i) / 4; g.fillText(V.fmt.num(x, 0), X(x), h - 8); } g.textAlign = 'left';
    // expiry line
    g.beginPath(); ex.forEach((v, i) => (i ? g.lineTo(X(xs[i]), Y(v)) : g.moveTo(X(xs[i]), Y(v)))); g.strokeStyle = tx; g.lineWidth = 2; g.stroke();
    // today / target-date line
    g.beginPath(); t0.forEach((v, i) => (i ? g.lineTo(X(xs[i]), Y(v)) : g.moveTo(X(xs[i]), Y(v)))); g.strokeStyle = acc; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]); g.lineWidth = 1;
    // spot + breakevens
    g.strokeStyle = mut; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(X(S), pt); g.lineTo(X(S), h - pb); g.stroke(); g.setLineDash([]); g.fillStyle = mut; g.fillText('Spot', X(S) + 4, pt + 6);
    an.be.forEach((b) => { if (b < lo || b > hi) return; g.fillStyle = '#f5a524'; g.beginPath(); g.arc(X(b), y0, 3.5, 0, 7); g.fill(); });
    if (this.hov != null && this.hov > pl && this.hov < w - pr) { const x = lo + ((this.hov - pl) / (w - pl - pr)) * (hi - lo), pe = V.opt.payoffAt(this.legs, x), pn = V.opt.valueAt(this.legs, x, this.days); g.strokeStyle = mut; g.beginPath(); g.moveTo(this.hov, pt); g.lineTo(this.hov, h - pb); g.stroke(); const t1 = `At ${V.fmt.num(x, 0)} (${V.fmt.pct(((x - S) / S) * 100, 1)})`, t2 = `Expiry ${V.fmt.sinr(pe, 0)}  ·  ${this.days ? 'T+' + this.days : 'Today'} ${V.fmt.sinr(pn, 0)}`; const bw = Math.max(g.measureText(t1).width, g.measureText(t2).width) + 14, bx = Math.min(this.hov + 8, w - pr - bw); g.fillStyle = css('--surface2'); g.fillRect(bx, pt, bw, 36); g.fillStyle = mut; g.fillText(t1, bx + 7, pt + 11); g.fillStyle = pe >= 0 ? up : dn; g.fillText(t2, bx + 7, pt + 26); }
  };

  // ---------- SVG helpers ----------
  V.spark = (vals, w = 80, h = 26, col) => { if (!vals || vals.length < 2) return ''; const lo = Math.min(...vals), hi = Math.max(...vals), r = hi - lo || 1; const pts = vals.map((v, i) => `${((i / (vals.length - 1)) * w).toFixed(1)},${(h - 2 - ((v - lo) / r) * (h - 4)).toFixed(1)}`).join(' '); const c = col || (vals[vals.length - 1] >= vals[0] ? 'var(--up)' : 'var(--down)'); return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/></svg>`; };
  V.donut = (parts, size = 150, center = '') => { const tot = V.sum(parts, (p) => p.v) || 1, r = 15.915, out = []; let off = 25; parts.forEach((p, i) => { const pc = (p.v / tot) * 100; out.push(`<circle cx="21" cy="21" r="${r}" fill="none" stroke="${p.c || V.PAL[i % V.PAL.length]}" stroke-width="5.2" stroke-dasharray="${pc.toFixed(2)} ${(100 - pc).toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"><title>${V.esc(p.label)} ${pc.toFixed(1)}%</title></circle>`); off -= pc; }); return `<svg width="${size}" height="${size}" viewBox="0 0 42 42">${out.join('')}<text x="21" y="22" text-anchor="middle" dominant-baseline="middle" font-size="4.6" fill="currentColor" font-weight="600">${center}</text></svg>`; };
  V.legend = (parts) => `<div class="legend">${parts.map((p, i) => `<div><i style="background:${p.c || V.PAL[i % V.PAL.length]}"></i><span>${V.esc(p.label)}</span><b>${p.txt}</b></div>`).join('')}</div>`;
  V.lines = (series, h = 180) => { const W = 600, all = series.flatMap((s) => s.v), lo = Math.min(...all), hi = Math.max(...all), r = hi - lo || 1; const path = (v) => v.map((y, i) => `${i ? 'L' : 'M'}${((i / (v.length - 1)) * W).toFixed(1)},${(h - 6 - ((y - lo) / r) * (h - 12)).toFixed(1)}`).join(''); const zero = lo < 0 && hi > 0 ? `<line x1="0" x2="${W}" y1="${(h - 6 - ((0 - lo) / r) * (h - 12)).toFixed(1)}" y2="${(h - 6 - ((0 - lo) / r) * (h - 12)).toFixed(1)}" stroke="var(--border)" stroke-dasharray="4 4"/>` : ''; return `<svg class="linechart" viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" style="height:${h}px">${zero}${series.map((s) => `<path d="${path(s.v)}" fill="none" stroke="${s.c}" stroke-width="2" vector-effect="non-scaling-stroke"/>`).join('')}</svg><div class="legend row">${series.map((s) => `<div><i style="background:${s.c}"></i><span>${V.esc(s.n)}</span>${s.txt ? `<b>${s.txt}</b>` : ''}</div>`).join('')}</div>`; };
  V.bars = (items, h = 120, signed = false) => { const mx = Math.max(...items.map((i) => Math.abs(i.v))) || 1; return `<div class="bars" style="height:${h}px">${items.map((i) => `<div class="bar"><div class="bar-v ${signed ? (i.v >= 0 ? 'up' : 'down') : ''}">${i.txt || ''}</div><div class="bar-b" style="height:${Math.max(2, (Math.abs(i.v) / mx) * (h - 44))}px;background:${i.c || (signed ? (i.v >= 0 ? 'var(--up)' : 'var(--down)') : 'var(--accent)')}"></div><div class="bar-l">${V.esc(i.l)}</div></div>`).join('')}</div>`; };
  V.gauge = (score, label) => { const a = Math.PI * (1 - score / 100), x = 60 + 42 * Math.cos(a), y = 62 - 42 * Math.sin(a); return `<svg viewBox="0 0 120 74" width="100%" style="max-width:220px"><defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#f0506e"/><stop offset=".5" stop-color="#f5a524"/><stop offset="1" stop-color="#19c37d"/></linearGradient></defs><path d="M12 62A48 48 0 0 1 108 62" fill="none" stroke="url(#gg)" stroke-width="9" stroke-linecap="round"/><line x1="60" y1="62" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="60" cy="62" r="4" fill="currentColor"/><text x="60" y="44" text-anchor="middle" font-size="9" fill="var(--muted)">${V.esc(label)}</text></svg>`; };
  V.ring = (pc, size = 54, txt) => `<svg width="${size}" height="${size}" viewBox="0 0 42 42"><circle cx="21" cy="21" r="15.9" fill="none" stroke="var(--border)" stroke-width="4"/><circle cx="21" cy="21" r="15.9" fill="none" stroke="${pc >= 70 ? 'var(--up)' : pc >= 45 ? 'var(--warn)' : 'var(--down)'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${pc} ${100 - pc}" stroke-dashoffset="25"/><text x="21" y="22" text-anchor="middle" dominant-baseline="middle" font-size="11" font-weight="700" fill="currentColor">${txt != null ? txt : Math.round(pc)}</text></svg>`;
})();
