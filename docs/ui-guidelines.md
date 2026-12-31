# UI 规范 UI Guidelines

本文定义页面结构、组件选型与样式组织方式。组件实时示例见 `/components`（组件库）。

## 1. 目录与分层

```
app/(admin)/<route>/page.tsx      路由：只做数据获取 + 元信息，渲染一个 *View
components/
  ui/                 shadcn 原子组件（CLI 生成，不改业务逻辑）
  common/             跨业务通用组件：PageHeader、StatCard、StatusBadge、ConfirmDialog、
                      DatePicker、FileUpload、PasswordInput、TagInput、CopyButton、display
  data-table/         DataTable + 分页 / 工具栏 / 列头 / 分面筛选
  layout/             AppShell、AppSidebar、TopNav、AppHeader、MobileNav、
                      PreferencesPanel、LanguageSwitcher、CommandMenu、ThemeToggle
  features/<domain>/  业务视图：<domain>-view.tsx + 拆分的子组件
  showcase/           组件库演示
  providers/          PreferencesProvider（偏好 + i18n）、AppProviders
styles/
  tokens.css · theme.css · base.css · themes/*      设计基础
  layout/*.css · components/*.css · features/*.css  与组件一一对应的样式
lib/  config/  hooks/                               逻辑、配置、数据 hooks
```

**依赖方向**：`features → common / data-table / layout → ui`。`ui` 不得引用上层；`common` 不得引用 `features`。

## 2. CSS 剥离规则

样式与结构分离，组件文件只写语义类名：

```tsx
// components/common/stat-card.tsx
<Card className="stat-card">
  <p className="stat-card__value">{value}</p>
</Card>
```

```css
/* styles/components/stat-card.css */
@layer components {
  .stat-card__value { @apply text-2xl font-semibold tabular-nums; }
}
```

- 命名：BEM 风格 `block__element--modifier`，block 名与组件文件名一致。
- 状态用 data / aria 属性表达：`[data-state='active']`、`[aria-pressed='true']`、`[data-tone='success']`，不拼接类名。
- 每个组件一个 CSS 文件，新增后在 `app/globals.css` 按 tokens → themes → base → layout → components → features 的顺序 `@import`。
- `@layer`：基础组件用 `components`，业务页面用 `app`，保证业务可覆盖通用样式。
- 允许在 TSX 中保留的工具类：纯布局的一次性类（如 `sr-only`）。颜色、字号、间距统一在 CSS 中。
- shadcn 组件优先使用自身 `variant` / `size`，不要用 className 覆盖其颜色与字号。

## 3. 页面结构

每个页面遵循同一骨架：

```tsx
<div className="page">
  <PageHeader eyebrow="…" title="…" description="…" actions={<Button>新建</Button>} />
  {/* 统计区（可选）→ 筛选区 → 主体内容 */}
</div>
```

- `PageHeader` 必须存在，标题与左侧导航名称一致；面包屑由 `AppBreadcrumbs` 根据 `config/navigation.ts` 自动生成。
- 主操作放在 PageHeader 右侧；一个视图最多一个 `variant="default"` 按钮。
- 区块之间使用 `--layout-section-gap`，不自行加 margin。

## 4. 组件选型

| 场景 | 使用 | 不要 |
| --- | --- | --- |
| 列表数据 | `DataTable`（排序 / 筛选 / 分页 / 列显隐 / 多选） | 手写 `<table>` |
| 一次录入 / 修改多行（订单明细、报价单） | `EditableTable`（见下文） | 在 `DataTable` 单元格里塞输入框 |
| 从 CSV 文件批量导入 | `ImportWizard` + 独立页面（见下文） | 上传后直接写入，出错只提示「导入失败」 |
| 选文件，随表单一起提交 | `FileUpload` | — |
| 选完就上传（附件、图片，多个或较大的文件） | `UploadQueue` + `useUploadQueue`（见下文） | 提交表单时才开始传，用户对着转圈的按钮等 |
| 新建 / 编辑（字段 ≤ 8） | `Sheet` 侧滑表单 | 新开页面 |
| 复杂表单（字段多、分组） | 独立页面 + `FormSection` 分区 | 超长对话框 |
| 字段多且有先后顺序（开户、入职、报名） | 独立页面 + `StepForm`（见下文） | 一屏放几十个字段；每一步各存一次，留下半份数据 |
| 二次确认 | `ConfirmDialog`（AlertDialog） | `window.confirm` |
| 操作结果 | `toast()`（sonner） | 自定义浮层 |
| 页面级提示 | `Alert` | 彩色 div |
| 空数据 | `Empty` + 引导操作 | 只写"暂无数据" |
| 加载 | `Skeleton`（首屏）、`Spinner`（按钮） | 自定义 `animate-pulse` |
| 状态 | `StatusBadge`（色点 + 文字） | 纯色块 |
| 2–5 个互斥选项 | `ToggleGroup` / `RadioGroup` | 多个 Button 模拟 |
| 长选项列表 | `Select`（≤ 15）/ `Combobox`（可搜索）/ `RemoteSelect`（数据量大，服务端搜索） | — |
| 日期 | `DatePicker` / 范围 `DateRangePicker` | 原生 input date |
| 表单布局 | `FieldGroup` + `Field` + `FieldLabel` + `FieldError` | div + Label |
| 带前后缀输入 | `InputGroup` + `InputGroupAddon` | 绝对定位图标 |
| 快捷键提示 | `Kbd` | 自定义 span |

