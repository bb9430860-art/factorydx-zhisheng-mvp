# 页面路由与组件树决策

> 最后更新: 2026-06-02 | 版本: v3（定稿）
> 依赖: schema_decisions.md v3 | api_decisions.md v3 | ADR-007 响应式Web | ADR-011 垂直切片
> 技术: Next.js App Router + Tailwind CSS + shadcn/ui + mobile-first

---

## 〇、布局架构 — 三种路由组

```
apps/web/src/app/
├── (auth)/                     # AuthLayout：居中卡片，无导航
│   └── login/page.tsx
│
├── (worker)/                   # MobileWorkerLayout：底部三Tab导航
│   ├── layout.tsx
│   ├── production/
│   │   ├── my-tasks/page.tsx   # ★★★ 我的任务
│   │   └── steps/[id]/page.tsx # ★★★ 工序详情+拍照报工
│   └── quality/
│       └── checks/[id]/page.tsx # 质检填写（如有质检角色，P0移动端适配）
│
└── (app)/                      # AppLayout：侧栏+顶栏，PC/平板主战场
    ├── layout.tsx
    ├── dashboard/
    │   ├── boss/page.tsx       # ★★★ 老板驾驶舱
    │   └── project-board/page.tsx # ★★★ 项目进度看板
    ├── projects/
    │   ├── page.tsx            # 项目列表
    │   ├── new/page.tsx        # 新建项目（内嵌快速新建客户弹窗）
    │   └── [id]/page.tsx       # 项目详情（内嵌文件+时间线）
    ├── customers/
    │   ├── page.tsx            # 客户列表
    │   └── [id]/page.tsx       # 客户详情
    ├── quotations/
    │   ├── page.tsx            # 报价列表
    │   ├── new/page.tsx        # 新建报价
    │   └── [id]/page.tsx       # 报价详情（含成本+毛利+审批历史）
    ├── approvals/
    │   ├── pending/page.tsx    # 待审批
    │   ├── my-requests/page.tsx # P1
    │   └── [id]/page.tsx       # 审批详情+操作
    ├── production/
    │   ├── tasks/
    │   │   ├── page.tsx        # 任务列表（PC管理）
    │   │   ├── new/page.tsx    # 新建任务（模板实例化）
    │   │   └── [id]/page.tsx   # 任务详情（★内嵌 AssignStep）
    │   └── templates/...       # P1
    ├── quality/
    │   ├── checks/
    │   │   ├── page.tsx        # 质检列表
    │   │   ├── new/page.tsx    # 创建质检
    │   │   └── [id]/page.tsx   # 质检详情（所有检查项入口）
    │   ├── checks/[id]/items/[itemId]/page.tsx  # 填写检查项（★移动端适配）
    │   └── templates/...       # P1
    ├── receivables/
    │   ├── page.tsx            # ★★★ 应收看板（内嵌回款Dialog）
    │   └── [id]/page.tsx       # 应收详情
    ├── admin/...               # P1
    └── settings/page.tsx       # P2
```

---

## 一、P0 核心页面容器

> 不按路由数量计数。以下为 MVP 必须实现的页面容器，括号标注内嵌子能力。

| # | 路由 | 路由组 | 终端 | 内嵌能力 | 亮点 |
|---|------|--------|------|---------|------|
| 1 | `/login` | (auth) | Both | — | — |
| 2 | `/dashboard/boss` | (app) | PC | — | #2 |
| 3 | `/dashboard/project-board` | (app) | Both | — | #3 |
| 4 | `/projects` | (app) | PC | 搜索/筛选/分页 | — |
| 5 | `/projects/new` | (app) | PC | **快速新建客户弹窗** | — |
| 6 | `/projects/[id]` | (app) | PC | **文件列表 + 项目时间线** | — |
| 7 | `/customers` | (app) | PC | — | — |
| 8 | `/customers/[id]` | (app) | PC | 关联项目列表 | — |
| 9 | `/quotations` | (app) | PC | — | — |
| 10 | `/quotations/new` | (app) | PC | 成本计算预览 | — |
| 11 | `/quotations/[id]` | (app) | PC | 成本/毛利/审批历史 | — |
| 12 | `/approvals/pending` | (app) | Both | 快捷审批操作 | — |
| 13 | `/approvals/[id]` | (app) | Both | 通过/驳回按钮 | — |
| 14 | `/production/tasks` | (app) | PC | — | — |
| 15 | `/production/tasks/new` | (app) | PC | 模板选择+实例化 | — |
| 16 | `/production/tasks/[id]` | (app) | PC | **★ AssignStep（分派负责人）** | — |
| 17 | `/production/my-tasks` | **(worker)** | **M** | 顶部统计卡片 | #4 |
| 18 | `/production/steps/[id]` | **(worker)** | **M** | 拍照+异常上报 | #1 |
| 19 | `/quality/checks` | (app) | PC | — | — |
| 20 | `/quality/checks/new` | (app) | PC | — | — |
| 21 | `/quality/checks/[id]` | (app) | Both | **检查项列表入口** | — |
| 22 | `/quality/checks/[id]/items/[itemId]` | (app) | **M** | 拍照+勾选 | — |
| 23 | `/receivables` | (app) | PC | **回款登记 Dialog** | #5 |
| 24 | `/receivables/[id]` | (app) | PC | 回款记录列表 | — |

