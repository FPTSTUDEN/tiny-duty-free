(() => {
  const root = document.querySelector('[data-meri]')
  if (!root) return

  const launcher = root.querySelector('.meri-launcher')
  const panel = root.querySelector('.meri-panel')
  const close = root.querySelector('.meri-close')
  const clear = root.querySelector('.meri-clear')
  const transcript = root.querySelector('.meri-transcript')
  const choices = root.querySelector('.meri-choices')
  const form = root.querySelector('.meri-form')
  const input = root.querySelector('#meri-message')
  const status = root.querySelector('.meri-status')
  const avatar = root.querySelector('.meri-avatar')
  const statusLabel = root.querySelector('.meri-status-label')
  const header = root.querySelector('.meri-header')

  const STORAGE_KEY = 'meri-chat-v1'
  const HISTORY_MS = 7 * 24 * 60 * 60 * 1000
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const animationsEnabled = document.body.dataset.animations !== 'off'

  let messages = []
  let busy = false
  let lastTrigger = null
  let streamingRow = null
  let skeletonGrid = null

  const safeStorageGet = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
      if (!saved || !Array.isArray(saved.messages)) return []
      if (!saved.savedAt || Date.now() - saved.savedAt > HISTORY_MS) {
        localStorage.removeItem(STORAGE_KEY)
        return []
      }
      return saved.messages
        .filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string')
        .map((item) => ({ role: item.role, content: item.content.slice(0, 1000) }))
        .slice(-20)
    } catch {
      return []
    }
  }

  const saveHistory = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ savedAt: Date.now(), messages: messages.slice(-20) }))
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

  const setAvatarState = (state) => {
    if (avatar) {
      avatar.dataset.state = state
      if (!animationsEnabled || reducedMotion.matches) {
        avatar.style.animation = 'none'
      }
    }
    if (statusLabel) {
      const labels = {
        hello: 'HOW CAN I HELP?',
        thinking: 'ONE MOMENT',
        search: 'SEARCH THE SHOP',
        compare: 'COMPARE',
        stock: 'STOCK',
        cart: 'CART',
        order: 'YOUR ORDER',
        found: 'FOUND IT',
        delayed: 'DELAYED',
        lost: 'NOTHING FOUND',
        error: 'LINE DROPPED',
        soldout: 'SOLD OUT',
        sale: 'ON SALE',
        rateLimited: 'PLEASE WAIT'
      }
      statusLabel.textContent = labels[state] || labels.hello
    }
  }

  const setStatus = (text, showDots = false) => {
    if (!status) return
    status.hidden = !text
    if (!text) {
      status.textContent = ''
      return
    }
    if (showDots) {
      status.innerHTML = `${escapeHtml(text)} <span class="meri-status-dots"><span></span><span></span><span></span></span>`
    } else {
      status.textContent = text
    }
  }

  const openPanel = () => {
    lastTrigger = document.activeElement
    panel.hidden = false
    launcher.setAttribute('aria-expanded', 'true')
    input.focus()
    // Remove badge if present
    const badge = launcher.querySelector('.meri-launcher-badge')
    if (badge) badge.remove()
  }

  const closePanel = () => {
    panel.hidden = true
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
    if (!text.trim()) return null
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
    options.slice(0, 5).forEach((option) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = option
      button.dataset.question = option
      if (option === 'write on the tag') button.classList.add('muted')
      choices.append(button)
    })
  }

  const renderProducts = (items, type = 'products') => {
    if (!Array.isArray(items) || items.length === 0) return
    const grid = document.createElement('div')
    grid.className = type === 'compare' ? 'meri-compare' : 'meri-products'
    
    if (type === 'compare') {
      items.slice(0, 2).forEach((item) => {
        if (!item || typeof item.slug !== 'string') return
        const card = document.createElement('div')
        card.className = 'meri-compare-item'
        card.innerHTML = `
          <img class="meri-compare-image" src="${escapeHtml(item.image || '/images/placeholder.svg')}" alt="${escapeHtml(item.name || '')}" />
          <strong class="meri-compare-name">${escapeHtml(item.name || '')}</strong>
          <div class="meri-compare-price">
            <span class="price">${escapeHtml(item.price || '')}</span>
            ${item.wasPrice ? `<span class="was-price"><s>${escapeHtml(item.wasPrice)}</span>` : ''}
          </div>
          ${item.highlight ? `<span class="meri-compare-highlight">${escapeHtml(item.highlight)}</span>` : ''}
        `
        grid.append(card)
      })
    } else {
      items.slice(0, 4).forEach((item) => {
        if (!item || typeof item.slug !== 'string') return
        const card = document.createElement('a')
        card.className = 'meri-product'
        card.href = `/products/${encodeURIComponent(item.slug)}`
        const stockClass = item.stockLabel === 'In stock' ? 'in-stock' : item.stockLabel === 'Only a few left' ? 'low-stock' : 'sold-out'
        card.innerHTML = `
          <img src="${escapeHtml(item.image || '/images/placeholder.svg')}" alt="${escapeHtml(item.name || '')}" />
          <strong>${escapeHtml(item.name || '')}</strong>
          <div class="meri-product-price">
            <span class="price">${escapeHtml(item.price || '')}</span>
            ${item.wasPrice ? `<span class="was-price"><s>${escapeHtml(item.wasPrice)}</span>` : ''}
          </div>
          <span class="meri-product-stock ${stockClass}">${escapeHtml(item.stockLabel || '')}</span>
          ${item.highlight ? `<small class="meri-product-highlight">${escapeHtml(item.highlight)}</small>` : ''}
        `
        grid.append(card)
      })
    }
    transcript.append(grid)
    scrollToBottom()
  }

  const renderSteps = (steps) => {
    if (!Array.isArray(steps)) return
    const list = document.createElement('ol')
    list.className = 'meri-steps'
    steps.forEach((step) => {
      const item = document.createElement('li')
      item.className = 'meri-step'
      item.dataset.state = step.state
      item.innerHTML = `
        <span class="meri-step-indicator" aria-hidden="true"></span>
        <span>${escapeHtml(step.label)}</span>
      `
      list.append(item)
    })
    transcript.append(list)
    scrollToBottom()
  }

  const renderAction = (action) => {
    if (!action || !action.args || !action.product) return
    const row = document.createElement('div')
    row.className = 'meri-action'
    row.innerHTML = `
      <div class="meri-action-header">ADD TO YOUR CART?</div>
      <div class="meri-action-product">
        <img src="${escapeHtml(action.product.image || '/images/placeholder.svg')}" alt="${escapeHtml(action.product.name || '')}" />
        <div class="meri-action-product-info">
          <div class="meri-action-product-name">${escapeHtml(action.product.name)}</div>
          <div class="meri-action-product-price">${escapeHtml(action.product.price)}${action.product.wasPrice ? ` <s>${escapeHtml(action.product.wasPrice)}` : ''}</div>
        </div>
        <div class="meri-action-qty">
          <button type="button" data-qty="-" aria-label="Decrease quantity">-</button>
          <span data-qty-value>${action.args.qty}</span>
          <button type="button" data-qty="+" aria-label="Increase quantity">+</button>
        </div>
      </div>
      <div class="meri-action-buttons">
        <button type="button" class="meri-action-confirm">Add to cart</button>
        <button type="button" class="meri-action-cancel">Not now</button>
      </div>
    `
    const qtyValue = row.querySelector('[data-qty-value]')
    const confirmBtn = row.querySelector('.meri-action-confirm')
    const cancelBtn = row.querySelector('.meri-action-cancel')
    let currentQty = action.args.qty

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
          addReply(result.error || 'This item sold out before the bag could be updated.')
          row.remove()
          return
        }
        row.remove()
        addReply(`${action.product.name} added to your bag.`)
        setChoices(['View bag', 'Keep shopping'])
        // Update cart count in launcher badge
        updateLauncherBadge(result.count)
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
    row.textContent = 'A person can help.'
    if (email) {
      const link = document.createElement('a')
      link.href = `mailto:${email}`
      link.textContent = 'Contact support'
      row.append(document.createTextNode(' '))
      row.append(link)
    }
    transcript.append(row)
    scrollToBottom()
  }

  const showSkeletonCards = () => {
    if (skeletonGrid) return
    skeletonGrid = document.createElement('div')
    skeletonGrid.className = 'meri-skeleton-grid'
    skeletonGrid.innerHTML = `
      <div class="meri-skeleton-card">
        <div class="meri-skeleton-image"></div>
        <div class="meri-skeleton-title"></div>
        <div class="meri-skeleton-price"></div>
        <div class="meri-skeleton-stock"></div>
      </div>
      <div class="meri-skeleton-card">
        <div class="meri-skeleton-image"></div>
        <div class="meri-skeleton-title"></div>
        <div class="meri-skeleton-price"></div>
        <div class="meri-skeleton-stock"></div>
      </div>
      <div class="meri-skeleton-card">
        <div class="meri-skeleton-image"></div>
        <div class="meri-skeleton-title"></div>
        <div class="meri-skeleton-price"></div>
        <div class="meri-skeleton-stock"></div>
      </div>
      <div class="meri-skeleton-card">
        <div class="meri-skeleton-image"></div>
        <div class="meri-skeleton-title"></div>
        <div class="meri-skeleton-price"></div>
        <div class="meri-skeleton-stock"></div>
      </div>
    `
    transcript.append(skeletonGrid)
    scrollToBottom()
  }

  const hideSkeletonCards = () => {
    if (skeletonGrid) {
      skeletonGrid.remove()
      skeletonGrid = null
    }
  }

  const renderBlocks = (blocks) => {
    if (!Array.isArray(blocks)) return
    for (const block of blocks) {
      if (!block || typeof block !== 'object') continue
      if (block.type === 'message') addReply(block.text)
      if (block.type === 'products') renderProducts(block.items)
      if (block.type === 'compare') renderProducts(block.items, 'compare')
      if (block.type === 'steps') renderSteps(block.steps)
      if (block.type === 'action') renderAction(block)
      if (block.type === 'handoff') renderHandoff(block.email)
      if (block.type === 'choices') setChoices(block.options)
    }
  }

  const parseUIStream = (chunk) => {
    const lines = chunk.split(/\r?\n/)
    for (const line of lines) {
      const payload = line.startsWith('data:') ? line.slice(5).trim() : line.trim()
      if (!payload || payload === '[DONE]') continue
      try {
        const event = JSON.parse(payload)
        if (event.type === 'text-delta') addStreamingDelta(event.delta ?? event.text ?? '')
        if (event.type === 'tool-output-available') renderBlocks(event.output)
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
  }

  const send = async (text) => {
    if (busy || !text.trim()) return
    busy = true
    streamingRow = null
    hideSkeletonCards()
    setStatus('One moment', true)
    setAvatarState('thinking')
    setChoices([])
    addUserText(text)
    messages.push({ role: 'user', content: text.slice(0, 1000) })
    messages = messages.slice(-20)
    if (streamingRow) streamingRow.classList.remove('meri-streaming')

    const requestMessages = messages.slice(-20)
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
      let firstToken = true
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const complete = buffer.split(/\r?\n\r?\n/)
        buffer = complete.pop() || ''
        for (const frame of complete) parseUIStream(frame)
        if (firstToken && streamingRow) {
          firstToken = false
          setStatus('')
          setAvatarState('found')
        }
      }
      if (buffer) parseUIStream(buffer)

      const streamingText = streamingRow ? streamingRow.textContent : ''
      if (streamingRow) streamingRow.classList.remove('meri-streaming')

      const lastUser = requestMessages[requestMessages.length - 1]?.content || ''
      if (containsSensitiveLookup(lastUser)) {
        messages.push({ role: 'assistant', content: 'Looked up an order.' })
      } else if (streamingText) {
        messages.push({ role: 'assistant', content: streamingText.slice(0, 1000) })
      }
      messages = messages.slice(-20)
      saveHistory()
      scrollToBottom()
      setStatus('')
      setAvatarState('hello')
    } catch (error) {
      setStatus('')
      setAvatarState('error')
      addReply('I could not answer that just now.')
      renderHandoff(null)
    } finally {
      busy = false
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
    const confirmRow = document.createElement('div')
    confirmRow.className = 'meri-reply'
    confirmRow.innerHTML = `
      <p>Clear this chat from this device? This cannot be undone.</p>
      <div style="display:flex;gap:8px;margin-top:8px;">
        <button type="button" class="meri-action-confirm" style="flex:1;min-height:44px;">Clear chat</button>
        <button type="button" class="meri-action-cancel" style="flex:1;min-height:44px;">Keep it</button>
      </div>
    `
    confirmRow.querySelector('.meri-action-confirm').addEventListener('click', () => {
      clearHistory()
      confirmRow.remove()
      transcript.replaceChildren()
      addReply('Hi. How can I help?')
      setChoices(['Find a gift', 'Track my order', 'Returns and shipping', 'What is new', 'Talk to a person'])
    })
    confirmRow.querySelector('.meri-action-cancel').addEventListener('click', () => {
      confirmRow.remove()
    })
    transcript.append(confirmRow)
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
    if (question === 'View bag') {
      window.location.href = '/cart'
      return
    }
    if (question === 'Keep shopping') {
      closePanel()
      return
    }
    send(question)
  })

  // Mobile keyboard handling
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
    transcript.replaceChildren()
    messages.forEach((message) => {
      if (message.role === 'user') addUserText(message.content)
      else addReply(message.content)
    })
    // Show choices only if last message was from assistant and no blocks after
    const lastMsg = messages[messages.length - 1]
    if (lastMsg?.role === 'assistant') {
      setChoices(['Find a gift', 'Track my order', 'Returns and shipping', 'What is new', 'Talk to a person'])
    }
  } else {
    // Initial state - show choices
    setChoices(['Find a gift', 'Track my order', 'Returns and shipping', 'What is new', 'Talk to a person'])
  }

  // Initial launcher badge from cart
  const cartEl = document.querySelector('.physical-cart')
  if (cartEl) {
    updateLauncherBadge(Number(cartEl.dataset.count || 0))
  }
})()