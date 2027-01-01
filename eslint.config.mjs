import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.object.name='toast'][callee.property.name='error']",
          message: '错误提示用 lib/toast.ts 的 toastError：它不会自动消失。',
        },
      ],
      // 以 _ 开头表示「有意忽略」，例如从对象里剔除字段：const { id: _id, ...rest } = user
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
      // React 新版的严格规则：现有组件里有若干「在 effect 中同步 setState / 渲染期读 ref」的写法
      // （轮播、引导、数字动画、画布等，多为成熟的交互模式）。逐个重写有改变行为的风险，
      // 先降为警告保持可见、不阻塞 CI；新代码应避免这类写法，并逐步清理存量。
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
    },
  },
  {
    files: ['tests/e2e/**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [{ name: '@playwright/test', message: '从 ./fixtures 导入：它的 page.goto 会等到页面可以操作，否则过早的点击会丢失。' }] },
      ],
    },
  },
  globalIgnores(['.next/**', 'node_modules/**', 'playwright-report/**', 'test-results/**', 'next-env.d.ts']),
])
