import { test, expect } from '@playwright/test'

test.describe('Meri chat UI', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
  })

  test('opens the chat panel and shows greeting on desktop', async ({ page }) => {
    const launcher = page.locator('.meri-launcher')
    await expect(launcher).toBeVisible()

    await launcher.click()
    const panel = page.locator('.meri-panel')
    await expect(panel).not.toHaveAttribute('hidden')

    await expect(page.locator('[data-meri-greeting]')).toBeVisible()
    await expect(page.locator('.meri-choices button')).toHaveCount(5)
  })

  test('sends a user message and clears the input on desktop', async ({ page }) => {
    await page.locator('.meri-launcher').click()
    const panel = page.locator('.meri-panel')
    await expect(panel).not.toHaveAttribute('hidden')

    const input = page.locator('#meri-message')
    await input.fill("What's new?")
    await input.press('Enter')

    // User message bubble appears
    await expect(page.locator('.meri-user')).toContainText("What's new?")

    // Input is cleared after send
    await expect(input).toHaveValue('')

    // Waiting/skeleton are cleaned up (no stuck loading state)
    await expect(page.locator('.meri-waiting')).toHaveCount(0)
    await expect(page.locator('.meri-skeleton-list')).toHaveCount(0)

    // Panel stays open
    await expect(panel).not.toHaveAttribute('hidden')
  })

  test('renders correctly on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })

    const launcher = page.locator('.meri-launcher')
    await expect(launcher).toBeVisible()

    await launcher.click()
    const panel = page.locator('.meri-panel')
    await expect(panel).not.toHaveAttribute('hidden')
    // Wait for the sheet-in animation to complete before measuring
    await page.waitForTimeout(250)

    // On mobile, panel should be a bottom sheet (full width)
    const panelBox = await panel.boundingBox()
    expect(panelBox?.width).toBeGreaterThan(300)
    expect(panelBox?.height).toBeLessThan(812)

    const input = page.locator('#meri-message')
    await input.fill('Track my order')
    await input.press('Enter')

    await expect(page.locator('.meri-user')).toContainText('Track my order')
    await expect(page.locator('.meri-waiting')).toHaveCount(0)
    await expect(page.locator('.meri-skeleton-list')).toHaveCount(0)
  })

  test('closes the panel with close button and Escape key', async ({ page }) => {
    await page.locator('.meri-launcher').click()
    const panel = page.locator('.meri-panel')
    await expect(panel).not.toHaveAttribute('hidden')
    await page.waitForTimeout(250)

    // Use dispatchEvent for close button (Playwright click() is unreliable on mobile emulation)
    await page.locator('.meri-close').dispatchEvent('click')
    await expect(panel).toHaveAttribute('hidden')

    // Reopen and close with Escape
    await page.locator('.meri-launcher').click()
    await expect(panel).not.toHaveAttribute('hidden')
    await page.waitForTimeout(250)
    await page.keyboard.press('Escape')
    await expect(panel).toHaveAttribute('hidden')
  })

  test('choices buttons are visible and clickable', async ({ page }) => {
    await page.locator('.meri-launcher').click()
    const choices = page.locator('.meri-choices')
    await expect(choices).toBeVisible()

    const buttons = choices.locator('button')
    await expect(buttons.first()).toBeVisible()

    await buttons.first().click()
    await expect(page.locator('.meri-user').last()).not.toBeEmpty()
  })

  test('no layout overflow on desktop', async ({ page }) => {
    await page.locator('.meri-launcher').click()
    // Wait for the panel animation to complete before measuring
    await page.waitForTimeout(250)

    const panel = page.locator('.meri-panel')
    const panelBox = await panel.boundingBox()
    const viewport = page.viewportSize()

    expect(panelBox?.x).toBeGreaterThanOrEqual(0)
    expect(panelBox?.y).toBeGreaterThanOrEqual(0)
    expect((panelBox?.x ?? 0) + (panelBox?.width ?? 0)).toBeLessThanOrEqual((viewport?.width ?? 0) + 10)
    expect((panelBox?.y ?? 0) + (panelBox?.height ?? 0)).toBeLessThanOrEqual((viewport?.height ?? 0) + 10)

    const launcherBox = await page.locator('.meri-launcher').boundingBox()
    expect((launcherBox?.x ?? 0) + (launcherBox?.width ?? 0)).toBeLessThanOrEqual((viewport?.width ?? 0) + 10)
  })

  test('message composer stays visible on compact desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.locator('.meri-launcher').click()
    await page.waitForTimeout(250)

    const panelBox = await page.locator('.meri-panel').boundingBox()
    const inputBox = await page.locator('#meri-message').boundingBox()
    const sendBox = await page.locator('.meri-send').boundingBox()

    expect(panelBox).not.toBeNull()
    expect(inputBox).not.toBeNull()
    expect(sendBox).not.toBeNull()
    expect(inputBox!.y + inputBox!.height).toBeLessThanOrEqual(panelBox!.y + panelBox!.height)
    expect(sendBox!.y + sendBox!.height).toBeLessThanOrEqual(panelBox!.y + panelBox!.height)
  })

  test('no layout overflow on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })

    await page.locator('.meri-launcher').click()
    const panel = page.locator('.meri-panel')
    // Wait for the sheet-in animation to complete before measuring
    await page.waitForTimeout(250)
    const panelBox = await panel.boundingBox()
    const viewport = page.viewportSize()

    expect(panelBox?.x).toBeGreaterThanOrEqual(0)
    expect((panelBox?.x ?? 0) + (panelBox?.width ?? 0)).toBeLessThanOrEqual((viewport?.width ?? 0) + 10)
    expect((panelBox?.y ?? 0) + (panelBox?.height ?? 0)).toBeLessThanOrEqual((viewport?.height ?? 0) + 10)
  })
})

test.describe('Visual checkpoints (screenshots)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
  })

  test('desktop: launcher closed', async ({ page }) => {
    await page.locator('.meri-launcher').screenshot({ path: 'test-screenshots/desktop-launcher-closed.png' })
  })

  test('desktop: panel open with greeting', async ({ page }) => {
    await page.locator('.meri-launcher').click()
    await page.waitForTimeout(250)
    await page.locator('.meri-panel').screenshot({ path: 'test-screenshots/desktop-panel-open-greeting.png' })
  })

  test('desktop: panel with user message sent', async ({ page }) => {
    await page.locator('.meri-launcher').click()
    const input = page.locator('#meri-message')
    await input.fill("What's new?")
    await input.press('Enter')
    await page.waitForTimeout(500)
    await page.locator('.meri-panel').screenshot({ path: 'test-screenshots/desktop-panel-message-sent.png' })
  })

  test('mobile: launcher closed', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.locator('.meri-launcher').screenshot({ path: 'test-screenshots/mobile-launcher-closed.png' })
  })

  test('mobile: panel open bottom sheet', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.locator('.meri-launcher').click()
    await page.waitForTimeout(250)
    await page.locator('.meri-panel').screenshot({ path: 'test-screenshots/mobile-panel-open.png' })
  })

  test('mobile: panel with user message sent', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.locator('.meri-launcher').click()
    const input = page.locator('#meri-message')
    await input.fill('Track my order')
    await input.press('Enter')
    await page.waitForTimeout(500)
    await page.locator('.meri-panel').screenshot({ path: 'test-screenshots/mobile-panel-message-sent.png' })
  })
})
