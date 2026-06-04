# API 设计与 Service 层决策

> 最后更新: 2026-06-03 | 版本: v4（定稿）
> 依赖: schema_decisions.md v3（25张P0表）| ADR 11项 | 角色 9个
>
> 以下为第三节 v3 定稿全文。

## 〇、全局约定

### 〇.1 基础规范

| 约定 | 值 |
|------|-----|
| Base URL | `/api/v1/` |
| 认证 | JWT Bearer Token，Header `Authorization: Bearer <token>` |
| Content-Type | `application/json`；文件上传 `multipart/form-data` |
| 响应格式 | `{ code, data, message, timestamp }` |
| 分页格式 | `{ items: T[], total, page, pageSize, totalPages }` |
| 错误码 | `0`=成功，`40001`=参数校验失败，`40100`=未认证，`40300`=无权限，`40400`=不存在，`40900`=业务冲突，`50000`=服务器错误 |
| 时间 | UTC，ISO 8601 |
| 金额 | 全部 `string` 传输（Decimal 序列化，不用 JS number） |

### 〇.2 统一响应结构

```typescript
// 成功
{ "code": 0, "data": { ... }, "message": "ok", "timestamp": "..." }

// 分页
{ "code": 0, "data": { "items": [...], "total": 150, "page": 1, "pageSize": 20, "totalPages": 8 }, "message": "ok", "timestamp": "..." }

// 错误
{ "code": 40001, "data": null, "message": "报价金额不能为空", "timestamp": "..." }
```

### 〇.3 分页

`?page=1&pageSize=20`（移动端 pageSize 默认 10）

---

## 一、Core — Auth

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | `/api/v1/auth/login` | 登录（loginId+password → JWT） | 否 |
| POST | `/api/v1/auth/logout` | 登出 | 是 |
| GET | `/api/v1/auth/me` | 当前用户 + roles + permissions + menus | 是 |
| PUT | `/api/v1/auth/password` | 修改密码 | 是 |
| POST | `/api/v1/auth/refresh` | 刷新 token | 是 |

### GET /auth/me 响应

```typescript
{
  user: { id, name, phone, loginId, avatar?, deptName?, status },
  roles: [{ code, name }],
  permissions: string[],        // ["project:create", "process:complete"]
  menus: MenuNode[]             // 按角色过滤后的树形菜单
}
```

---

## 二、Core — 组织/部门/用户/角色/菜单

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| **组织** | | | |
| GET | `/api/v1/organizations/:id` | 组织详情 | admin |
| PUT | `/api/v1/organizations/:id` | 编辑组织 | admin |
| **部门** | | | |
| GET | `/api/v1/departments` | 部门列表（树形） | admin, boss |
| GET | `/api/v1/departments/:id` | 部门详情 | admin, boss |
| POST | `/api/v1/departments` | 新增部门 | admin |
| PUT | `/api/v1/departments/:id` | 编辑部门 | admin |
| DELETE | `/api/v1/departments/:id` | 删除部门 | admin |
| **用户** | | | |
| GET | `/api/v1/users` | 用户列表（分页） | admin, boss |
| GET | `/api/v1/users/:id` | 用户详情 | admin, boss |
| POST | `/api/v1/users` | 新增用户 | admin |
| PUT | `/api/v1/users/:id` | 编辑用户 | admin |
| PATCH | `/api/v1/users/:id/status` | 启用/停用/锁定 | admin |
| PUT | `/api/v1/users/:id/roles` | 分配角色 | admin |
| **角色** | | | |
| GET | `/api/v1/roles` | 角色列表 | admin, boss |
| GET | `/api/v1/roles/:id/permissions` | 查看角色权限 | admin |
| PUT | `/api/v1/roles/:id/permissions` | 分配角色权限 | admin |
| **菜单** | | | |
| GET | `/api/v1/menus` | 完整菜单树 | admin |
| GET | `/api/v1/roles/:id/menus` | 查看角色菜单 | admin |
| PUT | `/api/v1/roles/:id/menus` | 分配角色菜单 | admin |

