# 风险登记册

> 最后更新: 2026-06-03 | 版本: v2（定稿）
> 基于: schema_decisions.md v3 | api_decisions.md v3 | route_decisions.md v3 | walking_skeleton.md v3
> 分类: 🔴 高风险 🔶 中风险 🟢 低风险
> 共 27 项风险

---

## 一、技术风险

### R-01: Prisma Schema 复杂关系 + 事务正确性 🔴

| 项 | 内容 |
|----|------|
| 风险 | `schema.prisma` 25 张表，多对多关系 4 组（user_roles/role_permissions/role_menus），自引用 2 组（departments/menus），JSONB 字段 7 个。首次 migration 可能遗漏关系或索引；事务边界不正确导致数据不一致 |
| 影响 | Day 1 migration 失败→后续全部阻塞；事务边界不对→报工/审批/回款出现脏数据，演示时暴露 |
| 概率 | 中 |
| 缓解 | Day 1 必须执行 `prisma validate` + `prisma migrate dev` 严格验证；schema 按模块分区注释；Day 6-7 事务逻辑（approve/completeStep/registerPayment）用 Prisma `$transaction([])` 显式包裹；Day 13 做事务边界专项测试 |
| 如果发生 | migration 失败→退回修正 schema，不得跳过；事务错误→Day 13 优先修复 |

### R-02: JWT + Permissions Guard 实现有漏洞 🔶

| 项 | 内容 |
|----|------|
| 风险 | JWT 过期处理、refresh token 逻辑、Permissions Guard 与 NestJS 生命周期配合不当，导致认证绕过或权限误判 |
| 影响 | 某角色看到不该看的数据，或报工被无权限用户操作 |
| 概率 | 中 |
| 缓解 | Day 2 使用 NestJS 标准 `@nestjs/passport` + `@nestjs/jwt`；Guard 用 `@SetMetadata` 装饰器模式，不自己造轮子；Day 3 走查 9 角色菜单正确性 |
| 如果发生 | Day 3 走查发现→Day 4 上午修复 |

### R-03: 文件上传三段式（上传→事务→补偿）实现复杂度 🔴

| 项 | 内容 |
|----|------|
| 风险 | 文件保存到磁盘后，数据库事务失败时需删除文件作为补偿。但如果补偿删除也失败（磁盘满/权限问题），会残留垃圾文件 |
| 影响 | 拍照报工是亮点 #1，文件上传不可靠会导致演示核心场景失败 |
| 概率 | 中 |
| 缓解 | Day 7 实现基础版时用 try/catch + fs.unlink 做补偿，不追求完美；★ MVP 不做后端缩略图（前端已做图片压缩，后端只保存文件和记录 URL）；sharp / jimp / 缩略图生成全部放 P1，避免依赖安装风险；Day 13 做文件残留清理测试 |
| 如果发生 | 补偿失败→残留文件可手动清理，不阻塞演示 |

### R-04: Decimal 金额精度在 JS 端丢失 🟢

| 项 | 内容 |
|----|------|
| 风险 | 报价/应收金额在前后端传输时如果某处用 `parseFloat()` 或 `Number()` 转换，导致精度丢失 |
| 影响 | 金额显示不一致（如 ¥35.50 变 ¥35.4999...），演示时显得不专业 |
| 概率 | 低 |
| 缓解 | 第三节 v3 已明确：API 全部 `string` 传输；前端 `AmountDisplay` 组件统一用 `Intl.NumberFormat` 格式化，不做任何数学运算；shared 包定义 DTO 类型约束为 `string` |
| 如果发生 | 全局搜索 `parseFloat` / `Number(` 替换 |

### R-05: 并发保护的条件更新被开发遗漏 🔶

| 项 | 内容 |
|----|------|
| 风险 | `updateMany` + `WHERE status=预期值` 的条件更新可以有效防止并发重复操作（返回 count=0→409），但实际风险不是条件更新本身无效，而是**开发时遗漏条件更新**或**绕过统一 Service 直接写 DB** |
| 影响 | 双重点击或网络重试导致重复报工、重复审批 |
| 概率 | 中 |
| 缓解 | startStep / completeStep / skipStep 必须统一使用条件 updateMany，count=0 返回 409；所有状态变更严格走 ProductionService / ApprovalService，不允许 Controller 直接调 Prisma；Day 13 用手动双击测试验证 |
| 如果发生 | 排查是否有直接调用 Prisma 的代码，统一走 Service |

