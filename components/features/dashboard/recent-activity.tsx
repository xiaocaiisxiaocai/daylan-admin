'use client'

import Link from 'next/link'

import { useI18n } from '@/components/providers/preferences-provider'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { getInitials } from '@/lib/format'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { recentActivities } from '@/lib/dashboard/data'

export function RecentActivity() {
  const { t } = useI18n()

  const formatAgo = (minutes: number) =>
    minutes < 60 ? t('dashboard.minutesAgo', { n: minutes }) : t('dashboard.hoursAgo', { n: Math.round(minutes / 60) })

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dashboard.activityTitle')}</CardTitle>
        <CardDescription>{t('dashboard.activityDesc')}</CardDescription>
        <CardAction>
          <Link href="/users" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            {t('dashboard.viewAll')}
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="activity-list">
          {recentActivities.map((activity) => (
            <li key={activity.id} className="activity-list__item">
              <Avatar size="sm">
                <AvatarFallback>{getInitials(activity.name)}</AvatarFallback>
              </Avatar>
              <div className="activity-list__body">
                <p className="activity-list__text">
                  {t(`dashboard.activities.${activity.key}`, {
                    name: activity.name,
                    target: activity.target ?? '',
                  })}
                </p>
                <time className="activity-list__time">{formatAgo(activity.minutesAgo)}</time>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
