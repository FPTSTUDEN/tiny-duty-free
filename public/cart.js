(() => {
  const cart = document.querySelector('#physical-cart')
  if (!cart) return

  const toggle = cart.querySelector('.physical-cart-toggle')
  const message = cart.querySelector('[data-cart-message]')
  const hint = cart.querySelector('[data-cart-hint]')
  const products = cart.querySelector('[data-cart-products]')
  const overflow = cart.querySelector('[data-cart-overflow]')
  const forms = [...document.querySelectorAll('[data-add-form]')]
  const cards = [...document.querySelectorAll('.pcard[data-product-id]')]
  const currency = cart.dataset.currency || 'USD'
  const animationsEnabled = document.body.dataset.animations !== 'off'
  const dragEnabled = document.body.dataset.dragAndDrop !== 'off'
  let draggedCard = null
  let ghost = null
  let addedTimer
  let retractTimer
  let requestPending = false
  let touchStart = null
  let keyboardFocus = false

  const money = (cents) => new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)

  const setOpen = (open) => {
    clearTimeout(retractTimer)
    cart.classList.toggle('is-open', open)
    toggle.setAttribute('aria-expanded', String(open))
    toggle.setAttribute('aria-label', open ? 'Close shopping cart' : 'Open shopping cart')
  }

  const syncFocusState = () => {
    if (keyboardFocus && cart.contains(document.activeElement)) setOpen(true)
    else if (!cart.classList.contains('is-added')) setOpen(false)
  }

  const setMessage = (text) => { message.textContent = text }

  const renderProducts = (items, addedId, animateLanding = true) => {
    const visibleItems = items.slice(0, 5)
    const hiddenCount = items.length - visibleItems.length
    products.replaceChildren(...visibleItems.map((item, index) => {
      const slot = document.createElement('span')
      slot.className = `physical-cart-product slot-${index + 1}`
      slot.dataset.productId = String(item.id)
      if (animateLanding && String(item.id) === String(addedId)) slot.classList.add('is-landing')
      const image = document.createElement('img')
      image.src = item.image
      image.alt = ''
      image.width = 96
      image.height = 96
      image.draggable = false
      slot.append(image)
      if (item.qty > 1) {
        const quantity = document.createElement('span')
        quantity.className = 'physical-cart-product-qty'
        quantity.textContent = `×${item.qty}`
        slot.append(quantity)
      }
      return slot
    }))
    overflow.textContent = `+${hiddenCount}`
    overflow.hidden = hiddenCount <= 0
  }

  toggle.addEventListener('click', (event) => {
    if (event.detail === 0) setOpen(true)
    else setOpen(!cart.classList.contains('is-open'))
  })
  toggle.addEventListener('pointerdown', (event) => {
    keyboardFocus = false
    if (event.pointerType === 'mouse') event.preventDefault()
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') keyboardFocus = true
  })
  cart.addEventListener('focusin', syncFocusState)
  cart.addEventListener('focusout', () => setTimeout(syncFocusState, 0))
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && cart.classList.contains('is-open')) {
      setOpen(false)
      toggle.focus()
    }
  })
  document.addEventListener('pointerdown', (event) => {
    if (!cart.contains(event.target) && !event.target.closest('.pcard')) setOpen(false)
  })

  const updateCart = ({ count, totalCents, name, items }, addedId, dropPoint) => {
    const addedItem = items.find((item) => String(item.id) === String(addedId))
    const animateDrop = animationsEnabled && dropPoint && addedItem && items.indexOf(addedItem) < 5 &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    renderProducts(items, addedId, animationsEnabled && !animateDrop)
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
    if (animateDrop) {
      const slot = products.querySelector(`[data-product-id="${addedItem.id}"]`)
      const target = slot.getBoundingClientRect()
      const flight = document.createElement('img')
      flight.className = 'cart-product-flight'
      flight.src = addedItem.image
      flight.alt = ''
      flight.style.left = `${dropPoint.x}px`
      flight.style.top = `${dropPoint.y}px`
      document.body.append(flight)
      slot.classList.add('is-awaiting-drop')
      const deltaX = target.left + target.width / 2 - dropPoint.x
      const deltaY = target.top + target.height / 2 - dropPoint.y
      const finalScale = target.width / 92
      const animation = flight.animate([
        { offset: 0, transform: 'translate(-50%, -50%) rotate(-8deg) scale(1)', opacity: 1, easing: 'cubic-bezier(.2, .7, .3, 1)' },
        { offset: .22, transform: `translate(calc(-50% + ${deltaX * .18}px), calc(-50% + ${deltaY * .08 - 34}px)) rotate(-16deg) scale(1.06)`, opacity: 1, easing: 'cubic-bezier(.45, 0, .8, .45)' },
        { offset: .78, transform: `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) rotate(5deg) scale(${finalScale})`, opacity: 1, easing: 'cubic-bezier(.2, .8, .3, 1)' },
        { offset: .88, transform: `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY + 3}px)) rotate(2deg) scale(${finalScale * 1.08}, ${finalScale * .82})`, opacity: 1 },
        { offset: 1, transform: `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) rotate(0deg) scale(${finalScale})`, opacity: 1 },
      ], { duration: 560, fill: 'forwards' })
      animation.finished.then(() => {
        flight.remove()
        slot.classList.remove('is-awaiting-drop')
        cart.classList.remove('is-drop-impact')
        void cart.offsetWidth
        cart.classList.add('is-drop-impact')
      }).catch(() => {
        flight.remove()
        slot.classList.remove('is-awaiting-drop')
      })
    }
    cart.classList.add('is-added')
    clearTimeout(addedTimer)
    addedTimer = setTimeout(() => cart.classList.remove('is-added'), 2400)
    retractTimer = setTimeout(() => {
      if (!cart.matches(':hover') && !cart.contains(document.activeElement)) setOpen(false)
    }, 3200)
  }

  const addProduct = async (id, sourceCard, dropPoint) => {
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
      updateCart(result, id, dropPoint)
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
      const button = form.querySelector('button[type=submit]')
      const rect = button ? button.getBoundingClientRect() : null
      const dropPoint = rect
        ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        : null
      const idInput = form.querySelector('input[name="id"]')
      addProduct(idInput ? idInput.value : '', form.closest('.pcard'), dropPoint)
    })
  })

  const isOverCart = (event, tolerance = 0) => {
    const bounds = cart.getBoundingClientRect()
    return event.clientX >= bounds.left - tolerance && event.clientX <= bounds.right + tolerance &&
      event.clientY >= bounds.top - tolerance && event.clientY <= bounds.bottom + tolerance
  }

  const moveGhost = (event) => {
    if (!ghost) return
    event.preventDefault()
    ghost.style.left = `${event.clientX}px`
    ghost.style.top = `${event.clientY}px`
    const over = isOverCart(event)
    cart.classList.toggle('is-dragging', over)
    hint.textContent = over ? 'release to add' : 'drag into the cart'
  }

  const resetDrag = () => {
    draggedCard?.classList.remove('is-dragging')
    draggedCard = null
    ghost?.remove()
    ghost = null
    cart.classList.remove('is-dragging')
    hint.textContent = 'hover or drag to open ←'
    document.removeEventListener('pointermove', moveGhost)
    document.removeEventListener('pointerup', dropProduct)
    document.removeEventListener('pointercancel', resetDrag)
  }

  const dropProduct = (event) => {
    const card = draggedCard
    const shouldAdd = isOverCart(event, 12)
    const dropPoint = { x: event.clientX, y: event.clientY }
    resetDrag()
    if (card && shouldAdd) addProduct(card.dataset.productId, card, dropPoint)
  }

  const dropNativeProduct = (event) => {
    event.preventDefault()
    const card = draggedCard
    const shouldAdd = isOverCart(event, 12)
    const dropPoint = { x: event.clientX, y: event.clientY }
    resetDrag()
    if (card && shouldAdd) addProduct(card.dataset.productId, card, dropPoint)
  }

  cards.forEach((card) => {
    if (!dragEnabled) return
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
    card.addEventListener('dragend', resetDrag)

    // Pointer dragging keeps the same interaction available on touch screens.
    card.querySelector('.thumb').addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return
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
      document.addEventListener('pointercancel', resetDrag)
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
  cart.addEventListener('drop', dropNativeProduct)
})()