### R-25: React Query + AuthStore + URL State 边界混乱 🔶

| 项 | 内容 |
|----|------|
| 风险 | 状态管理分散在 React Query（服务端缓存）、AuthStore（用户/权限）、URL query（筛选/分页）三处，如果边界不清，会出现"列表排序后切换路由再回来排序丢失"、"token 过期后报工请求带旧 token 无提示"等问题 |
| 影响 | 前端状态不一致，操作结果不符合预期 |
| 概率 | 中 |
| 缓解 | 明确边界：AuthStore 只存 token/user/roles/permissions/menus（不存业务数据）；业务数据全部走 React Query（staleTime 30s）；列表筛选和分页走 URL query（`useSearchParams`）；mutation 成功后 `invalidateQueries` 刷新关联列表；api-client 在 401 时清除 AuthStore → redirect /login |
| 如果发生 | Day 3 建立状态边界规则，后续每发现越界即修正 |

### R-26: shadcn/ui + Tailwind 版本兼容 🔶

| 项 | 内容 |
|----|------|
| 风险 | shadcn/ui 本质是复制源码到项目中，如果 Tailwind 版本不兼容或组件源码与项目配置冲突（如 CSS 变量未定义、主题色缺失），UI 渲染异常 |
| 影响 | 页面样式错乱，按钮/表格/Dialog 不可用 |
| 概率 | 中 |
| 缓解 | Day 1 固定依赖版本（`tailwindcss@3`、`shadcn/ui@latest` compatible）；按需添加组件（不一股脑 init 全部）；Claude Code 生成 UI 前先读取已有组件写法保持一致；优先使用 Button/Card/Input/Dialog/Sheet/Table/Select/Badge；Day 3 验证全局样式和主题变量 |
| 如果发生 | 检查 `globals.css` 中 CSS 变量是否完整，逐个修复 |

---

## 二、业务逻辑风险

### R-06: 工序自动流转（autoFlow）边界情况遗漏 🔴

| 项 | 内容 |
|----|------|
| 风险 | autoFlow 逻辑涉及多条判断：下一步骤存在→pending→ready / 不存在→检查 task 全部步骤 / 全部 done→task done→project qa。边界情况包括：步骤被 skip 后流转、最后一步 done 但前面有 pending（异常场景）、project 下多个 task 的推进逻辑、质检关联 processStepId 的流转 |
| 影响 | 工序流转卡住，下一步骤不出现，工人看不到任务，报工闭环断裂 |
| 概率 | 中 |
| 缓解 | Day 7 实现 autoFlow 时写清楚完整逻辑（参考第三节 v3 伪代码）；Day 7 下午手动测试：①单步骤任务 ②最后一步 done ③中间步骤 skip ④同 project 多 task ⑤只有部分 task done 时不推进 project；Day 13 做全面边界测试 |
| 如果发生 | Day 7 未通过的边界→Day 8 上午优先修复 |

### R-07: Approval 事务中 project.status 联动时机错误 🔶

| 项 | 内容 |
|----|------|
| 风险 | quotation approve 时同步更新 project.status='approved'，但如果 project.status 此时不是 'pending_approval'（被其他操作改了），直接覆盖会导致状态跳跃。同理 reject 时覆盖为 'rejected' |
| 影响 | 项目状态不可信，演示时状态显示异常 |
| 概率 | 中 |
| 缓解 | approve/reject 中的 project 更新加条件：`WHERE status='pending_approval'`；只更新 matching 行；其他 targetType（delivery）同理加条件 `WHERE status='installing'`；Day 6 测试时故意制造状态不匹配场景 |
| 如果发生 | Day 6 或 Day 13 修复，加条件 UPDATE |

### R-08: overdue 计算时机导致"刚刚逾期"不显示 🔶

| 项 | 内容 |
|----|------|
| 风险 | overdue 在查询时计算 `dueDate < now() AND status != 'paid'`。如果 `dueDate` 是 UTC 时间而前端展示用本地时间，时区差异可能导致提前/延后一天显示逾期 |
| 影响 | 应收看板逾期标记不准确 |
| 概率 | 中 |
| 缓解 | 全部时间用 UTC 存储和传输（ISO 8601）；前端展示时用 `Intl.DateTimeFormat` 转本地时区；overdue 判断用服务端 `NOW()`（PostgreSQL 函数），不做 JS 时间比对；Day 10 用种子数据验证时区显示 |
| 如果发生 | 统一为 UTC 判断，Day 10 修正 |

