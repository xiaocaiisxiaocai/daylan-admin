'use client'

import { HeartIcon, MessageSquareIcon } from 'lucide-react'
import { useState } from 'react'

import { RelativeTime } from '@/components/datetime/live-clock'
import { CountedTextarea } from '@/components/form-controls/counted-textarea'
import { useI18n } from '@/components/providers/preferences-provider'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { getInitials } from '@/lib/format'
import { cn } from '@/lib/utils'

export type CommentItem = {
  id: string
  author: string
  /** 毫秒时间戳 */
  time: number
  content: string
  likes: number
  replies?: CommentItem[]
}

function CommentForm({ onSubmit, onCancel, autoFocusLabel }: { onSubmit: (text: string) => void; onCancel?: () => void; autoFocusLabel: string }) {
  const { t } = useI18n()
  const [text, setText] = useState('')
  return (
    <form
      className="comment__form"
      onSubmit={(event) => {
        event.preventDefault()
        const trimmed = text.trim()
        if (!trimmed) return
        onSubmit(trimmed)
        setText('')
      }}
    >
      <CountedTextarea value={text} onChange={setText} maxChars={200} label={autoFocusLabel} placeholder={t('extras.comment.placeholder')} />
      <div className="comment__form-actions">
        {onCancel ? (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            {t('common.cancel')}
          </Button>
        ) : null}
        <Button type="submit" size="sm" disabled={!text.trim()}>
          {t('extras.comment.send')}
        </Button>
      </div>
    </form>
  )
}

function CommentNode({
  item,
  depth,
  onSubmit,
}: {
  item: CommentItem
  depth: number
  onSubmit: (parentId: string | null, text: string) => void
}) {
  const { t } = useI18n()
  const [liked, setLiked] = useState(false)
  const [replying, setReplying] = useState(false)

  return (
    <li className="comment" data-depth={depth}>
      <Avatar size="sm">
        <AvatarFallback>{getInitials(item.author)}</AvatarFallback>
      </Avatar>
      <div className="comment__main">
        <div className="comment__meta">
          <span className="comment__author">{item.author}</span>
          <RelativeTime value={item.time} className="comment__time" />
        </div>
        <p className="comment__content">{item.content}</p>
        <div className="comment__actions">
          <Button
            variant="ghost"
            size="xs"
            aria-pressed={liked}
            className={cn(liked && 'text-destructive')}
            onClick={() => setLiked((value) => !value)}
          >
            <HeartIcon data-icon="inline-start" className={cn(liked && 'fill-current')} />
            <span className="tabular">{item.likes + (liked ? 1 : 0)}</span>
            <span className="sr-only">{t('extras.comment.like')}</span>
          </Button>
          <Button variant="ghost" size="xs" onClick={() => setReplying((value) => !value)} aria-expanded={replying}>
            <MessageSquareIcon data-icon="inline-start" />
            {t('extras.comment.reply')}
          </Button>
        </div>
        {replying ? (
          <CommentForm
            autoFocusLabel={t('extras.comment.replyTo', { name: item.author })}
            onCancel={() => setReplying(false)}
            onSubmit={(text) => {
              onSubmit(item.id, text)
              setReplying(false)
            }}
          />
        ) : null}
        {item.replies?.length ? (
          <ul className="comment__replies">
            {item.replies.map((reply) => (
              <CommentNode key={reply.id} item={reply} depth={depth + 1} onSubmit={onSubmit} />
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  )
}

/** 评论区：嵌套回复、点赞、相对时间，输入框带字数统计 */
export function CommentThread({
  comments,
  onSubmit,
}: {
  comments: CommentItem[]
  onSubmit: (parentId: string | null, text: string) => void
}) {
  const { t } = useI18n()
  return (
    <section className="comments" aria-label={t('extras.comment.title')}>
      <CommentForm autoFocusLabel={t('extras.comment.title')} onSubmit={(text) => onSubmit(null, text)} />
      <ul className="comments__list">
        {comments.map((item) => (
          <CommentNode key={item.id} item={item} depth={0} onSubmit={onSubmit} />
        ))}
      </ul>
    </section>
  )
}
