import { CopyButton } from '@/components/common/copy-button'
import { cn } from '@/lib/utils'

type DemoBlockProps = {
  title: string
  /** 最常用的调用方式，显示在示例底部并可一键复制 */
  code?: string
  layout?: 'row' | 'stack' | 'center' | 'full'
  wide?: boolean
  children: React.ReactNode
}

export function DemoBlock({ title, code, layout = 'row', wide, children }: DemoBlockProps) {
  const id = `demo-title-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return (
    <section className={cn('demo', wide && 'demo--wide')} aria-labelledby={id}>
      <header className="demo__header">
        <h2 id={id} className="demo__title" title={title}>
          {title}
        </h2>
      </header>
      <div className={cn('demo__preview', `demo__preview--${layout}`)}>{children}</div>
      {code ? (
        <footer className="demo__code">
          <code className="demo__code-text">{code}</code>
          <CopyButton value={code} variant="ghost" />
        </footer>
      ) : null}
    </section>
  )
}

export function DemoGrid({ children }: { children: React.ReactNode }) {
  return <div className="demo-grid">{children}</div>
}

export function DemoLabel({ children }: { children: React.ReactNode }) {
  return <span className="demo__label">{children}</span>
}