## 5. 表格

- 首列为主标识（名称 + 次要信息），最后一列为行操作（`DropdownMenu`，危险项置底并用 destructive）。
- 数字列右对齐 + 等宽；时间使用相对时间 + Tooltip 显示绝对时间（`lib/format.ts`）。
- 工具栏顺序：搜索 → 分面筛选 → 重置 →（右侧，表格内置）高级筛选 / 常用筛选 / 视图。
- 选中行后出现批量操作条，显示已选数量，内置「复制所选」。
- 每页条数 10 / 20 / 50，默认 10；紧凑密度下行高自动降低。

`DataTable` 必须传 `tableId`，以下能力由列定义 `meta` 声明，页面无需额外代码：

| 能力 | 列定义 | 说明 |
| --- | --- | --- |
| 列菜单 | `header` 写纯文本 | 升序 / 降序 / 取消排序 / 复制本列 / 隐藏此列 |
| 列宽 | `size` / `minSize` / `maxSize` | 拖拽或聚焦手柄后 ← → 调整，双击恢复；按 `tableId` 记忆 |
| 高级筛选 | `meta.filter: { type, options }` | `text` / `number` / `enum` / `date`，条件按「全部 / 任一」组合，可保存为常用筛选 |
| 复制 / 导出 | `meta.copy(row)` | 枚举值转为可读文案；复制为 TSV（粘贴到表格软件自动分列），导出 CSV 带 BOM（Excel 中文不乱码） |
| 固定列 | `meta.sticky` | 必须是从左开始的连续列；横向滚动时保持可见 |
| 非数据列 | `meta.utility` | 勾选框、操作列：不参与复制、导出、列设置，设置 `enableResizing: false` |

展开行与汇总行通过 `DataTable` 的属性传入，参考实现：`components/showcase/orders-table-demo.tsx`。

- **展开行 `detail`**：适合只看几行明细（订单商品、物流记录）；内容多或需要编辑时用详情页或 `Sheet`。`render` 在展开时才执行，明细要另外请求时在返回的组件里自己加载并处理加载与失败状态。`rowLabel` 必填，读屏器靠它区分各行的按钮。
- **汇总行 `summary`**：返回一行或多行，名称写清范围（「本页小计」「合计」）。`allRows` 是筛选后的全部行；**服务端模式下是 `null`，全部合计必须由接口按相同筛选条件返回**，用当前页相加会得到错误的总数。
- 求和用 `sumBy`（`lib/table/summary.ts`），会去掉浮点误差。
- 两者都不参与复制和导出：导出文件里混入合计行，再次统计时会重复计算。

不对应可见列但需要筛选的字段（如邮箱）通过 `extraQueryFields` 传入。参考实现：`components/features/users/user-columns.tsx`。

### 客户端模式与服务端模式

| | 客户端模式（默认） | 服务端模式（传 `serverSide`） |
| --- | --- | --- |
| 适用 | 数据量 ≤ 数百行，一次取全量 | 数据量大或会持续增长，**业务列表默认选这个** |
| 分页 / 排序 / 筛选 | 浏览器内完成 | 由接口完成，表格只展示 |
| 状态来源 | 表格内部 | URL（刷新、前进后退、分享链接都能还原） |
| 导出 / 复制整列 | 本地筛选结果 | `serverSide.fetchAll()` 取回全部匹配行 |

服务端模式的约定（参考实现：`users-view.tsx`、`lib/users/list.ts`、`app/api/users/route.ts`）：

