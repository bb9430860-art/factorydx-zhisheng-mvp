# ChatGPT 对话交接文档
## 至胜标识 MVP / 数字化转型交付平台
用于开启新的 ChatGPT 聊天框时无缝衔接。

| 项目 | 内容 |
|---|---|
| 文档用途 | 总结本轮用户与 ChatGPT 的对话，不是代码交付物。 |
| 当前阶段 | 设计期已完成，Day 1 执行计划已通过，尚未开始代码执行。 |
| 下一步 | 让 Claude Code 读取 subagent-driven-development skill，并按 Day 1 plan v6 执行。 |
| 重要边界 | 不要重新需求分析，不要重新技术选型，不要推翻 docs/context。 |

## 1. 本轮对话的核心结论
本轮 ChatGPT 对话的目标，是把一个传统制造业数字化转型项目，从“想法和需求”推进到“可交给 Claude Code 执行的 Day 1 开发计划”。目前已经完成设计期、Superpowers 流程补齐、spec 审查、Day 1 plan 多轮审查，下一步才是实际写代码。

- 项目不是单个企业的一次性交付，而是面向传统制造业的可复用数字化转型交付平台。
- 两周 MVP 先服务安徽至胜标识有限公司，用于客户演示。
- 长期目标是沉淀可复用模块；短期目标是让至胜标识的核心业务闭环跑通。
- 技术路线已经冻结：Monorepo + 模块化单体 + Next.js + NestJS + PostgreSQL + Prisma。
- Day 1 plan v6 已通过，但尚未开始代码执行。

## 2. 项目背景与用户最初诉求
用户希望做的不是普通定制软件，而是一个能不断复用的数字化转型交付平台。它类似 WordPress 的模板/模块复用思想，但应用场景不是独立站，而是传统制造业数字化转型。

- 给 A 企业做完的功能，给 B 企业时如果相同就复用。
- 不同客户的新需求可以新增模块或修改模块。
- 客户不需要的功能可以隐藏、关闭或未来不部署。
- 当前先单企业部署，未来再考虑 SaaS、多租户和插件化。
- 当前 MVP 是给至胜标识演示，所以复用架构要考虑，但不能拖慢两周交付。

## 3. 至胜标识客户痛点总结
MVP 的业务设计来自至胜标识老板对生产、成本、回款、质量和管理问题的描述，以及用户现场记录的工厂流程。

| 痛点 | 具体表现 | MVP 对应设计 |
|---|---|---|
| 工序交接依赖微信群 | 每道工序做完后靠拍照发群，让负责人和下道工序知道。 | 移动端任务台 + 工序开始/完工/拍照报工 + 下一道工序自动 ready。 |
| 零料管理依赖记忆 | 剩余材料靠排板师傅记住，管理成本可能高于收益。 | MVP 暂不做复杂零料/库存，materials 放 P1。 |
| 非标质量容易出错 | 文字、尺寸、颜色、灯光、包装、安装均需按客户要求，缺少标准。 | 质检清单、检查项、照片证据链。 |
| 成本核算不完全清晰 | 材料和运费较清楚，人工因交叉作业难精算。 | 报价成本预估，派生毛利在 Service 层计算。 |
| 应收账款压力大 | 欠款规模大，回款周期不稳定。 | 应收看板、回款记录、overdue 查询时计算。 |
| 老板需要掌控全局 | 公司规模扩大后老板无法事事亲盯。 | 老板驾驶舱、审批中心、项目进度看板、活动日志。 |

## 4. 已冻结的技术路线
- 当前不做微服务，采用模块化单体。原因是两周 MVP、单人开发、业务链路优先，微服务会放大部署、事务、调试和运维复杂度。
- 当前不做主从数据库。原因是现阶段不是性能瓶颈，主从会增加同步、读写分离、故障处理复杂度。
- 采用 Monorepo：apps/api、apps/web、packages/database、packages/shared。
- 前端：Next.js App Router + React + Tailwind CSS + shadcn/ui。
- 后端：NestJS。
- 数据库：PostgreSQL 16。
- ORM：Prisma，schema 单文件。
- 部署/开发环境：Docker Compose。
- 响应式 Web，同时兼容 PC 和移动端，不做原生 App / 小程序。

## 5. 核心业务闭环
已确认的 MVP 主链路如下：

