import { describe, expect, it } from 'vitest'

import {
  SETTINGS_TABS,
  defaultSettings,
  findErrorTab,
  parseSettingsTab,
  settingsSchema,
  validateSettings,
} from '@/lib/settings/schema'

const errorsOf = (patch: object) => validateSettings({ ...defaultSettings, ...patch })

describe('validateSettings', () => {
  it('默认值有效', () => expect(errorsOf({})).toEqual({}))
  it('名称与域名必填，域名只允许小写字母、数字、连字符', () => {
    expect(errorsOf({ name: '   ' })).toEqual({ name: 'settings.validation.nameRequired' })
    for (const domain of ['', 'Acme', 'a.b', '中文']) expect(errorsOf({ domain }), domain).toHaveProperty('domain')
  })
  it('会话超时必须是 5–1440 的整数，清空输入框（NaN）也会报错', () => {
    for (const sessionTimeout of [NaN, 4, 1441, 5.5]) {
      expect(errorsOf({ sessionTimeout })).toEqual({ sessionTimeout: 'settings.validation.timeoutRange' })
    }
    expect(errorsOf({ sessionTimeout: 5 })).toEqual({})
  })
  it('IP 白名单逐行校验，允许空行和 CRLF', () => {
    expect(errorsOf({ ipAllowlist: '10.0.0.1\r\n\n192.168.0.0/24\n2001:db8::/32\n::1' })).toEqual({})
    for (const ipAllowlist of ['10.0.0.256', '10.0.0.0/33', '10.0.0.1, 10.0.0.2', 'localhost']) {
      expect(errorsOf({ ipAllowlist }), ipAllowlist).toHaveProperty('ipAllowlist')
    }
  })
})

describe('标签页', () => {
  it('每个字段恰好属于一个标签页，否则出错时无法跳转', () => {
    expect(Object.values(SETTINGS_TABS).flat().sort()).toEqual(Object.keys(settingsSchema.shape).sort())
  })
  it('地址栏里的未知值回退到第一个', () => {
    expect(parseSettingsTab('notifications')).toBe('notifications')
    for (const raw of [null, '', 'nope', 'constructor']) expect(parseSettingsTab(raw)).toBe('general')
  })
  it('当前标签页有错误时留在原处，否则去第一个有错误的', () => {
    expect(findErrorTab({}, 'general')).toBeNull()
    expect(findErrorTab({ name: 'x', ipAllowlist: 'x' }, 'security')).toBe('security')
    expect(findErrorTab({ name: 'x', ipAllowlist: 'x' }, 'notifications')).toBe('general')
  })
})
