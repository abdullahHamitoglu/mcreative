// The private boards page. The address says which board; the key comes after "#" in the link, stays in this
// browser only, and goes to /api/board in the Authorization header. Nothing here names a board.
;(() => {
  'use strict'

  const STATUS = { decide: 'ناطرة قرارك', doing: 'عم تنشغل', sched: 'مجدولة', later: 'مؤجّلة', done: 'خلصت', off: 'انشالت' }
  const PROGRESS = { new: 'وصل', doing: 'عم ننفّذ', done: 'تنفّذ', rejected: 'ما رح ننفّذه' }
  const OPEN = ['decide', 'doing', 'sched']
  const DEFAULT_OPTIONS = {
    later: ['نرجعلها هلأ', 'عدّلها', 'نشيلها'],
    done: ['نعمل متلها', 'بدي عدّل عليها'],
    off: ['رجّعوها'],
  }
  const OPTIONS = ['نعملها', 'عدّلها', 'نأجّلها', 'نشيلها']
  const NO_LINK = 'الرابط ناقص. افتح اللوحة من الرابط الكامل اللي وصلك.'

  const slug = location.pathname.split('/')[2] || ''
  const api = '/api/board/' + encodeURIComponent(slug)
  const KEY = 'board:' + slug
  const DRAFTS = KEY + ':drafts'

  const $ = (id) => document.getElementById(id)
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt() + ';')
  const store = {
    get: (name) => {
      try {
        return localStorage.getItem(name)
      } catch {
        return null
      }
    },
    set: (name, value) => {
      try {
        if (value) localStorage.setItem(name, value)
        else localStorage.removeItem(name)
      } catch {}
    },
  }

  let key = ''
  let board = null
  let comments = []
  let version = ''
  let tab = 'owe'
  let open = 0
  let openedAs = '' // the state of the open item when it was opened: it does not jump away after an answer
  let fullText = false
  let stale = false
  let waiting = false // new data arrived while the owner was typing
  const busy = new Set()
  const errors = {}
  const retryIds = {}
  let drafts = {}
  try {
    drafts = JSON.parse(store.get(DRAFTS)) || {}
  } catch {}

  // ---------- Server ----------

  async function call(path, body, withKey = key) {
    let res
    try {
      res = await fetch(api + path, {
        method: body ? 'POST' : 'GET',
        headers: { Authorization: 'Bearer ' + withKey, ...(body && { 'Content-Type': 'application/json' }) },
        body: body && JSON.stringify(body),
        cache: 'no-store',
        credentials: 'omit',
        signal: AbortSignal.timeout(20000),
      })
      if (res.ok) return await res.json()
    } catch {
      throw { offline: true }
    }
    throw { status: res.status }
  }

  const why = (err) =>
    err.offline
      ? 'ما في اتصال.'
      : err.status === 404
        ? 'هالرابط ما عاد يفتح اللوحة.'
        : err.status === 429
          ? 'في ضغط، استنى دقيقة.'
          : 'صار خطأ عنا.'

  function take(data) {
    version = data.version
    if (data.unchanged) return false
    board = data.board
    comments = data.comments
    return true
  }

  async function refresh() {
    if (!board || document.hidden || busy.size) return
    try {
      const data = await call('?v=' + version)
      if (busy.size) return // an entry was sent meanwhile: this answer may miss it
      const changed = take(data)
      if (changed || stale) {
        stale = false
        if (document.activeElement?.tagName === 'TEXTAREA') waiting = true
        else render()
      }
    } catch {
      stale = true
      $('sub').textContent = subtitle()
    }
  }

  // ---------- Entries ----------

  const itemOf = (n) => board.data.ideas.find((x) => x.n === n)
  const entriesOf = (n) => comments.filter((c) => c.n === n)
  const isOpen = (x) => OPEN.includes(x.s)
  const valid = (c) => !c.undone && c.status !== 'rejected'
  const isNewQuestion = (x, time) => Boolean(x.ask) && time <= Date.parse(x.ask.at)

  /** The last thing the owner said about an item, here or in the chat (x.dec), in any state of the item. */
  function answerOf(x) {
    const entry = entriesOf(x.n).findLast(valid)
    const time = entry ? Date.parse(entry.createdAt) : 0
    const said = x.dec ? Date.parse(x.dec.at) : 0
    const takenBack = comments.some((c) => c.n === x.n && c.undone && Date.parse(c.createdAt) <= said && Date.parse(c.updatedAt) > said)
    if (said > time && !takenBack) return { label: 'قرارك', text: x.dec.t, time: said }
    if (!entry) return null
    const label = { decision: 'قرارك', executed: 'علّمتها', comment: 'كتبت' }[entry.type]
    return { label, text: entry.type === 'executed' ? 'تم التنفيذ' : entry.text, time, status: entry.status }
  }

  /** ask: answered before, one question left. wait: no answer yet. mine: answered, nothing left. "": needs no answer. */
  function stateOf(x) {
    const answer = answerOf(x)
    if (x.ask && isNewQuestion(x, answer?.time || 0)) return 'ask'
    return answer ? 'mine' : x.s === 'decide' ? 'wait' : ''
  }

  /** The button in force: with a newer question, only an answer to that question counts. */
  const decisionOf = (x) => entriesOf(x.n).findLast((c) => c.type === 'decision' && valid(c) && !isNewQuestion(x, Date.parse(c.createdAt)))
  const executedOf = (x) => entriesOf(x.n).findLast((c) => c.type === 'executed' && valid(c) && c.at === x.s)
  /** Work for a person: not a question to answer, and not an answer the team is still acting on. */
  const isYours = (x) => x.you && isOpen(x) && !executedOf(x) && !['ask', 'wait'].includes(stateOf(x)) && !['new', 'doing'].includes(answerOf(x)?.status)
  const optionsOf = (x) => (x.o?.length ? x.o : x.ask ? [] : DEFAULT_OPTIONS[x.s] || OPTIONS)

  function put(comment) {
    const i = comments.findIndex((c) => c.id === comment.id)
    if (i < 0) comments.push(comment)
    else comments[i] = comment
    version = ''
  }

  const say = (text) => ($('live').textContent = text)

  /** Runs one save: blocks the item's buttons, then shows the saved entry or why it failed. */
  async function saving(n, what, action, done) {
    if (busy.has(n)) return
    busy.add(n)
    delete errors[n]
    render()
    try {
      const { comment } = await action()
      put(comment)
      done?.()
      say(what.ok)
    } catch (err) {
      errors[n] = { place: what.place, text: what.fail + ' ' + why(err) }
      say(errors[n].text)
    }
    busy.delete(n)
    render()
  }

  /** The same id for every try of the same entry, so the server never saves it twice. */
  function idFor(name) {
    return (retryIds[name] ||= crypto.randomUUID())
  }

  function sendEntry(n, type, text) {
    const name = [n, type, text].join('|')
    const what =
      type === 'executed'
        ? { place: 'done', ok: 'انحفظ: تم التنفيذ', fail: 'ما انحفظ إنها تنفّذت. اضغط مرة تانية.' }
        : { place: 'decision', ok: 'انحفظ قرارك: ' + text, fail: 'ما انحفظ القرار. اضغط مرة تانية.' }
    return saving(
      n,
      what,
      () => call('', { id: idFor(name), n, type, ...(text && { text }) }),
      () => delete retryIds[name],
    )
  }

  function undo(n, id, place) {
    return saving(n, { place, ok: 'تراجعت عنه', fail: 'ما زبط التراجع. اضغط مرة تانية.' }, () => call('/undo', { id }))
  }

  function sendComment(n) {
    const draft = drafts[n]
    const text = draft?.t.trim()
    if (!text) {
      errors[n] = { place: 'comment', text: 'اكتب تعليقك أول.' }
      render()
      document.querySelector(`[data-f="t${n}"]`)?.focus()
      return
    }
    return saving(
      n,
      { place: 'comment', ok: 'وصل تعليقك', fail: 'ما انبعت التعليق. نصّك محفوظ هون، اضغط ابعت مرة تانية.' },
      () => call('', { id: draft.id, n, type: 'comment', text }),
      () => {
        if (drafts[n]?.id === draft.id) delete drafts[n] // else: something new was typed meanwhile
        saveDrafts()
      },
    )
  }

  const saveDrafts = () => store.set(DRAFTS, Object.keys(drafts).length ? JSON.stringify(drafts) : '')

  // ---------- Drawing ----------

  const two = (value) => String(value).padStart(2, '0')
  function when(iso) {
    const d = new Date(iso)
    return `<bdi>${d.getDate()}/${d.getMonth() + 1}</bdi> الساعة <bdi>${two(d.getHours())}:${two(d.getMinutes())}</bdi>`
  }

  function subtitle() {
    const m = /^(\d+)-(\d+)-(\d+) ([\d:]+)$/.exec(board.data.updated)
    const updated = m ? `${m[3]}/${m[2]}/${m[1]} الساعة ${m[4]}` : board.data.updated
    return `${board.data.ideas.length} بند. آخر تحديث ${updated}${stale ? '. ما في اتصال هلأ' : ''}`
  }

  const row = (label, value) => (value ? `<p><b>${label}</b>${esc(value)}</p>` : '')
  const errorAt = (n, place) => (errors[n]?.place === place ? `<p class="note err">${esc(errors[n].text)}</p>` : '')

  function entry(c) {
    const what = c.type === 'decision' ? 'قرار: ' + c.text : c.type === 'executed' ? 'تم التنفيذ' + (c.text ? ': ' + c.text : '') : c.text
    return `<div class="e${c.undone ? ' off' : ''}"><div class="txt">${esc(what)}</div>
<div class="m"><span class="c">${c.undone ? 'تراجعت عنه' : PROGRESS[c.status]}</span>${esc(c.author)} ${when(c.createdAt)}</div>
${c.reply ? `<div class="reply"><b>رد مدير الفريق</b>${esc(c.reply)}</div>` : ''}</div>`
  }

  function body(x) {
    // Not "disabled": that would throw the keyboard focus away. saving() ignores a second press.
    const off = busy.has(x.n) ? ' aria-disabled="true"' : ''
    const decision = decisionOf(x)
    const executed = executedOf(x)
    const options = optionsOf(x)
    const thread = entriesOf(x.n)
    const links = (x.src || []).filter((s) => /^https:\/\//.test(s[1]))
    return `<div class="b">${x.img ? `<img src="${esc(x.img)}" alt="${esc(x.t)}">` : ''}
${x.ask ? `<p class="ask"><b>${stateOf(x) === 'ask' ? 'باقي منك' : 'السؤال'}</b>${esc(x.ask.t)}</p>` : ''}
${row('الفكرة', x.d)}${x.need === x.ask?.t ? '' : row(x.s === 'decide' ? 'شو بدها منك' : 'وين وصلنا', x.need)}${row('رأيي', x.rec)}${row('مين ماسكها', x.who)}
${x.text ? `<details${fullText ? ' open' : ''}><summary>النص كامل</summary><pre>${esc(x.text)}</pre></details>` : ''}
${links.map((s) => `<a href="${esc(s[1])}" target="_blank" rel="noopener noreferrer">${esc(s[0])}</a>`).join('')}
${
  options.length
    ? `<div class="lab">${x.ask ? 'جوابك' : 'قرارك'}</div><div class="r">${options
        .map((o, i) => `<button data-f="o${x.n}-${i}" data-a="${esc(o)}" aria-pressed="${decision?.text === o}"${off}>${esc(o)}</button>`)
        .join('')}</div>`
    : ''
}${decision ? `<div class="r took"><span>قرارك: ${esc(decision.text)}</span><button data-f="d${x.n}" data-back="${esc(decision.id)}"${off}>تراجع</button></div>` : ''}${errorAt(x.n, 'decision')}
${
  isOpen(x)
    ? `<div class="lab">التنفيذ</div><div class="r">${
        executed
          ? `<span>علّمتها: تم التنفيذ</span><button data-f="x${x.n}" data-undo="${esc(executed.id)}"${off}>تراجع</button>`
          : `<button data-f="x${x.n}" data-done${off}>تم التنفيذ</button>`
      }</div>${errorAt(x.n, 'done')}`
    : ''
}
<div class="lab">التعليقات</div>
${thread.map(entry).join('')}
<textarea rows="3" maxlength="4000" data-f="t${x.n}" aria-label="تعليقك على البند ${x.n}" placeholder="${esc(x.ph || 'اكتب تعليقك')}">${esc(drafts[x.n]?.t)}</textarea>
${errorAt(x.n, 'comment')}
<div class="r send"><button class="go" data-f="s${x.n}" data-send${off}>${off ? 'عم نحفظ…' : 'ابعت'}</button></div></div>`
  }

  const day = (time) => new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'numeric' })

  /** Under the title: where the item stands, what the owner said, and what is still asked. */
  function summary(x) {
    const state = stateOf(x)
    const answer = answerOf(x)
    const n = entriesOf(x.n).filter((c) => c.type === 'comment').length
    const count = n === 1 ? 'تعليق' : n === 2 ? 'تعليقين' : n < 11 ? n + ' تعليقات' : n + ' تعليق'
    const label = state === 'ask' ? 'باقي منك جواب' : state !== 'mine' ? STATUS[x.s] : answer.status === 'new' ? 'وصل، منبلّش فيه' : x.s === 'decide' ? 'عم ننفّذ' : STATUS[x.s]
    const asked = state === 'ask' ? x.ask.t : state === 'wait' ? x.need : ''
    return `<span class="m">${x.flag ? `<span class="c hot">${esc(x.flag)}</span>` : ''}<span class="c${state === 'ask' ? ' hot' : ''}">${esc(label)}</span>${n ? `<span class="c">${count}</span>` : ''}${esc(x.date || x.g)}</span>
${answer ? `<span class="said"><b>✓ ${answer.label}:</b> <bdi>${esc(answer.text)}</bdi> <bdi class="m">${day(answer.time)}</bdi></span>` : ''}
${asked ? `<span class="asked">${state === 'ask' ? '<b>باقي:</b> ' : ''}${esc(asked)}</span>` : ''}`
  }

  const placeOf = (x) => (x.n === open && openedAs) || stateOf(x)
  const byTop = (a, b) => (a.top || 99) - (b.top || 99)

  /** The items to show, in groups: [heading, items]. */
  function groups() {
    const q = $('q').value.trim()
    const [kind, value] = [$('g').value.slice(0, 1), $('g').value.slice(2)]
    const found = (x) => String(x.n) === q || (!/^\d+$/.test(q) && [x.t, x.d, x.g, x.need, x.text, x.ask?.t].join(' ').includes(q))
    const all = board.data.ideas
    if (q || kind) return [['', all.filter((x) => (!kind || (kind === 's' ? x.s : x.g) === value) && (!q || found(x)))]]
    const by = (test) => all.filter(test).sort(byTop)
    if (tab === 'owe')
      return [
        ['بلّشنا فيها، وباقي منك جواب', by((x) => placeOf(x) === 'ask')],
        ['لسا ما قررت فيها', by((x) => placeOf(x) === 'wait')],
      ]
    if (tab === 'mine') {
      const answered = by(answerOf).sort((a, b) => answerOf(b).time - answerOf(a).time)
      const left = (x) => stateOf(x) === 'ask'
      return [
        ['ماشية، ما بدها منك شي', answered.filter((x) => !left(x) && isOpen(x))],
        ['باقي منك جواب', answered.filter(left)],
        ['خلصت أو تأجّلت', answered.filter((x) => !left(x) && !isOpen(x))],
      ]
    }
    return [['', tab === 'you' ? all.filter((x) => isYours(x) || (x.you && x.n === open)) : all]]
  }

  function empty() {
    if ($('q').value || $('g').value) return 'ما في فكرة بهالبحث. امسح الكلمة أو غيّر الفلتر.'
    return { owe: 'ما في شي معلّق عليك.', mine: 'لسا ما قررت بشي هون.', you: 'ما في شي عليكم هلأ.' }[tab] || 'ما في شي هون هلأ.'
  }

  const card = (x) => `<div class="i ${stateOf(x)}" data-n="${x.n}"><button class="h" data-f="h${x.n}" aria-expanded="${open === x.n}"><span class="no">${x.n}</span><span><b class="t">${esc(x.t)}</b>${summary(x)}</span><span aria-hidden="true">${open === x.n ? '−' : '+'}</span></button>${open === x.n ? body(x) : ''}</div>`

  /** Draws everything again and puts the focus (and the caret) back where it was. */
  function render() {
    waiting = false
    const active = document.activeElement
    const focus = active?.dataset?.f
    const caret = active?.tagName === 'TEXTAREA' ? [active.selectionStart, active.selectionEnd] : null
    const ideas = board.data.ideas
    const tabs = [
      ['owe', 'معلّق عليك', ideas.filter((x) => ['ask', 'wait'].includes(stateOf(x))).length],
      ['mine', 'قررت فيها', ideas.filter(answerOf).length],
      ['you', 'شغل عليكم', ideas.filter(isYours).length],
      ['all', 'الكل', ideas.length],
    ]
    const filtered = $('q').value.trim() || $('g').value

    $('sub').textContent = subtitle()
    $('tabs').innerHTML = tabs.map(([id, label, n]) => `<button data-f="tab-${id}" data-t="${id}" aria-pressed="${!filtered && tab === id}">${label} ${n}</button>`).join('')
    const shown = groups().filter(([, items]) => items.length)
    $('list').innerHTML =
      shown.map(([heading, items]) => (heading ? `<h2>${heading} <span>${items.length}</span></h2>` : '') + items.map(card).join('')).join('') || `<p>${empty()}</p>`

    const again = focus && document.querySelector(`[data-f="${CSS.escape(focus)}"]`)
    if (again && again !== document.activeElement) {
      again.focus({ preventScroll: true })
      if (caret) again.setSelectionRange(...caret)
    }
  }

  function start() {
    const { title, data } = board
    document.title = title
    const { font, ...colors } = data.theme
    document.documentElement.dataset.font = font
    for (const [name, value] of Object.entries(colors)) document.documentElement.style.setProperty('--' + name, value)

    const states = Object.keys(STATUS).filter((s) => s !== 'decide' && data.ideas.some((x) => x.s === s))
    const sections = [...new Set(data.ideas.map((x) => x.g))]
    $('app').innerHTML = `<h1>${esc(title)}</h1><div class="sub" id="sub"></div>
<div class="tabs" id="tabs"></div>
<div class="f"><input id="q" type="search" placeholder="دوّر بكلمة أو رقم" aria-label="دوّر"><select id="g" aria-label="فلتر"><option value="">كل البنود</option><optgroup label="الحالة">${states.map((s) => `<option value="s:${s}">${STATUS[s]}</option>`).join('')}</optgroup><optgroup label="القسم">${sections.map((g) => `<option value="g:${esc(g)}">${esc(g)}</option>`).join('')}</optgroup></select></div>
<div id="list"></div>`

    $('tabs').onclick = (e) => {
      const button = e.target.closest('[data-t]')
      if (!button) return
      tab = button.dataset.t
      $('q').value = $('g').value = ''
      open = 0
      render()
    }
    $('q').oninput = $('g').onchange = () => {
      open = 0
      render()
    }
    const list = $('list')
    list.onclick = (e) => {
      const n = Number(e.target.closest('[data-n]')?.dataset.n)
      const button = e.target.closest('button')
      if (!n || !button) return
      if (button.matches('.h')) {
        open = open === n ? 0 : n
        openedAs = open ? stateOf(itemOf(n)) : ''
        fullText = false
        return render()
      }
      if ('send' in button.dataset) return sendComment(n)
      if ('done' in button.dataset) return sendEntry(n, 'executed')
      if (button.dataset.undo) return undo(n, button.dataset.undo, 'done')
      if (button.dataset.back) return undo(n, button.dataset.back, 'decision')
      if (button.dataset.a && decisionOf(itemOf(n))?.text !== button.dataset.a) return sendEntry(n, 'decision', button.dataset.a)
    }
    list.oninput = (e) => {
      if (e.target.tagName !== 'TEXTAREA') return
      const n = e.target.closest('[data-n]').dataset.n
      if (e.target.value) drafts[n] = { t: e.target.value, id: crypto.randomUUID() }
      else delete drafts[n]
      saveDrafts()
    }
    list.addEventListener('focusout', () => setTimeout(() => waiting && document.activeElement?.tagName !== 'TEXTAREA' && render(), 300))
    list.addEventListener('toggle', (e) => (fullText = e.target.open), true)
    render()
    setInterval(refresh, 60000)
    document.addEventListener('visibilitychange', refresh)
    addEventListener('online', refresh)
  }

  // ---------- Opening ----------

  function gate(text, retry) {
    $('app').innerHTML = `<div class="gate" id="gate" role="status">${esc(text)}${retry ? '<br><button id="retry">جرّب مرة تانية</button>' : ''}</div>`
    if (retry) $('retry').onclick = retry
  }

  async function load(keys) {
    for (const candidate of keys) {
      try {
        take(await call('', null, candidate))
        key = candidate
        store.set(KEY, key)
        return start()
      } catch (err) {
        if (err.status === 404) continue
        return gate('ما قدرنا نفتح اللوحة. ' + why(err), () => {
          gate('عم نفتح اللوحة…')
          load(keys)
        })
      }
    }
    gate('هالرابط ما بيفتح اللوحة. اطلب رابط جديد.')
  }

  /** Takes the key out of the address bar at once, so it stays out of the history and of screenshots. */
  function keyFromLink() {
    const fromLink = new URLSearchParams(location.hash.slice(1)).get('k')
    if (location.hash) history.replaceState(null, '', location.pathname)
    return fromLink
  }

  function boot() {
    const fromLink = keyFromLink()
    const keys = [...new Set([fromLink, store.get(KEY)].filter((k) => /^[\w-]{43}$/.test(k || '')))]
    if (keys.length) load(keys)
    else gate(NO_LINK)
  }

  // The same tab opened again with a full link changes only the part after "#", which does not reload the page.
  addEventListener('hashchange', () => location.hash && !board && boot())
  boot()
})()
