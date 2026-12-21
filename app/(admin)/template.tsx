/**
 * template 在每次路由切换时重新挂载（layout 不会），
 * 因此用它承载页面入场动画：侧边栏/顶栏保持静止，只有内容区淡入上移。
 */
export default function AdminTemplate({ children }: { children: React.ReactNode }) {
  return <div className="motion-page">{children}</div>
}
