import { useId } from 'react'

/** 设置类页面的分区：左侧标题说明，右侧字段 */
export function FormSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  const id = useId()
  return (
    <section className="form-section" aria-labelledby={id}>
      <div className="form-section__intro">
        <h2 id={id} className="form-section__title">
          {title}
        </h2>
        {description ? <p className="form-section__description">{description}</p> : null}
      </div>
      <div className="form-section__body">{children}</div>
    </section>
  )
}

/** 吸底操作条：长表单任何位置都能提交 */
export function FormActions({ hint, children }: { hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="form-actions">
      {hint ? <p className="form-actions__hint">{hint}</p> : null}
      {children}
    </div>
  )
}