### 内嵌能力说明（不做独立路由）

| 能力 | 宿主页面 | 实现方式 |
|------|---------|---------|
| 分派负责人 | `/production/tasks/[id]` | 页面内嵌 `AssignStep` 组件，逐步骤显示指派下拉框 |
| 回款登记 | `/receivables` | Dialog 弹窗，选中行后弹出回款表单 |
| 项目文件管理 | `/projects/[id]` | 页面底部 Section，含上传+文件列表 |
| 项目时间线 | `/projects/[id]` | 页面中部 Section，按时间倒序展示报工/状态变更 |
| 快速新建客户 | `/projects/new` | 客户选择器下拉底部有"+ 新建客户"按钮 → 弹出 Dialog |

### 对应 API

| 页面路由 | 调用 API |
|---------|---------|
| `/dashboard/boss` | `GET /dashboard/boss` |
| `/dashboard/project-board` | `GET /dashboard/project-board` |
| `/production/my-tasks` | `GET /production/my-steps` + `GET /dashboard/my-tasks-summary`（统计卡片） |
| `/production/steps/[id]` | `GET /production/steps/:id` + `POST start / complete / abnormality` |
| `/production/tasks/[id]` | `GET /production/tasks/:id` + `PUT /production/steps/:id/assign`（内嵌分派） |
| `/quotations/[id]` | `GET /quotations/:id`（含派生字段） |
| `/approvals/[id]` | `GET /approvals/:id` + `POST approve / reject` |
| `/quality/checks/[id]` | `GET /quality/checks/:id` |
| `/quality/checks/[id]/items/[itemId]` | `PUT /quality/checks/:checkId/items/:itemId`（multipart） |
| `/receivables` | `GET /receivables` + `POST /receivables/:id/payments`（回款 Dialog） |

---

## 二、MobileWorkerLayout — 移动端工人专用

### 布局结构

```
┌──────────────────────────┐
│ TopBar: [‹返回] 页面标题   │  ← 精简顶栏，46px
├──────────────────────────┤
│                          │
│   PageContent             │  ← 全宽，大按钮（≥48px），大字体
│                          │
│                          │
├──────────────────────────┤
│ [📋任务] [📸报工] [👤我的] │  ← ★ 底部三Tab（56px，fixed）
└──────────────────────────┘
```

### 底部导航规则（MVP 简化版）

一线员工（worker / designer / installer）统一使用：

| Tab | 图标 | 路由 | 行为 |
|-----|------|------|------|
| 任务 | 📋 | `/production/my-tasks` | 我的待办（ready + in_progress） |
| 报工 | 📸 | 快捷入口 | 取第一个 in_progress 步骤 → 直接跳 `/production/steps/[id]`；无进行中任务则跳 my-tasks |
| 我的 | 👤 | 面板/Dialog | 今日统计 + 登出 |

> qc_inspector 如有移动端需求，也使用 `(worker)` 布局，底部三 Tab 同此方案，"报工"导向质检列表。boss 不使用 `(worker)` 布局。

### 触控标准

| 元素 | 最小尺寸 |
|------|---------|
| 主按钮 | 高度 48px，宽度撑满 |
| 列表项 | 高度 ≥56px，padding ≥12px |
| 图标按钮 | 44×44px 触控区 |

