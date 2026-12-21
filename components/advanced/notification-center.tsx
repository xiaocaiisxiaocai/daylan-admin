'use client'

import { AtSignIcon, BellIcon, CheckCheckIcon, FileBarChartIcon, ShieldCheckIcon, WrenchIcon, type LucideIcon } from 'lucide-react'
import { useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

const ICONS: Record<string, LucideIcon> = {
  approval: ShieldCheckIcon,
  report: FileBarChartIcon,
  system: WrenchIcon,
  mention: AtSignIcon,
}

/**
 * 通知中心（顶栏铃铛）：未读角标、全部 / 未读切换、单条与全部已读。
 * 演示数据来自语言包；接入真实数据时把 items 换成 SWR 拉取的通知列表即可。
 */
export function NotificationCenter() {
  const { t, messages } = useI18n()
  const items = messages.adv.notifications.items
  const [read, setRead] = useState<Set<number>>(() => new Set([3]))
  const [tab, setTab] = useState<'all' | 'unread'>('all')
  const unread = items.length - read.size
  const shown = items.map((item, index) => ({ ...item, index })).filter((item) => tab === 'all' || !read.has(item.index))

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="notify__trigger"
            aria-label={unread ? t('adv.notifications.unreadCount', { count: unread }) : t('adv.notifications.title')}
          />
        }
      >
        <BellIcon />
        {unread ? (
          <span className="notify__badge tabular" aria-hidden="true">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </PopoverTrigger>
      <PopoverContent align="end" className="notify">
        <header className="notify__header">
          <h2 className="notify__title">{t('adv.notifications.title')}</h2>
          <Button
            variant="ghost"
            size="xs"
            disabled={!unread}
            onClick={() => setRead(new Set(items.map((_, i) => i)))}
          >
            <CheckCheckIcon data-icon="inline-start" />
            {t('adv.notifications.markAllRead')}
          </Button>
        </header>
        <Tabs value={tab} onValueChange={(value) => setTab(value as 'all' | 'unread')}>
          <TabsList className="notify__tabs">
            <TabsTrigger value="all">{t('adv.notifications.all')}</TabsTrigger>
            <TabsTrigger value="unread">
              {t('adv.notifications.unread')}
              {unread ? <span className="notify__tab-count tabular">{unread}</span> : null}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {shown.length ? (
          <ul className="notify__list">
            {shown.map((item) => {
              const Icon = ICONS[item.type] ?? BellIcon
              const isRead = read.has(item.index)
              return (
                <li key={item.index}>
                  <button
                    type="button"
                    className="notify__item"
                    data-read={isRead || undefined}
                    onClick={() => setRead((current) => new Set(current).add(item.index))}
                  >
                    <span className="notify__icon" aria-hidden="true">
                      <Icon />
                    </span>
                    <span className="notify__body">
                      <span className="notify__text">{item.title}</span>
                      <span className="notify__time">{item.time}</span>
                    </span>
                    {isRead ? null : <span className="notify__dot" aria-label={t('adv.notifications.unread')} />}
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="notify__empty">{t('adv.notifications.empty')}</p>
        )}
      </PopoverContent>
    </Popover>
  )
}
