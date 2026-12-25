/**
 * 基础安全响应头：对所有应用都安全。
 * 未启用 CSP：Next 内联水合脚本需要 nonce 方案，贸然开启会让页面白屏；上线前应以 Report-Only 先观察。
 * X-Frame-Options 设为 SAMEORIGIN：后台含登录态与写操作，禁止被其他站点嵌入（防点击劫持）。
 * 若需要把后台嵌入自家其他站点的 iframe，应改用 CSP 的 frame-ancestors 精确放行，而不是去掉这个头。
 */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Docker 镜像使用独立产物（只含运行所需文件）；平时不开启，否则 next start 会告警
  output: process.env.BUILD_STANDALONE === '1' ? 'standalone' : undefined,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

export default nextConfig
