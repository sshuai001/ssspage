import { expect, test } from '@playwright/test'

test.describe('Heading hierarchy, ARIA semantics, and zh-CN labels (#4)', () => {
  test('exposes valid heading outlines without skipped levels on / and /blog/*', async ({
    page,
  }) => {
    await page.goto('/')
    const homeHeadings = await page.evaluate(() =>
      Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).map(
        (el) => ({
          level: Number(el.tagName.slice(1)),
          text: el.textContent?.trim() ?? '',
        }),
      ),
    )

    const homeH1s = homeHeadings.filter((h) => h.level === 1)
    expect(homeH1s).toHaveLength(1)
    expect(homeH1s[0].text).toBe('邵帅')

    for (let i = 1; i < homeHeadings.length; i++) {
      expect(homeHeadings[i].level).toBeLessThanOrEqual(
        homeHeadings[i - 1].level + 1,
      )
    }

    await page.goto('/blog/example-mdx-metadata')
    const blogHeadings = await page.evaluate(() =>
      Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).map(
        (el) => ({
          level: Number(el.tagName.slice(1)),
          text: el.textContent?.trim() ?? '',
        }),
      ),
    )

    const blogH1s = blogHeadings.filter((h) => h.level === 1)
    expect(blogH1s).toHaveLength(1)
    expect(blogH1s[0].text).toBe(
      'How to Export Metadata from MDX for Next.js SEO',
    )
    expect(await page.locator('header h1').count()).toBe(0)

    for (let i = 1; i < blogHeadings.length; i++) {
      expect(blogHeadings[i].level).toBeLessThanOrEqual(
        blogHeadings[i - 1].level + 1,
      )
    }
  })

  test('exposes ThemeSwitch radiogroup ARIA state with zh-CN labels and safe external links', async ({
    page,
  }) => {
    await page.goto('/')

    const radiogroup = page.getByRole('radiogroup', { name: '主题切换' })
    await expect(radiogroup).toBeVisible()

    const lightRadio = radiogroup.getByRole('radio', { name: '浅色主题' })
    const darkRadio = radiogroup.getByRole('radio', { name: '深色主题' })
    const systemRadio = radiogroup.getByRole('radio', { name: '跟随系统' })

    await expect(lightRadio).toBeVisible()
    await expect(darkRadio).toBeVisible()
    await expect(systemRadio).toBeVisible()

    await darkRadio.click()
    await expect(darkRadio).toHaveAttribute('aria-checked', 'true')
    await expect(lightRadio).toHaveAttribute('aria-checked', 'false')
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)

    await lightRadio.click()
    await expect(lightRadio).toHaveAttribute('aria-checked', 'true')
    await expect(darkRadio).toHaveAttribute('aria-checked', 'false')
    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)

    const unsafeExternalLinks = await page
      .locator('a[target="_blank"]')
      .evaluateAll((links) =>
        links
          .filter((a) => {
            const rel = (a.getAttribute('rel') ?? '').split(/\s+/)
            return !rel.includes('noopener') || !rel.includes('noreferrer')
          })
          .map((a) => a.getAttribute('href')),
      )
    expect(unsafeExternalLinks).toEqual([])

    await page.goto('/blog/example-mdx-metadata')
    await expect(
      page.getByRole('button', { name: '复制链接' }),
    ).toBeVisible()
  })
})

test.describe('Keyboard MorphingDialog focus trap and ARIA integrity (#4)', () => {
  test('opens via keyboard, traps Tab/Shift+Tab, validates ARIA, dismisses via Escape/backdrop, and restores focus', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem('theme', 'dark')
    })
    await page.goto('/dev/media-dialog')

    const trigger = page.getByRole('button', { name: /放大预览/ })
    await expect(trigger).toBeVisible()
    const triggerTag = await trigger.evaluate((el) => el.tagName)
    expect(triggerTag).toBe('BUTTON')

    const triggerLabel = await trigger.getAttribute('aria-label')
    expect(triggerLabel).not.toMatch(/Open dialog|«r|:\w+:/)

    // Focus trigger and open with Enter
    await trigger.focus()
    await expect(trigger).toBeFocused()
    await page.keyboard.press('Enter')

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('aria-modal', 'true')

    // Ensure ARIA references are valid (no dangling labelledby/describedby IDs)
    const ariaCheck = await dialog.evaluate((el) => {
      const labelledby = el.getAttribute('aria-labelledby')
      const describedby = el.getAttribute('aria-describedby')
      const ariaLabel = el.getAttribute('aria-label')
      return {
        hasValidName:
          Boolean(ariaLabel) ||
          (Boolean(labelledby) && Boolean(document.getElementById(labelledby!))),
        describedbyValid:
          !describedby || Boolean(document.getElementById(describedby)),
      }
    })
    expect(ariaCheck.hasValidName).toBe(true)
    expect(ariaCheck.describedbyValid).toBe(true)

    const closeBtn = dialog.getByRole('button', { name: '关闭弹窗' })
    await expect(closeBtn).toBeVisible()

    // Verify dark-mode close button does not stay harsh pure white
    const closeBg = await closeBtn.evaluate(
      (el) => getComputedStyle(el).backgroundColor,
    )
    expect(closeBg).not.toBe('rgb(255, 255, 255)')

    // Focus must be inside dialog
    const focusInside = await dialog.evaluate((el) =>
      el.contains(document.activeElement),
    )
    expect(focusInside).toBe(true)

    // Tab and Shift+Tab keep focus trapped inside dialog
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab')
      expect(
        await dialog.evaluate((el) => el.contains(document.activeElement)),
      ).toBe(true)
    }
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Shift+Tab')
      expect(
        await dialog.evaluate((el) => el.contains(document.activeElement)),
      ).toBe(true)
    }

    // Escape closes dialog and restores focus to trigger
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()

    // Re-open with Space and dismiss via backdrop click
    await page.keyboard.press('Space')
    await expect(dialog).toBeVisible()
    await page.mouse.click(10, 10)
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })
})

test.describe('Reduced motion behavior (#4)', () => {
  test('stops footer TextLoop cycling and pauses project video with playback control under prefers-reduced-motion: reduce', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')

    const footerLink = page.locator('footer a')
    const initialText = (await footerLink.textContent())?.trim()
    expect(initialText).toContain('2026 邵帅')

    await page.waitForTimeout(2400)
    const laterText = (await footerLink.textContent())?.trim()
    expect(laterText).toBe(initialText)

    await page.goto('/dev/media-dialog')
    const video = page.locator('video').first()
    await expect(video).toBeVisible()
    const isPaused = await video.evaluate((el) => (el as HTMLVideoElement).paused)
    expect(isPaused).toBe(true)

    const toggleBtn = page.getByRole('button', { name: /播放视频|暂停视频/ }).first()
    await expect(toggleBtn).toBeVisible()
  })
})
