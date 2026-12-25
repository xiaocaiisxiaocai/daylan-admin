/**
 * 接口限流（固定窗口，按客户端 IP + 接口名）
 * ------------------------------------------------------------------
 * 注意：计数保存在当前服务实例的内存里。多实例 / Serverless 部署时每个实例各算各的，
 * 只能挡住单实例上的突发流量；需要全局精确限流时，把 `store` 换成 Redis（Upstash）即可，
 * 对外函数签名不变。
 */

export type RateLimitOptions = { limit: number; windowMs: number }
export type RateLimitResult = { ok: true; remaining: number } | { ok: false; retryAfterSeconds: number }

type Bucket = { count: number; resetAt: number }

const MAX_BUCKETS = 5000
const globalStore = globalThis as unknown as { __rateLimit?: Map<string, Bucket> }
const buckets: Map<string, Bucket> = (globalStore.__rateLimit ??= new Map())

/** 两次全表清理之间的最短间隔，避免桶数顶在上限时每个请求都遍历整张表 */
const SWEEP_INTERVAL_MS = 1000
let nextSweepAt = 0

/** 先清过期桶（限频）；仍然超限就按插入顺序淘汰最老的桶，保证内存有硬上限 */
function makeRoom(now: number) {
  if (buckets.size < MAX_BUCKETS) return
  if (now >= nextSweepAt) {
    nextSweepAt = now + SWEEP_INTERVAL_MS
    for (const [bucketKey, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(bucketKey)
  }
  while (buckets.size >= MAX_BUCKETS) {
    const oldest = buckets.keys().next()
    if (oldest.done) break
    buckets.delete(oldest.value)
  }
}

export function checkRateLimit(key: string, { limit, windowMs }: RateLimitOptions, now = Date.now()): RateLimitResult {
  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    if (!bucket) makeRoom(now)
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, remaining: limit - 1 }
  }
  if (bucket.count >= limit) {
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) }
  }
  bucket.count++
  return { ok: true, remaining: limit - bucket.count }
}

/** 退回一次计数：例如登录成功不应占用「尝试次数」 */
export function refundRateLimit(key: string) {
  const bucket = buckets.get(key)
  if (bucket && bucket.count > 0) bucket.count--
}

export function resetRateLimits() {
  buckets.clear()
  nextSweepAt = 0
}

/**
 * 只有部署在「可信反向代理」之后，转发头才可信：否则客户端可以随便伪造 x-forwarded-for，
 * 每个请求换一个 IP 就能绕过限流，还会无限制地制造新桶。
 * Vercel 会覆盖客户端传来的转发头，因此自动信任；其他环境设置 TRUST_PROXY=1 显式开启。
 */
function trustsProxyHeaders() {
  return process.env.TRUST_PROXY === '1' || process.env.VERCEL === '1'
}

/** 形如 IPv4 / IPv6 的字符串才接受，挡住超长或带杂质的值被拿来当桶名 */
const IP_LIKE = /^[0-9a-fA-F:.]{2,45}$/

/**
 * 可信代理场景：取 x-forwarded-for 的**最后**一段——那是离应用最近的可信代理追加的，客户端无法伪造；
 * 第一段是客户端自己写的，不能用。取不到、格式不对、或未配置可信代理时，归入同一个桶（宁可严格也不放行）。
 */
export function getClientKey(request: Request) {
  if (!trustsProxyHeaders()) return 'unknown'
  const forwarded = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()
  const candidate = forwarded || request.headers.get('x-real-ip')?.trim()
  return candidate && IP_LIKE.test(candidate) ? candidate : 'unknown'
}

/** 超限时返回 429 响应，否则返回 null */
export function rateLimit(request: Request, name: string, options: RateLimitOptions): Response | null {
  return rateLimitByKey(`${name}:${getClientKey(request)}`, options)
}

/** 不按 IP 而按自定义键限流；键必须由服务端验证过，否则客户端换键就能绕过 */
export function rateLimitByKey(key: string, options: RateLimitOptions): Response | null {
  const result = checkRateLimit(key, options)
  if (result.ok) return null
  return Response.json(
    { message: 'Too many requests' },
    { status: 429, headers: { 'Retry-After': String(result.retryAfterSeconds) } },
  )
}

/** 登录失败每分钟 10 次：口令是共享的，必须限制暴力猜测；登录成功会退回计数 */
export const AUTH_LIMIT: RateLimitOptions = { limit: 10, windowMs: 60_000 }
export const READ_LIMIT: RateLimitOptions = { limit: 240, windowMs: 60_000 }
/** 写接口每分钟 120 次：「撤销删除」会逐条重新创建，批量撤销需要留出余量 */
export const WRITE_LIMIT: RateLimitOptions = { limit: 120, windowMs: 60_000 }