---

## 三、AppLayout — PC/平板标准布局

```
┌──────────────────────────────────────────┐
│ TopBar: [汉堡] [面包屑]        [头像▼]     │
├────────┬─────────────────────────────────┤
│ 侧边栏  │         ContentArea             │
│ 240px  │   max-w-7xl mx-auto             │
│        │                                 │
│ 按角色  │   PageHeader                    │
│ 过滤    │   ─────────────────            │
│        │   <page content>                │
│        │                                 │
└────────┴─────────────────────────────────┘
```

- PC：侧边栏始终展开 240px
- 移动端：侧边栏通过 Sheet（Drawer）从左侧滑出，汉堡按钮触发

---

## 四、五大亮点页面 — 交互设计

### 4.1 亮点 #1：工序拍照报工 ★★★

**路由:** `(worker)/production/steps/[id]`
**终端:** 移动端专用
**使用者:** worker, designer, installer

#### 页面状态机

```
         ┌──────────┐
         │  ready   │  → 「▶ 开始工作」大按钮
         └────┬─────┘
              │ POST /start（乐观更新）
         ┌────▼─────┐
         │in_progress│ → 📸拍照区 + 📝文字输入 + 「✅ 提交完工」
         └────┬─────┘
              │ 拍照 + POST /complete
         ┌────▼─────┐
         │   done   │  → 完工确认 + 照片回顾 + 「返回任务列表」
         └──────────┘

         任意状态可点击「⚠️ 上报异常」→ 底部 Sheet
```

#### 布局（in_progress 状态）

```
┌──────────────────────────┐
│ ← 返回  焊接工序           │
│ 项目: XX地产围挡  #PRJ001  │
├──────────────────────────┤
│                          │
│   📸 拍照区域              │  ← 占 40% 屏高，点击调相机/相册
│   ┌──────────────────┐   │
│   │   📷 点击拍照     │   │
│   └──────────────────┘   │
│   已拍: 🖼️ 🖼️ 🖼️ (3张)  │  ← PhotoGrid，可删除
│                          │
│   📝 备注（选填）          │
│   ┌──────────────────┐   │
│   │ 焊接已完成，焊缝平整 │   │
│   └──────────────────┘   │
│                          │
│   ┌──────────────────┐   │
│   │  ✅ 提交完工 (48px) │   │  ← 全宽主按钮
│   └──────────────────┘   │
│   ⚠️ 上报异常            │  ← 次要按钮
│                          │
├──────────────────────────┤
│ [📋任务] [📸报工] [👤我的] │
└──────────────────────────┘
```

#### 交互细节

1. **拍照**：`<input capture="environment" accept="image/*">` 直接调后置摄像头；或"相册选择"
2. **前端压缩**：1920px 宽 JPEG quality 80，再上传
3. **requirePhoto**：该工序 `requirePhoto=true` 时，无照片则按钮置灰 + 提示
4. **提交**：loading→spinner；成功后跳 `/production/my-tasks` + toast；409→toast + 刷新
5. **异常**：底部 Sheet，强制填写描述+可选拍照

### 4.2 亮点 #2：老板驾驶舱 ★★★

**路由:** `(app)/dashboard/boss`
**终端:** PC 专用
**使用者:** boss

```
┌──────────────────────────────────────────────────────┐
│ 驾驶舱 / 至胜标识                          2026-06-03 │
├──────────────────────────────────────────────────────┤
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐        │
│  │ 进行中8 │ │ 延期2  │ │ 待审批3 │ │ 今日完工12│        │  ← StatCard 行（可点击跳转）
│  └────────┘ └────────┘ └────────┘ └────────┘        │
│                                                      │
│  ┌─────────────────────┐ ┌──────────────────────┐    │
│  │ 项目进度分布(柱状图)  │ │ 应收风险              │    │
│  │                     │ │ 超期应收: ¥128,000   │    │
│  │                     │ │ 欠款Top5列表          │    │
│  └─────────────────────┘ └──────────────────────┘    │
│                                                      │
│  ┌──────────────────────────────────────────────┐    │
│  │ 今日动态（30s轮询）                            │    │
│  │ ▶10:23 张三 开始「焊接」— XX地产围挡           │    │
│  │ ✅09:45 李四 完工「下料」— XX集团标识牌        │    │
│  │ ⚠️09:12 王五 异常「色差」— XX广告             │    │
│  └──────────────────────────────────────────────┘    │
│                                                      │
│  ┌─────────────────────┐ ┌──────────────────────┐    │
│  │ 进行中项目（前5）     │ │ 待审批（前3，快捷操作） │    │
│  └─────────────────────┘ └──────────────────────┘    │
└──────────────────────────────────────────────────────┘
```

