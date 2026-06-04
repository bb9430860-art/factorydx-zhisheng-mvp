# Walking Skeleton 14 天开发计划

> 最后更新: 2026-06-03 | 版本: v3（定稿）
> 策略: ADR-011 垂直切片（方案C）| 1人 + Claude Code | 8h/天
> 任务分级: 🔴 Must Have | 🟡 Should Have | ⚪ Can Cut
> 依赖: schema_decisions.md v3 | api_decisions.md v3 | route_decisions.md v3

---

## 〇、进度落后时的砍功能规则

### 不能砍（演示底线）

| 能力 | 理由 |
|------|------|
| 登录 + JWT | 无认证系统无法演示 |
| 项目 CRUD | 业务入口 |
| 报价 CRUD + 提交审批 | 报价→审批闭环 |
| 审批通过/驳回（quotation） | 老板决策中心 |
| 生产任务创建（模板实例化） | 生产起点 |
| 分派负责人（AssignStep） | 不分派工人看不到任务 |
| ★ 移动端我的任务 + 拍照报工 | **亮点 #1 #4，核心卖点** |
| 工序自动流转（done→下一步 ready） | 差异化能力 |
| 老板驾驶舱 | **亮点 #2** |
| 应收看板 | **亮点 #5** |

### 可砍（P1/P2 后移）

| 能力 | 砍后影响 |
|------|---------|
| 用户/角色/菜单 CRUD 管理 UI | seed 预置即可 |
| 客户详情复杂信息 | 列表页够用 |
| 项目文件管理完整 UI | 基础上传即满足 |
| 质检模板 CRUD UI | seed 预置 1 个模板 |
| 工序模板 CRUD UI | seed 预置 3 个模板 |
| skipStep | 管理员可手动改 DB（极端） |
| abnormality 照片上传 | 可先只写文字异常 |
| approvals/my-requests 页面 | 提交者可从 quotation 详情看状态 |
| 图表组件（recharts） | 驾驶舱用纯数字替代 |
| /quality/my-checks | 质检员通过 /quality/checks 查看 |
| /settings | 密码修改可放头像下拉 |
| 通知中心 / 全局搜索 | 不做 |

---

## Day 1 — 脚手架 + 数据库

### 🔴 Must Have

| # | 任务 | 产出 | 验证 |
|---|------|------|------|
| 1.1 | 初始化 pnpm workspace + turbo.json | 根配置 | `pnpm install` |
| 1.2 | 创建 packages 目录 | `packages/database`, `packages/shared`, `apps/api`, `apps/web` | 目录完整 |
| 1.3 | NestJS 脚手架 + health check | `apps/api/` | `curl :3001/api/health` |
| 1.4 | Next.js 脚手架（App Router + Tailwind + shadcn/ui init） | `apps/web/` | `curl :3000` |
| 1.5 | Docker Compose（PostgreSQL 16） | `docker-compose.yml` | `psql` 可连接 |
| 1.6 | 编写完整 `schema.prisma`（25 张 P0 表） | `packages/database/prisma/schema.prisma` | `prisma validate` |
| 1.7 | 首次 migration | `prisma/migrations/001_init` | migration 成功 |
| 1.8 | PrismaModule + PrismaService | `packages/database/src/` | NestJS 可注入 |
| 1.9 | shared 包初始化（枚举 + 常量） | `packages/shared/src/` | 两端可 import |
| 1.10 | 全局响应拦截器 `{code, data, message, timestamp}` | `TransformInterceptor` | 响应统一 |
| 1.11 | 全局异常过滤器 | `HttpExceptionFilter` | 错误统一 |

### 🟡 Should Have

| # | 任务 |
|---|------|
| — | 全部 Must |

### ⚪ Can Cut

| # | 任务 |
|---|------|
| — | |

**验收：** `pnpm dev` 启动 API + Web，PostgreSQL 运行，25 张表创建成功，API 响应格式统一。

---

## Day 2 — Core 后端（最小聚焦）

> ★ 决策：MVP 不做用户/角色/菜单/部门 CRUD 管理 API。全部通过 seed 预置。admin 管理页面全部 P1。

### 🔴 Must Have

