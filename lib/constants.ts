const DEFAULT_SITE_URL = 'http://localhost:3000'

function resolveSiteUrl(rawUrl: string | undefined): string {
  const trimmed = rawUrl?.trim()
  if (!trimmed) {
    return DEFAULT_SITE_URL
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return DEFAULT_SITE_URL
    }
    return parsed.toString().replace(/\/+$/, '')
  } catch {
    return DEFAULT_SITE_URL
  }
}

export const WEBSITE_URL = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL)
