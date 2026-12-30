'use client'

import { EraserIcon, Undo2Icon } from 'lucide-react'
import { useImperativeHandle, useRef, useState, type Ref } from 'react'

import { Segmented } from '@/components/form-controls/segmented'
import { useI18n } from '@/components/providers/preferences-provider'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { FormControlProps } from '@/lib/inputs/control'
import { strokeBounds, strokeToPath, type Stroke, type StrokePoint } from '@/lib/media/signature'

export type SignaturePadHandle = {
  isEmpty: () => boolean
  clear: () => void
  /** 导出透明底、深色笔迹的 PNG，四周空白已裁掉；未签名返回 null */
  toBlob: () => Promise<Blob | null>
}

const INK = '#1a1f2b'
const STROKE = 2.5
const EXPORT_SCALE = 3
const TYPED_FONT = '48px "Segoe Script", "Snell Roundhand", "STXingkai", "Kaiti SC", KaiTi, cursive'

/**
 * 签名板：鼠标、触屏、手写笔通用（Pointer Events），逐笔撤销。
 *  - 笔迹按矢量保存，屏幕与导出都清晰；导出固定深色墨水，暗色主题下签的字放到白底文件里也看得见
 *  - 提供「输入姓名」方式：用键盘或读屏器的人无法手写，不能把他们挡在流程外
 *  - 只采集图像，不等于具备法律效力的电子签名；需要合规效力请接入电子签章服务
 */
export function SignaturePad({
  label,
  onChange,
  ref,
  disabled,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: {
  label: string
  onChange?: (empty: boolean) => void
  ref?: Ref<SignaturePadHandle>
} & FormControlProps) {
  const { t } = useI18n()
  const [mode, setMode] = useState<'draw' | 'type'>('draw')
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [typed, setTyped] = useState('')
  const drawing = useRef<number | null>(null)

  const update = (next: Stroke[]) => {
    setStrokes(next)
    onChange?.(next.length === 0)
  }
  const updateTyped = (next: string) => {
    setTyped(next)
    onChange?.(!next.trim())
  }
  const empty = mode === 'draw' ? strokes.length === 0 : !typed.trim()
  const clear = () => (mode === 'draw' ? update([]) : updateTyped(''))

  useImperativeHandle(ref, () => ({
    isEmpty: () => empty,
    clear,
    async toBlob() {
      if (empty) return null
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')
      if (!context) return null
      if (mode === 'draw') {
        const bounds = strokeBounds(strokes, STROKE * 2)
        if (!bounds) return null
        canvas.width = Math.ceil(bounds.width * EXPORT_SCALE)
        canvas.height = Math.ceil(bounds.height * EXPORT_SCALE)
        context.scale(EXPORT_SCALE, EXPORT_SCALE)
        context.translate(-bounds.x, -bounds.y)
        context.strokeStyle = INK
        context.lineWidth = STROKE
        context.lineCap = 'round'
        context.lineJoin = 'round'
        for (const stroke of strokes) context.stroke(new Path2D(strokeToPath(stroke)))
      } else {
        context.font = TYPED_FONT
        const text = typed.trim()
        const width = context.measureText(text).width
        canvas.width = Math.ceil((width + 32) * EXPORT_SCALE)
        canvas.height = 88 * EXPORT_SCALE
        // 修改画布尺寸会清空绘图状态，字体需要重新设置
        context.scale(EXPORT_SCALE, EXPORT_SCALE)
        context.font = TYPED_FONT
        context.fillStyle = INK
        context.textBaseline = 'middle'
        context.fillText(text, 16, 44)
      }
      return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
    },
  }))

  const pointOf = (event: { clientX: number; clientY: number }, element: Element): StrokePoint => {
    const rect = element.getBoundingClientRect()
    return [event.clientX - rect.left, event.clientY - rect.top]
  }

  return (
    <div
      role="group"
      data-slot="control-group"
      aria-label={label}
      aria-disabled={disabled || undefined}
      // group 不支持 aria-invalid，错误由 aria-describedby 朗读，data-invalid 供样式和焦点定位使用
      data-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className="signature"
    >
      <div className="signature__toolbar">
        <Segmented
          aria-label={t('kit.signature.mode')}
          value={mode}
          disabled={disabled}
          onChange={(next) => {
            setMode(next)
            onChange?.(next === 'draw' ? strokes.length === 0 : !typed.trim())
          }}
          options={[
            { value: 'draw', label: t('kit.signature.draw') },
            { value: 'type', label: t('kit.signature.type') },
          ]}
        />
        <div className="signature__actions">
          {mode === 'draw' ? (
            <Button type="button" variant="ghost" size="sm" disabled={disabled || empty} onClick={() => update(strokes.slice(0, -1))}>
              <Undo2Icon data-icon="inline-start" />
              {t('common.undo')}
            </Button>
          ) : null}
          <Button type="button" variant="ghost" size="sm" disabled={disabled || empty} onClick={clear}>
            <EraserIcon data-icon="inline-start" />
            {t('common.clear')}
          </Button>
        </div>
      </div>

      {mode === 'draw' ? (
        <div className="signature__surface">
          <svg
            role="img"
            aria-label={`${label} · ${empty ? t('kit.signature.emptyState') : t('kit.signature.strokes', { count: strokes.length })}`}
            className="signature__canvas"
            onPointerDown={(event) => {
              // 只跟踪一根手指 / 一支笔：手掌同时触屏不会画出杂线
              if (disabled || event.button !== 0 || drawing.current !== null) return
              event.currentTarget.setPointerCapture(event.pointerId)
              drawing.current = event.pointerId
              update([...strokes, [pointOf(event, event.currentTarget)]])
            }}
            onPointerMove={(event) => {
              if (disabled || drawing.current !== event.pointerId) return
              // 高刷新率设备会把多个采样点合并到一个事件里，全部取出来笔迹才顺滑
              const native = event.nativeEvent
              const samples = native.getCoalescedEvents?.() ?? []
              const points = (samples.length ? samples : [native]).map((sample) => pointOf(sample, event.currentTarget))
              setStrokes((current) => [...current.slice(0, -1), [...(current.at(-1) ?? []), ...points]])
            }}
            onPointerUp={() => (drawing.current = null)}
            onPointerCancel={() => (drawing.current = null)}
          >
            {strokes.map((stroke, index) => (
              <path key={index} d={strokeToPath(stroke)} strokeWidth={STROKE} />
            ))}
          </svg>
          <span className="signature__baseline" aria-hidden="true" />
          {empty ? <span className="signature__placeholder">{t('kit.signature.hint')}</span> : null}
        </div>
      ) : (
        <div className="signature__typed">
          <Input value={typed} disabled={disabled} maxLength={30} autoComplete="name" aria-label={label} placeholder={t('kit.signature.typePlaceholder')} onChange={(event) => updateTyped(event.target.value)} />
          <p className="signature__preview" aria-hidden="true">
            {typed}
          </p>
        </div>
      )}
    </div>
  )
}
