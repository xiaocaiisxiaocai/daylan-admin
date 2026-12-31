import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { POST } from '@/app/api/demo/upload/route'
import { resetRateLimits } from '@/lib/rate-limit'
import { UPLOAD_MAX_SIZE, sniffFileType } from '@/lib/upload/file-type'

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const PDF = [...new TextEncoder().encode('%PDF-1.7')]

/** 分块发送，且不带 Content-Length */
function stream(chunks: Uint8Array<ArrayBuffer>[], onPull?: () => void) {
  let index = 0
  return new ReadableStream<Uint8Array<ArrayBuffer>>({
    pull(controller) {
      onPull?.()
      if (index < chunks.length) controller.enqueue(chunks[index++])
      else controller.close()
    },
  })
}
const send = (body: BodyInit | null, headers: Record<string, string> = {}) =>
  POST(new Request('http://localhost/api/demo/upload', { method: 'POST', body, headers: { authorization: 'Bearer s3cret', ...headers }, duplex: 'half' } as RequestInit))

beforeEach(() => {
  resetRateLimits()
  vi.stubEnv('ADMIN_TOKEN', 's3cret')
})
afterEach(() => vi.unstubAllEnvs())

describe('POST /api/demo/upload', () => {
  it('返回大小、按内容识别的类型和中文文件名', async () => {
    const response = await send(Uint8Array.from([...PNG, 1, 2]), { 'x-file-name': encodeURIComponent('合同 1.png'), 'content-type': 'application/pdf' })
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ name: '合同 1.png', size: 10, type: 'image/png' })
  })

  it('文件头被拆在多个分块里也能识别', async () => {
    const response = await send(stream(PDF.map((byte) => Uint8Array.of(byte))))
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ size: PDF.length, type: 'application/pdf' })
  })

  it('伪造扩展名和类型的文件被拒绝', async () => {
    const response = await send('<script>alert(1)</script>', { 'x-file-name': 'a.png', 'content-type': 'image/png' })
    expect(response.status).toBe(415)
  })

  it('没有 Content-Length 时边读边计数，超限后不再继续读取', async () => {
    const chunk = new Uint8Array(1024 * 1024)
    let pulls = 0
    const response = await send(stream(Array.from({ length: 50 }, () => chunk), () => pulls++))
    expect(response.status).toBe(413)
    expect(pulls).toBeLessThan(UPLOAD_MAX_SIZE / chunk.length + 5)
    expect((await send(Uint8Array.from(PNG), { 'content-length': String(UPLOAD_MAX_SIZE + 1) })).status).toBe(413)
  })

  it('空文件、错误编码的文件名、未登录', async () => {
    expect((await send(null)).status).toBe(400)
    expect((await send(stream([]))).status).toBe(400)
    const response = await send(Uint8Array.from(PNG), { 'x-file-name': '%E4%' })
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ name: '' })
    expect((await send(Uint8Array.from(PNG), { authorization: '' })).status).toBe(401)
  })
})

it('sniffFileType：内容不足时不误判', () => {
  expect(sniffFileType(Uint8Array.from(PNG.slice(0, 7)))).toBeNull()
  expect(sniffFileType(Uint8Array.of(0xff, 0xd8, 0xff))).toBe('image/jpeg')
  expect(sniffFileType(new Uint8Array())).toBeNull()
})
