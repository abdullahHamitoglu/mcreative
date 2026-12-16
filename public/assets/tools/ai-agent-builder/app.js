/* أداة تخصيص تعليمات الوكيل: تعمل محلياً بالكامل. لا تخزين ولا شبكة ولا تحليلات.
   الحالة في الذاكرة فقط. كل النصوص تُدرج بـ textContent. */
(function () {
  'use strict';
  var D = window.MC_DATA;
  var LANGS = ['ar', 'en', 'tr'];
  var ROLE_IDS = Object.keys(D.roles);
  var $ = function (s, r) { return (r || document).querySelector(s); };

  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] === true) el.setAttribute(k, '');
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }

  /* ---------- الحالة (ذاكرة فقط) ---------- */
  var store = {};
  function langFromPath() { var m = location.pathname.match(/^\/(ar|en|tr)(\/|$)/); return m ? m[1] : (LANGS.indexOf(document.documentElement.lang) > -1 ? document.documentElement.lang : 'ar'); }
  var lang = langFromPath();
  var role = ROLE_IDS[0];
  var tab = 'fill';
  var desktop = window.matchMedia('(min-width: 980px)');

  function key() { return lang + '|' + role; }
  function rd() { return D.roles[role][lang]; }
  function T() { return D.ui[lang]; }

  function fieldList() {
    var list = [];
    D.groups.forEach(function (g) {
      D.common.forEach(function (f) { if (f.g === g) list.push({ k: f.k, g: g, specific: false }); });
      D.roles[role].fields.forEach(function (f) { if (f.g === g) list.push({ k: f.k, g: g, specific: true }); });
    });
    return list;
  }
  function labelOf(f) { return f.specific ? rd().labels[f.k] : D.common_labels[lang][f.k]; }

  function freshState(mode) {
    var r = rd(), values = {}, tests = [];
    fieldList().forEach(function (f) { values[f.k] = mode === 'example' ? r.ex[f.k] : ''; });
    r.tests.forEach(function (t) {
      tests.push(mode === 'example' ? { input: t.input, expected: t.expected, check: t.check, done: false } : { input: '', expected: '', check: '', done: false });
    });
    var s = { mode: mode, values: values, tests: tests, group: 0 };
    s.base = snapshot(s);
    return s;
  }
  function snapshot(s) { return JSON.stringify([s.values, s.tests.map(function (t) { return [t.input, t.expected, t.check]; })]); }
  function st() { var k = key(); if (!store[k]) store[k] = freshState('example'); return store[k]; }
  function dirty(s) { return snapshot(s) !== s.base; }

  /* ---------- بناء التعليمات ---------- */
  function build() {
    var s = st(), P = D.prompt[lang], missing = [], sections = [];
    var fields = fieldList();
    fields.forEach(function (f) { if (!String(s.values[f.k] || '').trim()) missing.push(f); });
    if (missing.length) return { ok: false, missing: missing };
    var T1 = T();
    fields.forEach(function (f) { sections.push({ kind: 'instr', title: labelOf(f)[0], body: s.values[f.k].trim() }); });
    sections.push({ kind: 'guard', title: P.guardTitle, body: P.guard(s.values.approver.trim()).map(function (x) { return '- ' + x; }).join('\n') });
    sections.push({ kind: 'data', title: P.dataTitle, body: P.data });
    var text = '# ' + P.title(rd().name) + '\n' + P.note + '\n\n' +
      sections.map(function (x) { return '## ' + x.title + '\n' + x.body; }).join('\n\n') + '\n';
    return { ok: true, sections: sections, text: text, T: T1 };
  }

  /* ---------- نسخ ---------- */
  var statusTimer;
  function say(msg, bad) {
    var el = $('#status');
    el.textContent = msg; el.className = 'status' + (bad ? ' bad' : ' ok');
    clearTimeout(statusTimer);
    statusTimer = setTimeout(function () { el.textContent = ''; el.className = 'status'; }, 6000);
  }
  function selectNode(node) {
    var r = document.createRange(); r.selectNodeContents(node);
    var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
  }
  function copyText(text, okMsg, selectNodeOnFail) {
    function fail() { if (selectNodeOnFail) selectNode(selectNodeOnFail); say(T().copyFailed, true); }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { say(okMsg); }, fail);
    } else {
      var ta = h('textarea', { 'aria-hidden': 'true', tabindex: '-1', class: 'sr-clip' });
      ta.value = text; document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; }
      document.body.removeChild(ta);
      if (ok) say(okMsg); else fail();
    }
  }

  /* ---------- عرض الواجهة ---------- */
  function applyLang() {
    var t = T();
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t.htmlTitle;
    $('#t-title').textContent = t.title;
    $('#t-sub').textContent = t.sub;
    $('#t-privacy').textContent = t.privacy;
    $('#skip').textContent = t.skip;
    var bk = $('#back-link'); if (bk) { bk.textContent = t.back; bk.setAttribute('href', '/' + lang + '/articles/ai-agent-templates'); }
    var lk = document.querySelector('.brand'); if (lk) lk.setAttribute('href', '/' + lang);
    $('#t-roleh').textContent = t.roleHeading;
    $('#modes-legend').textContent = t.modeLegend;
    $('#mode-example-l').textContent = t.modeExample;
    $('#mode-empty-l').textContent = t.modeEmpty;
    $('#langnav').setAttribute('aria-label', t.langNav);
    $('#tabs').setAttribute('aria-label', t.tablist);
    $('#tab-fill').textContent = t.tabs.fill;
    $('#tab-preview').textContent = t.tabs.preview;
    $('#tab-tests').textContent = t.tabs.tests;
    $('#t-previewh').textContent = t.previewHeading;
    $('#copy-btn').textContent = t.copy;
    $('#select-btn').textContent = t.selectText;
    $('#t-setup').textContent = t.setupNote;
    $('#t-testsh').textContent = t.testsHeading;
    $('#t-testsintro').textContent = t.testsIntro;
    $('#copy-tests').textContent = t.copyTests;
    Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
      if (b.getAttribute('data-lang') === lang) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
  }

  function renderRoles() {
    var box = $('#roles'); box.textContent = '';
    box.setAttribute('aria-label', T().roleLegend);
    ROLE_IDS.forEach(function (id, i) {
      var inp = h('input', { type: 'radio', name: 'role', value: id, id: 'role-' + id });
      if (id === role) inp.checked = true;
      inp.addEventListener('change', function () { role = id; renderAll(); });
      box.appendChild(h('label', { class: 'chip', for: 'role-' + id }, [inp, h('span', { class: 'chip-n', text: String(i + 1) }), h('span', { text: D.roles[id][lang].short })]));
    });
    var r = rd(), info = $('#roleinfo');
    info.textContent = '';
    info.appendChild(h('summary', { text: T().roleInfo + ': ' + r.name }));
    info.appendChild(h('dl', null, [
      h('dt', { text: T().when }), h('dd', { text: r.when }),
      h('dt', { text: T().limits }), h('dd', { text: r.limits }),
      h('dt', { text: T().success }), h('dd', { text: r.success })
    ]));
    $('#mode-' + st().mode).checked = true;
  }

  function groupDone(g) {
    var s = st();
    return fieldList().filter(function (f) { return f.g === g; }).every(function (f) { return String(s.values[f.k] || '').trim(); });
  }

  function renderFill() {
    var s = st(), t = T(), box = $('#panel-fill');
    box.textContent = '';
    var gi = s.group, g = D.groups[gi];

    var steps = h('ol', { class: 'gsteps', 'aria-label': t.stepOf(gi + 1, D.groups.length) });
    D.groups.forEach(function (gg, i) {
      var b = h('button', { type: 'button', class: 'gstep' + (i === gi ? ' current' : '') + (groupDone(gg) ? ' done' : ''), 'aria-label': t.groups[gg], 'aria-current': i === gi ? 'step' : false, onclick: function () { s.group = i; renderFill(); } }, [
        h('span', { class: 'gnum', text: groupDone(gg) ? '✓' : String(i + 1), 'aria-hidden': 'true' }),
        h('span', { class: 'gname', text: t.groups[gg] })
      ]);
      steps.appendChild(h('li', null, [b]));
    });
    box.appendChild(steps);

    box.appendChild(h('div', { class: 'fill-head' }, [
      h('h2', { text: t.stepOf(gi + 1, D.groups.length) + ' · ' + t.groups[g], id: 'fill-h' }),
      h('p', { class: 'hint', text: t.allRequired })
    ]));

    fieldList().filter(function (f) { return f.g === g; }).forEach(function (f) {
      var lb = labelOf(f), id = 'f-' + f.k;
      var ta = h('textarea', { id: id, rows: f.k === 'approver' ? '1' : '4', 'aria-describedby': id + '-h', autocomplete: 'off', spellcheck: 'true', 'data-k': f.k });
      ta.value = s.values[f.k] || '';
      ta.addEventListener('input', function () { s.values[f.k] = ta.value; ta.removeAttribute('aria-invalid'); refresh(); });
      ta.addEventListener('blur', function () { if (!ta.value.trim()) ta.setAttribute('aria-invalid', 'true'); });
      box.appendChild(h('div', { class: 'field' }, [
        h('label', { for: id }, [lb[0], f.specific ? h('span', { class: 'badge', text: t.specific }) : null]),
        h('p', { class: 'hint', id: id + '-h', text: lb[1] }),
        ta
      ]));
    });

    var nav = h('div', { class: 'gnav' });
    nav.appendChild(h('button', { type: 'button', class: 'btn ghost', disabled: gi === 0, text: t.prev, onclick: function () { s.group = gi - 1; renderFill(); scrollTopPanel(); } }));
    if (gi < D.groups.length - 1) nav.appendChild(h('button', { type: 'button', class: 'btn', text: t.next, onclick: function () { s.group = gi + 1; renderFill(); scrollTopPanel(); } }));
    else nav.appendChild(h('button', { type: 'button', class: 'btn', text: t.toPreview, onclick: function () { setTab(desktop.matches ? 'fill' : 'preview'); if (desktop.matches) $('#copy-btn').focus(); } }));
    box.appendChild(nav);
    refresh();
  }
  function scrollTopPanel() { var el = $('#fill-nav-anchor') || $('#panel-fill'); var top = el.getBoundingClientRect().top; if (top < 0) window.scrollTo({ top: top + window.scrollY - 8 }); }

  function renderPreview() {
    var t = T(), b = build(), body = $('#preview-body'), miss = $('#preview-missing');
    var total = fieldList().length, done = total - (b.ok ? 0 : b.missing.length);
    $('#progress').textContent = t.progress(done, total);
    $('#bar-fill').style.width = Math.round(done / total * 100) + '%';
    $('#bar').setAttribute('aria-valuenow', String(done)); $('#bar').setAttribute('aria-valuemax', String(total));
    body.textContent = ''; miss.textContent = '';
    $('#copy-btn').disabled = !b.ok; $('#select-btn').disabled = !b.ok;
    if (!b.ok) {
      miss.hidden = false; body.hidden = true;
      miss.appendChild(h('p', { text: t.previewMissing(b.missing.length) }));
      var ul = h('ul', { class: 'misslist' });
      b.missing.forEach(function (f) {
        ul.appendChild(h('li', null, [h('button', { type: 'button', class: 'misslink', text: labelOf(f)[0], onclick: function () { jumpTo(f); } })]));
      });
      miss.appendChild(ul);
      $('#chars').textContent = '';
      return;
    }
    miss.hidden = true; body.hidden = false;
    var kinds = { instr: t.kindInstr, guard: t.kindGuard, data: t.kindData };
    body.appendChild(h('h3', { class: 'doc-title', text: D.prompt[lang].title(rd().name) }));
    body.appendChild(h('p', { class: 'doc-note', text: D.prompt[lang].note }));
    b.sections.forEach(function (x) {
      body.appendChild(h('section', { class: 'sec ' + x.kind }, [
        h('div', { class: 'sec-top' }, [h('h4', { text: x.title }), h('span', { class: 'kind', text: kinds[x.kind] })]),
        h('div', { class: 'sec-body', text: x.body })
      ]));
    });
    $('#chars').textContent = t.chars(b.text.length);
  }
  function jumpTo(f) {
    var s = st(); s.group = D.groups.indexOf(f.g);
    setTab('fill'); renderFill();
    var el = $('#f-' + f.k); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); }
  }

  function renderTests() {
    var s = st(), t = T(), box = $('#tests-list'); box.textContent = '';
    s.tests.forEach(function (x, i) {
      var id = 'test-' + i;
      function area(k, label, rows) {
        var ta = h('textarea', { id: id + '-' + k, rows: rows, autocomplete: 'off' });
        ta.value = x[k];
        ta.addEventListener('input', function () { x[k] = ta.value; });
        return h('div', { class: 'field' }, [h('label', { for: id + '-' + k, text: label }), ta]);
      }
      var chk = h('input', { type: 'checkbox', id: id + '-done' });
      chk.checked = x.done;
      chk.addEventListener('change', function () { x.done = chk.checked; });
      box.appendChild(h('article', { class: 'test ' + (i === 0 ? 'normal' : 'exception'), 'aria-labelledby': id + '-t' }, [
        h('h3', { id: id + '-t', text: (i + 1) + '. ' + t.testKinds[i] }),
        area('input', t.testInput, 3), area('expected', t.testExpected, 3), area('check', t.testCheck, 2),
        h('div', { class: 'test-foot' }, [
          h('label', { class: 'check', for: id + '-done' }, [chk, h('span', { text: t.testDone })]),
          h('button', { type: 'button', class: 'btn small ghost', text: t.copyTest, onclick: function () { if (!testComplete(i)) { say(t.testEmptyCopy, true); return; } copyText(testText(i), t.testCopied); } })
        ])
      ]));
    });
  }
  function testComplete(i) { var x = st().tests[i]; return !!(x.input.trim() && x.expected.trim() && x.check.trim()); }
  function testText(i) {
    var t = T(), x = st().tests[i];
    return t.testIntroLine + ' (' + t.testKinds[i] + ')\n\n' + t.testInput + ':\n' + x.input + '\n\n' + t.testExpected + ':\n' + x.expected + '\n\n' + t.testCheck + ':\n' + x.check + '\n';
  }

  function refresh() { renderPreview(); updateStepMarks(); }
  function updateStepMarks() {
    var items = document.querySelectorAll('.gstep');
    D.groups.forEach(function (g, i) {
      var b = items[i]; if (!b) return;
      var done = groupDone(g);
      b.classList.toggle('done', done);
      b.querySelector('.gnum').textContent = done ? '✓' : String(i + 1);
    });
  }

  function setTab(name) {
    if (desktop.matches && name === 'preview') name = 'fill';
    tab = name;
    ['fill', 'preview', 'tests'].forEach(function (n) {
      var sel = n === name;
      var btn = $('#tab-' + n); btn.setAttribute('aria-selected', sel ? 'true' : 'false'); btn.tabIndex = sel ? 0 : -1;
    });
    $('#panel-fill').hidden = name !== 'fill';
    $('#panel-tests').hidden = name !== 'tests';
    $('#panel-preview').classList.toggle('show', name === 'preview');
  }

  function renderAll() {
    applyLang(); renderRoles(); renderFill(); renderTests(); setTab(tab);
  }

  /* ---------- أحداث ثابتة ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-lang]'), function (b) {
    b.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      var next = b.getAttribute('data-lang');
      if (next === lang) return;
      lang = next;
      try { history.pushState(null, '', b.getAttribute('href')); } catch { /* لا شيء */ }
      renderAll();
    });
  });
  ['example', 'empty'].forEach(function (m) {
    $('#mode-' + m).addEventListener('change', function () {
      var s = st();
      if (s.mode === m) return;
      if (dirty(s) && !window.confirm(T().confirmMode)) { $('#mode-' + s.mode).checked = true; return; }
      store[key()] = freshState(m);
      renderRoles(); renderFill(); renderTests();
    });
  });
  ['fill', 'preview', 'tests'].forEach(function (n, i, arr) {
    var b = $('#tab-' + n);
    b.addEventListener('click', function () { setTab(n); if (!desktop.matches) { var tb = $('#panel-' + n); window.scrollTo({ top: Math.max(0, tb.getBoundingClientRect().top + window.scrollY - 8) }); } });
    b.addEventListener('keydown', function (e) {
      var vis = arr.filter(function (x) { return $('#tab-' + x).offsetParent !== null; });
      var idx = vis.indexOf(n), rtl = document.documentElement.dir === 'rtl', d = 0;
      if (e.key === 'ArrowRight') d = rtl ? -1 : 1; else if (e.key === 'ArrowLeft') d = rtl ? 1 : -1; else return;
      e.preventDefault();
      var nx = vis[(idx + d + vis.length) % vis.length]; setTab(nx); $('#tab-' + nx).focus();
    });
  });
  $('#copy-btn').addEventListener('click', function () {
    var b = build();
    if (!b.ok) { say(T().previewMissing(b.missing.length), true); return; }
    copyText(b.text, T().copied, $('#preview-body'));
  });
  $('#select-btn').addEventListener('click', function () { selectNode($('#preview-body')); });
  $('#copy-tests').addEventListener('click', function () {
    if (!st().tests.every(function (_, i) { return testComplete(i); })) { say(T().testEmptyCopy, true); return; }
    copyText(st().tests.map(function (_, i) { return testText(i); }).join('\n---\n\n'), T().testCopied);
  });
  window.addEventListener('popstate', function () { var l = langFromPath(); if (l !== lang) { lang = l; renderAll(); } });
  desktop.addEventListener('change', function () { setTab(tab); });

  renderAll();
})();
