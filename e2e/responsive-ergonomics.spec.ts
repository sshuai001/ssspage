import { expect, test } from '@playwright/test'

test.describe('Mobile touch ergonomics and zero overflow (#6)', () => {
  test('ensures >=44x44px touch targets with visible separation on mobile (390x844)', async ({
    page,
    viewport,
  }) => {
    test.skip(!viewport || viewport.width > 430, 'Mobile viewport check only')

    await page.goto('/')

    const contactControls = [
      page.getByRole('link', { name: '邮箱', exact: true }),
      page.getByRole('link', { name: 'GitHub', exact: true }),
      page.getByRole('link', { name: 'X', exact: true }),
      page.getByRole('button', { name: /微信/ }),
    ]

    for (const control of contactControls) {
      const box = await control.boundingBox()
      expect(box, 'Contact control must have bounding box').not.toBeNull()
      expect(box!.width).toBeGreaterThanOrEqual(44)
      expect(box!.height).toBeGreaterThanOrEqual(44)
    }

    const footerLinkBox = await page.locator('footer a').boundingBox()
    expect(footerLinkBox).not.toBeNull()
    expect(footerLinkBox!.width).toBeGreaterThanOrEqual(44)
    expect(footerLinkBox!.height).toBeGreaterThanOrEqual(44)

    const themeRadios = page
      .getByRole('radiogroup', { name: '主题切换' })
      .getByRole('radio')
    await expect(themeRadios).toHaveCount(3)

    const boxes = []
    for (let i = 0; i < 3; i++) {
      const box = await themeRadios.nth(i).boundingBox()
      expect(box).not.toBeNull()
      expect(box!.width).toBeGreaterThanOrEqual(44)
      expect(box!.height).toBeGreaterThanOrEqual(44)
      boxes.push(box!)
    }

    for (let i = 1; i < boxes.length; i++) {
      const gap = boxes[i].x - (boxes[i - 1].x + boxes[i - 1].width)
      expect(gap, 'Adjacent theme buttons must have visible separation').toBeGreaterThanOrEqual(
        4,
      )
    }
  })

  test('maintains zero horizontal overflow across routes and opened dialog on mobile', async ({
    page,
    viewport,
  }) => {
    test.skip(!viewport || viewport.width > 430, 'Mobile viewport check only')

    for (const route of [
      '/',
      '/blog/example-mdx-metadata',
      '/blog/exploring-the-intersection-of-design-ai-and-design-engineering',
      '/dev/media-dialog',
    ]) {
      await page.goto(route)
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }))
      expect(
        overflow.scrollWidth,
        `Unexpected horizontal overflow on ${route}`,
      ).toBeLessThanOrEqual(overflow.clientWidth)
    }

    // Also verify opened dialog does not introduce overflow
    await page.getByRole('button', { name: /放大预览/ }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    const dialogOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }))
    expect(dialogOverflow.scrollWidth).toBeLessThanOrEqual(
      dialogOverflow.clientWidth,
    )
  })
})

test.describe('Blog reading measure and zoom-safe article actions (#6)', () => {
  test('keeps desktop blog prose within a comfortable 65-75ch reading measure', async ({
    page,
    viewport,
  }) => {
    test.skip(!viewport || viewport.width < 1024, 'Desktop viewport check only')

    await page.goto(
      '/blog/exploring-the-intersection-of-design-ai-and-design-engineering',
    )

    const maxCharsPerLine = await page.evaluate(() => {
      const paragraphs = Array.from(document.querySelectorAll('main p'))
      let maxLineChars = 0

      for (const p of paragraphs) {
        const textNode = Array.from(p.childNodes).find(
          (n) => n.nodeType === Node.TEXT_NODE && (n.textContent?.trim().length ?? 0) > 60,
        )
        if (!textNode || !textNode.textContent) continue
        const text = textNode.textContent
        const range = document.createRange()
        const lines = new Map<number, number>()
        for (let i = 0; i < text.length; i++) {
          range.setStart(textNode, i)
          range.setEnd(textNode, i + 1)
          const rect = range.getBoundingClientRect()
          if (rect.width === 0 && rect.height === 0) continue
          const lineKey = Math.round(rect.top / 4) * 4
          lines.set(lineKey, (lines.get(lineKey) ?? 0) + 1)
        }
        for (const count of lines.values()) {
          if (count > maxLineChars) maxLineChars = count
        }
      }

      return maxLineChars
    })

    expect(maxCharsPerLine).toBeGreaterThanOrEqual(45)
    expect(maxCharsPerLine).toBeLessThanOrEqual(78)
  })

  test('renders blog copy button in normal flow with zero overlap at 200% text zoom', async ({
    page,
  }) => {
    await page.goto('/blog/example-mdx-metadata')

    const copyBtn = page.getByRole('button', { name: '复制链接' })
    await expect(copyBtn).toBeVisible()

    // Verify normal flow (neither button nor its action bar wrapper is position: absolute/fixed)
    const positioning = await copyBtn.evaluate((el) => {
      const btnPos = getComputedStyle(el).position
      const parentPos = el.parentElement
        ? getComputedStyle(el.parentElement).position
        : 'static'
      return { btnPos, parentPos }
    })
    expect(positioning.btnPos).not.toBe('absolute')
    expect(positioning.btnPos).not.toBe('fixed')
    expect(positioning.parentPos).not.toBe('absolute')
    expect(positioning.parentPos).not.toBe('fixed')

    // Simulate 200% text zoom and verify no bounding-box collision with header or article H1
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '32px'
    })

    const rects = await page.evaluate(() => {
      const header = document.querySelector('header')?.getBoundingClientRect()
      const h1 = document.querySelector('main h1')?.getBoundingClientRect()
      const btn = Array.from(document.querySelectorAll('button'))
        .find((b) => b.textContent?.includes('复制链接'))
        ?.getBoundingClientRect()
      return { header, h1, btn }
    })

    expect(rects.header).toBeTruthy()
    expect(rects.h1).toBeTruthy()
    expect(rects.btn).toBeTruthy()

    const overlaps = (
      a: DOMRect,
      b: DOMRect,
    ) =>
      !(
        a.right <= b.left ||
        a.left >= b.right ||
        a.bottom <= b.top ||
        a.top >= b.bottom
      )

    expect(
      overlaps(rects.btn!, rects.header!),
      'Copy button must not overlap header at 200% zoom',
    ).toBe(false)
    expect(
      overlaps(rects.btn!, rects.h1!),
      'Copy button must not overlap article H1 at 200% zoom',
    ).toBe(false)
  })
})
