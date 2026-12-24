import { notFound } from 'next/navigation'
import { ProjectVideo } from '@/components/project-video'

export default function MediaDialogFixturePage() {
  if (process.env.NODE_ENV === 'production') {
    notFound()
  }

  return (
    <main className="space-y-6">
      <h1 className="text-[1.625rem] font-medium text-fg-primary">
        媒体弹窗测试夹具
      </h1>
      <div className="max-w-md rounded-2xl bg-surface-elevated/60 p-1 ring-1 ring-border-subtle ring-inset">
        <ProjectVideo src="" title="演示项目" />
      </div>
    </main>
  )
}
