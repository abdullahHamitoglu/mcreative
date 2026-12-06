/* Shared behaviour for the generated pages (projects list / project): header, drawer, reveal, filter. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var header = $('#site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 24); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* reveal on scroll (the CSS only hides .reveal when motion is allowed) */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var rv = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rv.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { rv.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* mobile drawer with focus trap */
  var openBtn = $('#mobile-menu-open'), closeBtn = $('#mobile-menu-close'), drawer = $('#mobile-drawer');
  if (openBtn && closeBtn && drawer) {
    var openDrawer = function () { drawer.hidden = false; drawer.classList.add('open'); openBtn.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; closeBtn.focus(); };
    var closeDrawer = function (back) { drawer.classList.remove('open'); drawer.hidden = true; openBtn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; if (back) openBtn.focus(); };
    openBtn.addEventListener('click', openDrawer);
    closeBtn.addEventListener('click', function () { closeDrawer(true); });
    $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { closeDrawer(false); }); });
    document.addEventListener('keydown', function (e) {
      if (drawer.hidden) return;
      if (e.key === 'Escape') { closeDrawer(true); return; }
      if (e.key === 'Tab') {
        var f = $$('a[href], button', drawer), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.matchMedia('(min-width:1025px)').addEventListener('change', function (m) { if (m.matches && !drawer.hidden) closeDrawer(false); });
  }

  /* filter: All / Design / Development (buttons: keyboard + screen-reader friendly) */
  var chips = $$('[data-filter]'), cards = $$('#proj-grid [data-discipline]'), status = $('#filter-status');
  if (chips.length && cards.length) {
    var apply = function (key, fromUser) {
      var shown = 0;
      cards.forEach(function (c) {
        var show = key === 'all' || c.getAttribute('data-discipline') === key;
        c.hidden = !show;
        if (show) { shown++; c.classList.add('in'); }
      });
      chips.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-filter') === key ? 'true' : 'false'); });
      if (status) status.textContent = 'عدد الأعمال المعروضة: ' + shown;
      if (fromUser && window.history && history.replaceState) history.replaceState(null, '', key === 'all' ? location.pathname + location.search : '#' + key);
    };
    chips.forEach(function (b) { b.addEventListener('click', function () { apply(b.getAttribute('data-filter'), true); }); });
    var h = (location.hash || '').replace('#', '');
    if (h === 'design' || h === 'development') apply(h, false);
  }
})();