---

## 三、Customer

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/customers` | 客户列表 | project_manager, finance, boss |
| GET | `/api/v1/customers/:id` | 客户详情 | project_manager, finance, boss |
| POST | `/api/v1/customers` | 新增客户 | project_manager, admin |
| PUT | `/api/v1/customers/:id` | 编辑客户 | project_manager, admin |
| DELETE | `/api/v1/customers/:id` | 软删除 | admin |

查询：`?keyword=&type=&source=&page=1&pageSize=20`

---

## 四、Project

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/projects` | 项目列表 | project_manager, boss, finance |
| GET | `/api/v1/projects/:id` | 项目详情 | project_manager, boss, finance |
| POST | `/api/v1/projects` | 创建项目 | project_manager, admin |
| PUT | `/api/v1/projects/:id` | 编辑项目 | project_manager, admin |
| DELETE | `/api/v1/projects/:id` | 软删除 | admin |
| PATCH | `/api/v1/projects/:id/status` | 手动推进状态 | project_manager |
| **文件** | | | |
| GET | `/api/v1/projects/:id/files` | 文件列表 | project_manager, designer, boss |
| POST | `/api/v1/projects/:id/files` | 上传文件（multipart） | project_manager, designer |
| DELETE | `/api/v1/files/:fileId` | 删除文件 | project_manager, admin |

查询：`?customerId=&status=&keyword=&page=1&pageSize=20`

> 项目状态大部分由业务动作自动触发。PATCH 仅用于少数手动场景：quoting→pending_approval（条件：已有 quotation），in_production→qa（条件：所有 tasks done），delivered→closed。

---

## 五、Quotation

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/quotations` | 报价列表 | project_manager, finance, boss |
| GET | `/api/v1/quotations/:id` | 报价详情（含派生字段） | project_manager, finance, boss |
| POST | `/api/v1/quotations` | 创建报价 | project_manager, finance |
| PUT | `/api/v1/quotations/:id` | 编辑报价（仅 draft） | project_manager, finance |
| POST | `/api/v1/quotations/:id/submit` | 提交审批 | project_manager, finance |
| DELETE | `/api/v1/quotations/:id` | 软删除（仅 draft） | admin |

### quotation 详情响应 DTO

```typescript
{
  id, quotationNo, projectId, projectName,
  // 5 个原始金额（DB，Decimal→string）
  materialCost, laborEstimate, freightCost, outsourcingCost, quotedAmount,
  // 3 个派生字段（service 层 Decimal 实时计算）
  totalCost,                    // sum of 4 costs
  estimatedProfit,              // quotedAmount - totalCost
  profitMargin,                 // quotedAmount=0 → "0.00"，否则 (profit/quoted)*100
  // 审批
  status: 'draft'|'pending_approval'|'approved'|'rejected',
  approvedById?, approvedByName?, approvedAt?, rejectedReason?,
  createdAt, updatedAt
}
```

### submit 逻辑

```
POST /api/v1/quotations/:id/submit
前置: quotation.status='draft' AND quotedAmount > 0
  → UPDATE quotations SET status='pending_approval'
  → INSERT approval_requests(targetType='quotation')
  → INSERT approval_steps(stepOrder=1, approverId=boss)
  → IF project.status='quoting' → UPDATE projects SET status='pending_approval'
```

---

## 六、Approval Lite

> 不做撤回。端点仅保留 pending / my-requests / detail / approve / reject。

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/approvals/pending` | 我的待审批列表 | boss |
| GET | `/api/v1/approvals/my-requests` | 我提交的审批 | 所有登录用户 |
| GET | `/api/v1/approvals/:id` | 审批详情（含步骤+业务摘要） | 审批相关人 |
| POST | `/api/v1/approvals/:id/approve` | 审批通过 | boss |
| POST | `/api/v1/approvals/:id/reject` | 审批驳回 | boss |

### approve / reject 请求体

```typescript
{ comment?: string, stepId: string }
```

### 审批事务（联动 project.status，同一 transaction）