| # | 任务 | 产出 | 验证 |
|---|------|------|------|
| 2.1 | JWT 认证：login + JWT 签发 + JwtStrategy | `AuthModule`, `AuthService` | POST /auth/login → token |
| 2.2 | GET /auth/me（user + roles + permissions + menus） | `AuthController.me` | 带 token 返回完整信息 |
| 2.3 | JWT Guard（全局） | `JwtAuthGuard` | 未带 token → 401 |
| 2.4 | Permissions Guard（@RequirePermissions） | `PermissionsGuard` | 无权限 → 403 |
| 2.5 | **seed-dev 脚本**：组织 + 部门(5个) + 9 角色 + 9 用户 + 权限点 + 菜单(树形) + role_permissions + role_menus | `prisma/seed-dev.ts` | seed 后可登录 |
| 2.6 | 预置 9 个测试用户（密码统一 123456） | seed-dev | 每个角色可登录 |

### 🟡 Should Have

| # | 任务 |
|---|------|
| 2.7 | PUT /auth/password |
| 2.8 | POST /auth/refresh |

### ⚪ Can Cut（→ P1）

| # | 任务 |
|---|------|
| 2.9 | 用户 CRUD API |
| 2.10 | 角色 CRUD + 角色权限分配 API |
| 2.11 | 菜单 CRUD API |
| 2.12 | 部门 CRUD API |
| 2.13 | 组织 CRUD API |

**验收：** 9 角色用户可登录，/auth/me 返回正确菜单树 + 权限列表，JWT Guard + Permissions Guard 生效。

---

## Day 3 — Core 前端 + Seed-Demo + 布局

### 🔴 Must Have

| # | 任务 | 产出 | 验证 |
|---|------|------|------|
| 3.1 | api-client 封装（fetch + JWT 自动注入 + 401→登录页） | `lib/api-client.ts` | 自动带 token |
| 3.2 | AuthStore（React Context 或 zustand） | `stores/auth-store.ts` | 存 user/roles/permissions |
| 3.3 | 登录页 | `(auth)/login/page.tsx` | 登录→跳转 |
| 3.4 | AppLayout（Sidebar + TopBar + ContentArea） | `(app)/layout.tsx` | 侧栏+顶栏 |
| 3.5 | Sidebar（★ 按 /auth/me 返回的 menus 渲染） | `sidebar.tsx` | 9 角色菜单不同 |
| 3.6 | TopBar（面包屑 + 头像下拉 + 登出） | `top-bar.tsx` | |
| 3.7 | MobileWorkerLayout（★ 底部三 Tab） | `(worker)/layout.tsx` | 任务/报工/我的 |
| 3.8 | BottomNav 组件（路由切换 + 当前高亮） | `bottom-nav.tsx` | |
| 3.9 | **seed-demo 脚本（启动）**：客户 + 项目 + 工序模板 + 质检模板 骨架 | `prisma/seed-demo.ts` | 模板数据到位 |
| 3.10 | seed-demo 预置 3 个工序模板 + 1 个质检模板 | seed-demo | 创建任务时可选用 |
| 3.11 | `scripts`：`pnpm db:reset`（migration reset）+ `pnpm db:seed:dev` + `pnpm db:seed:demo` | package.json scripts | 一键重建 |

### 🟡 Should Have

| # | 任务 |
|---|------|
| 3.12 | 共享组件：StatusBadge, StatCard, EmptyState, AmountDisplay |
| 3.13 | (worker) 路由组 placeholder 页面 |

### ⚪ Can Cut

| # | 任务 |
|---|------|
| 3.14 | 复杂空状态插画 |

**验收：** 全部角色可登录看到不同菜单，(worker) 路由组显示底部三 Tab，seed-demo 骨架可用。**Walking Skeleton 可运行。**

---

## Day 4 — Customer + Project（★ 缩小验收范围）

### 🔴 Must Have

