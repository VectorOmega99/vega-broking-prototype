/* Vega test harness — page UI */
(function () {
  const $ = (s) => document.querySelector(s), esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const sel = $('#t-only'); T.CATS.forEach((c) => { const o = document.createElement('option'); o.value = c; o.textContent = c + ' only'; sel.appendChild(o); });
  const row = (r) => `<div class="trow ${r.status}"><span class="i">${r.status === 'pass' ? '✓' : r.status === 'skip' ? '–' : '✕'}</span><div>${esc(r.name)}${r.err ? `<small class="e">${esc(r.err)}</small>` : ''}${r.notes.length ? `<small>${esc(r.notes.join('\n'))}</small>` : ''}</div><span class="ms">${r.ms} ms</span></div>`;
  function paint() {
    const R = T.results, cats = T.CATS.filter((c) => R.some((r) => r.cat === c));
    $('#t-sum').innerHTML = `<div class="tgrid">${cats.map((c) => { const x = R.filter((r) => r.cat === c), f = x.filter((r) => r.status === 'fail').length; return `<div class="tbox ${f ? 'bad' : 'good'}"><b>${c}</b><span>${x.filter((r) => r.status === 'pass').length} of ${x.length} passed${f ? ` · ${f} failed` : ''}</span></div>`; }).join('')}</div>`;
    $('#t-out').innerHTML = cats.map((c) => `<div class="card tcat"><h3>${c}</h3>${R.filter((r) => r.cat === c).map(row).join('')}</div>`).join('');
  }
  async function go(only) {
    $('#t-run').disabled = true; $('#t-json').disabled = true; $('#t-out').innerHTML = ''; $('#t-sum').innerHTML = '';
    const rep = await T.run(only, (r, starting) => { $('#t-now').textContent = starting ? `Running: ${r.cat} — ${r.name}` : ''; if (!starting) paint(); });
    $('#t-now').textContent = `Finished in ${(rep.totalMs / 1000).toFixed(1)} s: ${rep.pass} passed, ${rep.fail} failed, ${rep.skip} skipped.`; $('#t-run').disabled = false; $('#t-json').disabled = false;
  }
  $('#t-run').addEventListener('click', () => go(sel.value ? [sel.value] : []));
  $('#t-json').addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(window.__report, null, 2)], { type: 'application/json' })); a.download = 'vega-test-results.json'; a.click(); });
  const q = new URLSearchParams(location.search); if (q.has('run')) go((q.get('only') || '').split(',').filter(Boolean));
})();