```
approve(requestId, stepId, approverId, comment):
  BEGIN TRANSACTION
  1. 校验 step.status='pending' AND approverId 匹配
  2. UPDATE approval_requests SET status='approved', decidedAt=now()
  3. UPDATE approval_steps SET status='approved', comment=:comment, actedAt=now()
  4. 按 targetType 同步业务表：

     quotation 审批通过：
       UPDATE quotations SET status='approved', approvedById, approvedAt
       IF projects.status='pending_approval' → UPDATE projects SET status='approved'

     quotation 审批驳回：
       UPDATE quotations SET status='rejected', rejectedReason=:comment
       IF projects.status='pending_approval' → UPDATE projects SET status='rejected'

     delivery 审批通过：
       IF projects.status='installing' → UPDATE projects SET status='delivered'

     abnormality / receivable_risk：
       作为 targetType 预留。MVP 先完整实现 quotation 审批。
       abnormality 后续需给 process_feedbacks 增加处理状态字段。

  5. INSERT INTO activity_logs
  COMMIT
```

---

## 七、Production ★ 最高优先级

### 7.1 端点（list/create/detail/edit/delete 全部拆开）

| 方法 | 路径 | 说明 | 权限 | 移动端 |
|------|------|------|------|--------|
| **模板** | | | | |
| GET | `/api/v1/production/templates` | 模板列表 | project_manager, workshop_leader, boss | |
| GET | `/api/v1/production/templates/:id` | 模板详情 | project_manager, workshop_leader | |
| POST | `/api/v1/production/templates` | 创建模板 | project_manager, admin | |
| PUT | `/api/v1/production/templates/:id` | 编辑模板 | project_manager, admin | |
| DELETE | `/api/v1/production/templates/:id` | 删除模板 | project_manager, admin | |
| **任务** | | | | |
| GET | `/api/v1/production/tasks` | 任务列表 | project_manager, workshop_leader, boss | |
| GET | `/api/v1/production/tasks/:id` | 任务详情 | project_manager, workshop_leader, worker | |
| POST | `/api/v1/production/tasks` | 创建任务（模板实例化） | project_manager, workshop_leader | |
| PATCH | `/api/v1/production/tasks/:id/status` | 变更任务状态 | project_manager, workshop_leader | |
| DELETE | `/api/v1/production/tasks/:id` | 删除任务 | project_manager, admin | |
| **步骤** | | | | |
| GET | `/api/v1/production/my-steps` | **我的任务** | worker, designer, installer, qc_inspector | ★ |
| GET | `/api/v1/production/steps/:id` | 工序详情 | 相关人员 | ★ |
| PUT | `/api/v1/production/steps/:id/assign` | 分派负责人 | workshop_leader | |
| POST | `/api/v1/production/steps/:id/start` | **开始工作** | worker, designer, installer | ★ |
| POST | `/api/v1/production/steps/:id/complete` | **完工报工**（multipart） | worker, designer, installer | ★ |
| POST | `/api/v1/production/steps/:id/abnormality` | **异常上报**（multipart） | worker, designer, installer | ★ |
| POST | `/api/v1/production/steps/:id/skip` | 跳过工序 | project_manager, workshop_leader | |

### 7.2 创建任务（模板实例化）

```
POST /api/v1/production/tasks
请求体: { projectId, templateId, name?, plannedStartDate?, plannedEndDate? }

1. 读取 production_templates.stepsConfig (JSONB)
2. 创建 production_tasks（status='todo'）
3. 遍历 stepsConfig，逐条创建 process_steps：
   - stepOrder, name, requirePhoto, estimatedHours（从 JSONB）
   - departmentId: departmentCode → departments.name 映射
   - status: stepOrder=1 ? 'ready' : 'pending'
   - assignedToId: null  ← 全部初始不分配
4. 写入 activity_logs

重要：所有步骤 assignedToId = null。
workshop_leader 必须调用 assignStep 为每步分派负责人，
否则即使 status='ready' 也不会出现在任何工人"我的任务"。
```