| # | 任务 | 产出 | 验证 |
|---|------|------|------|
| 4.1 | Customer API：列表 + 创建 + 详情 | `CustomersController` | GET/POST/GET :id |
| 4.2 | Customer 软删除 | Service | deletedAt |
| 4.3 | Project API：列表 + 创建 + 详情 | `ProjectsController` | GET/POST/GET :id |
| 4.4 | Project 状态变更 PATCH + 状态机 | `PATCH /projects/:id/status` | 合法流转 |
| 4.5 | Project 文件基础上传（三段式） | `POST /projects/:id/files` | |
| 4.6 | 客户列表页 | `/customers/page.tsx` | DataTable |
| 4.7 | 新建项目页（★ 内嵌快速新建客户 Dialog） | `/projects/new/page.tsx` | 客户选择器+新建弹窗 |
| 4.8 | 项目列表页 | `/projects/page.tsx` | 筛选/分页 |
| 4.9 | 项目详情页（信息+状态+文件列表+基础时间线） | `/projects/[id]/page.tsx` | 文件上传+时间线 |

### 🟡 Should Have

| # | 任务 |
|---|------|
| 4.10 | 客户详情页（含关联项目列表） |
| 4.11 | 项目编辑页 |
| 4.12 | 项目文件删除 |

### ⚪ Can Cut

| # | 任务 |
|---|------|
| 4.13 | 客户编辑页 |
| 4.14 | 复杂文件管理（文件夹/批量上传/预览） |

**验收：** 客户列表+创建 → 新建项目（含快速新建客户 Dialog）→ 项目详情基础文件+时间线。

---

## Day 5 — Quotation 垂直切片

### 🔴 Must Have

| # | 任务 | 产出 | 验证 |
|---|------|------|------|
| 5.1 | Quotation CRUD API | `QuotationsController` | POST/GET/PUT |
| 5.2 | 派生字段计算（Decimal → string） | `QuotationService.enrichWithCalculations` | 金额 string 返回 |
| 5.3 | quotedAmount=0 保护（profitMargin='0.00'） | Service | 不除零 |
| 5.4 | **submit 审批逻辑（★ 修正）**：校验 quotation.status='draft' → UPDATE quotation.status='pending_approval' → UPDATE project.status='pending_approval'（if 'quoting'）→ INSERT approval_requests → INSERT approval_steps → INSERT activity_logs | `POST /quotations/:id/submit` | 四表联动 |
| 5.5 | draft 状态保护（非 draft 不可编辑/删除/提交） | Service | |
| 5.6 | 报价列表页 | `/quotations/page.tsx` | DataTable |
| 5.7 | 新建报价页 | `/quotations/new/page.tsx` | 表单 |
| 5.8 | 报价详情页（成本分解+毛利+审批历史） | `/quotations/[id]/page.tsx` | 派生字段正确 |

### 🟡 Should Have

| # | 任务 |
|---|------|
| 5.9 | 报价编辑页（/quotations/[id]/edit） |
| 5.10 | 软删除 |

### ⚪ Can Cut

| # | 任务 |
|---|------|
| 5.11 | 报价单打印/导出 |

**验收：** 报价 CRUD + submit 审批（quotation+project+approval_requests+approval_steps+activity_logs 联动），金额 string 无精度丢失，profitMargin 正确计算。

---

## Day 6 — Approval Lite 垂直切片

### 🔴 Must Have

| # | 任务 | 产出 | 验证 |
|---|------|------|------|
| 6.1 | ApprovalService.approve（★ 事务：approval_requests + steps + quotation + project + activity_logs） | `ApprovalService` | 5 表事务 |
| 6.2 | ApprovalService.reject（★ 同上事务） | | |
| 6.3 | quotation 审批联动 project.status（approved↔approved / rejected↔rejected） | approve/reject 内 | 状态同步 |
| 6.4 | 待审批列表 API | `GET /approvals/pending` | |
| 6.5 | 审批详情 API | `GET /approvals/:id` | 步骤+业务摘要 |
| 6.6 | 待审批列表页 | `/approvals/pending/page.tsx` | 卡片列表 |
| 6.7 | 审批详情页（通过/驳回操作） | `/approvals/[id]/page.tsx` | 按钮操作 |

### 🟡 Should Have

| # | 任务 |
|---|------|
| 6.8 | delivery 审批逻辑（installing→delivered） |
| 6.9 | ApprovalCard + ApprovalActions 抽取为复用组件 |

### ⚪ Can Cut

| # | 任务 |
|---|------|
| 6.10 | /approvals/my-requests 页面 |
| 6.11 | abnormality / receivable_risk 审批实现 |

**验收：** 报价审批完整链路通过，事务原子性，project.status 同步。

---