- URL 与接口使用同一套参数：`page` `size` `sort=字段.asc|desc` `q` `f`（高级筛选 JSON）`tz`（时区偏移）。协议与校验在 `lib/table/list-params.ts`，前后端共用。
- 参数解析**宽容、边界严格**：非法值回退默认值而不是报错；页大小上限 100、条件数 ≤ 20、字符串长度有限制，排序字段走白名单，不允许按任意列排序。
- 任何筛选 / 排序 / 页大小变化都把页码重置为 1；页码越界时服务端回到最后一页。
- 排序必须带次级排序键（id），否则相同排序值的行在翻页时会重复或漏掉；空值始终排最后。
- 日期条件按用户本地日历日计算，客户端必须传 `tz`，否则服务端（通常在 UTC）会把东八区晚间的数据算到前一天。
- 翻页、排序、筛选后清空行选择，避免批量操作作用到已不可见的行。
- 写操作成功后让所有列表缓存失效并重新请求（`useUserActions`），不做本地乐观更新——分页后新增 / 删除会改变各页成员，本地无法正确推演。
- 一次取回的行数有上限（`MAX_EXPORT_ROWS`）。`fetchAll` 要同时返回 `total`，取不全时表格会提示数据不完整。
- 新建、编辑、删除按钮用 `useCan()` 按权限显示；这只是界面，接口仍要用 `requirePermission` 校验。
- 接入数据库时只需替换 `queryUsers` 的实现：`q/role/status/f → WHERE`，`sort → ORDER BY`，`page/size → LIMIT/OFFSET`，`facets → GROUP BY`。

### 可编辑表格 `EditableTable`

用于一次录入或修改多行，数据量以 200 行内为宜；浏览、筛选、分页用 `DataTable`，改单条记录用 `Sheet` 表单。参考实现：`components/showcase/editable-table-demo.tsx`。

- 列类型：`text` / `number` / `date` / `select` / `checkbox` / `computed`。金额小计这类派生值用 `computed`，**不要在 `onChange` 里改写行数据**，`onChange` 给出的数组也要原样存回，否则撤销会失效。
- `columns` 用 `useMemo` 保持引用稳定，`validate` 只依赖传入的参数。表格只重画受影响的行，每次都传新的 `columns` 会让每次修改重画整张表。
- 值是干净值：数字为 `number | null`，日期为 `YYYY-MM-DD` 或空串，单选为选项的 `value`。
- 提交前调用 `ref.current.validate()`：通过时返回最新数据，请提交这个返回值而不是组件外的 state；不通过返回 `null` 并定位到第一处错误。服务端仍需再校验一次。
- 提示时机：超出范围、业务规则（`validate`）立即提示；必填只在第一次提交后提示。
- 错误文字是浮层，聚焦或悬停单元格时显示，不改变行高。不要改成占位的行内文字：提交时行高变化会让「保存」按钮在按下与松开之间移位，点击丢失。
- 无法识别的内容（数量填「abc」）留在单元格里标红，不写入数据；粘贴时无法识别的单元格跳过并说明数量。
- 提供 `createRow` 才能添加行，`id` 必须唯一；粘贴行数不够时也用它补行，用 `maxRows` 限制上限。
- 保存期间用 `LoadingOverlay` 包住，避免边保存边修改。
- 解析、校验、粘贴、撤销都在 `lib/table/editable.ts`（纯函数，有单元测试）。
- 校验已有内容的数据（如导入）时传 `checkRequired`，一开始就提示必填。

### CSV 导入 `ImportWizard`

四步：上传文件 → 对应列 → 检查数据 → 完成。参考实现：`components/features/users/user-import-view.tsx` 与 `app/api/users/import/route.ts`。

- 只需提供 `fields`（字段、别名、默认值、`unique`、`validate`）和 `onCheck` / `onImport` 两个请求，其余由组件处理。`fields` 用 `useMemo` 保持引用稳定。
- **接口必须要么全部写入，要么一条都不写**。写入一部分再报错，用户重试就会产生重复数据。问题以 `{ index, key, message }[]` 返回，`index` 是提交数组的下标。
- `onCheck` 只检查不写入，用来提前发现服务端才知道的问题（邮箱已被使用）。正式导入时接口仍要完整校验一次。
- 权限类字段的 `defaultValue` 取最低权限；无法识别的选项标红让用户选，不要悄悄换成默认值。
- 页面需要的权限通常高于列表页，在 `page.tsx` 里用 `requirePageRole('…:create')` 校验。
- 支持 UTF-8、UTF-16 与 GBK（中文版 Excel 的默认编码），逗号、分号、制表符分隔。引号未闭合、内容比列名多时整份拒绝并指出行号，不猜测。
- 解码与分列在 `lib/import/csv.ts`，列对应与校验在 `lib/import/rows.ts`（纯函数，有单元测试）。

### 分步表单 `StepForm`

参考实现：`components/showcase/step-form-demo.tsx`，校验在 `lib/showcase/onboarding.ts`。