### 7.3 分派负责人（允许重新分派，有限制）

```
PUT /api/v1/production/steps/:id/assign
请求体: { assignedToId: string }
权限: workshop_leader

规则：
  1. 如果 step.status IN ('done', 'skipped') → 409 "已完成/已跳过的工序不允许重新分派"
  2. 否则允许分派（覆盖已有 assignedToId 也允许）
  3. 如果覆盖已有 assignedToId（新旧不同，且旧值非 null）→ 必须在 activity_logs 记录"工序重新分派：旧负责人X → 新负责人Y"
  4. UPDATE process_steps SET assignedToId = :assignedToId
  5. 新负责人在"我的任务"中刷新可见（如果 status='ready' 或 'in_progress'）
```

### 7.4 我的任务（手机端）

```
GET /api/v1/production/my-steps?status=ready,in_progress&page=1&pageSize=10

查询条件：
  WHERE assignedToId = currentUserId
    AND status IN ('ready', 'in_progress')
    AND assignedToId IS NOT NULL

排序: in_progress → ready → stepOrder ASC

响应: { items: [{
  stepId, stepName, stepOrder, status: 'ready'|'in_progress',
  requirePhoto, estimatedHours, startedAt,
  taskId, taskName, projectId, projectName, projectCode,
  customerName?, previousStepName?, hasAbnormality
}], total, stats: { inProgressCount, readyCount, overdueCount } }
```

### 7.5 开始工作（并发保护：条件更新）

```
POST /api/v1/production/steps/:id/start

1. 权限校验: assignedToId = currentUserId（否则 403）
2. 无文件上传。

3. 开启 DB transaction:
   BEGIN TRANSACTION
   a. 条件更新（并发保护）：
      UPDATE process_steps
      SET status='in_progress', startedAt=now()
      WHERE id=:stepId
        AND status='ready'
        AND assignedToId=:currentUserId
   b. 如果更新行数 = 0 → 409 "工序状态已变更，请刷新后重试"
   c. IF production_task.status='todo' → UPDATE SET status='in_progress'
   d. INSERT process_feedbacks (feedbackType='start')
   e. INSERT activity_logs
   COMMIT
```

### 7.6 完工报工（上传先于事务 + 并发保护 + 补偿清理）

```
POST /api/v1/production/steps/:id/complete
Content-Type: multipart/form-data

表单字段: content?: string, photos: File[] (最多5张，总≤50MB)

流程（三段式）:
  ── 阶段1：前置校验 + 文件保存（事务外）──
  1. 权限校验: assignedToId = currentUserId
  2. 如果 requirePhoto=true 且 photos 为空 → 400
  3. 保存文件到磁盘 + 生成缩略图 200px
  4. 构造 photos JSONB: [{url, thumbnailUrl, caption, width, height}]

  ── 阶段2：数据库事务 ──
  BEGIN TRANSACTION
  5. 条件更新（并发保护）：
     UPDATE process_steps SET status='done', completedAt=now()
     WHERE id=:stepId AND status='in_progress' AND assignedToId=:currentUserId
  6. 如果更新行数 = 0 → 409 "重复提交或状态已变更"
  7. INSERT process_feedbacks (feedbackType='completion', content, photos)
  8. 自动流转（同一事务内）：
     a. 查找下一步骤 WHERE stepOrder+1 AND status='pending'
     b. 存在 → UPDATE 下一步骤 SET status='ready'
     c. 不存在 → 检查 task 全部步骤是否 done/skipped
        i.  全部完成 → UPDATE production_tasks SET status='done', completedAt=now()
        ii. 如果 project 下所有 tasks 都 done AND project.status='in_progress'
            → UPDATE projects SET status='qa'
  9. INSERT activity_logs
  COMMIT

  ── 阶段3：补偿清理（事务外）──
  如果 transaction 失败 → 删除已保存文件 → 返回 500
```

### 7.7 异常上报（同上：上传 → 事务 → 补偿）