## Day 7 — Production 后端（★ 最小闭环优先 + 补充 my-tasks-summary API）

### 🔴 Must Have（最小闭环）

| # | 任务 | 产出 | 验证 |
|---|------|------|------|
| 7.1 | 创建任务（模板实例化）：读 JSONB → 创建 steps，首步 ready，其余 pending，assignedToId=null | `ProductionService.createTaskFromTemplate` | steps 状态正确 |
| 7.2 | departmentCode → departmentId 映射 | Service | 匹配 departments.name |
| 7.3 | assignStep API（done/skipped 拒分派，允许覆盖） | `PUT /steps/:id/assign` | |
| 7.4 | **getMySteps**（★ 只查 ready+in_progress，pending 不出） | `GET /production/my-steps` | 过滤正确 |
| 7.5 | **startStep**（★ 条件更新：WHERE status='ready' + 事务） | `POST /steps/:id/start` | 409 防重复 |
| 7.6 | **completeStep**（★ 三段式：上传→事务→补偿 + autoFlow） | `POST /steps/:id/complete` | 流转正确 |
| 7.7 | **autoFlow 核心**：done → 下一步 pending→ready → 最后一步→task done→project qa | `ProductionService.autoFlow` | 流转正确 |
| 7.8 | **GET /dashboard/my-tasks-summary API**（★ 提前至 Day 7：inProgressCount / readyCount / overdueCount / todayCompletedCount） | `DashboardController` 或 `ProductionService` | Day 9 任务台依赖 |

### 🟡 Should Have

| # | 任务 |
|---|------|
| 7.9 | skipStep（条件更新 + 事务） |
| 7.10 | reportAbnormality（文字描述 + 创建 feedback） |
| 7.11 | 任务 CRUD 基础 API |
| 7.12 | 任务详情 API（含 steps） |
| 7.13 | feedbackType 写入（start/completion/abnormality） |

### ⚪ Can Cut

| # | 任务 |
|---|------|
| 7.14 | abnormality 照片上传（可 Day 9 补） |
| 7.15 | 文件补偿清理完整测试 |
| 7.16 | 模板 CRUD API |
| 7.17 | 复杂并发测试 |

**验收：** createTaskFromTemplate → assignStep → getMySteps → start → complete → autoFlow 跑通。my-tasks-summary API 返回正确统计数据。**生产最小闭环 + 任务台统计就绪。**

---

## Day 8 — Production PC 前端 + 移动端组件准备

### 🔴 Must Have

| # | 任务 | 产出 | 验证 |
|---|------|------|------|
| 8.1 | 任务列表页 | `/production/tasks/page.tsx` | 按状态筛选 |
| 8.2 | 新建任务页（选项目+选模板） | `/production/tasks/new/page.tsx` | 模板预览 |
| 8.3 | 任务详情页（★ 内嵌 AssignStep + 步骤时间线） | `/production/tasks/[id]/page.tsx` | 分派下拉 |
| 8.4 | AssignStep 组件（done/skipped 禁用） | `AssignStep` | 负责人可见 |
| 8.5 | **PhotoCapture 组件（★ Must：调相机/选相册）** | `PhotoCapture` | Day 9 依赖 |
| 8.6 | **PhotoGrid 组件（★ Must：缩略图网格+删除）** | `PhotoGrid` | Day 9 依赖 |
| 8.7 | **frontend image-compress（★ Must：1920px JPEG80）** | `use-image-compress` | Day 9 依赖 |

### 🟡 Should Have

| # | 任务 |
|---|------|
| 8.8 | StepTimeline 组件（状态颜色+时间） |
| 8.9 | FeedbackTimeline 组件 |

### ⚪ Can Cut

| # | 任务 |
|---|------|
| 8.10 | 复杂甘特图 |

**验收：** PC 端任务管理链路完整。PhotoCapture/PhotoGrid/image-compress 就绪，供 Day 9 使用。

---

## Day 9 — ★ 移动端亮点 #1 #4（核心日，不可延期）

### 🔴 Must Have

