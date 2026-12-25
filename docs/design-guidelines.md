# 设计规范 Design Guidelines

本文定义框架的视觉基础：色彩、字体、间距、圆角、阴影与动效。所有取值都在 `styles/tokens.css`，任何组件与业务样式只能引用这里的语义变量。可视化参考见 `/design-system` 页面。

## 1. 设计原则

| 原则 | 含义 |
| --- | --- |
| 清晰优先 | 后台用户长时间注视屏幕，低饱和主色 + 高对比文字，信息层级靠字重与留白，而不是颜色堆叠。 |
| 克制 | 一屏只有一个视觉焦点（主操作或关键指标），装饰性元素一律去掉。 |
| 一致 | 同一语义永远同一表现：成功=success、警告=warning、危险=destructive，不另造颜色。 |
| 可配置 | 主题色、明暗、圆角、密度、布局全部由令牌驱动，业务代码无需感知。 |

## 2. 令牌分层

```
tokens.css          语义色（随主题/明暗切换）+ 结构令牌 + 动效令牌
themes/color-themes.css   主题色覆盖：[data-color-theme='teal'] 等
themes/preferences.css    偏好覆盖：[data-radius] / [data-density] / [data-content-width]
theme.css           @theme inline 把 CSS 变量映射成 Tailwind 工具类
```

切换方式：偏好写在 `<html>` 的 data 属性上（`data-color-theme`、`data-radius`、`data-density`、`data-layout`…），由 `PreferencesProvider` 维护并持久化到 Cookie，服务端首屏即可渲染正确主题，无闪烁。

## 3. 色彩

总量控制在 5 色以内：1 个品牌主色 + 3 个中性色（background / card / muted）+ 状态色。

| 令牌 | 用途 | 配对前景 |
| --- | --- | --- |
| `--background` | 页面底色 | `--foreground` |
| `--card` / `--popover` | 卡片、浮层表面 | `--card-foreground` |
| `--muted` | 弱化表面、斑马纹、禁用底 | `--muted-foreground`（辅助文字） |
| `--primary` | 主按钮、选中态、链接、焦点 | `--primary-foreground` |
| `--accent` | 悬停 / 选中的弱强调表面 | `--accent-foreground` |
| `--success` / `--warning` / `--destructive` | 状态 | `--status-foreground` |
| `--border` / `--input` / `--ring` | 分隔线、输入框描边、焦点环 | — |
| `--chart-1..5` | 图表序列，按顺序使用 | — |

内置 5 套主题色：黛蓝 indigo（默认）、青碧 teal、松绿 pine、赭石 ochre、墨灰 graphite。每套同时定义浅色和 `.dark` 版本。

**规则**
- 背景色和文字色必须成对使用（`bg-primary text-primary-foreground`）。
- 禁止 `bg-white`、`text-gray-500`、`#hex` 等直写色值；禁止手写 `dark:` 颜色覆盖。
- 正文对比度 ≥ 4.5:1，大字与图标 ≥ 3:1。
- 颜色不能是唯一的信息载体：状态 = 色点 + 文字；图表 = 颜色 + 图例 + 数值。

**新增主题色**：在 `color-themes.css` 复制一组 `[data-color-theme='x']` 与 `.dark[data-color-theme='x']`，覆盖 `--primary` `--ring` `--accent` `--sidebar-primary` `--chart-1/2/3`；再把 `x` 加入 `lib/preferences/config.ts` 的 `colorThemes` 和 `colorThemeSwatches`，并补齐两份语言包的 `prefs.colors.x`。

## 4. 字体

- 只使用一个无衬线字族（Geist），一个等宽字族（Geist Mono）用于代码与数字。
- 中文优先使用系统字体（苹方、微软雅黑、思源黑体），不产生下载；自托管的 **Noto Sans SC** 排在最后兜底，按 unicode-range 分片，只有系统缺字时浏览器才会下载，保证没有中文字体的环境也不出现方块。代价是不同系统的中文字形略有差异。若要求各平台完全一致，把 `styles/theme.css` 里的 `'Noto Sans SC Variable'` 提到系统字体之前，每页约多下载 0.3–1 MB。
- 字体文件来自 npm 包 `@fontsource-variable/*`，构建时不访问 Google Fonts。
- 快捷键不直接写 `⌘ ⇧ ⌥` 字符：使用 `Shortcut` 组件，Mac 显示图标，其他平台显示 `Ctrl` / `Shift` / `Alt`。
- 层级：

