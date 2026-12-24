export type Project = {
  name: string
  description: string
  link: string
  video: string
  id: string
}

export type BlogPost = {
  title: string
  description: string
  link: string
  uid: string
}

export type SocialIconKey = 'github' | 'x'

export type SocialLink = {
  label: string
  link: string
  icon: SocialIconKey
}

export const PROJECTS: Project[] = []

export const BLOG_POSTS: BlogPost[] = []

export const SOCIAL_LINKS: SocialLink[] = [
  {
    label: 'GitHub',
    link: 'https://github.com/sshuai001',
    icon: 'github',
  },
  {
    label: 'X',
    link: 'https://x.com/sshuai001',
    icon: 'x',
  },
]

export const EMAIL = 'shaoshuaiss2@gmail.com'
export const WECHAT_ID = 'shuaishaoss'