| # | 任务 | 产出 | 验证 |
|---|------|------|------|
| 9.1 | (worker)/production/my-tasks 页面 | 页面 | 底部导航显示 |
| 9.2 | 顶部统计卡片（调用 GET /dashboard/my-tasks-summary，Day 7 已提供） | StatCard 三连 | 数字正确 |
| 9.3 | TaskCard 组件（进行中/可开始 分区 + 红/绿色左边框） | `TaskCard` | |
| 9.4 | 「▶ 开始工作」乐观更新（按钮→POST /start→卡片移到"进行中"） | 交互 | |
| 9.5 | 「📸 完工报工」→ 跳转 steps/[id] | 路由 | |
| 9.6 | React Query 30s 轮询 | `refetchInterval` | |
| 9.7 | (worker)/production/steps/[id] 页面 | 页面 | 底部导航显示 |
| 9.8 | 状态机渲染（ready→开始按钮 / in_progress→拍照区 / done→确认） | StepDetail | 三种 UI |
| 9.9 | 拍照区 + 图片压缩 + 预览 + 删除（最多5张）— 使用 Day 8 组件 | PhotoCapture 集成 | |
| 9.10 | requirePhoto 逻辑（无照片按钮不可点） | 校验 | |
| 9.11 | 「✅ 提交完工」→ multipart POST → toast → 跳转 my-tasks | 提交流程 | |
| 9.12 | 「⚠️ 上报异常」→ 底部 Sheet（强制描述） | Sheet | |
| 9.13 | 409 冲突 toast | 错误处理 | |

### 🟡 Should Have

| # | 任务 |
|---|------|
| 9.14 | 异常上报照片 |
| 9.15 | 逾期标记 + 排序置顶 |
| 9.16 | 底部三 Tab "报工"快捷跳转（取第一个 in_progress step） |

### ⚪ Can Cut

| # | 任务 |
|---|------|
| 9.17 | "我的" Tab 今日统计面板 |

**验收：★ 手机端完整报工闭环：任务列表→开始→拍照→提交→下一步 ready→刷新可见。不可延期。**

---

## Day 10 — Receivable + Quality 最小版

### 🔴 Must Have — Receivable 优先（老板痛点强）

| # | 任务 | 产出 | 验证 |
|---|------|------|------|
| 10.1 | 应收 CRUD API | `ReceivableController` | POST/GET |
| 10.2 | 回款登记 API（★ 事务） | `POST /receivables/:id/payments` | paidAmount 更新 |
| 10.3 | overdue 计算（isOverdue + displayStatus，不写 DB） | Service | DTO 正确 |
| 10.4 | 应收看板页（★ 亮点 #5） | `/receivables/page.tsx` | 欠款排行+超期提醒 |
| 10.5 | 回款登记 Dialog（内嵌） | `PaymentDialog` | 弹窗表单 |
| 10.6 | 应收详情页（含回款列表） | `/receivables/[id]/page.tsx` | |

### 🔴 Must Have — Quality 最小版

| # | 任务 | 产出 | 验证 |
|---|------|------|------|
| 10.7 | 质检 CRUD API（创建/详情/填写/完成） | `QualityController` | |
| 10.8 | 创建质检（模板实例化→items） | `POST /quality/checks` | |
| 10.9 | 填写检查项（pass/fail/na + 基础照片） | `PUT .../items/:itemId` | |
| 10.10 | 完成质检（passed→project qa→installing；failed→不推进） | `POST .../complete` | 状态正确 |
| 10.11 | **质检列表页（★ Must：质检员入口，极简版即可）** | `/quality/checks/page.tsx` | 列表+筛选骨架 |
| 10.12 | 质检详情页（检查项列表） | `/quality/checks/[id]/page.tsx` | |
| 10.13 | 检查项填写页（★ 移动端适配：大按钮48px） | `.../items/[itemId]/page.tsx` | |

### 🟡 Should Have

| # | 任务 |
|---|------|
| 10.14 | 应收列表 Rich 数据（关联项目+客户名） |
| 10.15 | 质检列表复杂筛选（按项目/状态） |
| 10.16 | 质检员移动端拍照优化 |
| 10.17 | DebtorRanking 组件 |

### ⚪ Can Cut

| # | 任务 |
|---|------|
| 10.18 | 质检模板 CRUD UI |
| 10.19 | 应收编辑 |
| 10.20 | /quality/my-checks（P1） |

**验收：** Receivable 看板（欠款排行+回款Dialog）；Quality 最小闭环（列表→详情→填写→完成→passed 推进）。