```
POST /api/v1/production/steps/:id/abnormality
Content-Type: multipart/form-data
表单字段: abnormalityDesc: string（必填）, photos?: File[]

流程:
  阶段1: 校验 step.status IN ('ready', 'in_progress')；保存文件
  阶段2: BEGIN TRANSACTION → INSERT process_feedbacks (abnormality) → COMMIT
  阶段3: 事务失败 → 删除文件
```

### 7.8 跳过工序（并发保护 + 事务）

```
POST /api/v1/production/steps/:id/skip
请求体: { reason?: string }
权限: project_manager, workshop_leader

BEGIN TRANSACTION
  1. 条件更新（并发保护）：
     UPDATE process_steps SET status='skipped', completedAt=now()
     WHERE id=:stepId AND status IN ('pending', 'ready')
  2. 更新行数 = 0 → 409 "工序已开始或已变更"
  3. INSERT process_feedbacks (feedbackType='completion', content='管理员跳过: ' + reason)
  4. 自动流转（同 completeStep 的 8a-8c）
  5. INSERT activity_logs
COMMIT
```

### 7.9 ProductionService 核心方法签名

```typescript
class ProductionService {
  createTaskFromTemplate(dto: CreateTaskDto): Promise<ProductionTaskDetailDto>;
  getTaskDetail(taskId: string): Promise<ProductionTaskDetailDto>;
  getMySteps(userId: string, filters: MyStepsFilter): Promise<PaginatedMyStepsDto>;
  assignStep(stepId: string, assigneeId: string, operatorId: string): Promise<void>;
  startStep(stepId: string, userId: string): Promise<StepWithFeedbackDto>;
  completeStep(stepId: string, userId: string, files: File[], content?: string): Promise<StepWithFeedbackDto>;
  reportAbnormality(stepId: string, userId: string, desc: string, files?: File[]): Promise<StepWithFeedbackDto>;
  skipStep(stepId: string, adminId: string, reason?: string): Promise<void>;
  // private
  private autoFlow(tx: PrismaTx, currentStepId: string): Promise<void>;
}
```

### 7.10 并发保护汇总

| 操作 | WHERE 条件 | 冲突时返回 |
|------|-----------|-----------|
| start | `status='ready' AND assignedToId=currentUserId` | 409 "工序状态已变更，请刷新后重试" |
| complete | `status='in_progress' AND assignedToId=currentUserId` | 409 "重复提交或状态已变更" |
| skip | `status IN ('pending','ready')` | 409 "工序已开始或已变更" |

> 原理：Prisma updateMany 返回 count；count=0 则抛 409。防双击和网络重试。

---

## 八、Quality

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| **模板** | | | |
| GET | `/api/v1/quality/templates` | 模板列表 | project_manager, qc_inspector, boss |
| GET | `/api/v1/quality/templates/:id` | 模板详情 | project_manager, qc_inspector |
| POST | `/api/v1/quality/templates` | 创建模板 | project_manager, admin |
| PUT | `/api/v1/quality/templates/:id` | 编辑模板 | project_manager, admin |
| DELETE | `/api/v1/quality/templates/:id` | 删除模板 | admin |
| **检查** | | | |
| GET | `/api/v1/quality/checks` | 质检列表 | project_manager, qc_inspector, boss |
| GET | `/api/v1/quality/checks/:id` | 质检详情（含所有 items） | project_manager, qc_inspector |
| POST | `/api/v1/quality/checks` | 创建质检（模板实例化） | project_manager, qc_inspector |
| PUT | `/api/v1/quality/checks/:checkId/items/:itemId` | 填写检查项（multipart） | qc_inspector |
| POST | `/api/v1/quality/checks/:id/complete` | 完成质检 | qc_inspector |

### 填写检查项（multipart 上传，先上传再事务）

```
PUT /api/v1/quality/checks/:checkId/items/:itemId
Content-Type: multipart/form-data
表单: result: 'pass'|'fail'|'na', remark?: string, photos?: File[]

流程（三段式，同 production）：
  阶段1: 如有 photos → 保存到磁盘
  阶段2: BEGIN TRANSACTION → UPDATE quality_check_items → INSERT activity_logs → COMMIT
  阶段3: 事务失败 → 删除已保存文件
```

