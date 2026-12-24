(() => {
  const root = document.querySelector('[data-meri]')
  if (!root) return

  const CARD_REFUSAL = "Please don't share card numbers here. I can't use them, and checkout takes payment securely."
  const CARD_LIKE = /\b\d(?:[\s-]*\d){12,18}\b/

  function luhnCheck(digits) {
    let sum = 0
    let alternate = false
    for (let i = digits.length - 1; i >= 0; i--) {
      let n = Number(digits[i])
      if (alternate) {
        n *= 2
        if (n > 9) n -= 9
      }
      sum += n
      alternate = !alternate
    }
    return sum % 10 === 0
  }

  function findCardNumber(text) {
    const matches = text.match(CARD_LIKE)
    if (!matches) return null
    for (const match of matches) {
      const digits = match.replace(/[\s-]/g, '')
      if (digits.length >= 13 && digits.length <= 19 && luhnCheck(digits)) {
        return digits
      }
    }
    return null
  }

  const launcher = root.querySelector('.meri-launcher')
  const panel = root.querySelector('.meri-panel')
  const close = root.querySelector('.meri-close')
  const clear = root.querySelector('.meri-clear')
  const transcript = root.querySelector('.meri-transcript')
  const choices = root.querySelector('.meri-choices')
  const form = root.querySelector('.meri-form')
  const input = root.querySelector('#meri-message')
  const live = root.querySelector('.meri-status')
  const windowEl = root.querySelector('.meri-window')
  const avatar = root.querySelector('.meri-avatar')
  const face = root.querySelector('.meri-face')
  const statusLabel = root.querySelector('.meri-status-label')

  const STORAGE_KEY = 'meri-chat-v1'
  const HISTORY_MS = 7 * 24 * 60 * 60 * 1000
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const animationsEnabled = document.body.dataset.animations !== 'off'

  let messages = []
  let busy = false
  let lastTrigger = null
  let streamingRow = null
  let waitingRow = null
  let skeletonList = null
  let toolMessageRendered = false
  let toolReplyText = ''
  let pendingRestore = null
  // Choices render only once the reply is complete; at most four blocks per reply.
  let pendingChoices = null
  const choiceActions = new WeakMap()
  let replyBlocks = 0

  const safeStorageGet = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
      if (!saved || !Array.isArray(saved.messages)) return []
      if (!saved.savedAt || Date.now() - saved.savedAt > HISTORY_MS) {
        localStorage.removeItem(STORAGE_KEY)
        return []
      }
      const cleanMessages = saved.messages
        .filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')
        .map((item) => ({ role: item.role, content: redactStoredMessage(item.content.slice(0, 1000)) }))
        .slice(-20)
      if (JSON.stringify(cleanMessages) !== JSON.stringify(saved.messages)) {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedAt: saved.savedAt, messages: cleanMessages }))
        } catch {}
      }
      return cleanMessages
    } catch {
      return []
    }
  }

  const redactStoredMessage = (text) => {
    if (containsSensitiveLookup(text)) return 'Looked up an order.'
    return text
      .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, '[email]')
      .replace(/\b[A-Z]{2,6}-\d{2,8}\b/gi, '[order code]')
      .replace(CARD_LIKE, (match) => {
        const digits = match.replace(/[\s-]/g, '')
        if (digits.length >= 13 && digits.length <= 19 && luhnCheck(digits)) {
          return '[card number]'
        }
        return match
      })
  }

  const saveHistory = (history = messages) => {
    try {
      const safeMessages = history.slice(-20).map((message) => ({
        role: message.role,
        content: redactStoredMessage(message.content),
      }))
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedAt: Date.now(), messages: safeMessages }))
    } catch {}
  }

  const clearHistory = () => {
    try { localStorage.removeItem(STORAGE_KEY) } catch {}
    messages = []
  }

  const containsSensitiveLookup = (text) =>
    /[^\s@]+@[^\s@]+\.[^\s@]+/.test(text) && /\b[A-Z]{2,6}-\d{2,8}\b/i.test(text)

  const escapeHtml = (text) => {
    const node = document.createElement('span')
    node.textContent = text
    return node.innerHTML
  }

  // Window bar labels and portraits from the boards (Tags.html, Counter.html, States.html)
  const STATE_LABELS = {
    hello: 'HOW CAN I HELP?',
    thinking: 'ONE MOMENT',
    search: 'SEARCH THE SHOP',
    arrivals: 'NEW ARRIVALS',
    sale: 'ON SALE',
    compare: 'COMPARE',
    stock: 'STOCK',
    cart: 'YOUR CART',
    order: 'YOUR ORDER',
    delayed: 'PLEASE WAIT',
    lost: 'NOTHING FOUND',
    error: 'LINE DROPPED',
    soldout: 'SOLD OUT',
    rateLimited: 'PLEASE WAIT'
  }

  const PORTRAITS = {
    hello: { src: '/images/meri/hello.png', kind: 'hello' },
    sale: { src: '/images/meri/hello.png', kind: 'hello' },
    cart: { src: '/images/meri/hello.png', kind: 'hello' },
    search: { src: '/images/meri/listen.png', kind: 'tall' },
    stock: { src: '/images/meri/notes.png', kind: 'tall' },
    compare: { src: '/images/meri/shrug.png', kind: 'tall' }
  }

  const TOOL_STATES = {
    search_products: 'search',
    browse_category: 'search',
    new_arrivals: 'arrivals',
    on_sale: 'sale',
    compare_products: 'compare',
    check_stock: 'stock',
    track_order: 'order',
    add_to_cart: 'cart'
  }

  const setAvatarState = (state) => {
    if (windowEl) {
      const portrait = PORTRAITS[state]
      windowEl.classList.toggle('has-face', Boolean(portrait))
      if (portrait) {
        windowEl.dataset.portrait = portrait.kind
        if (face) face.src = portrait.src
      }
    }
    if (avatar) avatar.dataset.state = state
    if (statusLabel) statusLabel.textContent = STATE_LABELS[state] || STATE_LABELS.hello
  }

  // Screen-reader announcements: waiting and finished replies, never each token.
  const announce = (text) => {
    if (live) live.textContent = text
  }

  const openPanel = () => {
    lastTrigger = document.activeElement
    panel.hidden = false
    launcher.setAttribute('aria-expanded', 'true')
    input.focus({ preventScroll: true })
    if (window.innerWidth <= 640) panel.classList.add('keyboard-open')
    const badge = launcher.querySelector('.meri-launcher-badge')
    if (badge) badge.remove()
    if (pendingRestore) {
      const restore = pendingRestore
      pendingRestore = null
      send(restore.text, {
        replay: true,
        replayThrough: restore.userIndex,
        fallbackText: restore.fallbackText,
      })
    }
  }

  const closePanel = () => {
    panel.hidden = true
    panel.classList.remove('keyboard-open')
    launcher.setAttribute('aria-expanded', 'false')
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus()
    else launcher.focus()
  }

  const trapFocus = (event) => {
    if (event.key !== 'Tab' || panel.hidden) return
    const items = [...panel.querySelectorAll('button:not([disabled]), input:not([disabled]), a')].filter((item) => !item.hidden)
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const addUserText = (text) => {
    const row = document.createElement('div')
    row.className = 'meri-user'
    row.textContent = text
    transcript.append(row)
    scrollToBottom()
  }

  const addReply = (text) => {
    if (!text || !String(text).trim()) return null
    const row = document.createElement('div')
    row.className = 'meri-reply'
    row.textContent = text
    transcript.append(row)
    scrollToBottom()
    return row
  }

  const setChoices = (options) => {
    if (!choices) return
    choices.replaceChildren()
    if (!Array.isArray(options) || options.length === 0) {
      choices.hidden = true
      return
    }
    choices.hidden = false
    options.forEach((option) => {
      const label = typeof option === 'string' ? option : option?.label
      if (typeof label !== 'string' || !label) return
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = label
      button.dataset.question = label
      if (option && typeof option === 'object'
        && option.action?.tool === 'browse_category'
        && typeof option.action.args?.slug === 'string') {
        // Keep the non-visible category action on the live button only.
        choiceActions.set(button, {
          tool: 'browse_category',
          args: { slug: option.action.args.slug },
        })
      }
      choices.append(button)
    })
  }

  // Product rows: small photo left, name + price + stock pill right (FindBuy board)
  const priceHtml = (item) => {
    const span = document.createElement('span')
    span.className = 'price'
    span.textContent = item.price || ''
    if (item.wasPrice) {
      const frag = document.createDocumentFragment()
      frag.append(span)
      frag.append(document.createTextNode(' '))
      const was = document.createElement('s')
      was.className = 'was-price'
      was.textContent = item.wasPrice
      frag.append(was)
      return frag
    }
    return span
  }

  const stockClassFor = (label) =>
    label === 'In stock' ? 'in-stock' : label === 'Only a few left' ? 'low-stock' : 'sold-out'

  const renderProducts = (items, type = 'products') => {
    if (!Array.isArray(items) || items.length === 0) return
    const wrap = document.createElement('div')
    wrap.className = type === 'compare' ? 'meri-compare' : 'meri-products'

    if (type === 'compare') {
      items.slice(0, 2).forEach((item) => {
        if (!item || typeof item.slug !== 'string') return
        const card = document.createElement('div')
        card.className = 'meri-compare-item' + (item.wasPrice ? ' on-sale' : '')
        const img = document.createElement('img')
        img.src = item.image || '/images/placeholder.svg'
        img.alt = item.name || ''
        const name = document.createElement('strong')
        name.className = 'meri-compare-name'
        name.textContent = item.name || ''
        const price = document.createElement('span')
        price.className = 'meri-compare-price'
        price.appendChild(priceHtml(item))
        card.append(img, name, price)
        if (item.highlight) {
          const highlight = document.createElement('span')
          highlight.className = 'meri-compare-highlight'
          highlight.textContent = item.highlight
          card.append(highlight)
        }
        wrap.append(card)
      })
    } else {
      items.slice(0, 4).forEach((item) => {
        if (!item || typeof item.slug !== 'string') return
        const card = document.createElement('a')
        card.className = 'meri-product'
          + (item.wasPrice ? ' on-sale' : '')
          + (item.stockLabel === 'Sold out' ? ' is-sold-out' : '')
        card.href = `/products/${encodeURIComponent(item.slug)}`
        const img = document.createElement('img')
        img.src = item.image || '/images/placeholder.svg'
        img.alt = item.name || ''
        const info = document.createElement('span')
        info.className = 'meri-product-info'
        const name = document.createElement('strong')
        name.textContent = item.name || ''
        const price = document.createElement('span')
        price.className = 'meri-product-price'
        price.appendChild(priceHtml(item))
        info.append(name, price)
        if (item.stockLabel) {
          const stock = document.createElement('span')
          stock.className = `meri-product-stock ${stockClassFor(item.stockLabel)}`
          stock.textContent = item.stockLabel
          info.append(stock)
        }
        card.append(img, info)
        wrap.append(card)
      })
    }
    transcript.append(wrap)
    scrollToBottom()
  }

  // Order steps: dot rows inside one paper card (Counter / Flows boards)
  const buildStepsList = (steps) => {
    const list = document.createElement('ol')
    list.className = 'meri-steps'
    steps.forEach((step) => {
      const item = document.createElement('li')
      item.className = 'meri-step'
      item.dataset.state = step.state
      const dot = document.createElement('span')
      dot.className = 'meri-step-indicator'
      dot.setAttribute('aria-hidden', 'true')
      const label = document.createElement('span')
      label.textContent = step.state === 'current' ? `${step.label} (now)` : step.label
      item.append(dot, label)
      list.append(item)
    })
    return list
  }

  const renderSteps = (steps) => {
    if (!Array.isArray(steps) || steps.length === 0) return
    transcript.append(buildStepsList(steps))
    scrollToBottom()
  }

  const renderOrder = (order) => {
    if (!order || !order.code) return
    const card = document.createElement('div')
    card.className = 'meri-order'
    const head = document.createElement('div')
    head.textContent = `Order ${order.code}`
    card.append(head)
    if (Array.isArray(order.steps) && order.steps.length) card.append(buildStepsList(order.steps))
    transcript.append(card)
    if (Array.isArray(order.items)) {
      order.items.forEach((item) => {
        const qty = Number(item.qty) || 1
        const row = document.createElement('div')
        row.className = 'meri-order-item'
        const img = document.createElement('img')
        img.src = item.image || '/images/placeholder.svg'
        img.alt = ''
        const info = document.createElement('span')
        info.className = 'meri-order-item-info'
        const name = document.createElement('span')
        name.textContent = item.name
        const small = document.createElement('small')
        small.textContent = `x${qty} · ${money(Number(item.price_cents) * qty, order.currency)}`
        info.append(name, small)
        row.append(img, info)
        transcript.append(row)
      })
    }
    if (order.total_cents !== undefined) {
      const total = document.createElement('div')
      total.className = 'meri-reply'
      total.textContent = `Total: ${money(Number(order.total_cents), order.currency)}`
      transcript.append(total)
    }
    scrollToBottom()
  }

  function money(cents, currency) {
    const amount = cents / 100
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD' }).format(amount)
  }

  const renderAction = (action) => {
    if (!action || !action.args || !action.product) return
    const row = document.createElement('div')
    row.className = 'meri-action'
    const header = document.createElement('div')
    header.className = 'meri-action-header'
    header.textContent = 'ADD TO YOUR CART?'
    row.append(header)

    const productDiv = document.createElement('div')
    productDiv.className = 'meri-action-product'
    const img = document.createElement('img')
    img.src = action.product.image || '/images/placeholder.svg'
    img.alt = action.product.name || ''
    const info = document.createElement('span')
    info.className = 'meri-action-product-info'
    const name = document.createElement('span')
    name.textContent = action.product.name
    const small = document.createElement('small')
    small.appendChild(priceHtml(action.product))
    info.append(name, small)
    const qtyDiv = document.createElement('span')
    qtyDiv.className = 'meri-action-qty'
    const decBtn = document.createElement('button')
    decBtn.type = 'button'
    decBtn.dataset.qty = '-'
    decBtn.setAttribute('aria-label', 'Decrease quantity')
    decBtn.textContent = '-'
    const qtyValue = document.createElement('span')
    qtyValue.dataset.qtyValue = ''
    qtyValue.textContent = Number(action.args.qty) || 1
    const incBtn = document.createElement('button')
    incBtn.type = 'button'
    incBtn.dataset.qty = '+'
    incBtn.setAttribute('aria-label', 'Increase quantity')
    incBtn.textContent = '+'
    qtyDiv.append(decBtn, qtyValue, incBtn)
    productDiv.append(img, info, qtyDiv)
    row.append(productDiv)

    const buttonsDiv = document.createElement('div')
    buttonsDiv.className = 'meri-action-buttons'
    const confirmBtn = document.createElement('button')
    confirmBtn.type = 'button'
    confirmBtn.className = 'meri-action-confirm'
    confirmBtn.textContent = 'Add to cart'
    const cancelBtn = document.createElement('button')
    cancelBtn.type = 'button'
    cancelBtn.className = 'meri-action-cancel'
    cancelBtn.textContent = 'Not now'
    buttonsDiv.append(confirmBtn, cancelBtn)
    row.append(buttonsDiv)

    const confirmBtn = row.querySelector('.meri-action-confirm')
    const cancelBtn = row.querySelector('.meri-action-cancel')
    let currentQty = Number(action.args.qty) || 1

    row.querySelectorAll('[data-qty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = btn.dataset.qty === '+' ? 1 : -1
        currentQty = Math.min(99, Math.max(1, currentQty + delta))
        qtyValue.textContent = currentQty
      })
    })

    confirmBtn.addEventListener('click', async () => {
      confirmBtn.disabled = true
      cancelBtn.disabled = true
      try {
        const response = await fetch('/cart/add', {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ id: String(action.args.id), qty: String(currentQty) }),
        })
        const result = await response.json()
        if (!response.ok) {
          setChoices(['Show similar items', 'Talk to a person'])
          addReply('That item just sold out, so I did not add it.')
          row.remove()
          return
        }
        row.remove()
        addReply('Added. Anything else for the trip?')
        const confirmRow = document.createElement('div')
        confirmRow.className = 'meri-order-item'
        const img = document.createElement('img')
        img.src = action.product.image || '/images/placeholder.svg'
        img.alt = ''
        const info = document.createElement('span')
        info.className = 'meri-order-item-info'
        const name = document.createElement('span')
        name.textContent = action.product.name
        const small = document.createElement('small')
        small.textContent = `x${currentQty} · ${action.product.price}`
        info.append(name, small)
        confirmRow.append(img, info)
        transcript.append(confirmRow)
        setChoices(['See my cart', 'Keep browsing'])
        updateLauncherBadge(result.count)
        scrollToBottom()
      } catch {
        setChoices(['Try again', 'Talk to a person'])
        addReply('The bag could not be updated just now.')
        confirmBtn.disabled = false
        cancelBtn.disabled = false
      }
    })

    cancelBtn.addEventListener('click', () => {
      row.remove()
      setChoices(['Keep shopping', 'Talk to a person'])
    })

    transcript.append(row)
    scrollToBottom()
  }

  const updateLauncherBadge = (count) => {
    if (count > 0) {
      let badge = launcher.querySelector('.meri-launcher-badge')
      if (!badge) {
        badge = document.createElement('span')
        badge.className = 'meri-launcher-badge'
        launcher.appendChild(badge)
      }
      badge.textContent = count > 99 ? '99+' : String(count)
    } else {
      const badge = launcher.querySelector('.meri-launcher-badge')
      if (badge) badge.remove()
    }
  }

  const renderHandoff = (email) => {
    const row = document.createElement('div')
    row.className = 'meri-handoff'
    if (email) {
      row.textContent = 'Or write to '
      const link = document.createElement('a')
      link.href = `mailto:${email}`
      link.textContent = email
      row.append(link, document.createTextNode('.'))
    } else {
      row.textContent = 'A person can help.'
    }
    transcript.append(row)
    scrollToBottom()
  }

  const showWaiting = () => {
    hideWaiting()
    waitingRow = document.createElement('div')
    waitingRow.className = 'meri-waiting'
    waitingRow.setAttribute('aria-hidden', 'true')
    for (let i = 0; i < 3; i++) {
      const span = document.createElement('span')
      waitingRow.append(span)
    }
    transcript.append(waitingRow)
    scrollToBottom()
  }

  const hideWaiting = () => {
    if (waitingRow) {
      waitingRow.remove()
      waitingRow = null
    }
  }

  const showSkeletonCards = () => {
    if (skeletonList) return
    skeletonList = document.createElement('div')
    skeletonList.className = 'meri-skeleton-list'
    skeletonList.setAttribute('aria-hidden', 'true')
    for (let i = 0; i < 2; i++) {
      const row = document.createElement('div')
      row.className = 'meri-skeleton-row'
      const photo = document.createElement('div')
      photo.className = 'meri-skeleton-photo'
      const lines = document.createElement('div')
      lines.className = 'meri-skeleton-lines'
      const wide = document.createElement('div')
      wide.className = 'meri-skeleton-bar wide'
      const narrow = document.createElement('div')
      narrow.className = 'meri-skeleton-bar narrow'
      lines.append(wide, narrow)
      row.append(photo, lines)
      skeletonList.append(row)
    }
    transcript.append(skeletonList)
    scrollToBottom()
  }

  const hideSkeletonCards = () => {
    if (skeletonList) {
      skeletonList.remove()
      skeletonList = null
    }
  }

  const VALID_BLOCK_TYPES = new Set([
    'message', 'choices', 'products', 'compare', 'steps', 'action', 'handoff', 'order'
  ])

  const renderBlocks = (blocks) => {
    if (!Array.isArray(blocks)) return
    hideWaiting()
    for (const block of blocks) {
      if (!block || typeof block !== 'object') continue
      // Drop unknown block types; ignore extra fields.
      if (!VALID_BLOCK_TYPES.has(block.type)) continue
      // Choices never render mid-reply; the last choices block wins, applied at the end.
      if (block.type === 'choices') {
        pendingChoices = Array.isArray(block.options) ? block.options : null
        continue
      }
      // At most four blocks in a reply.
      if (replyBlocks >= 4) continue
      replyBlocks += 1
      if (block.type === 'message') {
        const text = typeof block.text === 'string' ? block.text : ''
        if (text) {
          toolMessageRendered = true
          toolReplyText += `${toolReplyText ? ' ' : ''}${text}`
          // Tool messages are authoritative; discard a streamed paraphrase so it
          // cannot appear next to the same message from the tool result.
          if (streamingRow) {
            streamingRow.remove()
            streamingRow = null
          }
          addReply(text)
        }
      }
      if (block.type === 'products') renderProducts(block.items)
      if (block.type === 'compare') renderProducts(block.items, 'compare')
      if (block.type === 'steps') renderSteps(block.steps)
      if (block.type === 'action') renderAction(block)
      if (block.type === 'handoff') renderHandoff(block.email)
      if (block.type === 'order') renderOrder(block)
    }
  }

  const parseUIStream = (chunk) => {
    const lines = chunk.split(/\r?\n/)
    for (const line of lines) {
      const payload = line.startsWith('data:') ? line.slice(5).trim() : line.trim()
      if (!payload || payload === '[DONE]') continue
      try {
        const event = JSON.parse(payload)
        if (event.type === 'text-delta') {
          hideWaiting()
          hideSkeletonCards()
          if (!toolMessageRendered) addStreamingDelta(event.delta ?? event.text ?? '')
        }
        if (event.type === 'tool-input-available') {
          const state = TOOL_STATES[event.toolName]
          if (state) setAvatarState(state)
        }
        if (event.type === 'tool-output-available') {
          renderBlocks(event.output)
        }
      } catch {}
    }
  }

  const addStreamingDelta = (delta) => {
    if (!delta) return
    if (!streamingRow) {
      streamingRow = document.createElement('div')
      streamingRow.className = 'meri-reply meri-streaming'
      transcript.append(streamingRow)
      scrollToBottom()
    }
    streamingRow.textContent += delta
    scrollToBottom()
  }

  const send = async (text, options = {}) => {
    const replay = options.replay === true
    if (busy || !text.trim()) return
    // Client-side card number check: do not send or save a message containing a card number.
    if (findCardNumber(text)) {
      addReply(CARD_REFUSAL)
      announce(CARD_REFUSAL)
      setAvatarState('hello')
      return
    }
    const historyBeforeSelection = options.selection ? messages.slice() : null
    busy = true
    streamingRow = null
    hideSkeletonCards()
    hideWaiting()
    setChoices([])
    pendingChoices = null
    replyBlocks = 0
    toolMessageRendered = false
    toolReplyText = ''
    if (!replay) addUserText(text)
    announce('One moment.')
    showWaiting()
    showSkeletonCards()
    setAvatarState('thinking')
    if (!replay) {
      messages.push({ role: 'user', content: text.slice(0, 1000) })
      messages = messages.slice(-20)
    }

    const requestMessages = replay
      ? messages.slice(0, options.replayThrough + 1).slice(-20)
      : messages.slice(-20)
    try {
      const cartEl = document.querySelector('.physical-cart')
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: requestMessages,
          cart: {
            count: Number(cartEl?.dataset.count || 0),
            totalCents: Number(cartEl?.dataset.totalCents || 0),
          },
          ...(options.selection ? { selection: options.selection } : {}),
        }),
      })
      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        throw new Error(result.error || 'Chat unavailable')
      }
      if (!response.body) throw new Error('Chat stream unavailable')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const complete = buffer.split(/\r?\n\r?\n/)
        buffer = complete.pop() || ''
        for (const frame of complete) parseUIStream(frame)
      }
      if (buffer) parseUIStream(buffer)

      // Reply complete: show the final choices, if the reply ended with any.
      if (pendingChoices) {
        setChoices(pendingChoices)
        pendingChoices = null
      }

      const streamingText = streamingRow ? streamingRow.textContent : ''
      if (streamingRow) streamingRow.classList.remove('meri-streaming')

      const lastUser = requestMessages[requestMessages.length - 1]?.content || ''
      if (replay) messages = requestMessages.slice()
      if (containsSensitiveLookup(lastUser)) {
        const lastUserIndex = messages.length - 1
        if (lastUserIndex >= 0 && messages[lastUserIndex].role === 'user') {
          messages[lastUserIndex] = { role: 'user', content: 'Looked up an order.' }
        }
        messages.push({ role: 'assistant', content: 'Looked up an order.' })
      } else if (streamingText || toolReplyText) {
        messages.push({ role: 'assistant', content: (streamingText || toolReplyText).slice(0, 1000) })
      }
      messages = messages.slice(-20)
      // Keep category actions and their tool result transient; otherwise a page
      // restore could replay the visible label without its explicit selection.
      saveHistory(historyBeforeSelection || messages)
      announce(streamingText || toolReplyText || 'Meri replied.')
      setAvatarState('hello')
    } catch (error) {
      hideWaiting()
      pendingChoices = null
      setAvatarState('error')
      const message = error.message === CARD_REFUSAL ? CARD_REFUSAL : (options.fallbackText || 'I could not answer that just now. Please try again.')
      addReply(message)
      renderHandoff(null)
      announce('Meri could not reply.')
    } finally {
      busy = false
      hideWaiting()
      hideSkeletonCards()
      input.focus()
    }
  }

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      transcript.scrollTop = transcript.scrollHeight
    })
  }

  const showClearConfirm = () => {
    const bubble = document.createElement('div')
    bubble.className = 'meri-reply'
    const text = document.createElement('p')
    text.textContent = 'Clear this chat from this device? This cannot be undone.'
    const buttons = document.createElement('div')
    buttons.className = 'meri-confirm-buttons'
    const yes = document.createElement('button')
    yes.type = 'button'
    yes.className = 'meri-action-confirm'
    yes.textContent = 'Clear chat'
    const no = document.createElement('button')
    no.type = 'button'
    no.className = 'meri-action-cancel'
    no.textContent = 'Keep it'
    buttons.append(yes, no)
    bubble.append(text, buttons)

    yes.addEventListener('click', () => {
      clearHistory()
      bubble.remove()
      transcript.replaceChildren()
      addReply('Hi. How can I help?')
      setChoices(['Find a gift', 'Track my order', 'Returns and shipping', 'What is new', 'Talk to a person'])
      setAvatarState('hello')
    })
    no.addEventListener('click', () => {
      bubble.remove()
    })
    transcript.append(bubble)
    scrollToBottom()
  }

  // Event listeners
  launcher.addEventListener('click', () => panel.hidden ? openPanel() : closePanel())
  close.addEventListener('click', closePanel)
  clear.addEventListener('click', showClearConfirm)
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) closePanel()
  })
  panel.addEventListener('keydown', trapFocus)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const text = input.value.trim()
    input.value = ''
    send(text)
  })
  choices.addEventListener('click', (event) => {
    const button = event.target.closest('[data-question]')
    if (!button) return
    const question = button.dataset.question
    if (question === 'View bag' || question === 'See my cart') {
      window.location.href = '/cart'
      return
    }
    if (question === 'Keep shopping' || question === 'Keep browsing') {
      closePanel()
      return
    }
    const selection = choiceActions.get(button)
    send(question, selection ? { selection } : {})
  })

  // Mobile keyboard handling: the counter collapses to an avatar row
  input.addEventListener('focus', () => {
    if (window.innerWidth <= 640) {
      panel.classList.add('keyboard-open')
    }
  })
  input.addEventListener('blur', () => {
    panel.classList.remove('keyboard-open')
  })

  // Load history
  messages = safeStorageGet()
  if (messages.length) {
    const lastUserIndex = messages.reduce((lastIndex, message, index) =>
      message.role === 'user' ? index : lastIndex, -1)
    const lastUser = messages[lastUserIndex]
    const lastAssistant = messages[messages.length - 1]
    const orderLookup = messages.some((message) =>
      message.role === 'user' && /\b(order|track|tracking|lookup|status)\b/i.test(message.content))
    const cartAction = /\b(add|put|place|buy)\b.{0,40}\b(cart|bag|basket)\b/i.test(lastUser?.content || '')
    const canRestore = lastUserIndex >= 0
      && lastUserIndex < messages.length - 1
      && lastAssistant?.role === 'assistant'
      && !orderLookup
      && !cartAction
      && !containsSensitiveLookup(lastUser.content)

    transcript.replaceChildren()
    const visibleMessages = canRestore ? messages.slice(0, lastUserIndex + 1) : messages
    visibleMessages.forEach((message) => {
      if (message.role === 'user') addUserText(message.content)
      else addReply(message.content)
    })
    if (canRestore) {
      pendingRestore = {
        text: lastUser.content,
        userIndex: lastUserIndex,
        fallbackText: lastAssistant.content,
      }
      setChoices([])
    } else if (lastAssistant?.role === 'assistant') {
      setChoices(['Find a gift', 'Track my order', 'Returns and shipping', 'What is new', 'Talk to a person'])
    }
  } else {
    setChoices(['Find a gift', 'Track my order', 'Returns and shipping', 'What is new', 'Talk to a person'])
  }
  setAvatarState('hello')

  // Initial launcher badge from cart
  const cartEl = document.querySelector('.physical-cart')
  if (cartEl) {
    updateLauncherBadge(Number(cartEl.dataset.count || 0))
  }
})()
