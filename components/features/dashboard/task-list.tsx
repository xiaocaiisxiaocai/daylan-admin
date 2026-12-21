'use client'

import { useState } from 'react'

import { useI18n } from '@/components/providers/preferences-provider'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { pendingTasks } from '@/lib/dashboard/data'

export function TaskList() {
  const { t } = useI18n()
  const [tasks, setTasks] = useState(pendingTasks)
  const remaining = tasks.filter((task) => !task.done).length

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('dashboard.tasksTitle')}</CardTitle>
        <CardDescription>{t('dashboard.tasksDesc')}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="task-list" aria-live="polite" aria-label={`${remaining}`}>
          {tasks.map((task) => (
            <li key={task.id} className="task-list__item" data-done={task.done}>
              <Checkbox
                id={`task-${task.id}`}
                checked={task.done}
                onCheckedChange={(checked) =>
                  setTasks((prev) => prev.map((item) => (item.id === task.id ? { ...item, done: checked === true } : item)))
                }
              />
              <label htmlFor={`task-${task.id}`} className="task-list__label">
                {t(`dashboard.tasks.${task.id}`)}
              </label>
              <Badge variant={task.due === 'today' ? 'secondary' : 'outline'}>
                {t(`dashboard.due.${task.due}`)}
              </Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