### 完成质检（passed 才推进，failed 不推进）

```
POST /api/v1/quality/checks/:id/complete

BEGIN TRANSACTION:
  1. 校验角色 = qc_inspector
  2. 统计 items 结果：
     存在 pending → 409 "还有检查项未填写"
     全部 pass/na → status='passed'
     存在 fail → status='failed'
  3. 记录 inspectedById, inspectedAt

  4. ★ 项目推进（仅 passed）：
     IF status='passed' AND project.status='qa' → UPDATE projects SET status='installing'
     IF status='failed' → 不推进 project.status，停留在 'qa'

  5. INSERT activity_logs
COMMIT
```

---

## 九、Receivable

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/receivables` | 应收列表 | finance, boss |
| GET | `/api/v1/receivables/:id` | 应收详情（含回款+派生字段） | finance, boss |
| POST | `/api/v1/receivables` | 创建应收 | finance |
| PUT | `/api/v1/receivables/:id` | 编辑应收 | finance |
| **回款** | | | |
| GET | `/api/v1/receivables/:id/payments` | 回款记录列表 | finance, boss |
| POST | `/api/v1/receivables/:id/payments` | 登记回款 | finance |

查询：`?status=&customerId=&overdue=true&page=1&pageSize=20`

### overdue 逻辑（不写 DB，查询时计算）

```
DB status 枚举: unpaid / partial / paid  ← 不存 overdue

查询时:
  isOverdue = dueDate < now() AND status != 'paid'
  displayStatus = isOverdue ? 'overdue' : status

DTO 同时返回 status（DB真实值）和 displayStatus（前端展示值）:
  { status: 'partial', displayStatus: 'overdue', isOverdue: true, ... }
```

### 登记回款（事务）

```
POST /api/v1/receivables/:id/payments
请求体: { amount, paymentMethod?, paymentDate, remark? }

BEGIN TRANSACTION:
  1. INSERT INTO payments
  2. UPDATE receivables SET paidAmount = paidAmount + :amount
  3. 重新计算 status（仅 unpaid/partial/paid，不写 overdue）：
     paidAmount >= totalAmount → 'paid'
     paidAmount > 0 → 'partial'
     paidAmount = 0 → 'unpaid'
  4. INSERT activity_logs
COMMIT
```

> paidAmount 只能由此 API 更新。前端不能直接 PATCH。

---

## 十、Dashboard（MVP 写死卡片）

| 方法 | 路径 | 说明 | 权限 | 终端 |
|------|------|------|------|------|
| GET | `/api/v1/dashboard/boss` | 老板驾驶舱 | boss | PC优先 |
| GET | `/api/v1/dashboard/project-board` | 项目进度看板 | boss, project_manager | PC+移动端 |
| GET | `/api/v1/dashboard/my-tasks-summary` | 员工任务台概览 | worker, designer, installer, qc_inspector | 移动端优先 |

### 老板驾驶舱响应

```typescript
{
  activeProjectsCount, delayedProjectsCount, pendingApprovalsCount,
  todayCompletedSteps, todayAbnormalities,
  recentFeedbacks: [{ stepName, projectName, workerName, feedbackType, submittedAt }],
  totalReceivable: string,
  overdueReceivable: string,     // 所有 isOverdue 的 unpaidAmount 之和
  topDebtors: [{ customerId, customerName, unpaidAmount, overdueDays }],
  projectStatusDistribution: [{ status, count }]
}
```

### 项目进度看板

```typescript
{
  columns: [{
    status, label,        // 列: in_production → qa → installing → delivered
    projects: [{ id, code, name, customerName, responsiblePerson, currentStep?, delayed, updatedAt }]
  }]
}
```

### 员工任务台（移动端精简版）

```typescript
{
  inProgressCount, readyCount, overdueCount, todayCompletedCount,
  recentSteps: ProcessStepCardDto[]  // 最近3条
}
```

---

## 十一、Activity

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| GET | `/api/v1/activity-logs` | 日志列表 | admin, boss |
| GET | `/api/v1/activity-logs/target/:type/:id` | 某对象操作历史 | 相关人员 |

查询：`?module=&action=&userId=&targetType=&targetId=&startDate=&endDate=&page=1&pageSize=20`

> 只读。各业务 Service 内部写入。

---

## 十二、文件上传统一方案

### 设计原则：上传先于事务，失败补偿清理

所有 multipart 业务端点遵循三段式：

```
  ┌─────────────────────────────────┐
  │ 1. 权限校验                      │  ← 事务外
  │ 2. 状态校验                      │  ← 事务外
  │ 3. 保存文件到磁盘 + 生成缩略图     │  ← 事务外（I/O 不可回滚）
  │ 4. 构造 JSONB (url, thumbnail...) │  ← 事务外
  │                                  │
  │ BEGIN TRANSACTION                │
  │ 5. 条件更新业务状态（并发保护）    │
  │ 6. INSERT feedbacks/items       │
  │ 7. 自动流转 / 项目推进             │
  │ 8. INSERT activity_logs         │
  │ COMMIT                           │
  │                                  │
  │ 如果 COMMIT 失败：               │  ← 事务外补偿
  │   → 删除步骤3保存的文件           │
  │   → 返回 500                     │
  └─────────────────────────────────┘
