import { expect, test, type Page } from '@playwright/test'

function parseRgb(color: string): [number, number, number, number] {
  const match = color.match(
    /rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/,
  )
  if (!match) {
    throw new Error(`Unsupported color format: ${color}`)
  }
  return [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    match[4] === undefined ? 1 : Number(match[4]),
  ]
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

function contrastRatio(fg: string, bg: string): number {
  const [fr, fgG, fb] = parseRgb(fg)
  const [br, bgG, bb] = parseRgb(bg)
  const l1 = relativeLuminance(fr, fgG, fb)
  const l2 = relativeLuminance(br, bgG, bb)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

async function getEffectiveColors(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((el) => {
    const fg = getComputedStyle(el).color
    let current: HTMLElement | null = el as HTMLElement
    let bg = 'rgb(255, 255, 255)'
    while (current) {
      const candidate = getComputedStyle(current).backgroundColor
      const alphaMatch = candidate.match(/rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/)
      const isTransparent =
        candidate === 'transparent' ||
        candidate === 'rgba(0, 0, 0, 0)' ||
        (alphaMatch !== null && Number(alphaMatch[1]) === 0)
      if (!isTransparent) {
        bg = candidate
        break
      }
      current = current.parentElement
    }
    return { fg, bg }
  })
}

async function setTheme(page: Page, mode: 'light' | 'dark') {
  await page.addInitScript((themeMode) => {
    window.localStorage.setItem('theme', themeMode)
  }, mode)
}

test.describe('Typography, fonts, and adaptive themeColor (#3)', () => {
  test('resolves Geist Sans with CJK fallback and Geist Mono without --font-inter-tight', async ({
    page,
  }) => {
    await page.goto('/')

    const html = await page.content()
    expect(html).not.toContain('--font-inter-tight')

    const homeFont = await page.locator('body').evaluate((el) => {
      return getComputedStyle(el).fontFamily
    })
    expect(homeFont.toLowerCase()).toContain('geist')
    expect(homeFont).toMatch(/PingFang SC|Hiragino Sans GB|Microsoft YaHei|Noto Sans CJK SC/)

    await page.goto('/blog/example-mdx-metadata')
    const codeFont = await page.locator('pre code').first().evaluate((el) => {
      return getComputedStyle(el).fontFamily
    })
    expect(codeFont.toLowerCase()).toContain('geist')
    expect(codeFont.toLowerCase()).toContain('mono')
  })

  test('declares light and dark media-query theme-color metadata', async ({
    page,
  }) => {
    await page.goto('/')
    const metas = await page
      .locator('meta[name="theme-color"]')
      .evaluateAll((nodes) =>
        nodes.map((node) => ({
          media: node.getAttribute('media'),
          content: node.getAttribute('content'),
        })),
      )

    expect(metas).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          media: '(prefers-color-scheme: light)',
          content: '#ffffff',
        }),
        expect.objectContaining({
          media: '(prefers-color-scheme: dark)',
          content: '#09090b',
        }),
      ]),
    )
  })

  test('maintains >=1.25:1 adjacent heading/body size steps and balanced text wrapping', async ({
    page,
  }) => {
    await page.goto('/')
    const homeMetrics = await page.evaluate(() => {
      const bodySize = parseFloat(getComputedStyle(document.body).fontSize)
      const sectionHeading = document.querySelector('main h2, main h3')
      const sectionHeadingSize = sectionHeading
        ? parseFloat(getComputedStyle(sectionHeading).fontSize)
        : 0
      const sectionWrap = sectionHeading
        ? getComputedStyle(sectionHeading).textWrap
        : ''
      const paragraph = document.querySelector('main p')
      const paragraphWrap = paragraph ? getComputedStyle(paragraph).textWrap : ''
      return { bodySize, sectionHeadingSize, sectionWrap, paragraphWrap }
    })

    expect(homeMetrics.sectionHeadingSize / homeMetrics.bodySize).toBeGreaterThanOrEqual(
      1.25,
    )
    expect(homeMetrics.sectionWrap).toBe('balance')
    expect(homeMetrics.paragraphWrap).toBe('pretty')

    await page.goto('/blog/example-mdx-metadata')
    const blogMetrics = await page.evaluate(() => {
      const h1 = document.querySelector('main h1')
      const h2 = document.querySelector('main h2')
      const p = document.querySelector('main p')
      return {
        h1Size: h1 ? parseFloat(getComputedStyle(h1).fontSize) : 0,
        h2Size: h2 ? parseFloat(getComputedStyle(h2).fontSize) : 0,
        bodySize: p ? parseFloat(getComputedStyle(p).fontSize) : 16,
        h1Wrap: h1 ? getComputedStyle(h1).textWrap : '',
        pWrap: p ? getComputedStyle(p).textWrap : '',
      }
    })

    expect(blogMetrics.h1Size / blogMetrics.h2Size).toBeGreaterThanOrEqual(1.25)
    expect(blogMetrics.h2Size / blogMetrics.bodySize).toBeGreaterThanOrEqual(1.25)
    expect(blogMetrics.h1Wrap).toBe('balance')
    expect(blogMetrics.pWrap).toBe('pretty')
  })
})

test.describe('Light and dark semantic tokens & WCAG AA contrast (#3)', () => {
  for (const mode of ['light', 'dark'] as const) {
    test(`meets >=4.5:1 contrast across header, body, footer, and code tokens in ${mode} mode`, async ({
      page,
    }) => {
      await setTheme(page, mode)
      await page.goto('/')

      await expect(page.locator('html')).toHaveClass(
        mode === 'dark' ? /\bdark\b/ : /^(?!.*\bdark\b).*$/,
      )

      const headerSubtitle = await getEffectiveColors(page, 'header p')
      expect(
        contrastRatio(headerSubtitle.fg, headerSubtitle.bg),
        `${mode} header subtitle contrast`,
      ).toBeGreaterThanOrEqual(4.5)

      const bodyParagraph = await getEffectiveColors(page, 'main p')
      expect(
        contrastRatio(bodyParagraph.fg, bodyParagraph.bg),
        `${mode} body paragraph contrast`,
      ).toBeGreaterThanOrEqual(4.5)

      const footerCopy = await getEffectiveColors(page, 'footer a')
      expect(
        contrastRatio(footerCopy.fg, footerCopy.bg),
        `${mode} footer copyright contrast`,
      ).toBeGreaterThanOrEqual(4.5)

      await page.goto('/blog/example-mdx-metadata')
      await expect(page.locator('pre code span').first()).toBeVisible()

      const tokenRatios = await page.evaluate(() => {
        const pre = document.querySelector('pre')
        if (!pre) return []
        const bg = getComputedStyle(pre).backgroundColor
        const spans = Array.from(pre.querySelectorAll('code span'))
        const seen = new Set<string>()
        const colors: { fg: string; bg: string; className: string }[] = []
        for (const span of spans) {
          const fg = getComputedStyle(span).color
          const key = `${span.className}:${fg}`
          if (!seen.has(key) && span.textContent?.trim()) {
            seen.add(key)
            colors.push({ fg, bg, className: span.className })
          }
        }
        return colors
      })

      expect(tokenRatios.length).toBeGreaterThan(0)
      for (const token of tokenRatios) {
        expect(
          contrastRatio(token.fg, token.bg),
          `${mode} syntax token ${token.className} (${token.fg} on ${token.bg})`,
        ).toBeGreaterThanOrEqual(4.5)
      }
    })
  }
})
