/**
 * 彩带庆祝（无依赖）：从指定元素位置喷出彩带，约 2 秒后自动清理画布。
 * 用于「首次完成」「审批通过」等真正值得庆祝的时刻，不要用于普通保存。
 * 系统开启减少动态效果或用户偏好为「减弱」时直接跳过。
 */
export function burstConfetti(origin?: HTMLElement | null, colors: string[] = ['#2f6fae', '#6aa3cc', '#d9a03a', '#2f9e6a']) {
  if (typeof window === 'undefined') return
  const reduced =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.dataset.motion === 'reduced'
  if (reduced) return

  const canvas = document.createElement('canvas')
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = innerWidth * ratio
  canvas.height = innerHeight * ratio
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '100' })
  canvas.setAttribute('aria-hidden', 'true')
  document.body.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas.remove()
  ctx.scale(ratio, ratio)

  const rect = origin?.getBoundingClientRect()
  const ox = rect ? rect.left + rect.width / 2 : innerWidth / 2
  const oy = rect ? rect.top + rect.height / 2 : innerHeight / 3
  const pieces = Array.from({ length: 120 }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9
    const speed = 6 + Math.random() * 7
    return {
      x: ox,
      y: oy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 4 + Math.random() * 5,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.3,
      color: colors[Math.floor(Math.random() * colors.length)] ?? '#888',
    }
  })

  const start = performance.now()
  const frame = (now: number) => {
    const elapsed = now - start
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    for (const piece of pieces) {
      piece.vy += 0.28
      piece.vx *= 0.985
      piece.x += piece.vx
      piece.y += piece.vy
      piece.rotation += piece.spin
      ctx.save()
      ctx.globalAlpha = Math.max(0, 1 - elapsed / 2200)
      ctx.translate(piece.x, piece.y)
      ctx.rotate(piece.rotation)
      ctx.fillStyle = piece.color
      ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2)
      ctx.restore()
    }
    if (elapsed < 2200) requestAnimationFrame(frame)
    else canvas.remove()
  }
  requestAnimationFrame(frame)
}
