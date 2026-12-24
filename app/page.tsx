import Link from 'next/link'
import { AnimatedBackground } from '@/components/ui/animated-background'
import { ProjectVideo } from '@/components/project-video'
import { HomeMain, HomeSection } from '@/components/home-motion'
import {
  MagneticEmailLink,
  MagneticSocialLink,
  MagneticWechatButton,
} from '@/components/contact-actions'
import { PROJECTS, BLOG_POSTS, EMAIL, WECHAT_ID, SOCIAL_LINKS } from './data'

export default function Personal() {
  return (
    <HomeMain>
      <HomeSection>
        <div className="flex-1">
          <p className="text-pretty text-fg-secondary">
            热衷于构建简洁、高效、体验出色的软件与 Web 应用。
          </p>
        </div>
      </HomeSection>

      {PROJECTS.length > 0 && (
        <HomeSection>
          <h2 className="mb-5 text-xl font-medium text-balance text-fg-primary">
            精选项目
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {PROJECTS.map((project) => (
              <div key={project.name} className="space-y-2">
                <div className="relative rounded-2xl bg-surface-elevated/60 p-1 ring-1 ring-border-subtle ring-inset">
                  <ProjectVideo src={project.video} title={project.name} />
                </div>
                <div className="px-1">
                  <h3 className="text-base font-[450]">
                    <a
                      className="font-base group relative inline-block text-fg-primary"
                      href={project.link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {project.name}
                      <span className="absolute bottom-0.5 left-0 block h-[1px] w-full max-w-0 bg-fg-primary transition-all duration-200 group-hover:max-w-full"></span>
                    </a>
                  </h3>
                  <p className="text-base text-pretty text-fg-muted">
                    {project.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </HomeSection>
      )}

      {BLOG_POSTS.length > 0 && (
        <HomeSection>
          <h2 className="mb-3 text-xl font-medium text-balance text-fg-primary">
            文章
          </h2>
          <div className="flex flex-col space-y-0">
            <AnimatedBackground
              enableHover
              className="h-full w-full rounded-lg bg-surface-elevated"
              transition={{
                type: 'spring',
                bounce: 0,
                duration: 0.2,
              }}
            >
              {BLOG_POSTS.map((post) => (
                <Link
                  key={post.uid}
                  className="-mx-3 rounded-xl px-3 py-3"
                  href={post.link}
                  data-id={post.uid}
                >
                  <div className="flex flex-col space-y-1">
                    <h3 className="font-normal text-balance text-fg-primary">
                      {post.title}
                    </h3>
                    <p className="text-pretty text-fg-muted">
                      {post.description}
                    </p>
                  </div>
                </Link>
              ))}
            </AnimatedBackground>
          </div>
        </HomeSection>
      )}

      <HomeSection>
        <h2 className="mb-5 text-xl font-medium text-balance text-fg-primary">
          联系我
        </h2>
        <div className="flex flex-wrap items-center justify-start gap-3">
          {EMAIL && <MagneticEmailLink email={EMAIL} />}
          {SOCIAL_LINKS.map((link) => (
            <MagneticSocialLink
              key={link.label}
              link={link.link}
              icon={link.icon}
            >
              {link.label}
            </MagneticSocialLink>
          ))}
          {WECHAT_ID && <MagneticWechatButton wechatId={WECHAT_ID} />}
        </div>
      </HomeSection>
    </HomeMain>
  )
}
