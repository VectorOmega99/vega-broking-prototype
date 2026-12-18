/* Vega mobile shell: phone frame on a computer, straight into the app on a phone */
(function () {
  if (Math.min(window.innerWidth, screen.width) <= 600) { location.replace('../index.html' + location.hash); return; }
  var env = window.VEGA_ENV || {}, links = [];
  if (env.app) links.push('<a href="' + env.app + '/" target="_blank" rel="noopener">Desktop app</a>');
  if (env.console) links.push('<a href="' + env.console + '/" target="_blank" rel="noopener">Console</a>');
  if (!env.app) links.push('<a href="../">Desktop app</a>', '<a href="../console/">Console</a>');
  document.getElementById('others').innerHTML = 'Also open: ' + links.join(' · ');
})();
