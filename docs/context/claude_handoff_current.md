# Claude 交接文档

> 会话日期: 2026-06-04
> 版本: v8（Day 4C completed, Codex handoff checkpoint）

## 当前完成状态

- Day 1 completed
- Day 2 completed
- Day 3 completed
- Day 4A completed
- Day 4B completed
- Day 4C completed
- CORS fixed
- Codex handoff config added
- Day 4D not started

## 当前代码事实

- API 运行前缀实际为 `/api`
- CORS 已在 `apps/api/src/main.ts` 启用，允许 `http://localhost:3000`
- 当前 Day 4C 页面已存在：
  - `/customers`
  - `/projects`
  - `/projects/new`
  - `/projects/[id]`

## 当前注意事项

1. `docs/context/api_decisions.md` 仍写 `/api/v1`，但运行时代码实际使用 `/api`
2. 上述文档漂移本次只记录在交接文档中
3. 本次不要直接修改 `docs/context/api_decisions.md`
4. 后续需要单独做 docs sync
5. Day 4D 未开始，本次 checkpoint 不包含文件上传

## Codex 接手配置

- 已新增根目录 `AGENTS.md`
- 已新增 `.codex/skills/`
- 已保留 `CLAUDE.md`
- 已保留 `.superpowers/`

## 下一步边界

- 当前目标是整理 Day 4A-4C + Codex 接手配置 checkpoint
- 暂时不要进入 Day 4D
- 暂时不要做文件上传
- 暂时不要新增业务功能

## 建议下次启动先检查

- `git status --short`
- `pnpm install`
- `pnpm --filter api exec tsc --noEmit`
- `pnpm --filter web exec tsc --noEmit`
- `pnpm --filter database exec prisma validate`
