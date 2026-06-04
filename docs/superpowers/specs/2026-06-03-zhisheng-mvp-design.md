# 至胜标识 MVP — 完整设计规格

> 版本: v1（基于 design context v3 整合）
> 日期: 2026-06-03
> 输入来源: docs/context/ 下全部 7 份设计文档
> 定位: 汇总版 spec，不替代来源文档；来源文档仍是事实标准

---

## 一、项目目标

为**安徽至胜标识有限公司**（标识标牌非标定制生产企业）定制项目生产交付管理系统 MVP。

**核心闭环：** 客户项目录入 → 设计需求/图纸上传 → 报价/成本预估 → 报价审批 → 生产任务拆分 → 工序拍照报工 → 质量检查 → 包装/发货/安装 → 应收账款/回款 → 老板驾驶舱

**五大亮点页面：**
1. 工序拍照报工（移动端）
2. 老板驾驶舱（PC端）
3. 项目进度看板（PC+移动端）
4. 移动端员工任务台
5. 应收账款看板

**约束：** 1人 + Claude Code，每天8小时，两周完成 MVP Demo。

---

## 二、MVP 范围（P0）

### 模块（10个）

| 模块 | 职责 |
|------|------|
| core | 用户/组织/角色/权限/菜单 |
| customer | 客户信息管理 |
| project | 项目录入/资料上传/状态流转 |
| quotation | 报价单/成本预估/毛利 |
| production | 工序模板/生产任务/拍照报工/工序自动流转 |
| quality | 质检清单/检查项/异常上报 |
| receivable | 应收/收款/超期提醒/欠款看板 |
| dashboard | 老板驾驶舱/项目进度看板/员工任务台 |
| config-lite | P1 — 模板 seed 预置 |
| activity | 操作日志 |

### 数据库（25张P0表）

| 模块 | 表 |
|------|----|
| core | organizations, departments, users, roles, user_roles, permissions, role_permissions, menus, role_menus（9张） |
| customer | customers（1张，含软删除） |
| project | projects, project_files（2张） |
| quotation | quotations（1张，不存派生字段） |
| approval-lite | approval_requests, approval_steps（2张） |
| production | production_templates, production_tasks, process_steps, process_feedbacks（4张） |
| quality | quality_checklist_templates, quality_checks, quality_check_items（3张） |
| receivable | receivables, payments（2张） |
| activity | activity_logs（1张） |

### P0 页面容器（24个）

本节只是页面容器摘要；完整 24 个 P0 页面容器以 docs/context/route_decisions.md 为准。

| 路由组 | 数量 | 核心页面 |
|--------|------|---------|
| (auth) | 1 | /login |
| (app) | 19 | 驾驶舱/看板/项目/客户/报价/审批/生产/质检/应收 |
| (worker) | 4 | 我的任务/拍照报工/质检填写 |

### 角色（9个）

admin, boss, project_manager, designer, workshop_leader, worker, qc_inspector, installer, finance

### 明确不做

- 微服务 / 主从数据库 / Kubernetes
- SaaS 多租户 / 插件市场
- 复杂 BPMN 流程引擎
- 完整低代码/无代码平台
- 自动排产 / 设备联网 / 工业数据采集
- 完整会计系统 / 发票税务
- 自动排板 / 复杂零料匹配
- 完整 CRM 销售漏斗
- 原生 App / 小程序
- 用户/角色/菜单 CRUD 管理页面（seed 预置）
- 工序/质检模板管理 UI（seed 预置）
- 通知中心 / 全局搜索

### P1/P2 暂缓

