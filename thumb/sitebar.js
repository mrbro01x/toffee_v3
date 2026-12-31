/* Small top bar for the reader pages, so they feel like part of the whole site: Home + Account/Login.
   Self-contained on purpose (it injects its own CSS), so it works on every reader page. */
(function () {
  if (document.querySelector('.ep-sitebar')) return;
  var css = '@font-face{font-family:"EpBrand";src:url("https://raw.githubusercontent.com/mrbro01x/toffee_v3/refs/heads/main/thumb/BiplobiJuly.ttf") format("truetype")}' +
    '.ep-sitebar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 16px;' +
    'background:#fff;color:#17201d;border-bottom:1px solid #dfe5e2;font:15px/1.4 -apple-system,BlinkMacSystemFont,"July","Segoe UI",Arial,sans-serif;' +
    '-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}' +
    'body.dark .ep-sitebar{background:#1a211e;color:#eaf0ed;border-bottom-color:#2b3531}' +
    '.ep-sitebar a{color:inherit;text-decoration:none}' +
    '.ep-sitebar a:focus:not(:focus-visible){outline:none}' +
    '.ep-brand{display:flex;align-items:center;gap:8px;min-width:0}' +
    '.ep-brand img{width:28px;height:28px;object-fit:contain;flex-shrink:0}' +
    '.ep-brand span{font:normal 1.35rem/1.2 "EpBrand","July",sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.ep-links{display:flex;gap:8px;flex-shrink:0}' +
    '.ep-links a{padding:3px 14px;border:1px solid #dfe5e2;border-radius:20px;font-weight:700}' +
    'body.dark .ep-links a{border-color:#2b3531}';
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var loggedIn = false;
  try { loggedIn = !!localStorage.getItem('epaper_session'); } catch (e) {}
  var account = loggedIn ? '/account' : '/login?next=' + encodeURIComponent(location.pathname);
  var bar = document.createElement('nav');
  bar.className = 'ep-sitebar';
  bar.setAttribute('aria-label', 'Site');
  bar.innerHTML = '<a class="ep-brand" href="/"><img src="https://raw.githubusercontent.com/mrbro01x/toffee_v3/refs/heads/main/thumb/logo.png" alt="" width="28" height="28"><span>পত্রালিকা</span></a>' +
    '<span class="ep-links"><a href="/">হোম</a><a href="' + account + '">' + (loggedIn ? 'অ্যাকাউন্ট' : 'লগইন') + '</a></span>';
  document.body.insertBefore(bar, document.body.firstChild);
})();
