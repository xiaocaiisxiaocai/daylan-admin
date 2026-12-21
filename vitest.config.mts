import { fileURLToPath } from 'node:url'

import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('.', import.meta.url)) },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    // 固定时区，保证「某一天」相关的断言在任何机器上结果一致
    env: { TZ: 'Asia/Shanghai' },
  },
})
