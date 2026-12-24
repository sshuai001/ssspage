# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary**: Engineering peers, indie makers, and technical readers arriving from GitHub, X, shared article links, or direct referrals.
- **Situation & job**: They want to quickly understand what 邵帅 builds, inspect real shipped projects, read technical or product-engineering essays, and reach out directly if they want to connect or collaborate.

## Product Purpose

`ssspage` is the personal website and technical writing home of **邵帅 (软件工程师)**. It exists to showcase shipped software and web applications, publish long-form MDX articles, and provide low-friction direct contact. Success means a visiting peer or reader leaves with a clear, credible sense of 邵帅's engineering craft and can effortlessly explore projects, read articles, or start a conversation.

## Positioning

A product-minded software engineer shipping concise, high-efficiency, well-crafted web applications and practical tools—combining engineering rigor with direct user-experience care, evidenced through shipped work and original writing rather than generic resume claims.

## Operating Context

- Visitors discover the site asynchronously via developer platforms (GitHub, X), direct links in chat (e.g., WeChat), or search/shared blog URLs on desktop and mobile browsers.
- Content is authored and maintained in-repo via Next.js App Router data modules (`app/data.ts`) and local MDX articles (`app/blog/*/page.mdx`).
- Supports light, dark, and system theme preferences and quick link/contact sharing (copy article URL, copy WeChat ID).

## Capabilities and Constraints

- **Confirmed capabilities**:
  - Personal homepage (`/`) presenting bio, selected projects, optional work experience, article list, and direct contact actions.
  - Long-form technical blog (`/blog/*`) authored in MDX with code highlighting, reading progress indicator, and URL copy control.
  - Direct contact channels: email (`mailto:`), external social links (GitHub, X), and one-click copy for WeChat ID.
- **Language**: Simplified Chinese (`zh-CN`) is the primary site language.
- **Technical constraints**: Next.js 15 App Router, React 19, TypeScript, MDX, `pnpm`.
- **Explicitly undecided / TBD**:
  - Production domain and canonical URL (currently still set to the starter template URL `https://nim-fawn.vercel.app`).
  - Final list of real shipped projects to showcase.
  - Real authored MDX blog posts.
  - Whether a Work Experience section (`WORK_EXPERIENCE`, currently empty) will be populated later or remain omitted.

## Brand Commitments

- **Identity**: `邵帅` — `软件工程师` (`ssspage`).
- **Voice & bio**: Concise, direct, grounded in craft ("热衷于构建简洁、高效、体验出色的软件与 Web 应用。").
- **Confirmed contact & social links to preserve**:
  - Email: `shaoshuaiss2@gmail.com`
  - GitHub: `https://github.com/sshuai001`
  - X: `https://x.com/sshuai001`
  - WeChat: `shuaishaoss`
- **Existing repo assets**: `assets/icon.svg`, `app/favicon.ico`.

## Evidence on Hand

- **Confirmed in repo**: Identity copy (`app/header.tsx`, `app/layout.tsx`, `app/page.tsx`, `app/footer.tsx`), contact & social links (`app/data.ts`), working Next.js + MDX blog infrastructure (`next.config.mjs`, `app/blog/layout.tsx`).
- **Template placeholders NOT to treat as real evidence or fabricate around**:
  - `PROJECTS` in `app/data.ts` (currently Motion Primitives template items and external Cloudinary videos).
  - `BLOG_POSTS` in `app/data.ts` and sample posts under `app/blog/` (currently English template examples).
  - `WEBSITE_URL` in `lib/constants.ts` and `metadataBase` in `app/layout.tsx` (`https://nim-fawn.vercel.app`).
  - `public/cover.jpg`, `public/next.svg`, `public/vercel.svg` (template/default assets).
- **Absences not to fabricate**: Do not invent project metrics, user counts, testimonials, employer history, or published articles.

## Product Principles

1. **Real work over claims**: Lead with genuine shipped projects and original writing; never pad missing sections with fabricated credentials or template copy.
2. **Respect the reader's time**: Keep introductions, project descriptions, and navigation concise so technical visitors can scan or read without friction.
3. **Chinese-first clarity**: Write natural, idiomatic `zh-CN` copy tailored to Chinese engineering peers while keeping technical terms crisp and accurate.
4. **Low-friction connection**: Keep direct, real contact paths (Email, GitHub, X, WeChat copy) effortless to find and use.
5. **Maintainable authoring**: Keep projects and MDX articles simple to add and update directly in the repository without heavy CMS overhead.
