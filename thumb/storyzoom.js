/* Story popup helper for the Daily Star and Prothom Alo pages.
   - Pinch zoom enlarges only the story image; the page behind, the buttons and the layout stay the same size.
   - The page behind the popup can't scroll while it is open.
   - The phone's Back button closes the popup instead of leaving the page.
   It watches the popup (#modal) so the existing page scripts need no changes. */
(function () {
  var modal = document.getElementById('modal');
  var content = document.getElementById('modal-content');
  if (!modal || !content) return;

  var style = document.createElement('style');
  style.textContent =
    '#modal,#modal-content{touch-action:pan-x pan-y;overscroll-behavior:contain}' +
    'body.story-open{position:fixed;left:0;right:0;overflow:hidden}';
  document.head.appendChild(style);

  var zoom = 1, pinch = null, pageScrollY = 0;
  var isOpen = !modal.classList.contains('hidden');

  function images() { return content.querySelectorAll('img'); }

  function applyZoom() {
    images().forEach(function (img) {
      if (zoom === 1) { img.style.width = ''; img.style.maxWidth = ''; }
      else { img.style.maxWidth = 'none'; img.style.width = (Number(img.dataset.base) * zoom) + 'px'; }
    });
  }

  function setZoom(z, x, y) {
    z = Math.min(4, Math.max(1, z));
    var ratio = z / zoom;
    var left = (content.scrollLeft + x) * ratio - x;
    var top = (content.scrollTop + y) * ratio - y;
    zoom = z;
    applyZoom();
    content.scrollLeft = left;
    content.scrollTop = top;
  }

  function gap(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }

  content.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 2) return;
    if (zoom === 1) images().forEach(function (img) { img.dataset.base = img.getBoundingClientRect().width; });
    pinch = { gap: gap(e.touches), zoom: zoom };
  }, { passive: true });

  content.addEventListener('touchmove', function (e) {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    var t = e.touches, r = content.getBoundingClientRect();
    setZoom(pinch.zoom * gap(t) / pinch.gap, (t[0].clientX + t[1].clientX) / 2 - r.left, (t[0].clientY + t[1].clientY) / 2 - r.top);
  }, { passive: false });

  ['touchend', 'touchcancel'].forEach(function (type) {
    content.addEventListener(type, function (e) { if (e.touches.length < 2) pinch = null; });
  });

  // Older iOS Safari ignores touch-action for pinches
  ['gesturestart', 'gesturechange'].forEach(function (type) {
    modal.addEventListener(type, function (e) { e.preventDefault(); });
  });

  function lockPage() {
    pageScrollY = window.scrollY;
    document.body.style.top = '-' + pageScrollY + 'px';
    document.body.classList.add('story-open');
  }

  function unlockPage() {
    document.body.classList.remove('story-open');
    document.body.style.top = '';
    window.scrollTo({ top: pageScrollY, behavior: 'instant' });   // the page may use smooth scrolling; jump back at once
  }

  new MutationObserver(function () {
    var nowOpen = !modal.classList.contains('hidden');
    if (nowOpen === isOpen) return;
    isOpen = nowOpen;
    zoom = 1; pinch = null; content.scrollLeft = 0;
    if (isOpen) {
      lockPage();
      history.pushState({ story: true }, '');                       // so Back closes the popup
    } else {
      unlockPage();
      if (history.state && history.state.story) history.back();     // closed with × or a tap outside: drop the extra history entry
    }
  }).observe(modal, { attributes: true, attributeFilter: ['class'] });

  window.addEventListener('popstate', function () {
    if (isOpen) modal.classList.add('hidden');
  });

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
})();