```

### 各场景入口

| 场景 | 端点 | 方式 |
|------|------|------|
| 工序完工照片 | `POST /api/v1/production/steps/:id/complete` | multipart，直接处理 |
| 异常上报照片 | `POST /api/v1/production/steps/:id/abnormality` | multipart，直接处理 |
| 质检照片 | `PUT /api/v1/quality/checks/:checkId/items/:itemId` | multipart，直接处理 |
| 项目文件 | `POST /api/v1/projects/:id/files` | multipart，直接处理 |

> 不单独提供 `/api/v1/upload/photo` 作为工序报工的标准路径。

### 照片规格

| 用途 | 最大尺寸 | 质量 | 缩略图 |
|------|---------|------|--------|
| 工序报工 | 1920px | JPEG 80 | 后端生成 200px |
| 质检照片 | 1920px | JPEG 85 | 后端生成 200px |
| 项目文件 | 不限 | 原样保存 | 不生成 |

API Header: `X-Image-Max-Width: 1920` `X-Image-Max-Size: 10485760`

---

## 十三、Service 层计算逻辑

### QuotationService（quotedAmount=0 保护）

```typescript
function enrichWithCalculations(quotation: Quotation): QuotationDetailDto {
  const totalCost = quotation.materialCost
    .plus(quotation.laborEstimate)
    .plus(quotation.freightCost)
    .plus(quotation.outsourcingCost);

  const estimatedProfit = quotation.quotedAmount.minus(totalCost);

  let profitMargin = new Decimal(0);
  if (!quotation.quotedAmount.isZero()) {
    profitMargin = estimatedProfit.div(quotation.quotedAmount).mul(100);
  }
  // quotedAmount=0 → profitMargin='0.00'

  return {
    ...quotation,
    totalCost: totalCost.toString(),
    estimatedProfit: estimatedProfit.toString(),
    profitMargin: profitMargin.toFixed(2),
  };
}
```

### PaymentService

```typescript
async registerPayment(dto): Promise<PaymentResultDto> {
  return this.prisma.$transaction(async (tx) => {
    // 1. INSERT payments
    // 2. UPDATE receivables SET paidAmount += amount
    // 3. 计算新 status（unpaid/partial/paid，不写 overdue）
    // 4. INSERT activity_logs
  });
}
```

### ApprovalService

```typescript
async approve(requestId, stepId, approverId, comment?): Promise<void> {
  return this.prisma.$transaction(async (tx) => {
    // 1. 校验 step
    // 2. UPDATE approval_requests
    // 3. UPDATE approval_steps
    // 4. 按 targetType 更新业务表（含 project.status 联动）
    // 5. INSERT activity_logs
  });
}
```

---

## 十四、权限矩阵（9 角色 × 模块）

| 模块 | 操作 | admin | boss | project_manager | designer | workshop_leader | worker | qc_inspector | installer | finance |
|------|------|-------|------|-----------------|----------|-----------------|--------|-------------|-----------|---------|
| core | 管理用户/角色/部门/菜单 | CUD | R | - | - | - | - | - | - | - |
| customer | 客户管理 | CUD | R | CRUD | - | - | - | - | - | R |
| project | 项目管理 | CUD | R | CRUD | R | R | - | - | - | R |
| project | 文件上传 | CUD | R | CRUD | C | - | - | - | C | - |
| quotation | 报价管理 | CUD | R | CRUD | - | - | - | - | - | CRUD |
| quotation | 提交审批 | - | - | ✓ | - | - | - | - | - | ✓ |
| approval | 审批通过/驳回 | ✓ | ✓(quotation+delivery) | - | - | - | - | - | - | - |
| production | 模板管理 | CUD | R | CRUD | - | R | - | - | - | - |
| production | 任务管理 | CUD | R | CRUD | R | CRUD | - | - | - | - |
| production | 分派负责人 | - | - | - | - | ✓ | - | - | - | - |
| production | 我的任务 | ✓ | - | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | - |
| production | 开始/完工/异常 | - | - | - | ✓ | ✓ | ✓ | - | ✓ | - |
| production | 跳过工序 | ✓ | - | ✓ | - | ✓ | - | - | - | - |
| quality | 模板管理 | CUD | R | CRUD | - | - | - | R | - | - |
| quality | 创建质检 | - | - | ✓ | - | - | - | R | - | - |
| quality | 填写/完成质检 | - | - | - | - | - | - | CRUD | - | - |
| receivable | 查看应收/回款 | R | R | - | - | - | - | - | - | CRUD |
| dashboard | 老板驾驶舱 | R | R | - | - | - | - | - | - | - |
| dashboard | 项目进度看板 | R | R | R | R | R | - | R | - | R |
| dashboard | 员工任务台 | ✓ | - | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | - |
| activity | 查看日志 | R | R | - | - | - | - | - | - | - |

> C = Create, R = Read, U = Update, D = Delete, ✓ = 特定操作, - = 无权限

---

## 附录：关键决策记录

| # | 决策 | 说明 |
|----|------|------|
| A-001 | 全局响应格式 | `{ code, data, message, timestamp }` |
| A-002 | 金额全部 string 传输 | Decimal 序列化，避免 JS number 精度丢失 |
| A-003 | 派生字段不存 DB | totalCost/estimatedProfit/profitMargin/unpaidAmount 由 service 层 Decimal 实时计算 |
| A-004 | 文件上传三段式 | 前置校验+保存文件（事务外）→ DB事务 → 失败补偿删文件 |
| A-005 | 并发保护 | start/complete/skip 使用条件 UPDATE，updateMany count=0 → 409 |
| A-006 | overdue 不入库 | receivables.status DB 仅 unpaid/partial/paid；查询时 isOverdue 计算；DTO 返回 displayStatus |
| A-007 | Approval Lite 不做撤回 | 端点仅 pending/my-requests/detail/approve/reject |
| A-008 | quotation 审批联动 project.status | 同一 transaction 内完成：approved/rejected 同步更新 projects.status |
| A-009 | quality 完成时 passed 才推进 | failed 不允许 project.status 从 qa→installing |
| A-010 | delivery 审批明确路径 | installed→delivered |
| A-011 | assignedToId 初始 null | 创建任务时不分配，workshop_leader 通过 assignStep 分派 |
| A-012 | assignStep 允许重新分派 | done/skipped 不可分派（409），覆盖已有负责人需写 activity_logs |
| A-013 | abnormality 审批 MVP 暂不实现 | targetType 预留，后续需给 process_feedbacks 增加处理状态字段 |