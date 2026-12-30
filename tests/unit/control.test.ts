import { describe, expect, it } from 'vitest'

import { joinIds } from '@/lib/inputs/control'

describe('joinIds', () => {
  it('合并外部错误与组件自带提示，忽略空值', () => {
    expect(joinIds('outer', 'inner')).toBe('outer inner')
    expect(joinIds(undefined, 'inner', false, null)).toBe('inner')
  })
  it('都没有时返回 undefined，不输出空属性', () => {
    expect(joinIds(undefined, false, '')).toBeUndefined()
  })
})