- StatCard 行可点击 → 跳转对应筛选列表
- 待审批支持快捷 approve/reject（不跳详情页）
- 轮询：React Query `refetchInterval: 30000`

### 4.3 亮点 #3：项目进度看板 ★★★

**路由:** `(app)/dashboard/project-board`
**终端:** PC 水平列，移动端横滑

```
PC: ┌──────────┬──────────┬──────────┬──────────┐
    │ 生产中(4) │ 质检(2)  │ 安装(1)  │ 已交付(6) │
    │┌────────┐│┌────────┐│┌────────┐│┌────────┐│
    ││ProjectCard...    ││...       ││...       ││
    │└────────┘│└────────┘│└────────┘│└────────┘│
    └──────────┴──────────┴──────────┴──────────┘

M:  列变成横滑容器，每列占屏幕 80% 宽
```

**ProjectCard** 显示：项目名、客户、负责人、当前工序、进度条、延期标记(⚠️红色边框)、更新时间。点击 → `/projects/[id]`。

### 4.4 亮点 #4：移动端员工任务台 ★★★

**路由:** `(worker)/production/my-tasks`
**终端:** 移动端专用
**使用者:** worker, designer, installer

```
┌──────────────────────────┐
│ ← 返回    我的任务         │
├──────────────────────────┤
│ ┌────────┬────────┬─────┐│
│ │进行中2 │ 可开始3 │ 逾期1││  ← GET /dashboard/my-tasks-summary
│ └────────┴────────┴─────┘│
│                          │
│ 🔴 进行中                  │
│ ┌──────────────────────┐ │
│ │ 焊接   XX地产围挡     │ │  ← in_progress → 红色左边框
│ │ #PRJ001 · 张三       │ │
│ │        [📸 完工报工]  │ │  → 跳转 /production/steps/[id]
│ └──────────────────────┘ │
│                          │
│ 🟢 可开始                  │
│ ┌──────────────────────┐ │
│ │ 打磨   XX学校标识     │ │  ← ready → 绿色左边框
│ │ #PRJ003 · 张三       │ │
│ │        [▶ 开始工作]  │ │  → POST /start，乐观移入"进行中"区
│ └──────────────────────┘ │
│                          │
│ 🔵 今日已完成 (折叠)       │
│                          │
├──────────────────────────┤
│ [📋任务] [📸报工] [👤我的] │
└──────────────────────────┘
```

**交互:**
- 「▶ 开始工作」→ POST start，成功后卡片即时移到"进行中"区
- 「📸 完工报工」→ 跳转 steps/[id]
- 逾期任务 ⚠️ 角标，排序置顶
- 轮询：React Query 30s

### 4.5 亮点 #5：应收账款看板 ★★★

**路由:** `(app)/receivables`
**终端:** PC
**使用者:** finance, boss

```
┌──────────────────────────────────────────────────────┐
│ 应收账款管理                                          │
├──────────────────────────────────────────────────────┤
│ ┌──────────┐ ┌──────────┐ ┌──────────┐              │
│ │应收总额   │ │超期应收   │ │待回收    │              │
│ │¥450,000  │ │¥128,000🔴│ │¥322,000  │              │
│ └──────────┘ └──────────┘ └──────────┘              │
│                                                      │
│ ┌────────────────────────┐ ┌────────────────────┐   │
│ │ 客户欠款排行 (Top 10)   │ │ 超期提醒             │   │
│ │ 1. XX地产 ¥65,000 🔴   │ │ ⚠️ XX地产 超期15天  │   │
│ │ 2. XX集团 ¥38,000 🔴   │ │ ⚠️ XX集团 超期7天   │   │
│ │ ...                    │ │ ...                 │   │
│ └────────────────────────┘ └────────────────────┘   │
│                                                      │
│ ┌──────────────────────────────────────────────┐    │
│ │ 应收明细列表                    [登记回款 Btn] │    │
│ │ 状态 │项目    │客户  │应收  │已收 │未收 │到期日│    │
│ │ 🔴超期│XX地产 │...  │...  │...  │... │05/15│    │
│ │ ...                                          │    │
│ └──────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────┘
```

