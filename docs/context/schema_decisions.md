# 数据库设计决策

> 最后更新: 2026-06-02 | 版本: v3（第二节评审修订，正式通过）
> 上一版: v1 高层决策 → v2 详细表设计 + 11条修订 → v3 6条修正

## 〇、全局约定

| 约定 | 值 |
|------|-----|
| 主键 | UUID (cuid2)，列名 `id` |
| 时间戳 | 每表 `createdAt` + `updatedAt`（activity_logs 仅 `createdAt`） |
| 软删除 | projects / customers / quotations 加 `deletedAt` |
| JSONB | 仅用于 customData / stepsConfig / photos / items / detail |
| 金额 | `Decimal(12,2)`，不存储派生计算字段 |
| 外键 | `表名单数Id`（如 `projectId`, `customerId`） |
| 派生字段 | **不存数据库**，由 service/DTO 层使用 Decimal 实时计算，不用 JS number |

---

## 核心表清单（按模块）

### 一、core 模块（9 张表，全部 P0）

| 表 | 说明 | 关键字段 |
|----|------|---------|
| organizations | MVP 单组织 | name, shortName, logo, address, status |
| departments | 自引用树形结构 | orgId, parentId(FK self), name, sortOrder |
| users | 用户登录 | orgId, deptId(FK departments), name, phone, loginId, passwordHash, avatar, status |
| roles | 9 个预置角色，isSystem=true | orgId(nullable), name, code(UNIQUE), description, isSystem |
| user_roles | 用户-角色 M2M | userId + roleId 联合 PK |
| permissions | 细粒度权限点 | code(UNIQUE), name, moduleId, action(create/read/update/delete/approve/upload) |
| role_permissions | 角色-权限 M2M | roleId + permissionId 联合 PK |
| menus | 树形菜单，含 moduleId | parentId(FK self), name, path, icon, moduleId, sortOrder, isVisible |
| role_menus | 角色可见菜单 M2M | roleId + menuId 联合 PK |

#### 9 个预置角色（修订后）

| code | name | 说明 |
|------|------|------|
| admin | 管理员 | 系统管理 |
| boss | 老板 | 全局查看、关键审批 |
| project_manager | 项目经理/跟单 | 项目全流程管理 |
| designer | 设计师 | 设计工序 |
| workshop_leader | 车间组长 | 班组长，分配任务 |
| worker | 工人 | 操作员，执行工序+拍照报工 |
| qc_inspector | 质检员 | 质量检查 |
| installer | 安装人员 | 现场安装+拍照反馈 |
| finance | 财务/办公室 | 报价、应收、回款 |

> warehouse（仓库）角色移到 P1，MVP 不做完整库存。

---

### 二、customer 模块（1 张表，P0）

| 表 | 说明 | 关键字段 |
|----|------|---------|
| customers | 客户信息 | orgId, name, contactPerson, contactPhone, source, type, creditLimit, customData(JSONB), deletedAt(软删除) |

---

### 三、project 模块（2 张表，P0）

| 表 | 说明 | 关键字段 |
|----|------|---------|
| projects | 项目主表 | orgId, customerId(FK), responsibleUserId(FK users), name, code(UNIQUE orgId+code), type, location, deliveryDate, **status(10状态)**, amount, customData(JSONB), deletedAt |
| project_files | 效果图/图纸/合同/安装照片 | projectId(FK), uploadedById(FK), fileName, fileUrl, fileType(effect_drawing/blueprint/contract/reference/installation_photo/other), fileSize, mimeType |

#### ProjectStatus 10 状态流转

`draft` → `quoting` → `pending_approval` → `approved` / `rejected` → `in_production` → `qa` → `installing` → `delivered` → `closed`

> **projects.status 表示项目整体阶段**，与 quotations.status（报价审批结果）是两个独立维度，不可混用。

---

### 四、quotation 模块（1 张表，P0）

| 表 | 说明 | 关键字段 |
|----|------|---------|
| quotations | 报价单（不存派生计算字段） | orgId, projectId(FK), quotationNo, **materialCost, laborEstimate, freightCost, outsourcingCost, quotedAmount**（5个原始金额）, status(draft/pending_approval/approved/rejected), approvedById(FK users), approvedAt, rejectedReason, deletedAt |

#### 派生计算字段（不存数据库，service/DTO 层用 Decimal 实时计算）

