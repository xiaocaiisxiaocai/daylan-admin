/**
 * 动画进度，限制在 0–1。
 * requestAnimationFrame 传入的是「本帧开始」的时间，可能早于启动动画时的 performance.now()，
 * 首帧算出负值；经过缓动函数放大后，数字会先冲到负数再回来。
 */
export function animationProgress(now: number, start: number, duration: number): number {
  if (duration <= 0) return 1
  return Math.min(1, Math.max(0, (now - start) / duration))
}
