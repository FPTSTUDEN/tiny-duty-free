(() => {
  const cart = document.querySelector('#physical-cart')
  if (!cart) return

  const toggle = cart.querySelector('.physical-cart-toggle')
  const message = cart.querySelector('[data-cart-message]')
  const hint = cart.querySelector('[data-cart-hint]')
  const forms = [...document.querySelectorAll('[data-add-form]')]
  const cards = [...document.querySelectorAll('.pcard[data-product-id]')]
  const currency = cart.dataset.currency || 'USD'
  let draggedCard = null
  let ghost = null
  let addedTimer
  let requestPending = false
  let touchStart = null

  const money = (cents) => new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)

  const setOpen = (open) => {
    cart.classList.toggle('is-open', open)
    toggle.setAttribute('aria-expanded', String(open))
    toggle.setAttribute('aria-label', open ? 'Close shopping cart' : 'Open shopping cart')
  }

  const setMessage = (text) => { message.textContent = text }

  toggle.addEventListener('click', () => setOpen(!cart.classList.contains('is-open')))
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setOpen(false)
      toggle.focus()
    }
  })
  document.addEventListener('pointerdown', (event) => {
    if (!cart.contains(event.target) && !event.target.closest('.pcard')) setOpen(false)
  })

  const updateCart = ({ count, totalCents, name }) => {
    cart.dataset.count = String(count)
    cart.dataset.totalCents = String(totalCents)
    cart.querySelectorAll('[data-cart-count]').forEach((node) => { node.textContent = String(count) })
    cart.querySelector('[data-cart-items]').textContent = count === 1 ? 'item' : 'items'
    cart.querySelector('[data-cart-total]').textContent = money(totalCents)
    document.querySelectorAll('.topbar .cart').forEach((link) => {
      link.setAttribute('aria-label', `Bag, ${count} item${count === 1 ? '' : 's'}`)
      let badge = link.querySelector('.cart-count')
      if (!badge && count > 0) {
        badge = document.createElement('span')
        badge.className = 'cart-count'
        link.append(badge)
      }
      if (badge) {
        badge.textContent = String(count)
        badge.hidden = count === 0
      }
    })
    setMessage(`${name} added to your cart ✓`)
    cart.classList.add('is-added')
    clearTimeout(addedTimer)
    addedTimer = setTimeout(() => cart.classList.remove('is-added'), 2400)
  }

  const addProduct = async (id, sourceCard) => {
    if (requestPending) return
    requestPending = true
    cart.classList.add('is-busy')
    setOpen(true)
    setMessage('adding to your cart…')
    const button = sourceCard?.querySelector('.card-add button')
    if (button) button.disabled = true
    try {
      const response = await fetch('/cart/add', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ id, qty: '1' }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Could not add this item.')
      updateCart(result)
      if (sourceCard) {
        sourceCard.classList.add('is-added')
        setTimeout(() => sourceCard.classList.remove('is-added'), 1800)
      }
    } catch (error) {
      setMessage(error.message || 'Could not add this item. Please try again.')
    } finally {
      requestPending = false
      cart.classList.remove('is-busy')
      if (button) button.disabled = false
    }
  }

  forms.forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault()
      addProduct(form.elements.id.value, form.closest('.pcard'))
    })
  })

  const moveGhost = (event) => {
    if (!ghost) return
    event.preventDefault()
    ghost.style.left = `${event.clientX}px`
    ghost.style.top = `${event.clientY}px`
    const bounds = cart.getBoundingClientRect()
    const over = event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom
    cart.classList.toggle('is-dragging', over)
    hint.textContent = over ? 'release to add' : 'drag into the cart'
  }

  const stopDrag = () => {
    draggedCard?.classList.remove('is-dragging')
    draggedCard = null
    ghost?.remove()
    ghost = null
    cart.classList.remove('is-dragging')
    hint.textContent = 'hover or drag to open ←'
    document.removeEventListener('pointermove', moveGhost)
    document.removeEventListener('pointerup', dropProduct)
    document.removeEventListener('pointercancel', stopDrag)
  }

  const dropProduct = (event) => {
    const card = draggedCard
    const bounds = cart.getBoundingClientRect()
    const over = event.clientX >= bounds.left - 12 && event.clientX <= bounds.right + 12 && event.clientY >= bounds.top - 12 && event.clientY <= bounds.bottom + 12
    stopDrag()
    if (card && over) addProduct(card.dataset.productId, card)
  }

  cards.forEach((card) => {
    card.addEventListener('dragstart', (event) => {
      if (event.target.closest('button, input, form')) {
        event.preventDefault()
        return
      }
      draggedCard = card
      event.dataTransfer.setData('text/plain', card.dataset.productId)
      event.dataTransfer.effectAllowed = 'copy'
      const image = card.querySelector('.thumb img')
      if (image) event.dataTransfer.setDragImage(image, 64, 64)
      card.classList.add('is-dragging')
      setOpen(true)
      cart.classList.add('is-dragging')
      hint.textContent = 'release to add'
    })
    card.addEventListener('dragend', () => {
      card.classList.remove('is-dragging')
      cart.classList.remove('is-dragging')
      draggedCard = null
      hint.textContent = 'hover or drag to open ←'
    })

    // Pointer dragging keeps the same interaction available on touch screens.
    card.querySelector('.thumb').addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' || event.button !== 0) return
      event.preventDefault()
      touchStart = { card, x: event.clientX, y: event.clientY, pointerId: event.pointerId }
    })
    card.querySelector('.thumb').addEventListener('pointermove', (event) => {
      if (!touchStart || draggedCard || touchStart.pointerId !== event.pointerId) return
      if (Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y) < 12) return
      event.preventDefault()
      draggedCard = touchStart.card
      draggedCard.setPointerCapture(event.pointerId)
      draggedCard.classList.add('is-dragging')
      ghost = document.createElement('img')
      ghost.className = 'drag-product-ghost'
      ghost.src = draggedCard.dataset.productImage
      ghost.alt = ''
      document.body.append(ghost)
      setOpen(true)
      moveGhost(event)
      document.addEventListener('pointermove', moveGhost, { passive: false })
      document.addEventListener('pointerup', dropProduct)
      document.addEventListener('pointercancel', stopDrag)
      touchStart = null
    })
    card.querySelector('.thumb').addEventListener('pointerup', () => { touchStart = null })
    card.querySelector('.thumb').addEventListener('pointercancel', () => { touchStart = null })
  })

  cart.addEventListener('dragover', (event) => {
    if (!draggedCard) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    cart.classList.add('is-dragging')
  })
  cart.addEventListener('drop', (event) => {
    event.preventDefault()
    const card = draggedCard
    card?.classList.remove('is-dragging')
    cart.classList.remove('is-dragging')
    draggedCard = null
    hint.textContent = 'hover or drag to open ←'
    if (card) addProduct(card.dataset.productId, card)
  })
})()