**内嵌回款 Dialog：** 明细列表每行有「登记回款」按钮 → 弹出 Dialog（金额+方式+日期+备注）→ POST `/receivables/:id/payments`。**不做独立路由。**

---

## 五、质检员移动端流程（P0）

质检员 MVP 不通过 `(worker)` 底部导航，而是通过 `(app)` 路由进入：

```
质检员入口: /quality/checks（PC 列表页）
   │
   ├→ 点击某条质检 → /quality/checks/[id]（所有检查项列表）
   │     │
   │     └→ 点击某个检查项 → /quality/checks/[id]/items/[itemId]
   │           │
   │           ├→ 📸 拍照（multipart 上传）
   │           ├→ 选择 pass / fail / na
   │           ├→ 填写备注
   │           └→ 保存
   │
   └→ 所有检查项完成后 → 点击「完成质检」→ POST /complete
```

> `/quality/checks/[id]/items/[itemId]` 页面**必须移动端适配**（大按钮、拍照区、48px 触控），质检员可能用手机在现场操作。此页面放在 `(app)` 路由组内，通过 CSS 响应式适配移动端，不走 `(worker)` 布局。

> `/quality/my-checks` 移到 P1（待补充 `GET /api/v1/quality/my-checks` API）。

---

## 六、快速新建客户（P0，内嵌于 /projects/new）

`/projects/new` 页面的客户选择器：

```
客户: [搜索/选择已有客户 ▼]  [+ 新建客户]

点击「+ 新建客户」→ Dialog 弹出：
  ┌──────────────────────┐
  │ 新建客户              │
  │                      │
  │ 客户名称*  [________] │
  │ 联系人     [________] │
  │ 手机号     [________] │
  │ 来源       [选择 ▼]   │
  │                      │
  │      [取消]  [确定]   │
  └──────────────────────┘

确定后 → POST /customers → 返回值自动填入选择器
```

> **不做 `/customers/new` 独立路由。** `/customers` 列表页也可以放「+ 新建客户」按钮，弹出同样 Dialog。

---

## 七、模板 Seed 数据（P1 不建 UI）

MVP 通过 seed 脚本预置以下模板数据，不建配置页面：

### 工序模板（3个）

**1. 普通标识牌**
```json
[
  {"name":"设计","order":1,"requirePhoto":false,"departmentCode":"design","estimatedHours":2.0},
  {"name":"下料","order":2,"requirePhoto":false,"departmentCode":"workshop","estimatedHours":1.5},
  {"name":"切割","order":3,"requirePhoto":false,"departmentCode":"workshop","estimatedHours":2.0},
  {"name":"焊接","order":4,"requirePhoto":true,"departmentCode":"workshop","estimatedHours":3.0},
  {"name":"打磨","order":5,"requirePhoto":false,"departmentCode":"workshop","estimatedHours":1.5},
  {"name":"喷漆","order":6,"requirePhoto":true,"departmentCode":"workshop","estimatedHours":2.0},
  {"name":"组装","order":7,"requirePhoto":false,"departmentCode":"workshop","estimatedHours":1.0},
  {"name":"质检","order":8,"requirePhoto":true,"departmentCode":"qc","estimatedHours":0.5},
  {"name":"包装","order":9,"requirePhoto":false,"departmentCode":"workshop","estimatedHours":0.5},
  {"name":"发货/安装","order":10,"requirePhoto":true,"departmentCode":"install","estimatedHours":4.0}
]
```

