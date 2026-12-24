'use client'

import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { PauseIcon, PlayIcon, XIcon } from 'lucide-react'
import {
  MorphingDialog,
  MorphingDialogTrigger,
  MorphingDialogContent,
  MorphingDialogClose,
  MorphingDialogContainer,
} from '@/components/ui/morphing-dialog'

const DEFAULT_VIDEO_POSTER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3Crect width='16' height='9' fill='%2318181b'/%3E%3C/svg%3E"

export type ProjectVideoProps = {
  src: string
  title?: string
  poster?: string
}

export function ProjectVideo({
  src,
  title,
  poster = DEFAULT_VIDEO_POSTER,
}: ProjectVideoProps) {
  const prefersReducedMotion = useReducedMotion()
  const [userPaused, setUserPaused] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isInView, setIsInView] = useState(true)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const previewVideoRef = useRef<HTMLVideoElement | null>(null)
  const dialogVideoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    const node = containerRef.current
    if (!node || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry) {
          setIsInView(entry.isIntersecting)
        }
      },
      { threshold: 0.25 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const video = previewVideoRef.current
    if (!video) return

    if (prefersReducedMotion || userPaused || !isInView) {
      video.pause()
      setIsPlaying(false)
    } else if (src) {
      const playPromise = video.play()
      if (playPromise) {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false))
      }
    }
  }, [prefersReducedMotion, userPaused, isInView, src])

  const togglePlayback = () => {
    const video = previewVideoRef.current
    if (!video) return
    if (video.paused) {
      setUserPaused(false)
      const playPromise = video.play()
      if (playPromise) {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false))
      } else {
        setIsPlaying(true)
      }
    } else {
      video.pause()
      setUserPaused(true)
      setIsPlaying(false)
    }
  }

  const toggleDialogPlayback = () => {
    const video = dialogVideoRef.current
    if (!video) return
    if (video.paused) {
      video.play().catch(() => {})
    } else {
      video.pause()
    }
  }

  const triggerLabel = title ? `放大预览 ${title}` : '放大预览项目视频'
  const dialogLabel = title ? `${title} 视频预览` : '项目视频预览'

  const videoSrc = src || undefined

  return (
    <div ref={containerRef} className="relative">
      <MorphingDialog
        transition={{
          type: 'spring',
          bounce: 0,
          duration: 0.3,
        }}
      >
        <MorphingDialogTrigger ariaLabel={triggerLabel}>
          <video
            ref={previewVideoRef}
            src={videoSrc}
            poster={poster}
            preload="metadata"
            playsInline
            autoPlay={!prefersReducedMotion && !userPaused}
            loop
            muted
            className="aspect-video w-full cursor-zoom-in rounded-xl"
          />
        </MorphingDialogTrigger>
        <MorphingDialogContainer>
          <MorphingDialogContent
            ariaLabel={dialogLabel}
            className="relative aspect-video rounded-2xl bg-surface-elevated p-1 ring-1 ring-border-subtle ring-inset"
          >
            <video
              ref={dialogVideoRef}
              src={videoSrc}
              poster={poster}
              preload="metadata"
              playsInline
              autoPlay={!prefersReducedMotion && !userPaused}
              loop
              muted
              controls
              className="aspect-video h-[50vh] w-full rounded-xl md:h-[70vh]"
            />
            <button
              type="button"
              onClick={toggleDialogPlayback}
              aria-label="切换视频播放状态"
              className="sr-only focus:not-sr-only focus:absolute focus:bottom-3 focus:left-3 focus:z-10 focus:rounded-full focus:bg-surface focus:px-3 focus:py-1.5 focus:text-xs focus:text-fg-primary focus:ring-1 focus:ring-border-subtle"
            >
              切换视频播放状态
            </button>
            <MorphingDialogClose
              ariaLabel="关闭弹窗"
              className="top-3 right-3 h-11 w-11 rounded-full bg-surface text-fg-primary ring-1 ring-border-subtle hover:bg-surface-hover"
            >
              <XIcon className="h-5 w-5" />
            </MorphingDialogClose>
          </MorphingDialogContent>
        </MorphingDialogContainer>
      </MorphingDialog>

      <button
        type="button"
        onClick={togglePlayback}
        aria-label={isPlaying ? '暂停视频' : '播放视频'}
        aria-pressed={!isPlaying}
        className="absolute right-2 bottom-2 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-surface/90 text-fg-primary ring-1 ring-border-subtle backdrop-blur-sm transition-colors hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {isPlaying ? (
          <PauseIcon className="h-4 w-4" aria-hidden="true" />
        ) : (
          <PlayIcon className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  )
}
