import type { MetadataRoute } from 'next'
import { BLOG_POSTS } from './data'
import { WEBSITE_URL } from '@/lib/constants'

export default function sitemap(): MetadataRoute.Sitemap {
  const blogEntries: MetadataRoute.Sitemap = BLOG_POSTS.map((post) => ({
    url: `${WEBSITE_URL}${post.link}`,
  }))

  return [
    {
      url: WEBSITE_URL,
    },
    ...blogEntries,
  ]
}
