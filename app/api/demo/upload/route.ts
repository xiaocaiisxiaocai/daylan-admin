import { NextResponse } from 'next/server'

import { requirePermission } from '@/lib/auth/session'
import { WRITE_LIMIT, rateLimit } from '@/lib/rate-limit'
import { SIGNATURE_LENGTH, UPLOAD_MAX_SIZE, sniffFileType, type UploadResult } from '@/lib/upload/file-type'

const tooLarge = () => NextResponse.json({ message: 'File too large' }, { status: 413 })

function readName(header: string | null) {
  try {
    return decodeURIComponent(header ?? '').slice(0, 255)
  } catch {
    return ''
  }
}

/**
 * POST /api/demo/upload  请求体就是文件内容，文件名放在 X-File-Name（encodeURIComponent 编码）
 * 组件库示例使用：完整接收并检查大小与类型，但不保存。
 * 正式使用时在循环里把数据写到对象存储，并换成业务自己的权限点。
 */
export async function POST(request: Request) {
  const limited = rateLimit(request, 'demo:upload', WRITE_LIMIT)
  if (limited) return limited
  const denied = requirePermission(request, 'components:view')
  if (denied) return denied
  if (Number(request.headers.get('content-length')) > UPLOAD_MAX_SIZE) return tooLarge()
  if (!request.body) return NextResponse.json({ message: 'Empty file' }, { status: 400 })

  // 逐块读取并丢弃：不把整个文件放进内存。Content-Length 可能缺失或不实，必须自己计数
  const reader = request.body.getReader()
  const head: number[] = []
  let size = 0
  let type: string | null = null
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > UPLOAD_MAX_SIZE) {
        await reader.cancel()
        return tooLarge()
      }
      if (head.length < SIGNATURE_LENGTH) head.push(...value.subarray(0, SIGNATURE_LENGTH - head.length))
    }
    type = sniffFileType(Uint8Array.from(head))
  } catch {
    // 用户取消或断网，响应不会有人收到
    return NextResponse.json({ message: 'Upload interrupted' }, { status: 400 })
  }
  if (!size) return NextResponse.json({ message: 'Empty file' }, { status: 400 })
  if (!type) return NextResponse.json({ message: 'Unsupported file type' }, { status: 415 })

  const result: UploadResult = { id: crypto.randomUUID(), name: readName(request.headers.get('x-file-name')), size, type }
  return NextResponse.json(result, { status: 201 })
}