**2. 发光字/灯光类**
```json
[
  {"name":"设计","order":1,"requirePhoto":false,"departmentCode":"design","estimatedHours":2.0},
  {"name":"下料","order":2,"requirePhoto":false,"departmentCode":"workshop","estimatedHours":2.0},
  {"name":"焊接","order":3,"requirePhoto":true,"departmentCode":"workshop","estimatedHours":3.0},
  {"name":"喷漆","order":4,"requirePhoto":true,"departmentCode":"workshop","estimatedHours":2.0},
  {"name":"灯光安装","order":5,"requirePhoto":false,"departmentCode":"workshop","estimatedHours":2.0},
  {"name":"发光测试","order":6,"requirePhoto":true,"departmentCode":"workshop","estimatedHours":0.5},
  {"name":"组装","order":7,"requirePhoto":false,"departmentCode":"workshop","estimatedHours":1.0},
  {"name":"质检","order":8,"requirePhoto":true,"departmentCode":"qc","estimatedHours":0.5},
  {"name":"包装","order":9,"requirePhoto":false,"departmentCode":"workshop","estimatedHours":0.5},
  {"name":"安装","order":10,"requirePhoto":true,"departmentCode":"install","estimatedHours":4.0}
]
```

**3. 地产/园区导视**
```json
[
  {"name":"设计确认","order":1,"requirePhoto":false,"departmentCode":"design","estimatedHours":3.0},
  {"name":"深化图","order":2,"requirePhoto":false,"departmentCode":"design","estimatedHours":2.0},
  {"name":"材料准备","order":3,"requirePhoto":false,"departmentCode":"workshop","estimatedHours":1.0},
  {"name":"生产制作","order":4,"requirePhoto":true,"departmentCode":"workshop","estimatedHours":8.0},
  {"name":"质检","order":5,"requirePhoto":true,"departmentCode":"qc","estimatedHours":1.0},
  {"name":"包装","order":6,"requirePhoto":false,"departmentCode":"workshop","estimatedHours":0.5},
  {"name":"现场安装","order":7,"requirePhoto":true,"departmentCode":"install","estimatedHours":8.0},
  {"name":"验收","order":8,"requirePhoto":true,"departmentCode":"install","estimatedHours":1.0}
]
```

### 质检模板（1个）

**通用标识质检**
```json
[
  {"label":"文字内容核对","category":"文字","required":true},
  {"label":"尺寸测量","category":"尺寸","required":true},
  {"label":"颜色比对","category":"颜色","required":true},
  {"label":"灯光测试","category":"灯光","required":false},
  {"label":"包装检查","category":"包装","required":false},
  {"label":"安装验收","category":"安装","required":false}
]
```

---

## 八、组件复用矩阵（P0 范围）

| 组件 | 复用场景 | 复用次数 |
|------|---------|---------|
| `StatusBadge` | 项目/工序/报价/收款/审批/质检状态 | ~25处 |
| `StatCard` | 驾驶舱/应收看板/任务台顶部 | ~12处 |
| `DataTable` | 项目/客户/报价/质检/应收列表 | ~8处 |
| `PhotoCapture` | 工序报工/异常/质检/安装 | ~4处 |
| `PhotoGrid` | 照片展示 | ~6处 |
| `AmountDisplay` | 报价/应收/回款 | ~15处 |
| `TaskCard` | 工人任务台列表 | 列表渲染 |
| `ProjectCard` | 看板列内 | 看板渲染 |
| `OverdueBadge` | 项目/应收/任务 | ~10处 |

### P1 组件（不在 Day 1-11 范围）

- `charts/simple-bar-chart`（驾驶舱柱状图，P0 用纯数字替代）
- `template-form / steps-config-editor`（模板编辑器，P0 用 seed）
- `my-tasks-summary`（作为独立页面已删除，保留组件）

---

## 九、菜单可见性（按角色）

| 菜单项 | admin | boss | project_manager | finance | workshop_leader | worker | **designer** | qc_inspector | installer |
|--------|-------|------|-----------------|---------|-----------------|--------|-------------|-------------|-----------|
| 工作台/驾驶舱 | ✓ | ✓ | - | - | - | - | - | - | - |
| 工作台/看板 | ✓ | ✓ | ✓ | ✓ | ✓ | - | ✓ | ✓ | - |
| 项目/项目列表 | ✓ | ✓ | ✓ | ✓ | ✓ | - | ✓ | - | - |
| 项目/客户 | ✓ | ✓ | ✓ | ✓ | - | - | - | - | - |
| 报价/报价列表 | ✓ | ✓ | ✓ | ✓ | - | - | - | - | - |
| 审批/待审批 | ✓ | ✓ | - | - | - | - | - | - | - |
| 审批/我的提交 | - | - | ✓ | ✓ | ✓ | - | ✓ | - | - |
| 生产/模板(P1) | ✓ | ✓ | ✓ | - | ✓ | - | - | - | - |
| 生产/任务(管理) | ✓ | ✓ | ✓ | - | ✓ | - | - | - | - |
| 生产/我的任务 | - | - | - | - | ✓ | ★ | ★ | ★ | ★ |
| 质量/模板(P1) | ✓ | ✓ | ✓ | - | - | - | - | ✓ | - |
| 质量/检查 | ✓ | ✓ | ✓ | - | - | - | - | ★ | - |
| 财务/应收 | ✓ | ✓ | - | ✓ | - | - | - | - | - |
| 系统(P1) | ✓ | - | - | - | - | - | - | - | - |

