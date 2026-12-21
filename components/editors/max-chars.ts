import { Extension } from '@tiptap/react'
import { Plugin, PluginKey } from '@tiptap/pm/state'

import { countChars } from '@/lib/inputs/format'

/**
 * 字数上限：超长内容被截断到上限，而不是整段拒绝。
 * Tiptap 自带的 limit 会拒绝整个事务，用户粘贴一篇长文时什么都不会发生，看起来像卡死。
 *
 * 做法：改动发生后，若总字数超限，只从「本次插入的内容」里保留 `插入量 - 超出量` 个字符，其余裁掉；
 * 纯删除不处理，所以内容本来就超限时，用户仍然可以删减。
 * 注意：ProseMirror 不会把插件自己追加的事务再交还给它，所以必须一次算准，不能依赖「下一轮继续收敛」。
 */
export const MaxChars = Extension.create<{ limit: number }>({
  name: 'maxChars',

  addOptions() {
    return { limit: 0 }
  },

  addProseMirrorPlugins() {
    const { limit } = this.options
    return [
      new Plugin({
        key: new PluginKey('maxChars'),
        appendTransaction(transactions, _oldState, state) {
          if (!limit) return null
          const changed = [...transactions].reverse().find((transaction) => transaction.docChanged)
          if (!changed) return null

          const total = countChars(state.doc.textBetween(0, state.doc.content.size, undefined, ' '))
          const excess = total - limit
          if (excess <= 0) return null

          let start = Infinity
          let end = 0
          changed.mapping.maps.forEach((map) =>
            map.forEach((_oldStart, _oldEnd, newStart, newEnd) => {
              start = Math.min(start, newStart)
              end = Math.max(end, newEnd)
            }),
          )
          end = Math.min(end, state.doc.content.size)
          if (start >= end) return null

          // 本次插入的内容里最多保留这么多字符
          const inserted = countChars(state.doc.textBetween(start, end, undefined, ' '))
          const allowed = Math.max(0, inserted - excess)

          let kept = 0
          let cut = -1
          state.doc.nodesBetween(start, end, (node, pos) => {
            if (cut !== -1) return false
            if (!node.isText || !node.text) return true
            const from = Math.max(pos, start)
            const to = Math.min(pos + node.nodeSize, end)
            const chars = Array.from(node.text.slice(from - pos, to - pos))
            if (kept + chars.length > allowed) {
              // 按字符（而不是 UTF-16 码元）切，不会把 emoji 拆成乱码
              cut = from + chars.slice(0, allowed - kept).join('').length
              return false
            }
            kept += chars.length
            return true
          })

          // 超出量里含块之间的分隔符、文本不够裁时：退回到从插入内容末尾裁掉超出的位置数
          const from = cut === -1 ? Math.max(start, end - excess) : cut
          if (from >= end) return null
          return state.tr.delete(from, end)
        },
      }),
    ]
  },
})
