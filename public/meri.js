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
  const STORAGE_KEY = 'meri-chat-v1'
  const HISTORY_MS = 7 * 24 * 60 * 60 * 1000
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  let messages = []
  let busy = false
  let lastTrigger = null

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

  const setStatus = (text) => {
    status.hidden = !text
    status.textContent = text
  }

  const openPanel = () => {
    lastTrigger = document.activeElement
    panel.hidden = false
    launcher.setAttribute('aria-expanded', 'true')
    input.focus()
  }

  const closePanel = () => {
    panel.hidden = true
    launcher.setAttribute('aria-expanded', 'false')
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus()
    else launcher.focus()
  }

  const trapFocus = (event) => {
    if (event.key !== 'Tab' || panel.hidden) return
    const items = [...panel.querySelectorAll('button:not([disabled]), input:not([disabled])')].filter((item) => !item.hidden)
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

  const escapeHtml = (text) => {
    const node = document.createElement('span')
    node.textContent = text
    return node.innerHTML
  }

  const addUserText = (text) => {
    const row = document.createElement('div')
    row.className = 'meri-user'
    row.textContent = text
    transcript.append(row)
  }

  const addReply = (text) => {
    if (!text.trim()) return null
    const row = document.createElement('div')
    row.className = 'meri-reply'
    row.textContent = text
    transcript.append(row)
    return row
  }

  const setChoices = (options) => {
    choices.replaceChildren()
    if (!Array.isArray(options) || options.length === 0) {
      choices.hidden = true
      return
    }
    choices.hidden = false
    options.slice(0, 4).forEach((option) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = option
      button.dataset.question = option
      choices.append(button)
    })
  }

  const renderProducts = (items) => {
    if (!Array.isArray(items) || items.length === 0) return
    const grid = document.createElement('div')
    grid.className = 'meri-products'
    items.slice(0, 4).forEach((item) => {
      if (!item || typeof item.slug !== 'string') return
      const card = document.createElement('a')
      card.className = 'meri-product'
      card.href = `/products/${encodeURIComponent(item.slug)}`
      card.innerHTML = `
        <img src="${escapeHtml(item.image || '/images/placeholder.svg')}" alt="${escapeHtml(item.name || '')}" />
        <strong>${escapeHtml(item.name || '')}</strong>
        <span>${escapeHtml(item.price || '')}${item.wasPrice ? ` <s>${escapeHtml(item.wasPrice)}</s>` : ''}</span>
        <small>${escapeHtml(item.stockLabel || '')}</small>
        ${item.highlight ? `<small>${escapeHtml(item.highlight)}</small>` : ''}`
      grid.append(card)
    })
    transcript.append(grid)
  }

  const renderSteps = (steps) => {
    if (!Array.isArray(steps)) return
    const list = document.createElement('ol')
    list.className = 'meri-steps'
    steps.forEach((step) => {
      const item = document.createElement('li')
      item.dataset.state = step.state
      item.textContent = step.label
      list.append(item)
    })
    transcript.append(list)
  }

  const renderAction = (action) => {
    if (!action || !action.args || !action.product) return
    const row = document.createElement('div')
    row.className = 'meri-action'
    row.innerHTML = `<strong>${escapeHtml(action.label || 'Add to bag?')}</strong>
      <span>${escapeHtml(action.product.name)} · ${escapeHtml(action.product.price)}</span>`
    const confirm = document.createElement('button')
    confirm.type = 'button'
    confirm.textContent = 'Confirm'
    confirm.addEventListener('click', async () => {
      confirm.disabled = true
      try {
        const response = await fetch('/cart/add', {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ id: String(action.args.id), qty: String(action.args.qty) }),
        })
        const result = await response.json()
        if (!response.ok) {
          setChoices(['Show similar items', 'Talk to a person'])
          addReply(result.error || 'This item sold out before the bag could be updated.')
          return
        }
        addReply(`${action.product.name} added to your bag.`)
        setChoices(['View bag', 'Keep shopping'])
      } catch {
        setChoices(['Try again', 'Talk to a person'])
        addReply('The bag could not be updated just now.')
      }
    })
    row.append(confirm)
    transcript.append(row)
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
  }

  const renderBlocks = (blocks) => {
    if (!Array.isArray(blocks)) return
    for (const block of blocks) {
      if (!block || typeof block !== 'object') continue
      if (block.type === 'message') addReply(block.text)
      if (block.type === 'products') renderProducts(block.items)
      if (block.type === 'compare') renderProducts(block.items)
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

  let streamingRow = null
  const addStreamingDelta = (delta) => {
    if (!delta) return
    if (!streamingRow) {
      streamingRow = document.createElement('div')
      streamingRow.className = 'meri-reply meri-streaming'
      transcript.append(streamingRow)
    }
    streamingRow.textContent += delta
  }

  const send = async (text) => {
    if (busy || !text.trim()) return
    busy = true
    streamingRow = null
    setStatus('One moment')
    setChoices([])
    addUserText(text)
    messages.push({ role: 'user', content: text.slice(0, 1000) })
    messages = messages.slice(-20)
    if (streamingRow) streamingRow.classList.remove('meri-streaming')

    const requestMessages = messages.slice(-20)
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: requestMessages,
          cart: {
            count: Number(document.querySelector('.physical-cart')?.dataset.count || 0),
            totalCents: Number(document.querySelector('.physical-cart')?.dataset.totalCents || 0),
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
      let assistantText = ''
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

      const streamingText = streamingRow ? streamingRow.textContent : ''
      assistantText = streamingText
      if (streamingRow) streamingRow.classList.remove('meri-streaming')

      const lastUser = requestMessages[requestMessages.length - 1]?.content || ''
      if (containsSensitiveLookup(lastUser)) {
        messages.push({ role: 'assistant', content: 'Looked up an order.' })
      } else if (assistantText) {
        messages.push({ role: 'assistant', content: assistantText.slice(0, 1000) })
      }
      messages = messages.slice(-20)
      saveHistory()
      transcript.scrollTop = transcript.scrollHeight
      setStatus('')
    } catch (error) {
      setStatus('')
      addReply('I could not answer that just now.')
      renderHandoff(null)
    } finally {
      busy = false
      input.focus()
    }
  }

  launcher.addEventListener('click', () => panel.hidden ? openPanel() : closePanel())
  close.addEventListener('click', closePanel)
  clear.addEventListener('click', () => {
    clearHistory()
    transcript.replaceChildren()
    addReply('Hi. How can I help?')
    setChoices(['Find a gift', 'Track my order', 'What is new', 'Talk to a person'])
  })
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

  messages = safeStorageGet()
  if (messages.length) {
    transcript.replaceChildren()
    messages.forEach((message) => {
      if (message.role === 'user') addUserText(message.content)
      else addReply(message.content)
    })
  }
})()