- 整个表单只有一份 schema，与接口共用；`steps[].fields` 说明每一步负责哪些字段。点「下一步」只检查这一步，最后统一提交，中途不写入数据。
- **每个字段都要归到某一步**。没有归属的字段出错时无处可标，只能弹出提示。
- 值都放在 `form.values` 里。切换步骤会卸载上一步，输入组件自己的状态不会保留。
- 跨字段的规则（结束日期晚于开始日期）要写 `path` 和 `when`。zod 默认等所有字段都通过才执行这类规则，不写 `when` 就要到最后提交时才发现，再把用户送回前面。`when` 只检查这条规则用到的字段。
- `onSubmit` 返回 `{ email: 'users.validation.emailTaken' }` 表示服务端拒绝，会自动回到那一步并聚焦；抛出错误则提示失败，内容保留，可以直接重试。
- 字段超过两步时，最后一步放核对内容（`DescriptionList`），用 `form.goTo(步骤)` 提供修改入口。
- 选了某项才出现的字段，切换选项时要清空它的值，否则会带着旧值提交。
- 步骤 3 到 5 个为宜。字段不多时用普通表单，不要为了好看分步。

### 上传队列 `UploadQueue`

```tsx
const upload = createFileUploader<{ id: string }>('/api/files') // 写在组件外
const queue = useUploadQueue(upload, { concurrency: 3 })
useUnsavedChanges(queue.pending) // 上传中离开页面先询问
<UploadQueue queue={queue} accept="image/png" maxSize={5 * 1024 * 1024} maxFiles={8} />
<Button disabled={queue.pending}>保存</Button> // 提交时使用 queue.results
```

- 参考实现：`components/showcase/upload-queue-demo.tsx` 与 `app/api/demo/upload/route.ts`。**示例接口只检查、不保存文件**，正式使用要接对象存储并换成业务自己的权限点。
- **接口必须自己检查大小和类型**。`accept`、扩展名、`Content-Type` 都可以伪造；大小要边读边计数，类型看文件开头的特征（`lib/upload/file-type.ts`）。
- 直传对象存储时，自己写一个 `UploadFn` 代替 `createFileUploader`：响应 `signal`，调用 `onProgress(0–1)`，失败时抛出 `ApiError` 或 `TypeError`。
- 断网、超时、限流、服务端出错可以重试；文件太大、类型不符时不显示重试按钮，因为重试结果不会变。
- 取消和移除只影响列表。取消时文件可能刚好传完，已上传后再移除也不会删除服务端的文件，没有被表单引用的文件要由服务端定期清理。
- 不支持断点续传，重试会从头上传。
- 排队、取消、重试的逻辑在 `lib/upload/queue.ts`（不依赖界面，有单元测试）。

## 6. 表单

- 标签在上、输入在下；必填不加星号，选填字段在标签后标注"选填"。
- 字段宽度与内容长度匹配（手机号不占满整行），桌面端两列网格，移动端单列。
- 按钮区在表单底部右对齐：次要操作在左（取消），主操作在右（保存更改）。
- 校验使用 zod schema（`lib/<domain>/schema.ts`），前后端共用。
- **禁用与报错统一用 `FormControlProps`**（`lib/inputs/control.ts`）：所有输入类组件都接受 `disabled`、`aria-invalid`、`aria-describedby`，写法与原生 `Input` 一致。新增输入组件时必须支持这三项，并加进示例页的 `FormControlProps` 区块（端到端测试据此逐个检查）。
  - `aria-invalid` 标在能聚焦的元素上；单选组标在 `radiogroup` 上。穿梭框、签名板这类 `role="group"` 不支持 `aria-invalid`，改用 `data-slot="control-group"` 加 `data-invalid`。`useFocusInvalid` 会定位到其中的选中项或第一个可用元素。
  - 组件自带的提示用 `joinIds` 与外部的 `aria-describedby` 合并，不能互相覆盖。
  - 带弹层的组件用 `useControlOpen(disabled)` 管理开关：提交锁定时弹层可能正开着，必须一起关闭。
  - 日期类选择器的 `disabled` 传 `true` 表示整体禁用，传匹配条件表示部分日期不可选。

## 7. 文案

- 按钮动词开头、说明结果："保存更改""新建用户""导出 CSV"，不用"确定""OK"。
- 删除确认标题写对象："删除用户「张三」？"，正文说明后果。
- 所有可见文本必须走 i18n：`t('users.title')`，禁止硬编码中英文。新增 key 时同时更新 `zh-CN.ts` 与 `en-US.ts`，类型系统会检查两份语言包结构一致。
- 数字、日期、货币使用 `lib/format.ts`，跟随当前语言。
- **短文本不折行**：按钮、标签、徽标、表头、页签、菜单项、导航项、面包屑、卡片标题、步骤标题一律单行；空间不足时截断加省略号，并用 `title` 或 Tooltip 提供完整内容。规则集中在 `styles/text.css`。中文可在任意两个汉字间断行，「近 30 天」「已邀请」在窄容器中极易被拆成两行，必须显式禁止。段落、描述、通知正文正常换行。
- 编码：源码一律 UTF-8。提交前运行 `pnpm check:encoding`，出现替换字符（U+FFFD，显示为带问号的菱形）或非法编码会直接报错。

