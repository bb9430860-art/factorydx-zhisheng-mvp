# 至胜标识 MVP — Claude 项目配置

> 项目: FactoryDX / 至胜标识项目生产交付管理系统 MVP
> 客户: 安徽至胜标识有限公司
> 周期: 两周 MVP（1人 + Claude Code）

---

## Superpowers Skills Rule

My 14 Superpowers skills are installed at:

```
C:\Users\seekreal\MVP\.superpowers
```

Rules:

1. Do not assume skills only live in `./.superpowers`.
2. Before using any Superpowers skill, search this directory first.
3. Before applying any skill, read its SKILL.md and follow it.
4. Before claiming a skill is missing, search `C:\Users\seekreal\MVP\.superpowers`.
5. If a skill appears in the Superpowers workflow table but has no standalone SKILL.md, clearly say it is a documented method, not an installed standalone skill.
6. This project must follow the Superpowers workflow:

```
using-superpowers
  → brainstorming
    → writing-plans
      → subagent-driven-development or executing-plans
        → verification-before-completion
          → finishing-a-development-branch
```

7. Existing `docs/context/` files are the source of truth. Do not redesign or override them without explicit approval.
8. Do not start coding until the design spec and writing plan are approved.
9. Token efficiency: read `using-superpowers` skill for red flags and anti-patterns before each session.

---

## 项目事实来源

设计文档（不可推翻，只能基于它们工作）：

| 文件 | 内容 |
|------|------|
| `docs/context/project_context_current.md` | 项目总上下文 |
| `docs/context/technical_decisions.md` | 11 项 ADR |
| `docs/context/schema_decisions.md` | 数据库设计（25 张 P0 表） |
| `docs/context/api_decisions.md` | API + Service 层设计 |
| `docs/context/route_decisions.md` | 路由 + 组件树 + PC/移动端 |
| `docs/context/walking_skeleton.md` | 14 天开发计划 |
| `docs/context/risk_register.md` | 27 项风险 |
| `docs/context/claude_handoff_current.md` | 交接文档 |

---

## 技术栈

- Monorepo: pnpm + turborepo
- Frontend: Next.js (App Router) + React + Tailwind CSS + shadcn/ui
- Backend: NestJS
- Database: PostgreSQL 16
- ORM: Prisma
- Local: Docker Compose
- Terminal: Responsive Web (mobile-first), no native App

---

## Shell 环境规则

- 当前 Claude Code 的 shell 是 `/usr/bin/bash`；
- Windows PowerShell 命令不能直接在 bash 中执行；
- 如果需要执行 PowerShell 命令，必须通过 `cmd.exe /c powershell` 调用；
- 查找 Superpowers skills 时优先使用 Python 路径扫描方式：
  ```
  python -c "from pathlib import Path; files=list(Path(r'C:\Users\seekreal\MVP\.superpowers').rglob('SKILL.md')); print('\n'.join(str(f) for f in files)); print('COUNT=', len(files))"
  ```

## 关键约束

- 不做微服务 / 主从数据库 / Kubernetes
- 不做原生 App / 小程序
- 不做 BPMN 流程引擎
- 不做完整低代码平台
- 不做自定义字段引擎
- 金额全部 Decimal → string 传输
- 派生计算字段不存数据库
- JSONB 仅用于非标扩展 + 配置 + 照片数组
