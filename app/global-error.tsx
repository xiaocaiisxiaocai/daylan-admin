'use client'

import { useEffect, useSyncExternalStore } from 'react'

/**
 * 根布局自身出错时的最后兜底：会替换整个文档，因此没有主题、语言等 Provider，全局样式也可能没有加载。
 * 样式与文案都内联：本文件随每个页面下发，不能为了几句话引入整份语言包。
 * 后台页面内的错误由 app/(admin)/error.tsx 处理，不会走到这里。
 */
const TEXT = {
  'zh-CN': { title: '页面出错了', desc: '应用加载失败，请重试。如果问题持续存在，请联系管理员。', retry: '重试', home: '返回首页', code: '错误编号：' },
  'en-US': { title: 'Something went wrong', desc: 'The app failed to load. Please try again, or contact your administrator if this keeps happening.', retry: 'Retry', home: 'Back to home', code: 'Error ID: ' },
} as const

const subscribe = () => () => {}
/** 偏好 Cookie 里存有语言，读不到时用中文。不做解码：其他 Cookie 里的非法转义会抛错，而 en-US 不含需要转义的字符 */
const readLocale = () => (document.cookie.includes('en-US') ? 'en-US' : 'zh-CN')

const CSS = `
  :root { color-scheme: light dark; }
  body { margin: 0; min-height: 100dvh; display: grid; place-items: center; padding: 24px; box-sizing: border-box;
    font-family: system-ui, 'PingFang SC', 'Microsoft YaHei', sans-serif; background: Canvas; color: CanvasText; }
  main { max-width: 420px; text-align: center; }
  h1 { font-size: 20px; margin: 0 0 8px; }
  p { font-size: 14px; line-height: 1.6; margin: 0 0 20px; opacity: 0.75; }
  div { display: flex; gap: 8px; justify-content: center; }
  button, a { font: inherit; font-size: 14px; line-height: 20px; padding: 7px 16px; border-radius: 8px; border: 1px solid GrayText;
    background: none; color: inherit; text-decoration: none; cursor: pointer; }
  button { background: CanvasText; border-color: CanvasText; color: Canvas; }
  small { display: block; margin-top: 20px; font-size: 12px; opacity: 0.6; }
`

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const locale = useSyncExternalStore(subscribe, readLocale, () => 'zh-CN' as const)
  const text = TEXT[locale]

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang={locale}>
      <head>
        <title>{text.title}</title>
        <style>{CSS}</style>
      </head>
      <body>
        <main>
          <h1>{text.title}</h1>
          <p role="alert">{text.desc}</p>
          <div>
            <button type="button" onClick={reset}>
              {text.retry}
            </button>
            {/* 整页加载：路由状态已不可信，不用 <Link> */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/">{text.home}</a>
          </div>
          {error.digest ? (
            <small>
              {text.code}
              {error.digest}
            </small>
          ) : null}
        </main>
      </body>
    </html>
  )
}