客户 → 项目 → 报价 → 老板审批 → 生产任务 → 工序分派 → 员工移动端开始/完工/拍照报工 → 自动流转下一道工序 → 质检 → 应收回款 → 老板驾驶舱

五个最重要演示亮点：老板驾驶舱、项目进度看板、报价审批、移动端任务台 + 工序拍照报工、应收账款看板。

## 6. 数据库设计核心结论
- 共 25 张 P0 表，Project 是中心。
- Core 管组织、部门、用户、角色、权限、菜单。
- Quotation 管报价原始金额，不存 totalCost、estimatedProfit、profitMargin。
- Receivable 不存 unpaidAmount，也不把 overdue 入库；这些由 Service / DTO 查询时计算。
- Approval Lite 保留，用于老板决策，但不做 BPMN、会签、或签、撤回。
- Production 是 MVP 核心：模板实例化为生产任务和工序步骤。
- 工序状态必须有 ready：pending → ready → in_progress → done / skipped。
- assignedToId 初始为 null，必须由 workshop_leader 分派，否则员工任务台看不到任务。
- JSONB 只用于非标扩展、照片数组、模板配置和日志详情；核心稳定字段必须建列。

## 7. API / Service 层核心结论
- API base 为 /api/v1。
- 统一响应格式为 { code, data, message, timestamp }。
- 金额全部以 string 传输，避免 JS number 精度问题。
- 文件上传采用三段式：校验 → 保存文件 → 数据库事务 → 失败补偿清理。
- ApprovalService.approve/reject 必须在同一事务中更新审批表、业务表和日志。
- ProductionService.completeStep 必须在同一事务中创建反馈、更新当前工序、autoFlow 下一步、写日志。
- PaymentService.registerPayment 必须在同一事务中插入付款、更新 paidAmount、重算状态、写日志。
- startStep / completeStep / skipStep 使用条件更新防止重复提交，updateMany count=0 返回 409。
- Core 管理 API 已明确为 P1，不进入 Day 1-14，MVP 通过 seed 预置。

## 8. 页面与移动端设计结论
- 路由组：auth、app、worker。
- PC/平板主战场使用 AppLayout：侧边栏 + 顶栏。
- 一线员工移动端使用 MobileWorkerLayout。
- 移动端底部导航为：任务 / 报工 / 我的。
- P0 页面容器包括：登录、老板驾驶舱、项目进度看板、项目、客户、报价、审批、生产任务、我的任务、工序详情/报工、质检、应收。
- AssignStep 内嵌在生产任务详情里；回款 Dialog 内嵌在应收页面；快速新建客户 Dialog 内嵌在项目新建流程。

## 9. 设计期文档与当前状态
| 文件 | 状态 / 作用 |
|---|---|
| docs/context/project_context_current.md | 项目总上下文。 |
| docs/context/technical_decisions.md | 技术与架构决策，等同 architecture decisions。 |
| docs/context/schema_decisions.md | 数据库设计 v3，25 张 P0 表。 |
| docs/context/api_decisions.md | API + Service 决策 v4，Core 管理 API 已明确为 P1。 |
| docs/context/route_decisions.md | 路由、组件树、PC/移动端分工 v3。 |
| docs/context/walking_skeleton.md | 14 天计划 v3。 |
| docs/context/risk_register.md | 风险清单 v2，27 项风险。 |
| docs/superpowers/specs/2026-06-03-zhisheng-mvp-design.md | Superpowers design spec v1.1，已通过。 |
| docs/superpowers/plans/2026-06-03-day1-scaffold.md | Day 1 plan v6，已通过，尚未执行。 |

## 10. Superpowers 与 Claude Code 工作流
- 14 个 Superpowers skills 已放到 C:\Users\seekreal\MVP\.superpowers。
- 使用任何 skill 前必须读取对应 SKILL.md。
- 不要默认只查 ./.superpowers。
- 当前 Claude Code shell 是 bash；PowerShell 命令不能直接执行。
- 查找 skills 推荐 Python pathlib；如需 PowerShell，必须通过 cmd.exe /c powershell 调用。
- 已完成 using-superpowers、brainstorming、writing-plans。
- 下一步应读取 subagent-driven-development/SKILL.md，并按 Day 1 plan v6 执行。

## 11. Day 1 plan 审查过程总结
Day 1 plan 从 v1 修订到 v6，最终通过。关键审查意见如下：

