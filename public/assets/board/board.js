// The private boards page. The address says which board; the key comes after "#" in the link, stays in this
// browser only, and goes to /api/board in the Authorization header. Nothing here names a board.
;(() => {
  'use strict'

  const COLUMNS = {
    ask: 'باقي منك جواب',
    wait: 'لسا ما قررت فيها',
    doing: 'عم نشتغل عليها',
    sched: 'مجدولة',
    later: 'مؤجّلة',
    done: 'خلصت',
    off: 'انشالت',
  }
  // Moving a card is saved as a decision with these words, so the server and the team need nothing new to read it.
  // Moving it to "done" is the same as pressing "تم التنفيذ".
  const moveText = (to) => `انقلها لـ«${COLUMNS[to]}»`
  const MOVES = Object.fromEntries(Object.keys(COLUMNS).map((to) => [moveText(to), to]))
  /** Answers that put the card in a column by themselves. */
  const MEANS = { نعملها: 'doing', نأجّلها: 'later', نشيلها: 'off', 'نرجعلها هلأ': 'doing', رجّعوها: 'doing' }
  const LONG = 8 // finished columns show this many cards first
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
  let open = 0
  let onlyYours = false
  let drag = null
  let toastTimer = 0
  let moveTimer = 0
  const moving = {} // item number -> the column it is being saved to
  const whole = new Set() // long columns the owner opened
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
        if (drag || document.activeElement?.tagName === 'TEXTAREA') waiting = true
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
  const saidAt = (x) => (x.dec ? Date.parse(x.dec.at) : 0)
  const isNewQuestion = (x, time) => Boolean(x.ask) && time <= Date.parse(x.ask.at)

  /** The last thing the owner said about an item, here or in the chat (x.dec), in any state of the item. */
  function answerOf(x, without, noMoves) {
    let moved = false
    const entry = entriesOf(x.n).findLast((c) => {
      if (!valid(c) || c.id === without) return false
      if (!noMoves) return true
      if (MOVES[c.text]) moved = true
      return !MOVES[c.text] && !(moved && c.type === 'executed') // a later move takes "done" back
    })
    const time = entry ? Date.parse(entry.createdAt) : 0
    const said = saidAt(x)
    const takenBack = comments.some((c) => c.n === x.n && c.undone && Date.parse(c.createdAt) <= said && Date.parse(c.updatedAt) > said)
    if (said > time && !takenBack) return { label: 'قرارك', text: x.dec.t, time: said }
    if (!entry) return null
    const label = { decision: 'قرارك', executed: 'علّمتها', comment: 'كتبت' }[entry.type]
    return { label, text: entry.type === 'executed' ? 'تم التنفيذ' : entry.text, time, status: entry.status }
  }

  /** ask: answered before, one question left. wait: no answer yet. mine: answered, nothing left. "": needs no answer. */
  function stateOf(x, without) {
    const answer = answerOf(x, without)
    if (x.ask && isNewQuestion(x, answer?.time || 0)) return 'ask'
    if (MOVES[answer?.text] === 'wait') return x.s === 'decide' || placedBy(x, without) ? 'wait' : ''
    return answer ? 'mine' : x.s === 'decide' ? 'wait' : ''
  }

  const columnFrom = (c) => (c.type === 'executed' ? 'done' : c.type === 'decision' ? MOVES[c.text] || MEANS[c.text] : undefined)

  /** The entry that holds the card in its column. It stops counting when the team changes the item or asks something new. */
  function placedBy(x, without) {
    const entry = entriesOf(x.n).findLast((c) => c.id !== without && valid(c) && c.at === x.s && columnFrom(c) && !isNewQuestion(x, Date.parse(c.createdAt)))
    return entry && Date.parse(entry.createdAt) > saidAt(x) ? entry : undefined
  }

  function columnOf(x, without) {
    const entry = placedBy(x, without)
    if (entry) return columnFrom(entry)
    const state = stateOf(x, without)
    if (state === 'ask' || state === 'wait') return state
    return x.s === 'decide' ? 'doing' : x.s
  }

  /** Where the card goes when its last move is taken back. */
  function columnBefore(x) {
    const entry = placedBy(x)
    return entry && columnOf(x, entry.id)
  }

  /** Only a question of the team puts a card in "ask", and only an answer takes it out of there. */
  const canMove = (x, to) => to === columnOf(x) || to === columnBefore(x) || (to !== 'ask' && !(to === 'wait' && x.ask))

  /** The button in force: with a newer question, only an answer to that question counts. */
  const decisionOf = (x) => entriesOf(x.n).findLast((c) => c.type === 'decision' && !MOVES[c.text] && valid(c) && !isNewQuestion(x, Date.parse(c.createdAt)))
  const executedOf = (x) => {
    const marks = entriesOf(x.n).filter((c) => valid(c) && c.at === x.s && (c.type === 'executed' || MOVES[c.text]))
    return marks.at(-1)?.type === 'executed' ? marks.at(-1) : undefined // a later move takes the card out of "done"
  }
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
    delete moving[n]
    render()
    return !errors[n]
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

  /** Moves a card and saves it at once. Going back to where it was takes the last move back. */
  async function move(n, to) {
    const x = itemOf(n)
    const from = columnOf(x)
    if (to === from || busy.has(n)) return
    if (!canMove(x, to)) return toast(to === 'ask' ? 'هالعمود بيتعبّى لحاله لما يكون عنا سؤال إلك.' : 'هالبند ناطر جوابك. جاوب عليه أو انقله لعمود تاني.')
    const last = columnBefore(x) === to && placedBy(x)
    const text = to === 'done' ? '' : moveText(to)
    const name = [n, 'move', to].join('|')
    moving[n] = to
    const ok = `البند ${n} صار بـ«${COLUMNS[to]}»`
    const saved = await saving(
      n,
      { place: 'move', ok, fail: 'ما انحفظ النقل، والكرت رجع لمكانه.' },
      () => (last ? call('/undo', { id: last.id }) : call('', { id: idFor(name), n, type: text ? 'decision' : 'executed', ...(text && { text }) })),
      () => delete retryIds[name],
    )
    if (open) return
    if (saved) toast(ok, canMove(itemOf(n), from) && ['تراجع', () => move(n, from)])
    else toast(errors[n].text, ['جرّب مرة تانية', () => move(n, to)])
  }

  function toast(text, action) {
    clearTimeout(toastTimer)
    $('toast').hidden = !text
    $('toast').innerHTML = text ? `<span>${esc(text)}</span>${action ? `<button>${action[0]}</button>` : ''}` : ''
    if (!text) return
    if (!action) say(text)
    else
      $('toast').querySelector('button').onclick = () => {
        toast('')
        action[1]()
      }
    toastTimer = setTimeout(() => toast(''), 10000)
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
    const what = MOVES[c.text] && c.type === 'decision' ? c.text : c.type === 'decision' ? 'قرار: ' + c.text : c.type === 'executed' ? 'تم التنفيذ' + (c.text ? ': ' + c.text : '') : c.text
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
    const column = moving[x.n] || columnOf(x)
    const placed = placedBy(x)
    const links = (x.src || []).filter((s) => /^https:\/\//.test(s[1]))
    return `<div class="b" data-n="${x.n}">${x.img ? `<img src="${esc(x.img)}" alt="${esc(x.t)}">` : ''}
${x.ask ? `<p class="ask"><b>${stateOf(x) === 'ask' ? 'باقي منك' : 'السؤال'}</b>${esc(x.ask.t)}</p>` : ''}
${row('الفكرة', x.d)}${x.need === x.ask?.t ? '' : row(x.s === 'decide' ? 'شو بدها منك' : 'وين وصلنا', x.need)}${row('رأينا', x.rec)}${row('مين ماسكها', x.who)}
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
<label class="lab" for="move">انقلها لعمود</label>
<select id="move" data-f="m${x.n}"${off}>${Object.keys(COLUMNS)
      .filter((to) => to === column || canMove(x, to))
      .map((to) => `<option value="${to}"${to === column ? ' selected' : ''}>${COLUMNS[to]}</option>`)
      .join('')}</select>${
        placed && MOVES[placed.text] ? `<div class="r took"><span>نقلتها لـ«${COLUMNS[MOVES[placed.text]]}»</span><button data-f="b${x.n}" data-unmove="${esc(placed.id)}"${off}>تراجع</button></div>` : ''
      }${errorAt(x.n, 'move')}
<div class="lab">التعليقات</div>
${thread.map(entry).join('')}
<textarea rows="3" maxlength="4000" data-f="t${x.n}" aria-label="تعليقك على البند ${x.n}" placeholder="${esc(x.ph || 'اكتب تعليقك')}">${esc(drafts[x.n]?.t)}</textarea>
${errorAt(x.n, 'comment')}
<div class="r send"><button class="go" data-f="s${x.n}" data-send${off}>${off ? 'عم نحفظ…' : 'ابعت'}</button></div></div>`
  }

  const day = (time) => new Date(time).toLocaleDateString('en-GB', { day: 'numeric', month: 'numeric' })

  /** What a card shows besides its title: the open question, what the owner said, and the date. */
  function summary(x) {
    const state = stateOf(x)
    const answer = answerOf(x)
    const n = entriesOf(x.n).filter((c) => c.type === 'comment').length
    const words = answerOf(x, undefined, true) // a move does not hide what the owner said before it
    const count = n === 1 ? 'تعليق' : n === 2 ? 'تعليقين' : n < 11 ? n + ' تعليقات' : n + ' تعليق'
    const asked = state === 'ask' ? x.ask.t : state === 'wait' ? x.need : ''
    const progress = busy.has(x.n) ? 'عم نحفظ…' : state === 'mine' && ['new', 'doing'].includes(answer.status) ? PROGRESS[answer.status] : ''
    const tags = [x.flag && `<span class="c hot">${esc(x.flag)}</span>`, progress && `<span class="c">${progress}</span>`, n && `<span class="c">${count}</span>`]
    return `${asked ? `<span class="asked">${esc(asked)}</span>` : ''}
${words ? `<span class="said"><b>✓ ${words.label}:</b> <bdi>${esc(words.text)}</bdi> <bdi class="m">${day(words.time)}</bdi></span>` : answer ? '<span class="said">✓ نقلتها لهون</span>' : ''}
<span class="m">${tags.filter(Boolean).join('')}${esc([x.date, x.g].filter(Boolean).join(' · '))}</span>`
  }

  const byTop = (a, b) => (a.top || 99) - (b.top || 99)

  /** The items the search and the filters leave. */
  function found() {
    const q = $('q').value.trim().toLowerCase()
    const section = $('g').value
    const has = (x) => String(x.n) === q || (!/^\d+$/.test(q) && [x.t, x.d, x.g, x.need, x.text, x.ask?.t, answerOf(x)?.text].join(' ').toLowerCase().includes(q))
    return board.data.ideas.filter((x) => (!q || has(x)) && (!section || x.g === section) && (!onlyYours || isYours(x)))
  }

  const card = (x) =>
    `<button class="k ${stateOf(x)}" data-n="${x.n}" data-f="h${x.n}" aria-haspopup="dialog"${busy.has(x.n) ? ' aria-busy="true"' : ''}><span class="t"><bdi class="no">${x.n}</bdi> <bdi>${esc(x.t)}</bdi></span>${summary(x)}</button>`

  /** Draws everything again and puts the focus, the caret and the scroll back where they were. */
  function render() {
    if (drag) return void (waiting = true)
    waiting = false
    const active = document.activeElement
    const focus = active?.dataset?.f
    const caret = active?.tagName === 'TEXTAREA' ? [active.selectionStart, active.selectionEnd] : null
    const scrolled = Object.fromEntries([...document.querySelectorAll('.cards')].map((e) => [e.dataset.in, e.scrollTop]))
    const items = found()
    const filtered = $('q').value.trim() || $('g').value || onlyYours
    const yours = board.data.ideas.filter(isYours).length

    $('sub').textContent = subtitle()
    const columns = Object.keys(COLUMNS).map((id) => [id, items.filter((x) => (moving[x.n] || columnOf(x)) === id).sort(byTop)])
    $('tabs').innerHTML =
      columns.map(([id, list]) => `<button class="${id}" data-f="tab-${id}" data-go="${id}" data-col="${id}">${COLUMNS[id]} <b>${list.length}</b></button>`).join('') +
      (yours || onlyYours ? `<button data-f="yours" data-yours aria-pressed="${onlyYours}">شغل عليكم <b>${yours}</b></button>` : '')
    $('cols').innerHTML = columns
      .map(([id, list]) => {
        const short = ['later', 'done', 'off'].includes(id) && !filtered && !whole.has(id) && list.length > LONG + 2
        const shown = short ? list.slice(0, LONG) : list
        return `<section class="col ${id}" data-col="${id}" aria-label="${COLUMNS[id]}"><h2>${COLUMNS[id]} <span>${list.length}</span></h2><div class="cards" data-in="${id}">${
          shown.map(card).join('') || `<p class="none">${filtered ? 'ما في نتيجة هون' : id === 'ask' || id === 'wait' ? 'ما في شي معلّق عليك هون' : 'ما في شي هون'}</p>`
        }${short ? `<button class="more" data-f="more-${id}" data-more="${id}">اعرض الباقي (${list.length - LONG})</button>` : ''}</div></section>`
      })
      .join('')
    for (const e of document.querySelectorAll('.cards')) e.scrollTop = scrolled[e.dataset.in] || 0

    const x = open && itemOf(open)
    if (open && !x) $('dlg').close()
    if (x) {
      const top = $('dlg').scrollTop
      $('dlg').innerHTML = `<header><h2 id="dt"><bdi class="no">${x.n}</bdi> <bdi>${esc(x.t)}</bdi></h2><button data-f="close" data-close aria-label="سكّر">✕</button></header>
<p class="m">${esc([COLUMNS[moving[x.n] || columnOf(x)], x.date, x.g].filter(Boolean).join(' · '))}</p>${body(x)}`
      $('dlg').scrollTop = top
    }
    const again = focus && document.querySelector(`[data-f="${CSS.escape(focus)}"]`)
    if (again && again !== document.activeElement) {
      again.focus({ preventScroll: true })
      if (caret) again.setSelectionRange(...caret)
    }
  }

  function show(n) {
    open = n
    fullText = false
    toast('')
    render()
    $('dlg').showModal()
    $('dlg').scrollTop = 0
  }

  const goTo = (id, behavior) => document.querySelector(`.col[data-col="${id}"]`).scrollIntoView({ inline: 'start', block: 'nearest', behavior })

  function start() {
    const { title, data } = board
    document.title = title
    const { font, ...colors } = data.theme
    document.documentElement.dataset.font = font
    for (const [name, value] of Object.entries(colors)) document.documentElement.style.setProperty('--' + name, value)

    const sections = [...new Set(data.ideas.map((x) => x.g))]
    $('app').className = 'board'
    $('app').innerHTML = `<div class="top"><div><h1>${esc(title)}</h1><div class="sub" id="sub"></div></div>
<div class="f"><input id="q" type="search" placeholder="دوّر بكلمة أو رقم" aria-label="دوّر"><select id="g" aria-label="القسم"><option value="">كل الأقسام</option>${sections.map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join('')}</select></div></div>
<nav class="tabs" id="tabs" aria-label="الأعمدة"></nav>
<div class="cols" id="cols"></div>
<div class="toast" id="toast" hidden></div>
<dialog id="dlg" aria-labelledby="dt"></dialog>`

    $('tabs').onclick = (e) => {
      const button = e.target.closest('button')
      if (!button) return
      if (button.dataset.go) return goTo(button.dataset.go, 'smooth')
      onlyYours = !onlyYours
      render()
    }
    $('q').oninput = $('g').onchange = render
    $('cols').onclick = (e) => {
      const button = e.target.closest('button')
      if (!button || button.dataset.dropped) return
      if (button.dataset.more) {
        whole.add(button.dataset.more)
        return render()
      }
      show(Number(button.dataset.n))
    }

    const dialog = $('dlg')
    dialog.onclick = (e) => {
      if (e.target === dialog) {
        const box = dialog.getBoundingClientRect()
        const inside = e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom
        return inside ? undefined : dialog.close()
      }
      const button = e.target.closest('button')
      const n = open
      if (!n || !button) return
      if ('close' in button.dataset) return dialog.close()
      if ('send' in button.dataset) return sendComment(n)
      if ('done' in button.dataset) return sendEntry(n, 'executed')
      if (button.dataset.undo) return undo(n, button.dataset.undo, 'done')
      if (button.dataset.unmove) return undo(n, button.dataset.unmove, 'move')
      if (button.dataset.back) return undo(n, button.dataset.back, 'decision')
      if (button.dataset.a && decisionOf(itemOf(n))?.text !== button.dataset.a) return sendEntry(n, 'decision', button.dataset.a)
    }
    dialog.onchange = (e) => {
      if (e.target.id !== 'move') return
      // The arrow keys pass over the columns in between: save only the one it stops on.
      const n = open
      const to = e.target.value
      clearTimeout(moveTimer)
      moveTimer = setTimeout(() => (busy.has(n) ? render() : move(n, to)), 350)
    }
    dialog.onclose = () => {
      const n = open
      open = 0
      dialog.innerHTML = ''
      render()
      document.querySelector(`.k[data-n="${n}"]`)?.focus({ preventScroll: true })
    }
    dialog.oninput = (e) => {
      if (e.target.tagName !== 'TEXTAREA') return
      const n = open
      if (e.target.value) drafts[n] = { t: e.target.value, id: crypto.randomUUID() }
      else delete drafts[n]
      saveDrafts()
    }
    dialog.addEventListener('focusout', () => setTimeout(() => waiting && document.activeElement?.tagName !== 'TEXTAREA' && render(), 300))
    dialog.addEventListener('toggle', (e) => e.target.tagName === 'DETAILS' && (fullText = e.target.open), true)
    dragging()
    render()
    // A phone shows one column at a time: open on the first one that waits for the owner.
    const first = ['ask', 'wait'].find((id) => document.querySelector(`.col.${id} .k`))
    if (first) goTo(first, 'instant')
    setInterval(refresh, 60000)
    document.addEventListener('visibilitychange', refresh)
    addEventListener('online', refresh)
  }

  // ---------- Dragging ----------

  /** The mouse drags at once. A finger holds the card for a moment first, so that swiping still scrolls. */
  function dragging() {
    const cols = $('cols')

    function lift() {
      const { card, x, y } = drag
      const box = card.getBoundingClientRect()
      const ghost = card.cloneNode(true)
      ghost.classList.add('ghost')
      ghost.removeAttribute('data-f')
      ghost.setAttribute('aria-hidden', 'true')
      ghost.style.width = box.width + 'px'
      document.body.append(ghost)
      Object.assign(drag, { on: true, ghost, dx: x - box.left, dy: y - box.top })
      card.classList.add('lift')
      document.body.classList.add('dragging')
      toast('')
      step()
    }

    function step() {
      if (!drag?.on) return
      const { x, y, ghost } = drag
      ghost.style.left = x - drag.dx + 'px'
      ghost.style.top = y - drag.dy + 'px'
      const area = cols.getBoundingClientRect()
      if (y > area.top) {
        if (x < area.left + 48) cols.scrollLeft -= 10
        else if (x > area.right - 48) cols.scrollLeft += 10
      }
      const over = document.elementFromPoint(x, y)?.closest('[data-col]')
      const list = over?.querySelector('.cards')
      if (list) {
        const box = list.getBoundingClientRect()
        if (y < box.top + 40) list.scrollTop -= 8
        else if (y > box.bottom - 40) list.scrollTop += 8
      }
      const to = over?.dataset.col
      if (to !== drag.to) {
        drag.to = to
        const allowed = to && canMove(itemOf(drag.n), to)
        for (const e of document.querySelectorAll('[data-col]')) {
          e.classList.toggle('over', e.dataset.col === to && allowed)
          e.classList.toggle('no-drop', e.dataset.col === to && !allowed)
        }
      }
      requestAnimationFrame(step)
    }

    function end(dropped) {
      if (!drag) return
      const { card, n, to, on, ghost, timer } = drag
      drag = null
      clearTimeout(timer)
      if (!on) return void setTimeout(() => waiting && render(), 100) // after the click, which needs the card in place
      ghost.remove()
      card.classList.remove('lift')
      card.dataset.dropped = '1' // the click after a drop must not open the card
      setTimeout(() => delete card.dataset.dropped, 60)
      document.body.classList.remove('dragging')
      for (const e of document.querySelectorAll('.over, .no-drop')) e.classList.remove('over', 'no-drop')
      if (dropped && to) move(n, to)
      if (waiting) render()
    }

    cols.addEventListener('pointerdown', (e) => {
      const card = e.target.closest('.k')
      if (!card || e.button || drag || busy.has(Number(card.dataset.n))) return
      drag = { card, n: Number(card.dataset.n), id: e.pointerId, touch: e.pointerType !== 'mouse', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }
      if (drag.touch) drag.timer = setTimeout(() => drag && lift(), 320)
    })
    addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return
      drag.x = e.clientX
      drag.y = e.clientY
      if (drag.on || Math.hypot(drag.x - drag.sx, drag.y - drag.sy) < 7) return
      if (drag.touch) return end(false)
      lift()
      try {
        drag.card.setPointerCapture(drag.id) // keeps the drag when the mouse leaves the window
      } catch {}
    })
    addEventListener('pointerup', (e) => drag && e.pointerId === drag.id && end(true))
    addEventListener('pointercancel', () => end(false))
    addEventListener('blur', () => end(false))
    addEventListener('keydown', (e) => e.key === 'Escape' && end(false))
    document.addEventListener('touchmove', (e) => drag?.on && e.preventDefault(), { passive: false })
    cols.addEventListener('contextmenu', (e) => drag?.touch && e.preventDefault())
    cols.addEventListener('dragstart', (e) => e.preventDefault())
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
