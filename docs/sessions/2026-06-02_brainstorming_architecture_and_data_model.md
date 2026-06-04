# 2026-06-02 — Brainstorming: 架构与数据模型设计

## 会话概要

使用 Superpowers brainstorming 技能，基于 FactoryDX_MVP_Context_v3_Zhisheng.docx 进行分析设计。

## 流程

1. 读取 using-superpowers 技能规则
2. 读取 brainstorming 技能规则
3. 完整读取 docx 文档（段落 + 表格）
4. 启动视觉陪伴服务器 (http://localhost:54165)
5. 4 轮澄清问题：
   - Q1: MVP 目标优先级？→ B: 业务闭环完整 + 亮点页面
   - Q2: 角色覆盖范围？→ A: 全角色9个
   - Q3: 亮点页面优先级？→ 5个全要
   - Q4: 开发力量？→ A: 1人+Claude，每天8小时
6. 3 方案对比（视觉陪伴展示）→ 用户选 C: 垂直切片
7. 第一节：架构确认，用户提出 8 点调整 → 修订确认
8. 第二节：数据模型确认

## 确认的设计

### 架构
- Monorepo (pnpm + turborepo)
- 10 模块：core/customer/project/quotation/production/quality/receivable/dashboard/config-lite/activity
- 模块结构：manifest.ts + api/ + web/ + shared/ + specs/ + README.md
- Prisma schema 单文件集中管理
- packages/shared 纯 TS 类型，不放 NestJS DTO

### 数据模型
- 约 25 张核心表
- JSONB 用于 customData / stepsConfig / photos / items
- 项目 10 状态流转 / 工序 3 状态 / 审批 2-3 状态 / 收款 3 状态
- UUID (cuid2) 主键

## 产出文件

- docs/context/project_context_current.md
- docs/context/technical_decisions.md
- docs/context/schema_decisions.md
- docs/context/claude_handoff_current.md
