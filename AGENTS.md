# FactoryDX / 至胜标识 MVP - Codex 接手说明

## 1. 当前项目状态

- 项目：`FactoryDX / 至胜标识 MVP`
- 客户：`安徽至胜标识有限公司`
- 当前目标：维护并审查 Day 4C 状态，不进入 Day 4D
- 当前事实：
  - Day 1 已完成：Scaffold + Database
  - Day 2 已完成：Auth + Seed
  - Day 3 已完成：Frontend Infrastructure + Layout + Seed Demo
  - Day 4A 已完成：Customers Backend API
  - Day 4B 已完成：Projects Backend API + Status Machine
  - Day 4C 已完成：Customer / Project frontend pages
  - Day 4C CORS 修复已存在：`apps/api/src/main.ts`
  - Day 4D 未开始，禁止自动开始
- Git 现状注意：
  - 最新已提交 commit 目前仍停在 Day 3
  - Day 4A / 4B / 4C 代码当前存在于工作区，尚未全部提交
  - 后续 Codex 必须把 Day 4A / 4B / 4C 视为“工作区已实现状态”，不能回退，也不能误判为未开发

## 2. 冻结技术栈

- Monorepo
- 模块化单体
- `Next.js App Router + React`
- `NestJS`
- `PostgreSQL 16`
- `Prisma 5.x`
- `Tailwind CSS v3 + shadcn/ui`
- `Docker Compose`
- `pnpm workspace`
- 暂不做微服务
- 暂不做主从数据库
- 暂不做 SaaS 多租户

## 3. Monorepo 结构

- `apps/api`
  - NestJS API
- `apps/web`
  - Next.js Web
- `packages/database`
  - Prisma schema / migrations / seed
- `packages/shared`
  - shared types / constants
- `docs/context`
  - 冻结上下文与设计决策，视为事实源
- `docs/superpowers/plans`
  - 既有执行计划
- `.superpowers`
  - Claude Code 现有 skills
- `.codex/skills`
  - Codex 本地适配 skills

## 4. 包管理与命令规则

- 只允许使用 `pnpm`
- 禁止使用 `npm`
- 禁止使用 `npx`
- 根目录常用命令：
  - `pnpm install`
  - `pnpm --filter api run dev`
  - `pnpm --filter web run dev`
  - `pnpm --filter api exec tsc --noEmit`
  - `pnpm --filter web exec tsc --noEmit`
  - `pnpm --filter database exec prisma validate`

## 5. 当前 Day 4 边界

- 当前阶段停在 `Day 4C`
- 正确页面：
  - `http://localhost:3000/customers`
  - `http://localhost:3000/projects`
  - `http://localhost:3000/projects/new`
  - `http://localhost:3000/projects/[id]`
- `Next.js` route group `(app)` 不出现在 URL 中
- `apps/api/src/main.ts` 已启用 CORS，允许 `http://localhost:3000`
- 明确禁止：
  - 不要开始 Day 4D
  - 不要做文件上传
  - 不要新增业务模块
  - 不要改 Customer / Project 业务逻辑，除非用户明确要求修 bug
  - 不要改数据库 schema
  - 不要改冻结设计文档
  - 不要进入 Day 5+

## 6. Codex 执行边界

- 优先读取这些事实源再行动：
  - `CLAUDE.md`
  - `docs/context/*.md`
  - `docs/superpowers/plans/2026-06-04-day4-customer-project.md`
- 允许做的事：
  - 接手适配
  - 文档与配置维护
  - 只读审计
  - 类型检查、Prisma 验证、Git 审计
  - 在用户明确授权下修复非业务型工程问题
- 不允许做的事：
  - 越界推进下一个 Day
  - 擅自清理或回退用户已有工作区变更
  - 擅自创建或修改 `.codex/config.toml`
  - 擅自 commit

## 7. 启动与停止

- 启动前先清理旧 Node 进程
- PowerShell：
  - `Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force`
- Windows CMD：
  - `taskkill /F /IM node.exe`

- 启动 API：
  - `pnpm --filter api run dev`
- 启动 Web：
  - `pnpm --filter web run dev`

## 8. 每阶段必须先验证再停止

- 最低验证项：
  - `pnpm install`
  - `pnpm --filter api exec tsc --noEmit`
  - `pnpm --filter web exec tsc --noEmit`
  - `pnpm --filter database exec prisma validate`
- 如涉及路由或 API，再补：
  - 目标页面返回 `200`
  - 目标扫描结果为 `PASS`
- 任何阶段完成后：
  - 先报告验证结果
  - 再停止
  - 等待用户审查

## 9. 冻结约束

- `docs/context/` 下文档为事实源，不得擅自改写
- `CLAUDE.md` 必须保留
- `.superpowers` 必须保留
- `.codex/skills` 仅作为 Codex 适配层，不替代 `.superpowers`
- 不允许越界进入 Day 5+

