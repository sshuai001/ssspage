import { expect, test, type Page } from '@playwright/test'

function trackRuntimeErrors(page: Page) {
  const consoleErrors: string[] = []
  const pageErrors: string[] = []

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text())
    }
  })
  page.on('pageerror', (err) => {
    pageErrors.push(String(err))
  })

  return {
    assertClean() {
      expect(consoleErrors, 'Expected zero console errors').toEqual([])
      expect(pageErrors, 'Expected zero uncaught page errors').toEqual([])
    },
  }
}

test.describe('Homepage identity and contact channels', () => {
  test('renders confirmed brand identity and all four real contact channels without runtime errors', async ({
    page,
    context,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const errors = trackRuntimeErrors(page)

    const response = await page.goto('/')
    expect(response?.status()).toBe(200)

    await expect(
      page.getByRole('link', { name: '邵帅', exact: true }),
    ).toBeVisible()
    await expect(page.getByText('软件工程师').first()).toBeVisible()
    await expect(
      page.getByText('热衷于构建简洁、高效、体验出色的软件与 Web 应用。'),
    ).toBeVisible()

    const emailLink = page.getByRole('link', { name: '邮箱', exact: true })
    await expect(emailLink).toHaveAttribute(
      'href',
      'mailto:shaoshuaiss2@gmail.com',
    )

    const githubLink = page.getByRole('link', { name: 'GitHub', exact: true })
    await expect(githubLink).toHaveAttribute(
      'href',
      'https://github.com/sshuai001',
    )

    const xLink = page.getByRole('link', { name: 'X', exact: true })
    await expect(xLink).toHaveAttribute('href', 'https://x.com/sshuai001')

    const wechatButton = page.getByRole('button', { name: /微信/ })
    await expect(wechatButton).toBeVisible()
    await wechatButton.click()
    await expect(
      page.getByRole('button', { name: /已复制：shuaishaoss/ }),
    ).toBeVisible()

    errors.assertClean()
  })

  test('hides unpopulated starter-template project and work-experience sections', async ({
    page,
  }) => {
    const errors = trackRuntimeErrors(page)

    await page.goto('/')

    await expect(page.locator('body')).not.toContainText('Motion Primitives')
    await expect(
      page.locator('a[href*="motion-primitives.com"]'),
    ).toHaveCount(0)
    await expect(page.locator('video[src*="cloudinary.com"]')).toHaveCount(0)
    await expect(page.getByText('精选项目')).toHaveCount(0)
    await expect(page.getByText('工作经历')).toHaveCount(0)

    errors.assertClean()
  })

  test('gates unpopulated blog list on homepage with zero duplicate stub links', async ({
    page,
  }) => {
    const errors = trackRuntimeErrors(page)

    await page.goto('/')

    const blogHrefs = await page
      .locator('a[href^="/blog/"]')
      .evaluateAll((links) =>
        links.map((link) => link.getAttribute('href') ?? ''),
      )
    expect(new Set(blogHrefs).size).toBe(blogHrefs.length)
    expect(blogHrefs).toEqual([])
    await expect(page.getByText('文章')).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText(
      'Why I left my job to start my own company',
    )

    errors.assertClean()
  })
})

test.describe('MDX blog infrastructure routes', () => {
  test('renders sample MDX code and cover routes over HTTP without runtime errors', async ({
    page,
  }) => {
    const errors = trackRuntimeErrors(page)

    const codePostResponse = await page.goto('/blog/example-mdx-metadata')
    expect(codePostResponse?.status()).toBe(200)
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'How to Export Metadata from MDX for Next.js SEO',
      }),
    ).toBeVisible()
    await expect(page.locator('pre code')).toBeVisible()
    await expect(
      page.getByRole('button', { name: '复制链接' }),
    ).toBeVisible()

    const coverPostResponse = await page.goto(
      '/blog/exploring-the-intersection-of-design-ai-and-design-engineering',
    )
    expect(coverPostResponse?.status()).toBe(200)
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: 'Exploring the Intersection of Design, AI, and Design Engineering',
      }),
    ).toBeVisible()
    await expect(page.locator('main figure img')).toBeVisible()

    errors.assertClean()
  })
})

test.describe('Site metadata and crawler routes', () => {
  test('derives canonical URLs from configured site URL with no starter domain remnants', async ({
    page,
    baseURL,
  }) => {
    const expectedOrigin = new URL(
      process.env.NEXT_PUBLIC_SITE_URL ?? baseURL ?? 'http://127.0.0.1:3100',
    ).origin

    for (const route of [
      '/',
      '/blog/example-mdx-metadata',
      '/blog/exploring-the-intersection-of-design-ai-and-design-engineering',
    ]) {
      const response = await page.goto(route)
      expect(response?.status()).toBe(200)

      const html = await page.content()
      expect(html).not.toContain('nim-fawn.vercel.app')

      const canonical = await page
        .locator('link[rel="canonical"]')
        .getAttribute('href')
      expect(canonical).toBeTruthy()
      expect(new URL(canonical!).origin).toBe(expectedOrigin)
    }
  })

  test('serves valid /robots.txt without starter domain and with a working /sitemap.xml', async ({
    request,
    baseURL,
  }) => {
    const expectedOrigin = new URL(
      process.env.NEXT_PUBLIC_SITE_URL ?? baseURL ?? 'http://127.0.0.1:3100',
    ).origin

    const robotsResponse = await request.get('/robots.txt')
    expect(robotsResponse.status()).toBe(200)

    const robotsText = await robotsResponse.text()
    expect(robotsText).not.toContain('nim-fawn.vercel.app')

    const sitemapMatch = robotsText.match(/^Sitemap:\s*(.+)$/im)
    if (sitemapMatch) {
      const sitemapUrl = new URL(sitemapMatch[1].trim())
      expect(sitemapUrl.origin).toBe(expectedOrigin)

      const sitemapResponse = await request.get(sitemapUrl.pathname)
      expect(sitemapResponse.status()).toBe(200)

      const sitemapXml = await sitemapResponse.text()
      expect(sitemapXml).toContain('<urlset')
      expect(sitemapXml).toContain(expectedOrigin)
      expect(sitemapXml).not.toContain('nim-fawn.vercel.app')
    }
  })

  test('does not serve unused starter template public assets', async ({
    request,
  }) => {
    for (const assetPath of ['/next.svg', '/vercel.svg', '/cover.jpg']) {
      const response = await request.get(assetPath)
      expect(response.status(), `Expected ${assetPath} to be removed`).toBe(404)
    }
  })
})