### R-09: assignedToId 全 null，忘记分派则工人看不到任务 🔶

| 项 | 内容 |
|----|------|
| 风险 | 这是设计决策，非 bug。但演示时如果 workshop_leader 角色不了解流程，创建任务后没分派，工人 my-tasks 为空 |
| 影响 | 演示流程卡住，"工人看不到任务"被误解为系统 bug |
| 概率 | 高（演示人员不熟悉流程） |
| 缓解 | Day 8 AssignStep 组件放在任务详情页显眼位置，创建任务后自动跳转详情页并提示"请分派负责人"；seed-demo 数据中预先分配好负责人；演示脚本明确写"创建任务后请先分派负责人" |
| 如果发生 | 演示时临时用 workshop_leader 账号分派，或 seed-demo 数据预先分派好 |

---

## 三、日程风险

### R-10: Day 9 移动端报工闭环是单点瓶颈，不可延期 🔴

| 项 | 内容 |
|----|------|
| 风险 | Day 9 依赖 Day 7（Production 后端）、Day 8（PhotoCapture 组件），如果 Day 7-8 延迟，Day 9 必然延迟。而 Day 9 是演示核心亮点，不能砍 |
| 影响 | 演示失去最大卖点 |
| 概率 | 中 |
| 缓解 | Day 7 聚焦最小闭环（6 个 Must + my-tasks-summary），砍掉非核心；Day 8 下午确保 PhotoCapture/PhotoGrid/image-compress 就绪；Day 9 如果有延迟，压缩 Day 10 Should Have 任务；**Day 9 优先级高于一切** |
| 如果发生 | Day 9 未完成→Day 10 上午优先完成，压缩 Quality Should Have |

### R-11: Week 2 前半段（Day 8-10）任务密集 🔶

| 项 | 内容 |
|----|------|
| 风险 | Day 8（PC前端+移动端组件）、Day 9（★移动端核心）、Day 10（Receivable+Quality 双模块），一个延迟导致后续积压 |
| 影响 | Week 2 后半段无缓冲 |
| 概率 | 高 |
| 缓解 | Day 8-10 严格执行 Must/Should/Can Cut 优先；Day 10 的 Quality 已缩小为最小版；Day 11-12 有缓冲空间；如 Day 10 完不成，Quality 移到 Day 11 Should Have（先保证 Receivable） |
| 如果发生 | Quality 最小版先做创建+填写（砍掉完成质检推进逻辑），Day 11 补 |

### R-12: seed-demo 数据真实度不够 🔶

| 项 | 内容 |
|----|------|
| 风险 | 客户名是"测试客户A"、项目名是"test project"，演示不够真实，老板无法代入 |
| 影响 | 演示说服力下降 |
| 概率 | 中 |
| 缓解 | Day 3 启动 seed-demo 时就用真实感名称（XX地产围挡项目、XX集团发光字）；Day 12 专门留半天完善时间线（报工时间戳模拟真实节奏）；状态分布覆盖完整生命周期 |
| 如果发生 | Day 12 集中打磨 seed-demo 数据 |

### R-13: Docker / 环境问题导致 Day 1 阻塞 🟢

| 项 | 内容 |
|----|------|
| 风险 | Docker Desktop 未启动/端口冲突/PostgreSQL 镜像拉取失败，Day 1 脚手架无法搭建 |
| 影响 | 整个计划顺延 |
| 概率 | 低 |
| 缓解 | 开发前确认 Docker 运行正常；docker-compose.yml 使用固定端口 5432；准备 fallback 方案（直接用本地安装的 PostgreSQL） |
| 如果发生 | 跳过 Docker，直接用本地 PostgreSQL |

### R-27: MVP 范围膨胀 🔴

| 项 | 内容 |
|----|------|
| 风险 | 开发过程中遇到"这个功能也很简单，顺便做掉"或者"如果加一个 XXX 演示会更好"的诱惑，导致 Day 1-14 计划外任务插入，核心 Must Have 被挤压 |
| 影响 | 核心亮点未完成，演示失败 |
| 概率 | 高（1人开发容易"自激"） |
| 缓解 | 严格执行 walking_skeleton.md 的 Must/Should/Can Cut 分级；每天只保证当天 Must；新需求默认进入 P1/P2，不插入 Day 1-14 计划；Day 9 移动端报工闭环优先级最高，任何新任务不得冲击 Day 9；每日结束时 review：今天是否做了计划外的任务？ |
| 如果发生 | 发现范围膨胀→立即停手，返回当天 Must Have；砍掉已做的额外功能（git stash 或不 merge） |