> ★ 表示该角色的核心操作页面。菜单数据由 `/auth/me` 返回的 `menus` 树决定，seed 时据此写入 `role_menus`。

---

## 十、P1 / P2 / 不做 清单

### P1（Day 11-14 有余力再做）

| 项目 | 说明 |
|------|------|
| `/admin/*`（用户/部门/角色/菜单管理） | seed 预置数据即可 |
| `/production/templates/*` | 模板 CRUD UI，seed 3个模板 |
| `/quality/templates/*` | 质检模板 CRUD UI，seed 1个模板 |
| `/quality/my-checks` | 需要配套 `GET /api/v1/quality/my-checks` API |
| `/approvals/my-requests` | 审批提交记录列表 |
| 通知中心 | - |
| 全局搜索 | - |
| `X-Data-Hash` 轮询优化 | React Query 30s 足够 |
| `charts/simple-bar-chart` | P0 用纯数字替代 |

### P2（MVP 不做）

| 项目 | 说明 |
|------|------|
| `/settings` 个人设置页 | 密码修改可放头像下拉 |
| PWA 配置 | ADR-008 后置 |

### 明确不做

- 原生 App / 小程序
- 通知中心（实时推送）
- 全局搜索
- BPMN 流程编辑器
- 自定义字段配置器

---

## 附：v3 修订对照

| # | v2 问题 | v3 修正 |
|---|---------|---------|
| 1 | P0 数量写"15页/18页"容易误导 | **改为"P0 核心页面容器"24个**，不按路由数量死算；内嵌能力归入宿主页面 |
| 2 | 内嵌能力未标注 | **明确**：AssignStep 内嵌于 /tasks/[id]、回款 Dialog 内嵌于 /receivables、文件+时间线内嵌于 /projects/[id]、检查项入口内嵌于 /checks/[id] |
| 3 | AssignStep 放在 P1 | **纠正为 P0**：不做独立路由，但必须在 /production/tasks/[id] 内嵌 `AssignStep` 组件 |
| 4 | /quality/my-checks 无 API 对应 | **确认 P1**：P0 质检员通过 /quality/checks → /checks/[id] → items/[itemId] 路径操作；检查项填写页**必须移动端适配** |
| 5 | /customers/new 独立路由 | **合并**：不做独立路由，/projects/new 和 /customers 列表内嵌「快速新建客户」Dialog |
| 6 | 模板在 P1 但无 seed 方案 | **补充**：3 个工序模板 + 1 个质检模板的完整 seed JSON |
| — | designer 菜单权限 | v2 已修正，v3 沿用 |
| — | 路由组简化 | v2 已修正为 (auth)/(app)/(worker)，v3 沿用 |
| — | X-Data-Hash | v2 已移 P1，v3 沿用 |

---

## 关键决策记录

| # | 决策 | 说明 |
|----|------|------|
| R-001 | 三种路由组 | (auth) / (app) / (worker)，不依赖 middleware 判断 isMobile |
| R-002 | MobileWorkerLayout | 底部三 Tab 任务/报工/我的，一线员工统一 |
| R-003 | 内嵌优于独立路由 | AssignStep、回款、文件、时间线、快速新建客户均内嵌 |
| R-004 | 模板 P1 + seed | 3个工序模板 + 1个质检模板 seed 预置 |
| R-005 | AssignStep P0 | 任务创建后 assignedToId=null，必须分派员工才看得见 |
| R-006 | 质检流程 /quality/checks | 填写检查项页面移动端适配 |
| R-007 | 快速新建客户 Dialog | 不建独立路由，在项目中可即时新增 |