## 8. 响应式

- `< md`：侧边栏变为抽屉（MobileNav），表格可横向滚动，PageHeader 操作换行。
- `md – lg`：侧边栏可折叠为图标模式。
- `≥ xl`：内容区最大宽度生效（固定宽度模式）。
- 触控目标 ≥ 40px；不得出现页面级横向滚动。
- 组件内部布局随**自身可用宽度**变化时使用容器查询（`container-type: inline-size` + `@container`），不要用视口断点。例如 Steps 在半宽卡片里纵向、整宽时横向。
- 悬停效果只在 `@media (hover: hover)` 下启用，避免触屏出现「粘住」的悬停态；固定定位元素用 `env(safe-area-inset-*)` 避开刘海与底部手势条。
- 验收：在 375 / 768 / 1024 / 1440 / 1920 下逐页检查，页面无横向滚动、短文本无折行。

## 9. 可访问性清单

- 语义标签：`header` / `nav` / `main` / `aside`；每页一个 `h1`（PageHeader 提供）。
- Dialog / Sheet / Drawer 必须有 Title（可 `sr-only`）。
- 所有交互元素可 Tab 到达且焦点可见（`ring` 令牌）。
- 图片有 alt，装饰性图片 `alt=""`；图标按钮有可读名称。
- 复选框半选状态显示横线（`indeterminate`），不得与全选的对勾混用。

## 10. 高级组件选型（`components/advanced/`）

| 场景 | 组件 | 不要用 |
| --- | --- | --- |
| 层级数据浏览 / 勾选（组织、目录、权限） | `TreeView` | 多层嵌套的 Checkbox 列表 |
| 两组之间批量分配（成员、角色） | `Transfer` | 两个独立的多选下拉 |
| 省市区等固定层级选择 | `Cascader` | 多个联动 Select |
| 满意度、评级 | `Rating` | 1–5 的单选按钮 |
| 品牌色、标签色 | `ColorPicker` | 纯文本输入十六进制 |
| 数量、金额等有边界的数字 | `NumberInput` | `type="number"`（滚轮误改、无精度控制） |
| 一天内的时刻 | `TimePicker` | 两个下拉框 |
| 操作结果、403 / 404 / 500 | `Result` | 自行拼装的图标 + 文字 |
| 顺序调整（流程、菜单） | `SortableList` | 只有上下箭头的列表 |
| 状态流转（任务、工单） | `Kanban` | 用表格的状态列模拟 |
| 长页面章节跳转 | `Anchor` | 页面顶部的链接列表 |

`TreeView` 的父节点状态由叶子推算，`checked` 只传叶子 id 或父子都传均可；`onCheckedChange` 里的父节点 id 只在其叶子全部勾选时出现，可直接用于保存权限。

所有拖拽交互都必须有非拖拽替代方式（键盘或下拉选择），触屏设备同样可用。

## 11. 权限、接口与安全

**权限（`lib/auth/permissions.ts`）**

- 权限点形如 `users:update`，角色到权限点的映射集中在 `ROLE_PERMISSIONS`。新增页面或操作时：先登记权限点 → 分配给角色 → 在 `config/navigation.ts` 的 `permission` 与接口里使用。
- **失败时一律拒绝**：未登录、角色未知、权限点未知都返回 `false`。
- 服务端校验才是访问控制：接口和 Server Action 先 `assertCan(session.user.role, '…')`，无权限抛出 `ForbiddenError`（403）。前端的 `can()` / `filterNavigation()` 只决定「显不显示」，不能代替服务端校验。
- 当前使用**演示级共享口令**（`lib/auth/session.ts`）：每个接口入口调用 `requirePermission(request, '…')`，由它取角色并走 `assertCan`；设置 `ADMIN_TOKEN` 后强制校验，生产环境未设置则一律 503（见 `.env.example`）。持有口令即视为 admin，没有个人身份，操作日志只能记到角色，正式上线前应换成真实账号体系（Better Auth）——只需替换 `getRole()`，接口层不用改。
- **页面保护分两层**：根目录 `proxy.ts` 按 `config/navigation.ts` 登记的权限点，在渲染前把未登录的访问送去登录页；`(admin)/layout.tsx` 再用 `requirePageRole()` 校验一次，忘记登记菜单的新页面、已注销的会话由它挡住。服务端直接读取数据的页面，要自己调用 `requirePageRole('…:view')`。
- **菜单用 `useShell().navigation`**（已按角色过滤），不要直接渲染 `config/navigation.ts` 里的完整菜单。
- **会话**：Cookie 带签名和过期时间，由服务端校验；退出后该会话立即失效。注销名单保存在当前实例的内存里，多实例部署需要换成 Redis；更换 `ADMIN_TOKEN` 会让所有会话失效。
- **操作日志**：新增会改动数据的接口时，在改动成功之后调用 `recordAudit(request, action, { users, changes })`（`lib/audit/store.ts`），一次批量操作只记一条；失败、被拒绝、没有实际改动的请求不记录。备注、IP 白名单等较长或敏感的内容在 `lib/audit/diff.ts` 里标为 `name-only`，只记改过、不记内容。日志只读，不提供修改或删除接口。
- **请求错误**用 `t(errorMessageKey(error))`（`lib/error-message.ts`）展示，不要直接显示 `error.message`：那是给开发者看的英文。