---

## 四、集成风险

### R-14: 响应式断点不匹配导致布局错乱 🔶

| 项 | 内容 |
|----|------|
| 风险 | (app) 路由组内的页面同时服务 PC 和移动端（如审批列表、质检填写），如果某些组件没做响应式适配，移动端显示异常 |
| 影响 | 移动端体验差 |
| 概率 | 中 |
| 缓解 | Day 3 建立 tailwind 响应式断点规范（mobile-first：默认 mobile，`md:`→tablet，`lg:`→PC）；每个 P0 页面提交前用 Chrome DevTools 375px 检查；Day 13 专属检查项 |
| 如果发生 | Day 13 集中修复 CSS |

### R-15: (worker) 和 (app) 路由组 Auth 逻辑重复或冲突 🔶

| 项 | 内容 |
|----|------|
| 风险 | Next.js App Router 中 layout 的认证逻辑可能与 NestJS JWT Guard 重复或冲突；(worker) 路由组的 MobileWorkerLayout 可能未正确注入 AuthStore |
| 影响 | 未登录可访问受限页面，或登录后白屏 |
| 概率 | 中 |
| 缓解 | RootLayout 统一注入 AuthProvider；(app) 和 (worker) 的 layout 各自检查 AuthStore 状态，未登录→redirect /login；Day 3 测试两个路由组的登录态一致性 |
| 如果发生 | Day 3 测试发现→修正 middleware 或 layout 逻辑 |

### R-16: 前端 api-client 和后端响应格式不匹配 🟢

| 项 | 内容 |
|----|------|
| 风险 | api-client 假设响应格式是 `{ code, data, message }`，但后端某处返回了裸数据或不同格式 |
| 影响 | 数据无法正确解析 |
| 概率 | 低 |
| 缓解 | Day 1 就建立全局 TransformInterceptor 确保所有响应走统一格式；Day 3 api-client 封装时统一解包 `res.data`；如果后端某处遗漏，全局异常过滤器兜底 |
| 如果发生 | 改后端 TransformInterceptor 覆盖范围 |

---

## 五、数据与状态风险

### R-17: 项目状态和报价状态在演示时不同步 🔴

| 项 | 内容 |
|----|------|
| 风险 | projects.status 和 quotations.status 是两个独立维度，如果审批事务未正确联动（第三节 v3 和第五节 v3 已明确），可能出现"报价已通过但项目还在 pending_approval" |
| 影响 | 演示时老板看到数据矛盾，丧失信任 |
| 概率 | 中 |
| 缓解 | Day 6 ApprovalService 严格实现同一 transaction 内更新两张表，加条件 UPDATE；Day 13 全流程测试中专门验证 quotation→project 状态一致性；seed-demo 数据中两个状态对齐 |
| 如果发生 | Day 6/13 修复事务逻辑，sync seed 数据 |

### R-18: feedbackType 未正确区分，驾驶舱动态展示混乱 🟢

| 项 | 内容 |
|----|------|
| 风险 | start/completion/abnormality 三种 feedbackType 在写入时用错，驾驶舱"今日动态"出现完成事件显示为开始事件 |
| 影响 | 驾驶舱动态列表不准确 |
| 概率 | 低 |
| 缓解 | Day 7 在对应的 Service 方法中硬编码 feedbackType（startStep→'start'/completeStep→'completion'/reportAbnormality→'abnormality'），不留给前端传参；Day 11 驾驶舱查询时用图标区分三种类型 |
| 如果发生 | 检查 Service 方法中的硬编码值 |

---

## 六、角色与权限风险

### R-19: 9 角色权限粒度不够细 🔶

| 项 | 内容 |
|----|------|
| 风险 | 权限矩阵定义了模块级操作权限，但项目级/数据级权限（如"只能看自己负责的项目"）在 MVP 中未做。可能出现 worker 看到其他 worker 的任务 |
| 影响 | 安全性不完整，但 MVP 单机演示影响较小 |
| 概率 | 中 |
| 缓解 | 对敏感查询强制加 `orgId` 过滤（所有表有 orgId）；`GET /production/my-steps` 强制过滤 `assignedToId=currentUserId`；演示数据中不同 worker 分配不同任务展示多用户场景，但实际演示只用 1-2 个账号 |
| 如果发生 | 补充查询条件，Day 12 走查时逐个角色检查 |

