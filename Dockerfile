# syntax=docker/dockerfile:1
# 构建：docker build -t daylan-admin .
# 运行：docker run -p 3000:3000 -e ADMIN_TOKEN=<口令> daylan-admin

FROM node:26-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# pnpm 版本以 package.json 的 packageManager 为准，不在这里重复写
RUN npm install -g "$(node -p "require('./package.json').packageManager")"
RUN --mount=type=cache,id=pnpm,target=/pnpm-store pnpm install --frozen-lockfile --store-dir /pnpm-store
COPY . .
RUN BUILD_STANDALONE=1 pnpm build

FROM base AS runner
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
# 登录页不需要口令，适合做存活检查
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO /dev/null "http://127.0.0.1:${PORT}/login" || exit 1
CMD ["node", "server.js"]
