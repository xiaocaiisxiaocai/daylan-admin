/** 前后端共用的示例上传规则 */
export const UPLOAD_ACCEPT = 'image/png,image/jpeg,application/pdf'
export const UPLOAD_MAX_SIZE = 10 * 1024 * 1024
export type UploadResult = { id: string; name: string; size: number; type: string }

const SIGNATURES: readonly { type: string; bytes: readonly number[] }[] = [
  { type: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { type: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { type: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46, 0x2d] },
]

/** 识别所需的最少字节数 */
export const SIGNATURE_LENGTH = Math.max(...SIGNATURES.map(({ bytes }) => bytes.length))

/** 按文件开头的特征判断类型。扩展名和 Content-Type 由客户端填写，可以伪造，不能作为依据 */
export const sniffFileType = (head: Uint8Array): string | null =>
  SIGNATURES.find(({ bytes }) => head.length >= bytes.length && bytes.every((byte, index) => head[index] === byte))?.type ?? null