### R-20: Permissions Guard 未覆盖所有 API 🟢

| 项 | 内容 |
|----|------|
| 风险 | 某些 NestJS Controller 遗漏 `@RequirePermissions` 装饰器，导致无权限用户能调用 |
| 影响 | 演示时越权操作 |
| 概率 | 低 |
| 缓解 | Day 2 建立 Permissions Guard 后所有 P0 端点显式声明权限；至少 JWT Guard 全局生效（必须登录） |
| 如果发生 | Day 12 走查时补充 |

---

## 七、环境与工具风险

### R-21: Claude Code 生成代码质量不稳定 🔶

| 项 | 内容 |
|----|------|
| 风险 | Claude 生成的 NestJS/Next.js 代码可能存在 import 路径错误、Prisma 查询语法不准、TypeScript 类型不匹配、shadcn/ui 组件用法过时 |
| 影响 | 每次生成后需手动调试，拖慢进度 |
| 概率 | 高 |
| 缓解 | 每次生成后立即验证（手动运行/curl 测试）；关键逻辑（事务/权限/autoFlow）优先参考官方文档写法；复杂 Service 方法先写伪代码确认逻辑再生成代码 |
| 如果发生 | 逐个修复，不计入计划时间（已在 task 粒度中考虑调试开销） |

### R-22: Superpowers 或 OpenSpec 工具链不稳定 🟢

| 项 | 内容 |
|----|------|
| 风险 | Superpowers brainstorming 服务器依赖 Node 进程；OpenSpec CLI 可能出现兼容问题 |
| 影响 | 无法使用技能辅助 |
| 概率 | 低 |
| 缓解 | Superpowers 不是必须依赖（brainstorming 可由对话替代）；OpenSpec 主要用于规格归档，不阻塞开发 |
| 如果发生 | 跳过 Superpowers，直接用对话完成 |

---

## 八、演示风险

### R-23: 演示时环境问题导致无法访问 🔴

| 项 | 内容 |
|----|------|
| 风险 | 本机演示依赖 Docker + PostgreSQL + API + Web 四个进程，任何一个挂了演示失败 |
| 影响 | 演示失败，最严重后果 |
| 概率 | 中 |
| 缓解 | Day 14 在干净环境执行全流程验证；README 写清楚启动步骤；准备演示前 checklist；演示时提前 30 分钟启动确认 |
| **fallback 方案（★ 修订）**： |
| | **Fallback 1**：本地 PostgreSQL，不走 Docker（`psql` 直连） |
| | **Fallback 2**：提前录制完整演示视频（屏幕录制走一遍五大亮点） |
| | **Fallback 3**：准备关键页面截图（驾驶舱/看板/应收/报工/任务台 各 1 张）+ 演示脚本 |
| | ❌ 不使用 SQLite fallback（JSONB/Decimal/复杂事务在 SQLite 下风险更大） |
| 如果发生 | ①尝试重启 Docker+DB ②降级到本地 PG ③降级到视频演示 ④降级到截图讲解 |

### R-24: 五大亮点中某个场景在演示时操作出错 🔶

| 项 | 内容 |
|----|------|
| 风险 | 演示时点击按钮无反应、拍照权限未授权（浏览器）、页面 500 错误 |
| 影响 | 中断演示节奏 |
| 概率 | 中 |
| 缓解 | Day 14 排练三次演示路径；准备备用演示路径（如果拍照报工出错，先展示任务列表和驾驶舱）；浏览器提前授权摄像头权限；演示用 Chrome（兼容性最好） |
| 如果发生 | 跳过出错步骤，转向下一个亮点；不要当场调试 |

---

## 风险汇总矩阵