| 版本 | 主要问题 / 修正 |
|---|---|
| v1 | 任务清单太泛，不够可执行。 |
| v2 | 开始命令化，但 schema、Postgres 验证和 CLI 初始化仍不稳。 |
| v3 | 固定 factorydx-postgres 容器名，表验证改逐表，Nest/Next 改手写骨架。 |
| v4 | 补充 Nest main.ts、health controller、Next globals.css、最终 Web/API 验证。 |
| v5 | 明确 Task 12 是 authoring task，避免所有任务都伪装成 shell command。 |
| v6 | 合并 Task 11.1，任务数保持 28 个，正式通过。 |

## 12. 本轮对话踩坑记录
- PowerShell 命令 Get-ChildItem 不能直接在 bash 中执行，需要 cmd.exe /c powershell 或 Python。
- python -c 写大段 Markdown 时，bash 会提前解析引号、反引号、美元符号，导致 EOF、命令误执行、内容被污染。
- Markdown 中 <api> / <web> / <database> / <shared> 会被当成 HTML 标签吞掉，应该改成普通路径或用反引号。
- Turborepo 当前配置应使用 tasks，不使用旧 pipeline。
- Prisma validate 需要 .env 存在后再执行。
- 数据库表验证不能 count=25，因为 Prisma 会生成 _prisma_migrations；应逐表验证 25 个业务表。

## 13. 下一步操作建议
1. 用户确认进入 Day 1 开发执行。
2. Claude 读取 C:\Users\seekreal\MVP\.superpowers\subagent-driven-development\SKILL.md。
3. Claude 严格按 docs/superpowers/plans/2026-06-03-day1-scaffold.md 执行 Task 1 → Task 28。
4. 每个 Task 完成后必须运行 Verify。
5. Verify 失败必须停止修复，不允许跳过。
6. 不允许加入 Day 2+ 功能。
7. Day 1 完成后更新 claude_handoff_current.md 和 daily_progress 文档。

## 14. 下一个 ChatGPT 聊天框应遵守的边界
- 不要重新做需求分析。
- 不要重新讨论技术选型。
- 不要推翻 docs/context 下已经定稿的文档。
- 不要要求重新设计数据库、API、页面和 14 天计划。
- 当前已经进入开发执行前阶段。
- 重点应是审查 Claude Code 执行日志、判断报错原因、监督是否严格按 Day 1 plan 执行。
- 如果 Claude 报错，优先判断是环境 / shell / 命令转义问题，还是项目逻辑问题。

## 15. 可复制到新 ChatGPT 聊天框的开场提示词
```text
我正在做一个传统制造业数字化转型交付平台，当前 MVP 是为安徽至胜标识有限公司做两周演示版。这个项目不是一次性定制，而是希望长期沉淀可复用模块。

当前状态：设计期已经完成，docs/context 下的技术决策、数据库设计、API 设计、路由设计、14 天计划、风险清单都已定稿。Superpowers design spec 已通过，Day 1 implementation plan v6 已通过，但尚未开始代码执行。

已冻结技术路线：Monorepo + 模块化单体；Next.js App Router + React + Tailwind + shadcn/ui；NestJS；PostgreSQL 16；Prisma；Docker Compose。当前不做微服务，不做主从数据库，不做 SaaS 多租户。

核心业务闭环：客户 → 项目 → 报价 → 老板审批 → 生产任务 → 工序分派 → 移动端开始/完工/拍照报工 → 自动流转下一道工序 → 质检 → 应收回款 → 老板驾驶舱。

当前下一步：让 Claude Code 读取 C:\Users\seekreal\MVP\.superpowers\subagent-driven-development\SKILL.md，然后严格按 docs/superpowers/plans/2026-06-03-day1-scaffold.md 执行 Day 1 的 28 个任务。

请不要重新做需求分析或技术选型。你的任务是帮助我审查 Claude Code 的执行日志，判断它是否严格按 Day 1 plan 执行，是否跳过 Verify，是否误加 Day 2+ 功能，以及报错属于环境/shell/命令转义问题还是项目逻辑问题。
```

## 16. 当前禁止事项
- 不要开始 Day 2。
- 不要做 Auth、业务模块、页面业务功能。
- 不要新增数据库表。
- 不要改动已定稿架构。
- 不要跳过 Verify。
- 不要在未读取 SKILL.md 的情况下使用 Superpowers skills。
