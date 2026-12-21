'use client'

import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  ChevronDownIcon,
  ItalicIcon,
  PlusIcon,
  UnderlineIcon,
} from 'lucide-react'

import { Shortcut } from '@/components/common/shortcut'
import { useI18n } from '@/components/providers/preferences-provider'
import { Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { Kbd, KbdGroup } from '@/components/ui/kbd'
import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import { Toggle } from '@/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

import { DemoBlock, DemoGrid, DemoLabel } from './demo-block'

const PEOPLE = ['林晓', '陈默', '王一', '赵青', '周舟']

export function BasicDemos() {
  const { t } = useI18n()

  return (
    <DemoGrid>
      <DemoBlock title="Button" code={'<Button variant="outline">Label</Button>'} wide>
        <Button>{t('showcase.demo.primary')}</Button>
        <Button variant="secondary">{t('showcase.demo.secondary')}</Button>
        <Button variant="outline">{t('showcase.demo.outline')}</Button>
        <Button variant="ghost">{t('showcase.demo.ghost')}</Button>
        <Button variant="link">{t('showcase.demo.link')}</Button>
        <Button variant="destructive">{t('showcase.demo.destructive')}</Button>
        <Separator orientation="vertical" className="demo__divider" />
        <Button>
          <PlusIcon data-icon="inline-start" />
          {t('showcase.demo.withIcon')}
        </Button>
        <Button disabled>
          <Spinner data-icon="inline-start" />
          {t('showcase.demo.loading')}
        </Button>
        <Button variant="outline" disabled>
          {t('showcase.demo.disabled')}
        </Button>
        <Button variant="outline" size="icon" aria-label={t('common.create')}>
          <PlusIcon />
        </Button>
      </DemoBlock>

      <DemoBlock title="Button / sizes" code={'<Button size="sm" />'}>
        <Button size="sm">{t('showcase.demo.small')}</Button>
        <Button>{t('showcase.demo.default')}</Button>
        <Button size="lg">{t('showcase.demo.large')}</Button>
      </DemoBlock>

      <DemoBlock title="ButtonGroup" code="<ButtonGroup>...</ButtonGroup>">
        <ButtonGroup>
          <Button variant="outline">{t('showcase.demo.day')}</Button>
          <Button variant="outline">{t('showcase.demo.week')}</Button>
          <Button variant="outline">{t('showcase.demo.month')}</Button>
        </ButtonGroup>
        <ButtonGroup>
          <Button>{t('common.save')}</Button>
          <Button size="icon" aria-label={t('common.more')}>
            <ChevronDownIcon />
          </Button>
        </ButtonGroup>
      </DemoBlock>

      <DemoBlock title="Badge" code={'<Badge variant="secondary">Beta</Badge>'}>
        <Badge>{t('showcase.demo.newBadge')}</Badge>
        <Badge variant="secondary">{t('showcase.demo.beta')}</Badge>
        <Badge variant="outline">{t('showcase.demo.draft')}</Badge>
        <Badge variant="destructive">{t('showcase.demo.destructive')}</Badge>
      </DemoBlock>

      <DemoBlock title="Avatar" code="<Avatar><AvatarFallback>LX</AvatarFallback></Avatar>">
        <Avatar>
          <AvatarFallback>{PEOPLE[0].slice(0, 1)}</AvatarFallback>
          <AvatarBadge />
        </Avatar>
        <Avatar size="lg">
          <AvatarFallback>{PEOPLE[1].slice(0, 1)}</AvatarFallback>
        </Avatar>
        <AvatarGroup>
          {PEOPLE.slice(0, 3).map((name) => (
            <Avatar key={name}>
              <AvatarFallback>{name.slice(0, 1)}</AvatarFallback>
            </Avatar>
          ))}
          <AvatarGroupCount>+{PEOPLE.length - 3}</AvatarGroupCount>
        </AvatarGroup>
      </DemoBlock>

      <DemoBlock title="Kbd / Shortcut" code="<Shortcut keys={['mod', 'shift', 'P']} />">
        <Shortcut keys={['mod', 'K']} />
        <Shortcut keys={['mod', 'shift', 'P']} />
        <KbdGroup>
          <Kbd>Esc</Kbd>
        </KbdGroup>
      </DemoBlock>

      <DemoBlock title="Toggle" code={'<Toggle aria-label="Bold"><BoldIcon /></Toggle>'}>
        <Toggle aria-label={t('showcase.demo.bold')}>
          <BoldIcon />
        </Toggle>
        <Toggle variant="outline" aria-label={t('showcase.demo.italic')} defaultPressed>
          <ItalicIcon />
        </Toggle>
        <Toggle variant="outline" aria-label={t('showcase.demo.underline')}>
          <UnderlineIcon />
          {t('showcase.demo.underline')}
        </Toggle>
      </DemoBlock>

      <DemoBlock title="ToggleGroup" code={'<ToggleGroup defaultValue={["left"]}>'}>
        <ToggleGroup variant="outline" defaultValue={['left']}>
          <ToggleGroupItem value="left" aria-label={t('showcase.demo.left')}>
            <AlignLeftIcon />
          </ToggleGroupItem>
          <ToggleGroupItem value="center" aria-label={t('showcase.demo.center')}>
            <AlignCenterIcon />
          </ToggleGroupItem>
          <ToggleGroupItem value="right" aria-label={t('showcase.demo.right')}>
            <AlignRightIcon />
          </ToggleGroupItem>
        </ToggleGroup>
      </DemoBlock>

      <DemoBlock title="Separator" code={'<Separator orientation="vertical" />'} layout="stack">
        <DemoLabel>{t('showcase.demo.gettingStarted')}</DemoLabel>
        <Separator />
        <div className="demo__inline">
          <span>{t('showcase.demo.docs')}</span>
          <Separator orientation="vertical" />
          <span>{t('showcase.demo.installation')}</span>
          <Separator orientation="vertical" />
          <span>{t('showcase.demo.introduction')}</span>
        </div>
      </DemoBlock>
    </DemoGrid>
  )
}