| # | 风险 | 级别 | 概率 | 影响 | 关键缓解日 |
|----|------|------|------|------|-----------|
| R-01 | Prisma 复杂关系 + 事务 | 🔴 | 中 | 高 | Day 1, 6, 7, 13 |
| R-03 | 文件上传三段式复杂度 | 🔴 | 中 | 高 | Day 7, 13 |
| R-06 | autoFlow 边界遗漏 | 🔴 | 中 | 高 | Day 7, 13 |
| R-10 | Day 9 移动端单点瓶颈 | 🔴 | 中 | 最高 | Day 7-9 |
| R-17 | 项目/报价状态不同步 | 🔴 | 中 | 高 | Day 6, 13 |
| R-23 | 演示环境问题 | 🔴 | 中 | 最高 | Day 14 |
| R-27 | MVP 范围膨胀 | 🔴 | 高 | 高 | 每日 |
| R-02 | JWT Guard 漏洞 | 🔶 | 中 | 中 | Day 2, 3 |
| R-05 | 并发保护条件更新遗漏 | 🔶 | 中 | 中 | Day 7, 13 |
| R-07 | Approval 状态时机 | 🔶 | 中 | 中 | Day 6 |
| R-08 | overdue 时区 | 🔶 | 中 | 中 | Day 10 |
| R-09 | assignedToId 忘记分派 | 🔶 | 高 | 中 | Day 8, 12 |
| R-11 | Week 2 任务密集 | 🔶 | 高 | 中 | Day 8-10 |
| R-12 | Demo 数据不真实 | 🔶 | 中 | 中 | Day 3, 12 |
| R-14 | 响应式布局问题 | 🔶 | 中 | 中 | Day 3, 13 |
| R-15 | 路由组认证重复 | 🔶 | 中 | 中 | Day 3 |
| R-19 | 角色权限粒度 | 🔶 | 中 | 低 | Day 2, 12 |
| R-21 | Claude 代码质量 | 🔶 | 高 | 中 | 持续 |
| R-24 | 演示操作失误 | 🔶 | 中 | 中 | Day 14 |
| R-25 | React Query/AuthStore/URL state 混乱 | 🔶 | 中 | 中 | Day 3, 持续 |
| R-26 | shadcn/ui + Tailwind 兼容 | 🔶 | 中 | 中 | Day 1, 3 |
| R-04 | Decimal 精度丢失 | 🟢 | 低 | 低 | Day 5 |
| R-13 | Docker 环境 | 🟢 | 低 | 中 | Day 1 |
| R-16 | API 格式不匹配 | 🟢 | 低 | 中 | Day 1, 3 |
| R-18 | feedbackType 错误 | 🟢 | 低 | 低 | Day 7 |
| R-20 | Permissions Guard 遗漏 | 🟢 | 低 | 低 | Day 2, 12 |
| R-22 | Superpowers 不稳定 | 🟢 | 低 | 低 | 持续 |

**统计：** 🔴 7 项 | 🔶 14 项 | 🟢 6 项 | 共 27 项

---

## 追加强化措施

| 措施 | 对应风险 | 实施时机 |
|------|---------|---------|
| Day 7 完成 autoFlow 后立即跑 5 种边界用例 | R-06 | Day 7 下午 |
| Day 9 设为不可延期红线，前一天确认依赖就绪 | R-10 | Day 8 下午 |
| Day 12 全角色走查用 checklist 逐项核对 | R-19, R-20 | Day 12 |
| Day 14 提前 30 分钟启动全部服务 | R-23 | Day 14 |
| 每个 Day 结束前 15 分钟做本日验收检查 | R-11, R-27 | 每日 |
| seed-demo 数据用真实感名称，时间和状态分布自然 | R-12 | Day 3 起持续 |
| 明确状态边界：AuthStore/React Query/URL 三权分立 | R-25 | Day 3 |
| 固定 shadcn/ui + Tailwind 版本，按需添加组件 | R-26 | Day 1 |
| 新需求默认 P1/P2，严格守 Must/Should/Can Cut | R-27 | 每日 |

---

## v2 修订对照

| # | v1 问题 | v2 修正 |
|---|---------|---------|
| 1 | R-05 说条件更新"只能防同一连接" | **修正**：updateMany+WHERE 可防并发重复；真正风险是开发遗漏条件更新 |
| 2 | R-23 含 SQLite fallback | **替换**：Fallback 1→本地 PG / Fallback 2→视频 / Fallback 3→截图；不做 SQLite |
| 3 | R-03 含 sharp/缩略图 | **修正**：MVP 不做后端缩略图（前端已压缩），sharp/jimp 全部 P1 |
| 4 | — | **新增 R-25**：React Query + AuthStore + URL state 边界混乱 |
| 5 | — | **新增 R-26**：shadcn/ui + Tailwind 版本兼容 |
| 6 | — | **新增 R-27**：MVP 范围膨胀 |
| 7 | 未写文件 | **已写入** `docs/context/risk_register.md` |