**接口**

- 所有写接口与列表接口都先过 `rateLimit()`（`lib/rate-limit.ts`）：读 240 次 / 分钟，写 120 次 / 分钟，超限返回 429 + `Retry-After`。计数在实例内存中，多实例部署时需换成 Redis。
- 输入一律用 zod 在服务端校验：类型、长度、范围；批量接口限制数量。校验错误信息用 i18n key，由前端翻译。

**安全响应头（`next.config.mjs`）**

`X-Content-Type-Options`、`Referrer-Policy`、`X-Frame-Options: SAMEORIGIN`、`Strict-Transport-Security`、`Permissions-Policy`。CSP 暂未启用（Next 内联水合脚本需要 nonce 方案），上线前先以 `Content-Security-Policy-Report-Only` 观察再切换为强制。

## 12. 测试

| 层级 | 位置 | 命令 | 覆盖 |
| --- | --- | --- | --- |
| 单元 | `tests/unit` | `pnpm test` | 纯逻辑：查询引擎、列表参数、用户列表分页排序筛选、权限、限流、复制格式 |
| 端到端 | `tests/e2e` | `pnpm test:e2e` | 接口约定、表格真实交互、安全头、404、窄屏无横向滚动与短文字不折行 |
| 静态 | — | `pnpm check` | 乱码检查 + 类型检查 + 单元测试 |

- 业务规则尽量写成纯函数放在 `lib/`，才能被单元测试覆盖；组件只做展示与交互。
- 单元测试固定时区为 `Asia/Shanghai`（`vitest.config.mts`），避免日期断言在不同机器上结果不同。
- 端到端用例共享服务端内存数据，串行执行；创建数据的用例必须用唯一邮箱并在 `finally` 中清理。
- 新增表格列、筛选字段、权限点或接口参数时，同步补测试。CI（`.github/workflows/ci.yml`）在每个 PR 上运行全部检查。

## 13. 日期与时间（`components/datetime/` + `common/date-picker.tsx`）

| 场景 | 组件 | 值类型 | 要点 |
| --- | --- | --- | --- |
| 单个日期（生日、截止日） | `DatePicker` | `Date` | `disabled={{ before: today }}` 限制可选范围 |
| 报表 / 筛选的时间范围 | `DateRangePicker presets` | `{ from, to }` | 左侧「今天 / 近 7 天 / 近 30 天 / 本月 / 上月 / 本年」快捷项；手机上只显示一个月 |
| 发布时间、预约时刻 | `DateTimePicker` | 本地 `Date` | 提交接口时用 `toISOString()`；先选日期再选时间时保留已选部分 |
| 一天内的时刻（提醒） | `TimePicker` | `"HH:mm"` | 字符串可序列化、可排序，不携带日期与时区 |
| 营业时间、免打扰时段 | `TimeRangePicker` | `{ start, end }` | 默认结束必须晚于开始；`allowOvernight` 允许跨夜 |
| 账期 / 财年 | `MonthPicker` / `YearPicker` | `Date`（当月 1 日）/ `number` | 用 `min` `max` 禁用不可选的月份 / 年份 |
| 日程总览 | `ScheduleCalendar` | `CalendarEvent[]` | 宽屏显示日程名，手机显示圆点 + 下方当天列表 |
| 当前时间、多时区 | `LiveClock` | — | 读屏器不逐秒播报；偏移量由 Intl 计算，夏令时自动正确 |
| 「3 分钟前」 | `RelativeTime` | 时间戳 | 悬停显示精确时间；30 秒刷新一次 |
| 计时 | `Stopwatch` / `CountdownTimer` / `Countdown` | — | 以 `performance.now()` 差值计时，切到后台不会走慢 |

规则：