| DTO 字段 | 计算公式 |
|----------|---------|
| totalCost | materialCost + laborEstimate + freightCost + outsourcingCost |
| estimatedProfit | quotedAmount - totalCost |
| profitMargin | (estimatedProfit / quotedAmount) × 100% |

> **quotations.status 表示报价审批结果**（draft → pending_approval → approved / rejected），与 projects.status（项目整体阶段）是独立维度。

---

### 五、审批 Lite（2 张表，P0）

> **定位为 Approval Lite，不是 workflow 引擎。** 不做 BPMN、不做审批规则配置器、不做会签/或签/抄送/条件分支流。
> MVP 只支持一步或两步审批，默认场景"提交人 → 老板"。
> approval_requests 记录决策过程，业务表记录最终业务状态，两者独立更新，不互相锁定。

| 表 | 说明 | 关键字段 |
|----|------|---------|
| approval_requests | 通用审批记录 | orgId, targetType(quotation/abnormality/delivery/receivable_risk), targetId, title, summary, status(pending/approved/rejected/cancelled), priority(normal/urgent), submittedById(FK users), submittedAt, decidedAt |
| approval_steps | 审批步骤记录 | approvalRequestId(FK), stepOrder, approverId(FK users), status(pending/approved/rejected/skipped), comment, actedAt |

**MVP 支持的审批类型（仅 4 种）：**

| targetType | 说明 |
|-----------|------|
| quotation | 报价审批 |
| abnormality | 异常处理审批 |
| delivery | 发货/交付确认审批 |
| receivable_risk | 大额欠款继续接单审批（P1 可选） |

#### 审批事务规则（Approval Lite Transaction）

审批通过或驳回时，以下操作必须在**同一个数据库 transaction** 中完成：

```
BEGIN TRANSACTION

1. UPDATE approval_requests SET status = :newStatus, decidedAt = now()
2. UPDATE approval_steps SET status = :newStatus, comment = :comment, actedAt = now()
     WHERE approvalRequestId = :requestId AND stepOrder = :currentStep
3. 更新业务表状态：
   - 报价审批通过 → UPDATE quotations SET status = 'approved', approvedById = :approverId, approvedAt = now()
   - 报价审批驳回 → UPDATE quotations SET status = 'rejected', rejectedReason = :reason
   - 异常处理审批 → 更新对应 process_feedbacks / quality_checks 的后续状态
4. INSERT INTO activity_logs (module, action, targetType, targetId, detail)

COMMIT
```

**Approval Lite 明确不做：**
- ❌ 会签、或签、转签、抄送
- ❌ 条件分支审批（金额 > X 走 A 审批人）
- ❌ 审批规则可视化配置器
- ❌ 审批超时自动跳过
- ❌ 审批撤回

---

### 六、production 模块（4 张表，全部 P0）★ 最高优先级

| 表 | 说明 | 关键字段 |
|----|------|---------|
| production_templates | 工序模板 | orgId, name, productType, **stepsConfig(JSONB)**（MVP简化方案），isActive |
| production_tasks | 生产任务 | orgId, projectId(FK), templateId(FK), name, status(todo/in_progress/done/cancelled), plannedStartDate, plannedEndDate, startedAt, completedAt |
| process_steps | ★核心：实例化工序步骤 | productionTaskId(FK), stepOrder, name, departmentId(FK departments), assignedToId(FK users), **status(pending/ready/in_progress/done/skipped 五状态)**, requirePhoto, estimatedHours, startedAt, completedAt |
| process_feedbacks | 拍照报工记录 | processStepId(FK), submittedById(FK users), **feedbackType(start/completion/abnormality)**, content, photos(JSONB), hasAbnormality, abnormalityDesc, submittedAt |

#### process_steps 五状态流

```
pending → ready → in_progress → done / skipped
```

| 状态 | 含义 | 触发方 |
|------|------|--------|
| pending | 前序工序未完成，当前不能开始 | 系统初始化/前序done时流转 |
| ready | 前序已完，可以开始 | **系统自动**：上一步done时触发 |
| in_progress | 工人已点击"开始工作" | **工人手动**：在任务台点击 |
| done | 工人已提交完工报工 | **工人手动**：拍照报工提交 |
| skipped | 管理员/项目经理手动跳过 | **管理员手动** |