---

## Day 11 — Dashboard 亮点 #2 #3

### 🔴 Must Have

| # | 任务 | 产出 | 验证 |
|---|------|------|------|
| 11.1 | 老板驾驶舱聚合 API | `GET /dashboard/boss` | 数据正确 |
| 11.2 | 驾驶舱页面（StatCard 行 + 今日动态 + 应收风险 + 待审批 + 项目分布） | `/dashboard/boss/page.tsx` | 完整布局 |
| 11.3 | StatCard 可点击跳转 | 交互 | |
| 11.4 | 今日动态列表（轮询 30s，三种 feedbackType 图标） | RecentFeedbacks | 实时 |
| 11.5 | 应收风险卡片 + 快捷审批入口 | | |
| 11.6 | 项目进度看板 API | `GET /dashboard/project-board` | |
| 11.7 | 看板页面（★ 亮点 #3：水平多列 + 移动端横滑） | `/dashboard/project-board/page.tsx` | |
| 11.8 | KanbanColumn + ProjectCard（延期红色标记） | 复用组件 | |

### 🟡 Should Have

| # | 任务 |
|---|------|
| 11.9 | 驾驶舱柱状图（recharts） |
| 11.10 | 待审批快捷操作（不跳页 approve/reject） |

### ⚪ Can Cut

| # | 任务 |
|---|------|
| 11.11 | 柱状图 → P0 用纯数字替代 |
| 11.12 | 复杂图表交互 |

**验收：** 驾驶舱一页看全项目/应收/动态/审批。看板按状态分列横滑。

---

## Day 12 — Demo 数据完善 + 全角色走查

> 注意：seed-demo 从 Day 3 开始维护，Day 12 只做完善和校准。

### 🔴 Must Have

| # | 任务 | 产出 |
|---|------|------|
| 12.1 | seed-demo 完善：3-5 个演示客户 | 客户数据 |
| 12.2 | seed-demo 完善：5-8 个项目（覆盖不同状态） | 项目数据 |
| 12.3 | seed-demo 完善：1-2 个完整闭环项目（draft→生产→质检→安装→应收→回款） | 闭环数据 |
| 12.4 | seed-demo 完善：报价（含待审批/已审批/已驳回） | 报价数据 |
| 12.5 | seed-demo 完善：生产任务+步骤（各种状态） | 生产数据 |
| 12.6 | seed-demo 完善：应收+回款（含超期/部分/已付） | 财务数据 |
| 12.7 | seed-demo 完善：质检数据 | 质检数据 |
| 12.8 | 全角色登录走查：admin/boss/project_manager/worker/qc/finance/leader/installer/designer | 9 角色 |
| 12.9 | worker 手机端走查（★ 重点） | 报工闭环 |
| 12.10 | boss 驾驶舱+审批走查 | 决策链路 |

### 🟡 Should Have

| # | 任务 |
|---|------|
| 12.11 | 模拟逾期数据 |
| 12.12 | 模拟异常上报数据 |

**验收：** 9 角色登录正确，1-2 个完整项目闭环，worker 手机报工无缝。

---

## Day 13 — 全链路调试 + Bug 修复

### 🔴 Must Have

| # | 任务 |
|---|------|
| 13.1 | 全流程走通：项目→报价→审批→生产→报工→质检→安装→应收→回款→驾驶舱 |
| 13.2 | 工序流转边界：最后一步→task done→project qa |
| 13.3 | 并发测试：双击开始/完工 → 409 |
| 13.4 | 审批驳回后重新提交 |
| 13.5 | 质检 failed 后 project 不推进 |
| 13.6 | 移动端 375px 宽度检查 |
| 13.7 | 错误状态覆盖（401/403/409/500） |
| 13.8 | 金额格式化统一 |
| 13.9 | 状态颜色一致性 |

### 🟡 Should Have — 条件测试

| # | 任务 | 条件 |
|---|------|------|
| 13.10 | **skipStep 逻辑测试** | 仅当 Day 7 skipStep 已实现；否则不作为阻断项 |
| 13.11 | 文件上传失败补偿验证 | Day 7 补偿逻辑如已实现则测 |

### 🟡 Should Have

| # | 任务 |
|---|------|
| 13.12 | 加载骨架屏 |
| 13.13 | 空状态优雅展示 |