- 逻辑在 `lib/datetime/*`（区间快捷项、时间解析与合并、月视图网格、时长格式化），均为纯函数并有测试；组件只负责交互。
- 「某一天」一律按**用户本地日历日**计算；服务端筛选必须传 `tz`。
- 依赖「现在」的内容（时钟、相对时间、演示用的时间戳）在挂载前不要输出与时区相关的文本，否则服务端与浏览器 hydration 不一致；使用 `useNow()`（挂载前为 `null`）。
- 滚动选择列表只有当前项可 Tab 到达（roving tabindex），方向键切换；否则弹层打开时焦点落在第一项会把列表滚回顶部。
- **显示时刻用 `<LocalDate>` / `<RelativeTime>`**，不要在会经过服务端渲染的组件里直接调用 `formatDate`：服务端与用户时区不同时会差一天并触发 hydration 报错。`yyyy-mm-dd` 这类日历日按 UTC 解析，也要按 UTC 显示。整块内容都取决于「今天」时（日历、近 N 天的图表）用 `<ClientOnly>` 包住。

## 14. 图表（`components/charts/`）

| 想表达 | 用 | 不要用 |
| --- | --- | --- |
| 随时间的变化趋势 | `LineSeriesChart` | 柱状图（点多时难读） |
| 类别之间的对比 / 构成 | `BarSeriesChart`（分组对比、堆叠看构成） | 饼图（分类超过 5 个） |
| 总量随时间的累积与构成 | `AreaSeriesChart stacked` | — |
| 占比（≤ 5 类） | `DonutChart` | 3D 饼图 |
| 多维度能力对比 | `RadarSeriesChart`（5–8 维，同一量纲） | — |
| 单个使用率 / 完成度 | `GaugeChart`（越低越好按阈值着色） | — |
| 活跃度、打卡 | `CalendarHeatmap` | — |
| 逐级转化 | `FunnelChart` | — |
| 表格行 / 指标卡里的走势 | `Sparkline`（`invert` 反转成本类指标的好坏） | 带坐标轴的完整图表 |

- 颜色只用 `--chart-1..5` 与语义色令牌，明暗主题自动跟随；序列图的图例按数据系列顺序显示（`itemSorter={null}`）。
- 每个图表都要能被读懂：提示框显示精确值，迷你图与热力图提供文字说明（`aria-label`）。
- 几何与分档计算在 `lib/charts/geometry.ts`（纯函数 + 测试）。

## 15. 其他表单与展示组件

| 场景 | 组件 | 要点 |
| --- | --- | --- |
| 2–5 个互斥模式切换 | `Segmented` | 基于原生单选，始终有一个选中项；切换内容面板用 Tabs |
| 数值区间 | `RangeSlider` | 两个滑块不会交叉，区间文字对读屏器可见 |
| 选项需要说明的单选（套餐） | `OptionCards` | 整张卡片可点；描述文字允许换行（`text-wrap-allowed`） |
| 层级里选一个节点 | `TreeSelect` | 触发按钮显示完整路径 |
| 从大量数据里选（客户、用户、商品） | `RemoteSelect` / `RemoteMultiSelect` | 传 `source`（缓存标识）和 `load({ query, page })`；附加筛选条件变化时 `source` 也要变。值是完整选项 `{ value, label }` 而不只是 id，否则编辑时显示不出名称。示例见 `lib/users/options.ts` |
| 手机号 | `PhoneInput` | 值是纯数字串；分组显示；失焦后才校验 |
| 金额 | `CurrencyInput` | 聚焦时可编辑原始文本，失焦后千分位；越界提示但不悄悄改值 |
| 带字数上限的文本 | `CountedTextarea` | 按「看到的字符」计数，粘贴超长内容按字符安全截断 |
| 分类 / 状态标记 | `Tag` / `CheckableTag` | 单行截断；可关闭或可切换 |
| 环形进度 | `ProgressRing` | `role="progressbar"` |
| 代码、JSON | `CodeBlock` / `JsonViewer` | 长行横向滚动不折行；JSON 用原生 details |
| 二维码 | `QRCode` | 始终黑码白底（扫码依赖对比度），不跟随主题 |
| 角标 | `Indicator` | `label` 提供给读屏器，角标本身对读屏器隐藏 |
| 上万行数据 | `VirtualList` | 固定行高；`aria-setsize` / `aria-posinset` 告知总数与位置 |
| 评论与回复 | `CommentThread` | 嵌套回复、点赞、字数统计 |
| 就地确认轻量操作 | `Popconfirm` | 可撤销的小操作用它，不可恢复的用 AlertDialog |
| 新手引导 | `Tour` | 高亮目标 + 气泡，Esc 退出，焦点回到触发处 |
| 全局入口（帮助、反馈） | `FloatButtonGroup` | 固定定位避开安全区；纯图标必须有 label |
| 默认操作 + 备选操作 | `SplitButton` | 危险项自动排在分隔线之后 |
| 局部刷新 | `LoadingOverlay` | 内容 inert；首次加载用骨架屏 |

命名注意：自定义类名不要与 Tailwind 工具类重名（`ring`、`container`、`border`…）。曾经把环形进度命名为 `.ring`，结果被套上了 Tailwind 的 1px 描边。

## 16. 富文本与流程图（`components/editors/`、`components/flow/`）

