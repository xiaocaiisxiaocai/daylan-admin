# Daylan Admin

基于 Next.js 16、React 19、Tailwind CSS 4 与 shadcn/ui（Base UI）的中后台前端框架：开箱即有登录、布局、数据表格、主题与中英双语，并附带一套可直接复用的业务组件。

> 这是框架与示例，不是完整的后台产品。用户与设置数据保存在服务端内存里，登录使用一个共享口令。正式上线前请先看[已知限制](#已知限制)。

## 功能

- **布局与偏好**：侧边栏 / 顶部导航等布局、明暗模式、主题色、密度，偏好存 Cookie，首屏不闪烁
- **登录与权限**：签名会话、按角色控制页面与菜单、登录限流
- **数据表格**：搜索、筛选、排序、列设置、批量操作、导出、展开明细、汇总行，状态同步到网址
- **可编辑表格**：键盘录入、从 Excel 粘贴、校验、撤销，适合订单明细等批量录入
- **CSV 导入**：列名自动对应、逐行校验、就地修正，兼容中文版 Excel 的 GBK 文件
- **上传队列**：多文件排队上传，显示进度，可取消和重试
- **操作日志**：记录用户与设置的改动，可按类型、时间、用户筛选和导出
- **业务组件**：日期时间、图表、富文本与 Markdown 编辑器、流程图、组织架构图、甘特图、图片裁剪、签名板、音视频与 PDF 预览、可拖拽仪表盘、@ 提及、Cron 编辑器等
- **国际化**：中文 / 英文，两份语言包由类型保证结构一致

启动后在侧边栏打开「组件库」（`/components`）查看所有组件和用法。

## 快速开始

需要 Node.js 22 或更高版本。

```bash
corepack enable        # 按 package.json 指定的版本启用 pnpm；没有 corepack 时用 npm i -g pnpm
pnpm install
pnpm dev
```

打开 <http://localhost:3000>。开发环境不设置口令时无需登录。

## 环境变量

复制 `.env.example` 为 `.env.local` 后修改。

| 变量 | 说明 |
| --- | --- |
| `ADMIN_TOKEN` | 管理口令。**生产环境必须设置**，否则接口返回 503、页面只会跳到登录页。更换后所有会话立即失效 |
| `TRUST_PROXY` | 部署在自己控制的反向代理之后时设为 `1`，限流才会读取 `x-forwarded-for`。直接暴露在公网时不要设置 |

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 启动开发服务 |
| `pnpm build` / `pnpm start` | 构建 / 启动生产服务 |
| `pnpm check` | 编码检查、Lint、类型检查、单元测试 |
| `pnpm test:e2e` | 浏览器测试，首次需先执行 `pnpm exec playwright install chromium` |

## 目录结构

```
app/          页面与接口路由
components/   ui 为原子组件，features 为业务模块，其余按用途分组
config/       导航等配置
hooks/        通用 Hook
lib/          与界面无关的逻辑（权限、校验、格式化、语言包等）
styles/       设计令牌、主题与组件样式
docs/         界面、交互与设计规范
tests/        unit 单元测试，e2e 浏览器测试
proxy.ts      页面访问控制
```

新增页面或组件前请先阅读：[界面开发规范](docs/ui-guidelines.md)、[交互规范](docs/interaction-guidelines.md)、[设计规范](docs/design-guidelines.md)。

## 部署

**Node 服务**

```bash
pnpm install --frozen-lockfile
pnpm build
ADMIN_TOKEN=<口令> pnpm start
```

**Docker**

```bash
docker build -t daylan-admin .
docker run -p 3000:3000 -e ADMIN_TOKEN=<口令> daylan-admin
```

**Vercel**：导入仓库并配置 `ADMIN_TOKEN`。访问统计只在 Vercel 上加载。

除本机访问外，生产环境**必须使用 HTTPS**：登录 Cookie 带有 `Secure` 标记，浏览器在普通 HTTP 下不会保存，会一直停在登录页。

构建过程不访问 Google Fonts，只需要能连上 npm 源。

## 已知限制

- **数据不持久**：用户、设置、操作日志、已注销的会话和限流计数都在进程内存里，重启后重置，多实例之间不共享。接入数据库时替换 `lib/users/store.ts`、`lib/settings/store.ts`、`lib/audit/store.ts`、`lib/auth/session.ts` 与 `lib/rate-limit.ts` 中的存储部分。
- **共享口令**：所有人用同一个口令登录，没有个人账号，操作日志只能记到角色，无法区分是谁。多人使用请接入真正的账号体系。
- **演示数据**：仪表盘与部分示例使用固定数据。
- **安全设置未生效**：设置页的两步验证、会话超时、IP 白名单只会保存，不会限制登录或访问；「删除工作区」只是示例。

## 许可证

[MIT](LICENSE)