**验收：** 无阻断 bug，全流程通，移动端正常。

---

## Day 14 — 演示准备 + 最终验证

### 🔴 Must Have

| # | 任务 |
|---|------|
| 14.1 | 老板演示路径排练（5min） |
| 14.2 | 工人演示路径排练（3min） |
| 14.3 | 完整演示路径排练（10min 闭环） |
| 14.4 | `pnpm db:reset` 重建数据库 + `pnpm db:seed:demo` 灌入演示数据 |
| 14.5 | Docker Compose 一键启动验证（干净环境：`docker-compose down -v && docker-compose up -d && pnpm db:reset && pnpm db:seed:demo && pnpm dev`） |
| 14.6 | README.md（启动步骤 + 演示账号 + 演示路径） |
| 14.7 | 更新 claude_handoff_current.md + 归档 |

> **数据库重置命令：**
> - `pnpm db:reset` → `prisma migrate reset --force`（使用 migration reset，不用 db push）
> - `pnpm db:seed:demo` → `prisma db seed`（seed-demo 数据）
> - ❌ 不使用 `prisma db push --force-reset`

**Day 14 验收标准：**
- [ ] 干净环境一键启动成功
- [ ] 五大亮点全部可演示
- [ ] README 包含完整启动步骤
- [ ] **MVP 可交付演示！**

---

## 总节奏一览

```
Week 1                                    Week 2
Day1  脚手架+DB                           Day8  Production PC前端+移动端组件
Day2  Auth+Seed（缩小CRUD）                Day9  ★移动端亮点#1#4（不可延期）
Day3  Core前端+Seed-Demo+布局              Day10 Receivable+Quality最小版
Day4  Customer+Project（缩小验收）          Day11 Dashboard亮点#2#3
Day5  Quotation                           Day12 Demo数据完善+全角色走查
Day6  Approval Lite                       Day13 全链路调试+Bug修复
Day7  Production后端（最小闭环+summaryAPI） Day14 演示准备+最终验证
```

## 关键里程碑 + 追赶策略

| 里程碑 | 最晚日期 | 如果延迟 |
|--------|---------|---------|
| Walking Skeleton 可运行 | Day 3 | Day 4 必须追赶 |
| Production 最小闭环跑通 | Day 7 | Day 8 上午必须完成，压缩 PC 前端 |
| ★ 移动端报工闭环 | **Day 9** | 不可延期，砍 Day 10 非 Must 任务保证 |
| Dashboard 完成 | Day 11 | Day 12 缓冲 |
| Demo 数据可演示 | Day 12 | Day 13 缓冲 |
| **演示就绪** | **Day 14** | **硬死线** |

## 数据库脚本

```bash
# 开发环境（最小 seed）
pnpm db:reset                # prisma migrate reset --force
pnpm db:seed:dev             # 9角色用户+权限+菜单

# 演示环境（完整 Demo 数据）
pnpm db:seed:demo            # 客户+项目+模板+报价+审批+任务+应收+质检

# 一键重建演示环境
pnpm db:reset && pnpm db:seed:demo
```

---

## 附录：v3 修订对照

| # | v2 问题 | v3 修正 |
|---|---------|---------|
| 1 | GET /dashboard/my-tasks-summary 在 Day 11 Should Have | **提前到 Day 7 Must Have**（Day 9 任务台依赖） |
| 2 | PhotoCapture/PhotoGrid/image-compress 在 Day 8 Should Have | **提升为 Day 8 Must Have**（Day 9 拍照报工依赖） |
| 3 | Day 5 submit 描述有误（"创建 quotation"） | **修正**：submit 是更新已有 quotation.status='pending_approval' + 联动 project + 创建审批 |
| 4 | /quality/checks 列表页不在 Must Have | **提升为 Day 10 Must Have**（质检员入口，极简版即可） |
| 5 | Day 13 skipStep 测试无条件限制 | **改为条件测试**：仅当 Day 7 已实现 skipStep 时测试；否则不作为阻断项 |
| — | Day 7 增加 my-tasks-summary API | Must Have 7.8 |
| — | Day 8 移动端组件 Must | Must Have 8.5-8.7 |
| — | Day 10 质检列表 Must | Must Have 10.11 |