两者体积都大，一律通过各目录的 `index.tsx`（`next/dynamic`，`ssr: false`）引入，并在示例页用 `MountWhenVisible` 滚到才加载，不进入首屏 bundle。

**富文本编辑器 `RichTextEditor`（Tiptap / ProseMirror）**

- 以 JSON 为准保存（`onChange` 同时给出 `html` / `text` / `chars`）；字数按「看到的字符」统计，粘贴超长内容按上限截断。
- **安全**：链接只放行 http / https / mailto / tel 与站内路径，拒绝 `javascript:`、`data:`、协议相对地址，并识别 `java\nscript:` 这类混淆（`lib/editors/link.ts`，有测试）。链接固定带 `rel="noopener noreferrer nofollow"`。
- **显示已保存内容用 `RichTextView`**（只读编辑器，经过同一份 schema），不要把 `html` 直接放进 `dangerouslySetInnerHTML`。必须输出 HTML 时，在服务端用白名单净化后再保存。
- 键盘：工具栏是 `role="toolbar"`，整体只占一个 Tab 停靠点，方向键在按钮间移动；按钮用 `aria-pressed` 表达状态；点按钮不会让编辑器失去选区。
- 必须在 `useEditor` 里设置 `immediatelyRender: false`（Next 服务端渲染）；订阅状态的 `useEditorState` 要放在「编辑器已创建」之后的子组件里。

**流程图编辑器 `FlowEditor` / 组织架构图 `OrgChart`（React Flow）**

- 自动布局与流程校验是纯函数（`lib/flow/graph.ts`，有测试）：`layoutLayers` 分层布局（处理环、孤立节点、多起点），`validateFlow` 检查起点 / 终点 / 判断分支 / 悬空 / 不可达 / 环。**保存前在服务端再校验一次**，不能只信前端。环只是警告（驳回重试是合法场景）。
- 无障碍：拖线连接只能用鼠标是缺口，所以右侧面板提供等价操作（连线到…、删除连线、重命名、改类型）；校验问题可点击定位到节点；组织架构图附带文字层级（`sr-only` 列表）。
- 不劫持页面滚动：`zoomOnScroll={false}` + `preventScrolling={false}`，按住 Ctrl / ⌘ 再滚轮才缩放。
- 颜色通过 `--xy-*` 变量映射到应用令牌（`styles/components/editors.css`），新版 React Flow 靠 CSS `light-dark()` 适配明暗，没有 `colorMode` 属性。

## 17. Markdown、排期、布局与媒体

逻辑都是 `lib/` 下的纯函数并有单元测试，组件只负责交互；交互本身由 `tests/e2e/kit.spec.ts` 覆盖。

| 场景 | 组件 | 要点 |
| --- | --- | --- |
| Markdown 编辑 / 显示 | `MarkdownEditor` / `MarkdownView` | 不解析 HTML，链接走同一份白名单；修改通过浏览器插入命令执行，Ctrl+Z 可用 |
| 项目排期 | `GanttChart` | 日期是 `YYYY-MM-DD`，结束日包含在内；依赖冲突只提示，不自动顺延 |
| 用户自定义仪表盘 | `DashboardGrid` | 布局受控；读取已保存的布局先过 `restoreLayout()`；容器小于 640px 变单列 |
| 评论中提及成员 | `MentionInput` / `MentionText` | 保存文本加带 id 的区间；通知按 id 发送，不解析文本 |
| 定时任务 | `CronEditor` | 5 段标准语法；预览按浏览器时区计算，提交时一并保存时区 |
| 头像、封面裁剪 | `ImageCropper` | 通过 ref 调用 `toBlob()`；跨域图片需要 CORS；服务端仍要校验类型与大小 |
| 手写签名 | `SignaturePad` | 提供「输入姓名」替代方式；只是图像，不等于有法律效力的电子签名 |
| 音视频 | `VideoPlayer` / `AudioPlayer` | 不自动播放；视频应提供字幕；状态以媒体元素为准 |
| PDF 预览 | `PdfViewer` | pdf.js 按需加载，一次渲染一页；跨域文件需要 CORS |

- **拖拽都有键盘等价操作**：甘特图 ← → 改期、Shift + ← → 改工期；仪表盘手柄用方向键；裁剪用方向键与加减键。结果通过 `aria-live` 播报，拖动中按 Esc 放弃。
- **拖动期间不要改变 DOM 顺序**：移动节点会丢失指针捕获与焦点。`DashboardGrid` 编辑时固定顺序，单列模式用 CSS `order` 排列。
- **依赖「现在」的内容**（甘特图今日线、Cron 预览）用 `useNow`，挂载前为 `null`，避免 hydration 不一致。
- `public/media/` 里的示例文件都是脚本生成的测试素材，正式项目可以删除。
