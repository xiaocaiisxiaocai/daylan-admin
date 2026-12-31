import { CheckIcon } from 'lucide-react'

/* ---------------------------------------------------------------
 * 纯展示类业务组件：步骤条、时间线、描述列表
 * 全部为 Server Component 友好（无状态；只有传了 onSelect 的步骤条需要在客户端组件里使用）
 * ------------------------------------------------------------- */

export type StepItem = { title: string; description?: string }

/** 步骤条：current 为当前步骤索引（从 0 开始）；传 onSelect 后，已完成的步骤可以点击返回 */
export function Steps({ items, current, onSelect }: { items: readonly StepItem[]; current: number; onSelect?: (index: number) => void }) {
  // 外层作为尺寸容器：横向 / 纵向排列取决于组件自身可用宽度，而不是视口宽度
  return (
    <div className="steps-container">
      <ol className="steps">
        {items.map((item, index) => {
          const state = index < current ? 'complete' : index === current ? 'current' : 'upcoming'
          const content = (
            <>
              <span className="steps__marker" aria-hidden="true">
                {state === 'complete' ? <CheckIcon /> : index + 1}
              </span>
              <span className="steps__text">
                <span className="steps__title" title={item.title}>
                  {item.title}
                </span>
                {item.description ? <span className="steps__desc">{item.description}</span> : null}
              </span>
            </>
          )
          return (
            <li key={item.title} className="steps__item" data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
              {onSelect && state === 'complete' ? (
                <button type="button" className="steps__link" onClick={() => onSelect(index)}>
                  {content}
                </button>
              ) : (
                content
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export type TimelineItem = { title: string; time: string; tone?: 'default' | 'active' }

export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="timeline">
      {/* 同一标题可以出现多次（例如两次「审批通过」），不能拿标题当 key */}
      {items.map((item, index) => (
        <li key={index} className="timeline__item" data-tone={item.tone ?? 'default'}>
          <span className="timeline__dot" aria-hidden="true" />
          <span className="timeline__title">{item.title}</span>
          <time className="timeline__time">{item.time}</time>
        </li>
      ))}
    </ol>
  )
}

export type DescriptionItem = { label: string; value: React.ReactNode; span?: 1 | 2 }

export function DescriptionList({ items }: { items: DescriptionItem[] }) {
  return (
    <dl className="description-list">
      {items.map((item) => (
        <div key={item.label} className="description-list__item" data-span={item.span ?? 1}>
          <dt className="description-list__label">{item.label}</dt>
          <dd className="description-list__value">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