#### process_feedbacks.feedbackType

| 值 | 含义 | 使用场景 |
|----|------|---------|
| start | 开始工作 | 工人点击"开始工作"，将步骤从 ready 变为 in_progress |
| completion | 完工报工 | 工人提交完工照片+说明，将步骤从 in_progress 变为 done |
| abnormality | 异常上报 | 工人发现异常（质量问题/材料问题/设备问题），标记 hasAbnormality=true |

> feedbackType 让项目时间线和老板驾驶舱能清晰区分：开始 → 完工 → 异常事件。

#### 工序模板实例化规则（departmentCode → departmentId 映射）

`production_templates.stepsConfig` 中使用 `departmentCode`：

```json
[
  {"name": "设计", "order": 1, "requirePhoto": false, "departmentCode": "design", "estimatedHours": 2.0},
  {"name": "下料", "order": 2, "requirePhoto": false, "departmentCode": "workshop", "estimatedHours": 1.5}
]
```

**实例化时映射规则：**
1. 读取 `stepsConfig` 中每步的 `departmentCode`
2. 通过 `departments` 表的 `name` 字段（或 seed 中预置部门的约定编码）查找匹配行
3. 映射为 `process_steps.departmentId = departments.id`
4. 如果找不到匹配部门，`departmentId` 设为 null（不阻塞实例化）

> 后续正式版如需更严格的部门管理，可在 departments 表增加 `code` 字段做精确匹配。MVP 用 name 模糊匹配 + seed 预置部门即可。

#### 工序自动流转完整逻辑

```
工人提交完工报工(feedbackType=completion)
  │
  ├→ 1. 创建 process_feedbacks 记录
  │
  ├→ 2. 当前 process_step.status: in_progress → done，记录 completedAt
  │
  ├→ 3. 查找同一 production_task 下 stepOrder+1 的下一步骤
  │     │
  │     ├→ 存在下一步骤 → 下一步骤 status: pending → ready
  │     │    └→ 下一步骤负责人可在"我的任务"看到
  │     │
  │     └→ 不存在下一步骤 → 检查该 production_task 所有步骤
  │          ├→ 全部 done/skipped → production_task.status → done，记录 completedAt
  │          │    └→ 必要时更新 project.status（如进入 qa 阶段）
  │          └→ 还有未完成步骤 → 不做变更
  │
  └→ 4. INSERT INTO activity_logs
```

#### 手机端"我的任务"查询

```sql
SELECT ps.*, pt.name as taskName, pt.projectId
FROM process_steps ps
JOIN production_tasks pt ON pt.id = ps.productionTaskId
WHERE ps.assignedToId = :userId
  AND ps.status IN ('ready', 'in_progress')  -- pending 不出现在待办
ORDER BY
  CASE ps.status
    WHEN 'in_progress' THEN 0
    WHEN 'ready' THEN 1
  END,
  ps.stepOrder ASC
```

> **pending 不能出现在工人待办列表**。pending 代表前序工序没做完，当前步骤不可操作。

#### stepsConfig JSONB — MVP 简化标注

> ⚠️ **MVP 简化方案**：`production_templates.stepsConfig` 用 JSONB 存储工序定义，用于快速模板定义 + 实例化为 `process_steps` 行。后续正式版如果工艺模板需要复杂维护、查询、统计，应拆为 `template_steps` 独立表。

---

### 七、quality 模块（3 张表，P0）

| 表 | 说明 | 关键字段 |
|----|------|---------|
| quality_checklist_templates | 质检模板 | orgId, name, productType, items(JSONB), isActive |
| quality_checks | 质检记录 | projectId(FK), templateId(FK), processStepId(FK process_steps, nullable), status(pending/in_progress/passed/failed), inspectedById(FK users), inspectedAt, overallRemark |
| quality_check_items | 检查项结果 | qualityCheckId(FK), itemLabel, itemCategory(文字/尺寸/颜色/灯光/包装/安装), result(pass/fail/na/pending), photoUrls(JSONB), remark, sortOrder |

#### quality_checks.processStepId — 工序级质检关联

- `processStepId` 为可选字段（nullable）
- 当某道工序完成后，如果需要质检，可自动创建关联该工序的 quality_check
- 例如：焊接工序完成 → 自动生成"焊接质检"记录，`processStepId = 该焊接步骤的ID`
- 项目级质检仍然可以只关联 `projectId`，不关联具体工序
- 这使得质检可以按工序粒度追踪，而不是只能按项目粒度

