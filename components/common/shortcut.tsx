'use client'

import { ArrowBigUpIcon, CommandIcon, OptionIcon } from 'lucide-react'
import { Fragment, useSyncExternalStore } from 'react'

import { Kbd, KbdGroup } from '@/components/ui/kbd'

/**
 * 跨平台快捷键
 * macOS 显示 ⌘ ⇧ ⌥（用图标绘制，不依赖字体是否含该字形，避免方块乱码）；
 * Windows / Linux / Android 显示 Ctrl / Shift / Alt。
 * 服务端与首帧按非 Mac 渲染，水合后再切换，避免 hydration 不匹配。
 */

export type ShortcutKey = 'mod' | 'shift' | 'alt' | (string & {})

const subscribe = () => () => {}
const getIsMac = () => /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)

export function useIsMac() {
  return useSyncExternalStore(subscribe, getIsMac, () => false)
}

const MAC_ICONS = { mod: CommandIcon, shift: ArrowBigUpIcon, alt: OptionIcon } as const
const MAC_NAMES = { mod: 'Command', shift: 'Shift', alt: 'Option' } as const
const PC_LABELS = { mod: 'Ctrl', shift: 'Shift', alt: 'Alt' } as const

type ModifierKey = keyof typeof PC_LABELS
const isModifier = (key: string): key is ModifierKey => key in PC_LABELS

export function Shortcut({ keys, className }: { keys: ShortcutKey[]; className?: string }) {
  const isMac = useIsMac()
  return (
    <KbdGroup className={className}>
      {keys.map((key, index) => {
        if (!isModifier(key)) return <Kbd key={index}>{key}</Kbd>
        if (!isMac) return <Kbd key={index}>{PC_LABELS[key]}</Kbd>
        const Icon = MAC_ICONS[key]
        return (
          <Kbd key={index}>
            <Icon aria-hidden="true" />
            <span className="sr-only">{MAC_NAMES[key]}</span>
          </Kbd>
        )
      })}
    </KbdGroup>
  )
}

/** 菜单内联快捷键文本（MenubarShortcut / DropdownMenuShortcut 等）：Mac 用系统字形，其他平台用 Ctrl+X */
export function useShortcutLabel() {
  const isMac = useIsMac()
  return (keys: ShortcutKey[]) =>
    isMac
      ? keys.map((key) => ({ mod: '⌘', shift: '⇧', alt: '⌥' })[key as ModifierKey] ?? key).join('')
      : keys.map((key) => (isModifier(key) ? PC_LABELS[key] : key)).join('+')
}

export function ShortcutText({ keys }: { keys: ShortcutKey[] }) {
  const format = useShortcutLabel()
  return <Fragment>{format(keys)}</Fragment>
}
