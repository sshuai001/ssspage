import { expect, test } from '@playwright/test'

test.describe('Performance, scoped pointer interactions, and media loading (#5)', () => {
  test('does not trigger getBoundingClientRect on Magnetic elements during idle pointer moves', async ({
    page,
  }) => {
    await page.goto('/')

    const magneticCount = await page.locator('[data-magnetic]').count()
    expect(magneticCount).toBeGreaterThanOrEqual(4)

    await page.evaluate(() => {
      const orig = Element.prototype.getBoundingClientRect
      ;(window as unknown as { __magneticRectReads: number }).__magneticRectReads = 0
      Element.prototype.getBoundingClientRect = function (...args) {
        if (this.hasAttribute('data-magnetic')) {
          ;(window as unknown as { __magneticRectReads: number }).__magneticRectReads += 1
        }
        return orig.apply(this, args)
      }
    })

    // Move mouse over empty top-left area well away from contact buttons
    await page.mouse.move(5, 5)
    await page.mouse.move(15, 25)
    await page.mouse.move(30, 45)
    await page.mouse.move(40, 60)

    const idleReads = await page.evaluate(
      () =>
        (window as unknown as { __magneticRectReads: number })
          .__magneticRectReads,
    )
    expect(idleReads).toBe(0)
  })

  test('blog copy button shows copied feedback and resets cleanly without errors', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const consoleErrors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })

    await page.goto('/blog/example-mdx-metadata')
    const copyButton = page.getByRole('button', { name: '复制链接' })
    await expect(copyButton).toBeVisible()

    await copyButton.click()
    await expect(
      page.getByRole('button', { name: '已复制链接' }),
    ).toBeVisible()

    await expect(
      page.getByRole('button', { name: '复制链接' }),
    ).toBeVisible({ timeout: 4000 })

    expect(consoleErrors).toEqual([])
  })

  test('MDX cover image declares lazy/async loading and explicit dimensions to prevent CLS', async ({
    page,
  }) => {
    await page.goto(
      '/blog/exploring-the-intersection-of-design-ai-and-design-engineering',
    )

    const img = page.locator('main figure img').first()
    await expect(img).toBeVisible()
    await expect(img).toHaveAttribute('loading', 'lazy')
    await expect(img).toHaveAttribute('decoding', 'async')

    const dims = await img.evaluate((el) => {
      const image = el as HTMLImageElement
      return {
        widthAttr: image.getAttribute('width'),
        heightAttr: image.getAttribute('height'),
        complete: image.complete,
        naturalWidth: image.naturalWidth,
      }
    })
    expect(Number(dims.widthAttr)).toBeGreaterThan(0)
    expect(Number(dims.heightAttr)).toBeGreaterThan(0)
  })

  test('ProjectVideo declares playsInline, poster, and preload="metadata"', async ({
    page,
  }) => {
    await page.goto('/dev/media-dialog')

    const video = page.locator('video').first()
    await expect(video).toBeVisible()

    const attrs = await video.evaluate((el) => {
      const v = el as HTMLVideoElement
      return {
        playsInline: v.playsInline,
        preload: v.getAttribute('preload'),
        poster: v.getAttribute('poster'),
      }
    })

    expect(attrs.playsInline).toBe(true)
    expect(attrs.preload).toBe('metadata')
    expect(attrs.poster).toBeTruthy()
  })
})