**items JSONB 结构：**
```json
[
  {"label": "文字内容核对", "category": "文字", "required": true},
  {"label": "尺寸测量", "category": "尺寸", "required": true},
  {"label": "颜色比对", "category": "颜色", "required": true},
  {"label": "灯光测试", "category": "灯光", "required": true},
  {"label": "包装检查", "category": "包装", "required": false},
  {"label": "安装验收", "category": "安装", "required": false}
]
```

---

### 八、receivable 模块（2 张表，P0）

| 表 | 说明 | 关键字段 |
|----|------|---------|
| receivables | 应收记录（不存派生字段；overdue由查询时计算） | orgId, projectId(FK), totalAmount, paidAmount, dueDate, status(unpaid/partial/paid — 不存overdue) |
| payments | 回款记录 | receivableId(FK), amount, paymentMethod, paymentDate, receivedById(FK users), remark |

#### 派生计算字段（不存数据库）

```
unpaidAmount = totalAmount - paidAmount    （service/DTO 层计算）
```

#### paidAmount 安全约束

- 前端不能直接修改 `paidAmount`
- 只能由 `PaymentService.registerPayment()` 在数据库事务中更新

#### PaymentService.registerPayment() 事务流程

```
BEGIN TRANSACTION

1. INSERT INTO payments (receivableId, amount, paymentDate, ...)
2. UPDATE receivables SET paidAmount = paidAmount + :amount
3. 重新计算 receivables.status：
   - paidAmount >= totalAmount → 'paid'
   - paidAmount > 0 AND paidAmount < totalAmount → 'partial'
   - paidAmount = 0 → 'unpaid'
   （overdue：dueDate < now() AND status != 'paid'，由定时任务或查询时动态判断）
4. INSERT INTO activity_logs (module='receivable', action='payment', ...)

COMMIT
```

---

### 九、activity 模块（1 张表，P0）

| 表 | 说明 | 关键字段 |
|----|------|---------|
| activity_logs | 操作日志（不可修改，仅 createdAt） | orgId, userId(FK), module, action, targetType, targetId, detail(JSONB), createdAt |

> 不需要 `updatedAt`，日志只追加不修改。

---

### 十、P1 / P2 暂缓表（不在 MVP Day 1-11 计划）

| 表 | 优先级 | 暂缓原因 |
|----|--------|---------|
| quotation_items | P1 | MVP 用 quotation 主表金额字段即可，明细行后续增强 |
| config_dashboard_cards | P1 | MVP 老板驾驶舱写死卡片，配置化是后续增强 |
| materials | P1 | 零料/库存轻量登记，MVP 不做完整库存系统 |
| warehouse 角色 | P1 | 对应 materials 表，无库存则无仓库角色 |

---

## JSONB 使用范围

| 表 | JSONB字段 | 内容 |
|----|----------|------|
| customers | customData | 行业细分、信用额度等扩展 |
| projects | customData | 工艺特殊要求、安装条件等扩展 |
| production_templates | stepsConfig | `[{name, order, requirePhoto, departmentCode, estimatedHours}]` |
| process_feedbacks | photos | `[{url, thumbnailUrl, caption, width, height}]` |
| quality_checklist_templates | items | `[{label, category, required}]` |
| quality_check_items | photoUrls | `["url1", "url2"]` |
| activity_logs | detail | 操作详情/变更前后对比 |

**原则:** 核心业务字段独立列；JSONB 仅用于非标扩展+列表型配置+照片数组+日志详情

---

## 状态枚举

### 项目状态（projects.status）
`draft` → `quoting` → `pending_approval` → `approved` / `rejected` → `in_production` → `qa` → `installing` → `delivered` → `closed`

### 工序步骤状态（process_steps.status）
`pending` → `ready` → `in_progress` → `done` / `skipped`

### 生产任务状态（production_tasks.status）
`todo` → `in_progress` → `done` / `cancelled`

### 报价状态（quotations.status）
`draft` → `pending_approval` → `approved` / `rejected`

### 审批状态（approval_requests.status）
`pending` → `approved` / `rejected` / `cancelled`

### 收款状态（receivables.status — 仅 DB 存储）
`unpaid` → `partial` → `paid`