| 级别 | 规格 | 场景 |
| --- | --- | --- |
| Display | 24/32 Semibold | 页面标题（PageHeader） |
| Section | 16/24 Semibold | 卡片 / 区块标题 |
| Body | 14/22 Regular | 绝大部分界面文字 |
| Caption | 12/16 Regular muted | 辅助说明、时间戳、表头 |

- 金额、数量、百分比使用 `tabular-nums`（表格内用 `cell-number`），右对齐。
- 标题使用 `text-balance`，段落使用 `text-pretty`；最小字号 12px，仅用于辅助信息。

## 5. 间距与栅格

- 基础单位 4px，只使用 Tailwind 刻度（`gap-2`、`p-4`…），不写任意值。
- 页面级：`--layout-gutter`（16 / 24 / 32px 随断点）、`--layout-section-gap`（24px，紧凑模式 16px）。
- 布局优先 Flex，二维布局才用 Grid；同一元素不混用 margin/padding 与 gap；禁止 `space-*`。
- 内容区最大宽度 `--layout-content-max`（固定宽度模式下生效）。
- 断点：`sm 640` / `md 768` / `lg 1024` / `xl 1280`，移动优先。

## 6. 圆角、阴影、层级

- 圆角基于 `--radius`，可在偏好中切换 none / sm / md / lg。组件内部用 `rounded-md`、`rounded-lg`、`rounded-xl` 派生，不写死像素。
- 阴影只有两级：`--shadow-sm`（卡片）与 `--shadow-md`（浮层），优先用边框而不是阴影区分层级。
- z-index 由 shadcn 浮层组件自行管理，业务代码不手写。

## 7. 动效

| 令牌 | 时长 | 场景 |
| --- | --- | --- |
| `--duration-instant` | 80ms | 按压、勾选 |
| `--duration-fast` | 150ms | 悬停、颜色变化 |
| `--duration-base` | 220ms | 折叠展开、标签切换、侧边栏 |
| `--duration-slow` | 320ms | 抽屉、对话框进出 |

缓动：`--ease-standard`（通用）、`--ease-enter`（进入）、`--ease-exit`（退出）。动效只用来解释状态变化，不做装饰。

动效工具类（`styles/motion.css`）：

| 类名 | 用途 |
| --- | --- |
| `motion-page` | 页面转场（已由 `app/(admin)/template.tsx` 统一套用，页面无需再加） |
| `motion-stagger` | 列表 / 网格子元素依次入场，超过 8 项封顶 |
| `motion-reveal` | 滚动进入视口时显现（CSS 滚动驱动动画，零 JS） |
| `motion-lift` | 悬停抬升，仅鼠标设备 |
| `motion-press` | 按压回弹 |
| `motion-shake` / `motion-ping` / `motion-shimmer` | 校验失败 / 新消息 / 加载微光 |

数字变化用 `AnimatedNumber`（读屏器只读取最终值）。降级：偏好「动效：减弱」写入 `html[data-motion='reduced']`，与系统 `prefers-reduced-motion` 叠加生效；JS 动效统一通过 `useMotionEnabled()` 判断。

## 7.1 3D 与可视化特效

- three.js 场景（`components/effects/three`）一律通过 `next/dynamic` 懒加载、仅客户端渲染，不进入首屏 bundle。
- 统一使用 `EffectCanvas` 容器：进入视口才创建 WebGL 上下文，离开视口或关闭动效时停止逐帧渲染，像素比上限 1.75，不支持 WebGL 时显示静态说明。
- 颜色只能来自 `useThemeColors()`（把 oklch 令牌转为十六进制），主题、明暗切换时自动跟随；不写死色值。
- 只用本地灯光与程序化几何体，不加载外部 HDR / 模型，内网与离线环境同样可用。
- 每个画布必须传 `label`（`role="img"` 的可读说明）；必须设置明确高度（`--effect-height`，手机端 `--effect-height-mobile`）。
- 适用场景：登录页 / 空状态氛围、地域分布、多维数据概览、产品展示。不在表单、列表等高频操作页面放装饰性 3D。

## 8. 图标与图像

- 图标统一 `lucide-react`，尺寸 16px（界面内）/ 20px（导航）/ 24px（空状态），由组件控制，按钮内图标加 `data-icon="inline-start|inline-end"`。
- 纯图标按钮必须有 `aria-label` 或 `sr-only` 文本，并配 Tooltip。
- 不使用 emoji 作为图标；不使用渐变光斑等装饰图形。
