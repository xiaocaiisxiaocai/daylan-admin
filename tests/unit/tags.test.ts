import { describe, expect, it } from 'vitest'

import { mergeTags } from '@/lib/inputs/tags'

describe('mergeTags', () => {
  it('按中英文逗号、换行、制表符拆分，去空白与重复', () => {
    expect(mergeTags([], 'a,b，c', 10)).toEqual({ tags: ['a', 'b', 'c'], rest: [] })
    expect(mergeTags(['a'], ' a \r\nb\tb\n\nc d ', 10)).toEqual({ tags: ['a', 'b', 'c d'], rest: [] })
    expect(mergeTags(['a'], ' ,， ', 10)).toEqual({ tags: ['a'], rest: [] })
  })
  it('超出上限的部分原样返回；重复项不算超出', () => {
    expect(mergeTags(['a', 'b'], 'c,d,e,d', 3)).toEqual({ tags: ['a', 'b', 'c'], rest: ['d', 'e'] })
    expect(mergeTags(['a', 'b'], 'b', 2)).toEqual({ tags: ['a', 'b'], rest: [] })
  })
})