> **DB 不存 overdue。** 查询时动态计算：`isOverdue = dueDate < now() AND status != 'paid'`。DTO 返回 `displayStatus`（unpaid/partial/paid/overdue）供前端展示。

### 质量检查状态（quality_checks.status）
`pending` → `in_progress` → `passed` / `failed`

---

## 关键决策记录

| # | 决策 | 说明 |
|----|------|------|
| D-001 | ID: UUID (cuid2) | 不暴露自增ID，便于未来分布式扩展 |
| D-002 | 时间戳: 所有表 createdAt + updatedAt | activity_logs 仅 createdAt（日志不可修改） |
| D-003 | 软删除: projects, customers, quotations | 加 deletedAt，查询时 WHERE deletedAt IS NULL |
| D-004 | 工序实例化: 模板 JSONB → 实例化 process_steps 行 | departmentCode 通过 departments.name 映射为 departmentId |
| D-005 | 9个预置角色: seed 写入 | warehouse 角色 P1 暂缓 |
| D-006 | 无自定义字段引擎: MVP 不建 custom_field_definitions 表 | 客户差异字段用 customData JSONB 兜底 |
| D-007 | 派生计算字段不存数据库 | quotations 的 totalCost/estimatedProfit/profitMargin，receivables 的 unpaidAmount，均由 service/DTO 层 Decimal 计算 |
| D-008 | Approval Lite 定位 | 仅1-2步审批，默认"提交人→老板"，不做 BPMN/会签/或签/条件流 |
| D-009 | 审批事务原子性 | approval_requests + approval_steps + 业务表状态 + activity_logs 在同一 transaction 中更新 |
| D-010 | 工序自动流转: pending → ready | done 后下一步变 ready（非 in_progress），工人手动点"开始"才变 in_progress |
| D-011 | 手机端任务查询: ready + in_progress | pending 不出现在工人待办列表 |
| D-012 | process_feedbacks.feedbackType | start / completion / abnormality，区分三种报工类型 |
| D-013 | quality_checks.processStepId | 可选 FK，支持工序级质检关联；项目级质检仍只关联 projectId |
| D-014 | quotations.status vs projects.status | 前者的含义是报价审批结果，后者是项目整体阶段，两者独立 |
| D-015 | P0 表共 25 张 | quotation_items/config_dashboard_cards/materials → P1 |
| D-016 | stepsConfig JSONB 为 MVP 简化 | 后续可拆为 template_steps 独立表 |
| D-017 | overdue 不入库 | receivables.status DB 仅 unpaid/partial/paid；overdue 由查询时计算 isOverdue = dueDate<now AND status!='paid'；DTO 返回 displayStatus |

---

## 附录：完整 25 张 P0 表速查

| # | 表名 | 模块 | 核心责任 |
|---|------|------|---------|
| 1 | organizations | core | 单组织 |
| 2 | departments | core | 树形部门 |
| 3 | users | core | 用户 |
| 4 | roles | core | 9个预置角色(seed) |
| 5 | user_roles | core | 用户-角色 M2M |
| 6 | permissions | core | 权限点 |
| 7 | role_permissions | core | 角色-权限 M2M |
| 8 | menus | core | 树形菜单 |
| 9 | role_menus | core | 角色-菜单 M2M |
| 10 | customers | customer | 客户+软删除 |
| 11 | projects | project | 项目10状态+软删除 |
| 12 | project_files | project | 文件/图纸/照片 |
| 13 | quotations | quotation | 报价（不存派生字段） |
| 14 | approval_requests | approval-lite | 通用审批记录 |
| 15 | approval_steps | approval-lite | 审批步骤 |
| 16 | production_templates | production | 工序模板JSONB |
| 17 | production_tasks | production | 生产任务 |
| 18 | process_steps | ★生产核心 | 工序步骤(5状态含ready) |
| 19 | process_feedbacks | ★生产核心 | 拍照报工(feedbackType) |
| 20 | quality_checklist_templates | quality | 质检模板JSONB |
| 21 | quality_checks | quality | 质检记录(含processStepId) |
| 22 | quality_check_items | quality | 检查项结果 |
| 23 | receivables | receivable | 应收（不存派生字段） |
| 24 | payments | receivable | 回款记录 |
| 25 | activity_logs | activity | 操作日志(仅createdAt) |
