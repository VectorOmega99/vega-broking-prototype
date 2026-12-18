/* Vega prototype — installable app: service worker, install prompt, standalone detection */
(function () {
  let deferred = null;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  V.pwa = {
    standalone,
    btn: (cls = 'btn sm primary') => (standalone() ? '' : `<button class="${cls}" data-act="pwaInstall">${V.icon('download', 15)} Install the app</button>`),
  };
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', () => { deferred = null; V.toast('<b>Vega installed</b><br>Open it from your home screen.', 'ok'); });
  V.actions.pwaInstall = async () => {
    if (deferred) { deferred.prompt(); try { await deferred.userChoice; } catch (e) {} deferred = null; return; }
    const step = (n, t) => `<div class="li"><span class="badge info">${n}</span><div class="t"><span style="white-space:normal">${t}</span></div></div>`;
    V.modal.open(`<div class="modal-h"><h2>Install Vega on your phone</h2><button class="iconbtn" data-act="closeModal">${V.icon('x')}</button></div>
      <p class="small muted" style="margin-bottom:10px">Vega installs straight from the browser — no app store. It then opens full screen from your home screen and works offline.</p>
      <h4 style="margin:10px 0 4px">${ios() ? 'On this iPhone or iPad (Safari)' : 'iPhone or iPad (Safari)'}</h4>
      ${step(1, 'Tap the <b>Share</b> button in the Safari toolbar.')}${step(2, 'Scroll down and tap <b>Add to Home Screen</b>.')}${step(3, 'Tap <b>Add</b>. Vega appears on your home screen.')}
      <h4 style="margin:14px 0 4px">Android (Chrome)</h4>
      ${step(1, 'Tap the <b>⋮</b> menu at the top right.')}${step(2, 'Tap <b>Install app</b> or <b>Add to Home screen</b>.')}${step(3, 'Confirm with <b>Install</b>.')}
      <h4 style="margin:14px 0 4px">Computer (Chrome or Edge)</h4>
      ${step(1, 'Click the install icon at the right of the address bar, then <b>Install</b>.')}`);
  };
  if ('serviceWorker' in navigator && location.protocol !== 'file:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
