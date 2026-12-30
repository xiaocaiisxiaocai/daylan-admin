import { describe, expect, it } from 'vitest'

import { mergeRemotePages, remoteStatus, type TaggedPage } from '@/lib/inputs/remote'

const page = (query: string, values: string[], hasMore = false): TaggedPage => ({ query, hasMore, items: values.map((value) => ({ value, label: value })) })

describe('mergeRemotePages', () => {
  it('按顺序合并各页，重复的选项只保留第一次出现的', () => {
    expect(mergeRemotePages([page('', ['a', 'b'], true), page('', ['b', 'c'])]).map((item) => item.value)).toEqual(['a', 'b', 'c'])
    expect(mergeRemotePages([])).toEqual([])
  })
})

describe('remoteStatus', () => {
  const base = { query: '张', settled: '张', pages: undefined, failed: false }

  it('还在输入，或数据属于上一个关键字时都算加载中', () => {
    expect(remoteStatus({ ...base, settled: '' })).toBe('loading')
    expect(remoteStatus(base)).toBe('loading')
    expect(remoteStatus({ ...base, pages: [page('', ['a'])] })).toBe('loading')
  })

  it('当前关键字的数据到达后区分有结果与无结果', () => {
    expect(remoteStatus({ ...base, pages: [page('张', ['a'])] })).toBe('ready')
    expect(remoteStatus({ ...base, pages: [page('张', [])] })).toBe('empty')
  })

  it('没有可用数据时失败才算错误；后续页失败不影响已加载的内容', () => {
    expect(remoteStatus({ ...base, failed: true })).toBe('error')
    expect(remoteStatus({ ...base, failed: true, pages: [page('', ['a'])] })).toBe('error')
    expect(remoteStatus({ ...base, failed: true, pages: [page('张', ['a'], true)] })).toBe('ready')
    expect(remoteStatus({ ...base, settled: '', failed: true })).toBe('loading')
  })
})