| 项目 | 优先级 |
|------|--------|
| quotation_items | P1 |
| config_dashboard_cards | P1 |
| materials | P1 |
| warehouse 角色 | P1 |
| /admin/* | P1 |
| /production/templates/* | P1 |
| /quality/templates/* | P1 |
| /quality/my-checks | P1 |
| /settings | P2 |
| PWA 配置 | P2 |

---

## 三、技术架构

| 项目 | 选型 |
|------|------|
| 代码组织 | Monorepo (pnpm + turborepo) |
| 架构 | 模块化单体 |
| 前端 | Next.js App Router + React + Tailwind CSS + shadcn/ui |
| 后端 | NestJS |
| 数据库 | PostgreSQL 16 |
| ORM | Prisma (schema 单文件) |
| 认证 | JWT Bearer Token |
| 环境 | Docker Compose |
| 终端 | 响应式 Web (mobile-first)，不做原生 App |
| 主键 | UUID (cuid2) |
| 金额 | Decimal(12,2)，API 全部 string 传输 |
| 软删除 | projects, customers, quotations |
| JSONB | customData / stepsConfig / photos / items / detail |

### 关键 ADR

| # | 决策 | 说明 |
|---|------|------|
| ADR-001 | Monorepo + 模块化单体 | pnpm + turborepo |
| ADR-003 | Prisma Schema 单文件 | 集中在 packages/database/prisma/schema.prisma |
| ADR-005 | 不做独立 workflow 引擎 | 工序流转内嵌 production 模块 |
| ADR-007 | 响应式 Web 优先 | mobile-first + PWA 增强 |
| ADR-009 | UUID (cuid2) 主键 | 不暴露自增ID |
| ADR-010 | JSONB 仅用于非标扩展 | 核心字段独立列 |
| ADR-011 | 垂直切片策略 | Day 1-3 骨架 → Day 4-11 模块 → Day 12-14 打磨 |

详见 docs/context/technical_decisions.md。

---

## 四、模块划分

```
apps/api/     — NestJS（10 模块按 domain 组织）
apps/web/     — Next.js App Router
  ├── (auth)/     — AuthLayout：登录
  ├── (app)/      — AppLayout：侧边栏+顶栏，PC主战场
  └── (worker)/   — MobileWorkerLayout：底部三Tab，移动端工人专用
packages/database/   — Prisma schema + PrismaService
packages/shared/     — 纯 TS 类型/枚举/常量
```

---

## 五、数据模型摘要

### 全局约定

- 主键: UUID (cuid2)
- 时间戳: 每表 createdAt + updatedAt（activity_logs 仅 createdAt）
- 软删除: projects, customers, quotations（deletedAt）
- 金额: Decimal(12,2)，不存储派生计算字段
- JSONB: customers.customData, projects.customData, production_templates.stepsConfig, process_feedbacks.photos, quality_checklist_templates.items, quality_check_items.photoUrls, activity_logs.detail

### 关键状态枚举

**项目 (projects.status):** draft → quoting → pending_approval → approved/rejected → in_production → qa → installing → delivered → closed

**工序 (process_steps.status):** pending → ready → in_progress → done / skipped

**任务 (production_tasks.status):** todo → in_progress → done / cancelled

**报价 (quotations.status):** draft → pending_approval → approved / rejected

**审批 (approval_requests.status):** pending → approved / rejected / cancelled

**收款 (receivables.status — DB 级):** unpaid / partial / paid（overdue 查询时计算）

**质检 (quality_checks.status):** pending → in_progress → passed / failed

### 关键决策

- 派生计算字段不存 DB（totalCost/estimatedProfit/profitMargin/unpaidAmount）
- overdue 不入库（isOverdue = dueDate < now() AND status != 'paid'）
- Approval Lite：仅1-2步审批，不做撤回/会签/或签
- 工序实例化：模板 JSONB → process_steps 行
- assignedToId 创建时为 null，workshop_leader 通过 AssignStep 分派
- feedbackType: start / completion / abnormality
- quality_checks.processStepId 可选 FK

完整表定义详见 docs/context/schema_decisions.md。

---

## 六、API / Service 摘要

### 全局规范

- Base URL: /api/v1/
- 认证: JWT Bearer Token
- 响应格式: { code, data, message, timestamp }
- 分页格式: { items, total, page, pageSize, totalPages }
- 错误码: 0=成功, 40001=参数错误, 40100=未认证, 40300=无权限, 40400=不存在, 40900=业务冲突, 50000=服务器错误
- 金额全部 string 传输
- 文件上传: multipart/form-data（三段式：校验→保存文件→事务→补偿清理）

### 模块 API 概览

| 模块 | 端点数 | 核心端点 |
|------|--------|---------|
| Auth | 5 | POST /auth/login, GET /auth/me |
| Core (管理) | P1 | users / roles / departments / menus CRUD — MVP 不进入 Day 1-14，通过 seed 预置 |
| Customer | 5 | CRUD /customers |
| Project | 8 | CRUD /projects, POST /files |
| Quotation | 6 | CRUD /quotations, POST submit |
| Approval | 5 | GET pending/detail, POST approve/reject（无 cancel） |
| Production | ~15 | GET my-steps, POST start/complete/abnormality/skip, PUT assign |
| Quality | ~10 | CRUD checks, PUT items, POST complete |
| Receivable | 6 | CRUD receivables, POST payments |
| Dashboard | 3 | GET /boss, /project-board, /my-tasks-summary |
| Activity | 2 | GET /activity-logs（只读） |

### 核心事务

- **ApprovalService.approve/reject** — 同一 transaction 更新: approval_requests + steps + 业务表(quotation/project) + activity_logs
- **ProductionService.completeStep** — 同一 transaction: 更新 step + 创建 feedback + autoFlow(下一步 ready / task done / project qa) + activity_logs
- **PaymentService.registerPayment** — 同一 transaction: INSERT payment + UPDATE paidAmount + 重算 status + activity_logs
- **并发保护** — startStep/completeStep/skipStep 使用条件 updateMany WHERE status=预期值；count=0 → 409

### 权限矩阵（简化）

| 模块 | admin | boss | PM | finance | leader | worker | designer | QC | installer |
|------|-------|------|-----|---------|--------|--------|----------|-----|-----------|
| core管理 | CUD | R | - | - | - | - | - | - | - |
| customer | CUD | R | CRUD | R | - | - | - | - | - |
| project | CUD | R | CRUD | R | R | - | R | - | - |
| quotation | CUD | R | CRUD | CRUD | - | - | - | - | - |
| approval | ✓ | ✓ | - | - | - | - | - | - | - |
| production管理 | CUD | R | CRUD | - | CRUD | - | - | - | - |
| production操作 | ✓ | - | ✓ | - | ✓ | ✓ | ✓ | ✓ | ✓ |
| quality | CUD | R | CRUD | - | - | - | - | CRUD | - |
| receivable | R | R | - | CRUD | - | - | - | - | - |

完整端点详见 docs/context/api_decisions.md。

---

## 七、页面路由摘要

### 路由组

| 路由组 | Layout | 使用者 |
|--------|--------|--------|
| (auth) | AuthLayout（居中卡片） | 未登录 |
| (app) | AppLayout（侧边栏+顶栏） | PC/平板，全部角色 |
| (worker) | MobileWorkerLayout（底部三Tab） | worker/designer/installer |

### P0 页面

| # | 路由 | 路由组 | 终端 | 亮点 |
|---|------|--------|------|------|
| 1 | /login | (auth) | Both | - |
| 2 | /dashboard/boss | (app) | PC | #2 |
| 3 | /dashboard/project-board | (app) | Both | #3 |
| 4 | /projects（列表+新建+详情） | (app) | PC | - |
| 5 | /customers（列表+详情） | (app) | PC | - |
| 6 | /quotations（列表+新建+详情） | (app) | PC | - |
| 7 | /approvals/pending + /[id] | (app) | Both | - |
| 8 | /production/tasks（列表+新建+详情） | (app) | PC | - |
| 9 | /production/my-tasks | (worker) | M | #4 |
| 10 | /production/steps/[id] | (worker) | M | #1 |
| 11 | /quality/checks（列表+新建+详情+items） | (app) | Both | - |
| 12 | /receivables（看板+详情） | (app) | PC | #5 |

### 内嵌能力（不做独立路由）

- AssignStep 内嵌于 /production/tasks/[id]
- 回款 Dialog 内嵌于 /receivables
- 快速新建客户 Dialog 内嵌于 /projects/new
- 文件列表+时间线内嵌于 /projects/[id]
- 检查项入口内嵌于 /quality/checks/[id]

完整路由树详见 docs/context/route_decisions.md。

---

## 八、14天开发计划摘要

| 天 | 主题 | Must数 | 关键里程碑 |
|----|------|--------|-----------|
| D1 | 脚手架 + 数据库 | 11 | 25张表 + API + Web 跑通 |
| D2 | Core 后端（Auth + Seed） | 6 | 9角色可登录 |
| D3 | Core 前端 + 布局 + Seed-Demo | 11 | Walking Skeleton 可运行 |
| D4 | Customer + Project（缩验收） | 9 | 项目 CRUD + 文件上传 |
| D5 | Quotation | 8 | 报价+派生计算+提交审批 |
| D6 | Approval Lite | 7 | 审批事务+状态联动 |
| D7 | Production 后端（最小闭环） | 8 | createTask+assign+start+complete+autoFlow + my-tasks-summary |
| D8 | Production PC 前端 + 移动端组件 | 7 | PhotoCapture/PhotoGrid/image-compress 就绪 |
| D9 | ★ 移动端亮点 #1#4 | 13 | 不可延期 |
| D10 | Receivable + Quality 最小版 | 13 | 应收看板 + 质检闭环 |
| D11 | Dashboard 亮点 #2#3 | 8 | 驾驶舱+看板 |
| D12 | Demo 数据完善 + 全角色走查 | 10 | 1-2个完整闭环项目 |
| D13 | 全链路调试 + Bug 修复 | 9 | 无阻断bug |
| D14 | 演示准备 + 最终验证 | 7 | 硬死线 |

### 砍功能规则

**不能砍（演示底线）：** 登录、项目、报价、审批、生产任务生成、分派负责人、移动端我的任务、拍照报工、下一道工序自动 ready、老板驾驶舱、应收看板

**可砍（P1/P2后移）：** 用户/角色/菜单 CRUD UI、模板管理 UI、skipStep、abnormality 照片、approvals/my-requests、图表组件

详见 docs/context/walking_skeleton.md。

---

## 九、风险摘要

共 27 项风险：🔴 7 项 | 🔶 14 项 | 🟢 6 项

### 高风险（7项）

| # | 风险 | 缓解 |
|---|------|------|
| R-01 | Prisma 复杂关系 + 事务 | Day 1 validate + Day 6/7 显式 $transaction + Day 13 专项测试 |
| R-03 | 文件上传三段式 | try/catch + fs.unlink 补偿，MVP 不做后端缩略图 |
| R-06 | autoFlow 边界遗漏 | Day 7 手动测 5 种边界用例 |
| R-10 | Day 9 移动端单点瓶颈 | Day 7-8 优先保证，Day 9 不可延期 |
| R-17 | 项目/报价状态不同步 | 同一 transaction + 条件 UPDATE |
| R-23 | 演示环境问题 | Fallback: 本地PG → 视频 → 截图 |
| R-27 | MVP 范围膨胀 | 严格执行 Must/Should/Can Cut，每日 review |

详见 docs/context/risk_register.md。

---

## 十、MVP 不做 / P1-P2 后置事项

### 永久不做

- 微服务 / 主从数据库 / Kubernetes
- SaaS 多租户 / 插件市场
- 复杂 BPMN 流程引擎
- 完整低代码/无代码平台
- 自动排产 / 设备联网 / 工业数据采集
- 完整会计系统 / 发票税务
- 自动排板 / 复杂零料匹配
- 完整 CRM 销售漏斗
- 原生 App / 小程序
- 通知中心 / 全局搜索

### MVP 不做但 P1/P2 可做

| 事项 | 优先级 | 说明 |
|------|--------|------|
| 用户/角色/菜单 CRUD 管理页面 | P1 | seed 预置替代 |
| 工序模板管理 UI | P1 | seed 预置 3 个模板 |
| 质检模板管理 UI | P1 | seed 预置 1 个模板 |
| /admin/* | P1 | 管理员页面 |
| /quality/my-checks | P1 | 待补充 API |
| quotation_items 表 | P1 | 报价明细行 |
| config_dashboard_cards 表 | P1 | 看板卡片配置 |
| materials 表 / warehouse 角色 | P1 | 零料/库存 |
| Approval Lite 撤回 | P1 | MVP 仅 approve/reject |
| 图表组件 (recharts) | P1 | P0 纯数字替代 |
| /settings | P2 | 个人设置 |
| PWA 配置 | P2 | ADR-008 后置 |

---

## 十一、Seed 数据要求

**工序模板（3个）：** 普通标识牌(10步) / 发光字(10步) / 导视系统(8步)

**质检模板（1个）：** 通用标识质检(6项：文字/尺寸/颜色/灯光/包装/安装)

**Demo 数据（seed-demo）：** 3-5客户 + 5-8项目 + 1-2完整闭环 + 报价/任务/应收/质检数据

seed 模板详细 JSON 定义见 docs/context/route_decisions.md。

---

## 十二、Superpowers 工作流

1. **Spec 通过 →** invoke writing-plans → 产出 `docs/superpowers/plans/2026-06-03-day1-scaffold.md`
2. **Plan 通过 →** invoke subagent-driven-development (or executing-plans) → 开始 Day 1 代码
3. **每日结尾 →** verification-before-completion
4. **全部完成 →** finishing-a-development-branch

---

## 附录A：设计期产出物清单

| # | 文件 | 内容 | 行数 | 版本 |
|---|------|------|------|------|
| 1 | docs/context/project_context_current.md | 项目总上下文 | ~70 | v1 |
| 2 | docs/context/technical_decisions.md | 11 项 ADR | ~90 | v1 |
| 3 | docs/context/schema_decisions.md | 数据库设计（25 张 P0 表） | 421 | v3 |
| 4 | docs/context/api_decisions.md | API + Service 层设计 | 732 | v4 |
| 5 | docs/context/route_decisions.md | 路由 + 组件树 + PC/移动端 | 600 | v3 |
| 6 | docs/context/walking_skeleton.md | 14 天开发计划 | 577 | v3 |
| 7 | docs/context/risk_register.md | 27 项风险 | 378 | v2 |
| 8 | docs/context/claude_handoff_current.md | 交接文档 | ~70 | v6 |
| 9 | docs/superpowers/specs/2026-06-03-zhisheng-mvp-design.md | 完整设计规格（本文） | ~390 | v1.1 |

---

## 附录B：设计期完成状态

| 节 | 状态 | 备注 |
|----|------|------|
| 第一节：总体架构与模块划分 | ✅ 完成 | 10模块、8点修订、ADR-001~011 |
| 第二节：数据模型设计 | ✅ 完成 | 25 张 P0 表、JSONB 策略、状态枚举、事务规则 |
| 第三节：API 设计与 Service 层 | ✅ 完成 | ~80 端点、权限矩阵、并发保护、文件上传三段式 |
| 第四节：页面路由与组件树 | ✅ 完成 | 3 种路由组、24 个 P0 页面容器、MobileWorkerLayout |
| 第五节：Walking Skeleton 14 天计划 | ✅ 完成 | Must/Should/Can Cut 三级、砍功能规则 |
| 第六节：风险登记册 | ✅ 完成 | 27 项风险（7 高 / 14 中 / 6 低） |

---

## 附录C：已确认关键约束

1. 25 张 P0 表，不新增
2. 9 个预置角色，warehouse → P1
3. 派生计算字段不存数据库
4. overdue 不入库，查询时计算
5. 工序状态：pending → ready → in_progress → done / skipped
6. Approval Lite 不做撤回、会签、或签
7. 文件上传三段式（校验→保存文件→事务→补偿清理）
8. Core 管理 API 为 P1，MVP 通过 seed 预置
9. 模板管理 UI 为 P1，MVP 用 seed 预置模板
10. 移动端底线：任务 + 报工 + 我的

---

## 附录D：下一步（非设计内容）

1. invoke writing-plans → 产出 `docs/superpowers/plans/2026-06-03-day1-scaffold.md`
2. 审查 plan 后 → invoke subagent-driven-development / executing-plans
3. 按 Day 1 任务执行
4. 每日结尾 → verification-before-completion

---

> **此 spec 是 docs/context/ 的汇总版，不是替代版。**
> 所有详细字段定义、API 端点、Service 逻辑、页面交互、风险缓解措施，以 docs/context/ 下各文件为准。