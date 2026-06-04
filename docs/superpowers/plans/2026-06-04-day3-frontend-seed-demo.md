# Day 3: Frontend Infrastructure + Seed-Demo + Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the frontend foundation: api-client with JWT auto-injection, AuthStore for user state, login page, AppLayout with role-filtered sidebar, MobileWorkerLayout with bottom tabs, seed-demo script with template data, and shared UI components.

**Architecture:**
- React Context for AuthStore (lightweight, no zustand dependency for MVP)
- `lib/api-client.ts` wraps native `fetch` with JWT injection and 401 redirect
- API Base URL: `process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001/api'`
  - Day 2 backend serves `/api/auth/login`, `/api/auth/me`, `/api/health`
  - **Do NOT use `/api/v1` anywhere in Day 3.** Day 3 does not modify backend.
- `(auth)` route group: centered login page calling POST /api/auth/login
- `(app)` route group: AppLayout with 240px sidebar + top bar
- `(worker)` route group: MobileWorkerLayout with bottom 3-tab navigation
- **Client component rule:** any file using `useState`/`useEffect`/`useRouter`/`usePathname`/`localStorage`/`useAuth` must start with `'use client'` directive
  - AuthStore, login page, Sidebar, TopBar, BottomNav, MobileWorkerLayout all must be client components
  - RootLayout may remain server component, but wrapping `<AuthProvider>` must be a client component wrapper
- `prisma/seed-demo.ts` seeds **only** `production_templates` (3) and `quality_checklist_templates` (1)
  - Does NOT seed customers, projects, quotations, production_tasks, receivables
- Shared components (StatusBadge, StatCard, EmptyState, AmountDisplay) as Should Have

**Tech Stack:**
- Next.js 14 App Router + React 18 + Tailwind CSS v3
- shadcn/ui components (Button, Card, Input, Sheet, Badge, Avatar, DropdownMenu)
- Native `fetch` (no axios)

---

## Execution Notes
- Day 3 contains ONLY frontend infrastructure + seed-demo work.
- Do NOT implement business modules (customers/projects/quotations/production/quality/receivables).
- Do NOT start Day 4 tasks.
- Every step must be verified before continuing.
- If a verification step fails, stop and fix before proceeding.
- All commands use **pnpm** or **pnpm exec** — **never npx or npm**.
- API server must be running (port 3001) for frontend pages that call /auth/login and /auth/me.

---

### Task 1: Install Frontend UI Dependencies

**Files:**
- Modify: `apps/web/package.json`

**Create/Modify:**
- Add all required Radix UI primitives and shadcn/ui utility libraries.

**Execute:**
- Run: `pnpm --filter web add @radix-ui/react-slot @radix-ui/react-dialog @radix-ui/react-avatar @radix-ui/react-dropdown-menu class-variance-authority clsx tailwind-merge lucide-react`

**Verify:**
- Run: `pnpm --filter web exec node -e "require('@radix-ui/react-slot'); require('@radix-ui/react-dialog'); require('@radix-ui/react-avatar'); require('@radix-ui/react-dropdown-menu'); require('class-variance-authority'); require('clsx'); require('tailwind-merge'); require('lucide-react'); console.log('OK ui deps')"`

**Pass Criteria:**
- All 8 packages resolve successfully.

**Pass Criteria:**
- core UI dependencies installed.

**Failure Handling:**
- Reinstall dependencies.

---

### Task 2: Add shadcn/ui Components

**Files:**
- Create: `apps/web/src/lib/utils.ts`
- Create: `apps/web/src/components/ui/button.tsx`
- Create: `apps/web/src/components/ui/card.tsx`
- Create: `apps/web/src/components/ui/input.tsx`
- Create: `apps/web/src/components/ui/sheet.tsx`
- Create: `apps/web/src/components/ui/badge.tsx`
- Create: `apps/web/src/components/ui/avatar.tsx`
- Create: `apps/web/src/components/ui/dropdown-menu.tsx`

**Create/Modify:**
- Must create `lib/utils.ts` with `cn` helper function.
- Must create Button, Card, Input, Sheet, Badge, Avatar, DropdownMenu from shadcn/ui source.
- Components copied from shadcn/ui manual installation template.

**Execute:**
- Author all 8 UI component files manually.

**Verify:**
- Run: `python -c "from pathlib import Path; missing=[p for p in ['apps/web/src/lib/utils.ts','apps/web/src/components/ui/button.tsx','apps/web/src/components/ui/card.tsx','apps/web/src/components/ui/input.tsx','apps/web/src/components/ui/sheet.tsx','apps/web/src/components/ui/badge.tsx','apps/web/src/components/ui/avatar.tsx','apps/web/src/components/ui/dropdown-menu.tsx'] if not Path(p).exists()]; print('FAIL:',missing) if missing else print('OK shadcn 8 components')"`

**Pass Criteria:**
- All 8 UI component files exist.

**Failure Handling:**
- Recreate missing component files.

---

### Task 3: Create api-client

**Files:**
- Create: `apps/web/src/lib/api-client.ts`

**Create/Modify:**
- Wrap native `fetch` with:
  - Read token from localStorage (key `accessToken`).
  - Auto-inject `Authorization: Bearer <token>` header.
  - On 401 response, clear localStorage and redirect to `/login`.
  - Unified response unwrap: return `res.json()` and extract `.data`.
  - Methods: `api.get<T>(url)`, `api.post<T>(url, body)`, `api.put<T>(url, body)`, `api.delete<T>(url)`.
  - Base URL: `process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001/api'`.
  - Do NOT use `/api/v1` — Day 2 backend does not have that prefix.

**Execute:**
- Author `lib/api-client.ts`.

**Verify:**
- Run: `python -c "from pathlib import Path; print('OK api-client' if Path('apps/web/src/lib/api-client.ts').exists() else 'FAIL')"`

**Pass Criteria:**
- File exists.

**Failure Handling:**
- Recreate file.

---

### Task 4: Create AuthStore (React Context)

**Files:**
- Create: `apps/web/src/stores/auth-store.tsx`

**Create/Modify:**
- `AuthProvider` wraps children with React Context.
- State: `user`, `roles`, `permissions`, `menus`, `token`, `isAuthenticated`.
- `login(loginId, password)`: calls api-client POST /auth/login, stores token in localStorage, calls /auth/me, sets state.
- `logout()`: clears localStorage, resets state.
- `getMe(token)`: calls GET /auth/me, sets user/roles/permissions/menus.
- Expose `useAuth()` hook.

**Execute:**
- Author `stores/auth-store.tsx`.

**Verify:**
- Run: `pnpm --filter web exec tsc --noEmit 2>&1; echo "TYPECHECK_EXIT=$?"`

**Pass Criteria:**
- Typecheck passes (ignoring existing Next.js config warnings).

**Failure Handling:**
- Fix types and re-typecheck.

---

### Task 5: Create Login Page

**Files:**
- Create: `apps/web/src/app/(auth)/login/page.tsx`

**Create/Modify:**
- Centered login form with loginId and password inputs.
- Submit calls `useAuth().login()`.
- On success, redirect to `/dashboard/boss`.
- Show error message on failure.
- Styled with Tailwind CSS + shadcn/ui (Card, Input, Button).
- Deploy in `(auth)` route group to use AuthLayout.

**Execute:**
- Author `(auth)/login/page.tsx`.

**Verify:**
- Run: `pnpm --filter web exec tsc --noEmit 2>&1; echo "TYPECHECK_EXIT=$?"`

**Pass Criteria:**
- File exists, typecheck passes.

**Failure Handling:**
- Fix import errors and re-typecheck.

---

### Task 6: Create RootLayout with AuthProvider

**Files:**
- Modify: `apps/web/src/app/layout.tsx`

**Create/Modify:**
- Wrap children with `AuthProvider`.

**Execute:**
- Edit `layout.tsx` and wrap children.

**Verify:**
- Run: `pnpm --filter web exec tsc --noEmit 2>&1; echo "TYPECHECK_EXIT=$?"`

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix wrap syntax.

---

### Task 7: Create AppLayout (Sidebar + TopBar + ContentArea)

**Files:**
- Create: `apps/web/src/app/(app)/layout.tsx`
- Create: `apps/web/src/components/layout/app-layout.tsx`
- Create: `apps/web/src/components/layout/sidebar.tsx`
- Create: `apps/web/src/components/layout/top-bar.tsx`
- Create: `apps/web/src/components/layout/breadcrumb.tsx`

**Create/Modify:**
- `AppLayout` component: left sidebar (240px, fixed), top bar (64px, fixed), content area (scrollable).
- `Sidebar`: reads `useAuth().menus` and renders tree menu.
  - Top-level items as sections, children as collapsible links.
  - Active link highlighted with accent color.
  - Mobile: collapses into Sheet (drawer).
- `TopBar`: hamburger button (opens sidebar on mobile), breadcrumb, avatar dropdown with logout.
- `Breadcrumb`: dynamic from route path.
- `(app)/layout.tsx`: wraps children with `AppLayout`.
- Apply responsive: mobile sidebar hidden by default, toggled via Sheet.

**Execute:**
- Author all 5 layout files.

**Verify:**
- Run: `pnpm --filter web exec tsc --noEmit 2>&1; echo "TYPECHECK_EXIT=$?"`

**Pass Criteria:**
- Typecheck passes.
- All 5 files exist.

**Failure Handling:**
- Fix import errors and re-typecheck.

---

### Task 8: Create MobileWorkerLayout (Bottom Tabs)

**Files:**
- Create: `apps/web/src/app/(worker)/layout.tsx`
- Create: `apps/web/src/components/layout/mobile-worker-layout.tsx`
- Create: `apps/web/src/components/layout/bottom-nav.tsx`

**Create/Modify:**
- `MobileWorkerLayout`: minimal top bar (46px) + scrollable content + fixed bottom nav (56px).
- `BottomNav`: three tabs:
  - 任务 → `/production/my-tasks`
  - 报工 → shortcut (first in_progress step or fallback to my-tasks)
  - 我的 → stats panel or logout
- Active tab highlighted.
- Styled for mobile-first: large touch targets (48px+).
- `(worker)/layout.tsx`: wraps children with `MobileWorkerLayout`.

**Execute:**
- Author all 3 files.

**Verify:**
- Run: `pnpm --filter web exec tsc --noEmit 2>&1; echo "TYPECHECK_EXIT=$?"`

**Pass Criteria:**
- Typecheck passes.
- All 3 files exist.

**Failure Handling:**
- Fix import errors and re-typecheck.

---

### Task 9: Create Placeholder Pages for (app) and (worker) Routes

**Files:**
- Create: `apps/web/src/app/(app)/dashboard/boss/page.tsx`
- Create: `apps/web/src/app/(app)/dashboard/project-board/page.tsx`
- Create: `apps/web/src/app/(app)/projects/page.tsx`
- Create: `apps/web/src/app/(app)/customers/page.tsx`
- Create: `apps/web/src/app/(app)/quotations/page.tsx`
- Create: `apps/web/src/app/(app)/approvals/pending/page.tsx`
- Create: `apps/web/src/app/(app)/production/tasks/page.tsx`
- Create: `apps/web/src/app/(app)/quality/checks/page.tsx`
- Create: `apps/web/src/app/(app)/receivables/page.tsx`
- Create: `apps/web/src/app/(worker)/production/my-tasks/page.tsx`
- Create: `apps/web/src/app/(worker)/production/steps/[id]/page.tsx`

**Create/Modify:**
- Each page is a minimal placeholder component with only a page title and "待实现" text.
- Purpose: establish working routes + verify layouts render correctly.
- Do NOT implement business logic (no forms, no lists, no tables, no API calls).
- Do NOT import api-client, AuthStore, or any business module in these pages.
- Static only: `<div><h1>页面标题</h1><p>待实现</p></div>`

**Execute:**
- Author placeholder page files.

**Verify:**
- Run: `python -c "from pathlib import Path; pages=['apps/web/src/app/(app)/dashboard/boss/page.tsx','apps/web/src/app/(app)/dashboard/project-board/page.tsx','apps/web/src/app/(app)/projects/page.tsx','apps/web/src/app/(app)/customers/page.tsx','apps/web/src/app/(app)/quotations/page.tsx','apps/web/src/app/(app)/approvals/pending/page.tsx','apps/web/src/app/(app)/production/tasks/page.tsx','apps/web/src/app/(app)/quality/checks/page.tsx','apps/web/src/app/(app)/receivables/page.tsx','apps/web/src/app/(worker)/production/my-tasks/page.tsx','apps/web/src/app/(worker)/production/steps/[id]/page.tsx']; missing=[p for p in pages if not Path(p).exists()]; print('FAIL:',missing) if missing else print('OK placeholder pages 11')"`

**Pass Criteria:**
- All 11 placeholder pages exist.

**Failure Handling:**
- Create missing page files.

---

### Task 10: Create Shared UI Components

**Files:**
- Create: `apps/web/src/components/shared/stat-card.tsx`
- Create: `apps/web/src/components/shared/status-badge.tsx`
- Create: `apps/web/src/components/shared/empty-state.tsx`
- Create: `apps/web/src/components/shared/amount-display.tsx`

**Create/Modify:**
- `StatCard`: icon + number + label, clickable with hover effect.
- `StatusBadge`: colored badge with status text (use a statusColors map).
- `EmptyState`: illustration placeholder + message + optional action button.
- `AmountDisplay`: format Decimal string as ¥ with thousand separators.

**Execute:**
- Author 4 shared component files.

**Verify:**
- Run: `python -c "from pathlib import Path; missing=[p for p in ['apps/web/src/components/shared/stat-card.tsx','apps/web/src/components/shared/status-badge.tsx','apps/web/src/components/shared/empty-state.tsx','apps/web/src/components/shared/amount-display.tsx'] if not Path(p).exists()]; print('FAIL:',missing) if missing else print('OK shared components 4')"`

**Pass Criteria:**
- All 4 files exist (Should Have).

**Failure Handling:**
- Create missing files.

---

### Task 11: Create Seed-Demo Script (Template Data)

**Files:**
- Create: `packages/database/prisma/seed-demo.ts`

**Create/Modify:**
- Must seed:
  - 3 production templates (普通标识牌/发光字/导视系统) with full stepsConfig JSONB.
  - 1 quality template (通用标识质检) with items JSONB.
- Must be idempotent (upsert by name).
- Use PrismaClient directly (not via prisma db seed), since Task 12 adds the script to run it.

**Execute:**
- Author seed-demo.ts with template data from `docs/context/route_decisions.md`.

**Verify:**
- Run: `python -c "from pathlib import Path; print('OK seed-demo file' if Path('packages/database/prisma/seed-demo.ts').exists() else 'FAIL')"`
- Run: `pnpm --filter database exec ts-node --compiler-options '{}' -e "require('./prisma/seed-demo')" 2>&1 || echo "NOTE: compile check only, DB connection may fail without running"`

**Pass Criteria:**
- File exists.
- TypeScript syntax is valid (no compile errors from ts-node).

**Failure Handling:**
- Fix syntax errors.

---

### Task 12: Fix db:seed:dev and db:seed:demo Scripts

**Files:**
- Modify: `package.json` (root)
- Modify: `packages/database/package.json`

**Create/Modify:**
- Root scripts (all use pnpm --filter, NOT cd):
  - `"db:reset": "pnpm --filter database exec prisma migrate reset --force"`
  - `"db:seed:dev": "pnpm --filter database exec prisma db seed"`
  - `"db:seed:demo": "pnpm --filter database exec ts-node prisma/seed-demo.ts"`
- database package.json:
  - prisma.seed must remain `ts-node prisma/seed-dev.ts` (for `db:seed:dev`)

**Execute:**
- Edit root `package.json` and `packages/database/package.json`.

**Verify:**
- Run:
  - `node -e "const p=require('./package.json'); console.log(p.scripts['db:reset'] && p.scripts['db:seed:dev'] && p.scripts['db:seed:demo'] ? 'OK root scripts' : 'FAIL')"`
  - `node -e "const p=require('./packages/database/package.json'); console.log(p.prisma && p.prisma.seed ? 'OK seed config' : 'FAIL')"`

**Pass Criteria:**
- All scripts present.

**Failure Handling:**
- Re-add scripts.

---

### Task 13: Run Seed-Demo and Verify Data

**Files:**
- None

**Execute:**
- Run: `pnpm db:seed:demo 2>&1; echo "SEED_DEMO_EXIT=$?"`

**Verify:**
- Run:
  - `docker exec factorydx-postgres psql -U postgres -d factorydx -c "select count(*) from production_templates;" -t -A`
  - `docker exec factorydx-postgres psql -U postgres -d factorydx -c "select count(*) from quality_checklist_templates;" -t -A`

**Pass Criteria:**
- production_templates >= 3
- quality_checklist_templates >= 1
- SEED_DEMO_EXIT=0

**Failure Handling:**
- Fix seed-demo script and re-run.

---

### Task 14: Typecheck Full Web Project

**Files:**
- None

**Execute:**
- Run: `pnpm --filter web exec tsc --noEmit 2>&1; echo "WEB_TYPECHECK_EXIT=$?"`

**Verify:**
- WEB_TYPECHECK_EXIT=0
- No critical errors (some Next.js config warnings acceptable).

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix type errors individually.

---

### Task 15: Start API, Start Web, Verify Login Flow

**Files:**
- None

**Execute:**
- Cleanup: `cmd.exe //c powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force; Write-Output NODE_STOPPED"`
- Terminal A: `pnpm --filter api run dev > /tmp/api-day3.log 2>&1 &`
- Terminal B: `pnpm --filter web run dev > /tmp/web-day3.log 2>&1 &`
- Wait for both servers to start.
- Test: `curl -I http://localhost:3001/api/health`
- Test: `curl -I http://localhost:3000`

**Verify:**
- API health returns 200.
- Web 3000 returns 200.
- Login page renders at http://localhost:3000/login.
- POST /api/auth/login via curl still works.

**Pass Criteria:**
- Both servers accessible.
- Login page served by Next.js.

**Failure Handling:**
- Check server logs, fix startup errors.

---

### Task 16: Verify Login Page Served + API Login Still Works

**Files:**
- None

**Execute:**
- Verify login page is served by Next.js: `curl -s http://localhost:3000/login | head -c 200`
- Verify API login still works: `curl -i -X POST http://localhost:3001/api/auth/login -H "Content-Type: application/json" -d '{"loginId":"boss","password":"123456"}'`

**Verify:**
- Login page HTML returned with 200.
- API login returns accessToken.

**Pass Criteria:**
- Login page accessible.
- API login functional.

**Note:**
- This task does NOT automatically verify localStorage, redirect, or sidebar menu rendering.
- That requires either manual browser testing (out of scope) or Playwright (not in MVP scope).
- Do NOT claim automatic full-flow verification passes.

**Failure Handling:**
- Fix login page/wiring.

---

### Task 17: Test Mobile Worker Layout Renders

**Files:**
- None

**Execute:**
- Navigate browser to `http://localhost:3000/production/my-tasks` (mobile viewport).
- Or test that the route resolves: `curl -I http://localhost:3000/production/my-tasks`

**Verify:**
- Route returns 200.
- BottomNav bar renders (manual verification).

**Pass Criteria:**
- (worker) route accessible.
- BottomNav present.

**Failure Handling:**
- Fix worker layout and re-test.

---

### Task 18: Day 3 Final Verification

**Files:**
- None

**Execute:**
- Start fresh: kill all old node processes, then start API and Web.
```bash
cmd.exe //c powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force; Write-Output NODE_STOPPED"
pnpm --filter api run dev > /tmp/api-day3-final.log 2>&1 &
pnpm --filter web run dev > /tmp/web-day3-final.log 2>&1 &
sleep 8
```
- Run all checks in order:

```bash
pnpm install
echo "PNPM_INSTALL_EXIT=$?"

pnpm --filter api exec tsc --noEmit
echo "API_TYPECHECK_EXIT=$?"

pnpm --filter web exec tsc --noEmit
echo "WEB_TYPECHECK_EXIT=$?"

pnpm --filter database exec prisma validate
echo "PRISMA_VALIDATE_EXIT=$?"

pnpm db:seed:demo 2>&1
echo "SEED_DEMO_EXIT=$?"

docker exec factorydx-postgres psql -U postgres -d factorydx -c "select count(*) from production_templates;" -t -A
docker exec factorydx-postgres psql -U postgres -d factorydx -c "select count(*) from quality_checklist_templates;" -t -A

curl -s http://localhost:3001/api/health
curl -I http://localhost:3000
curl -s http://localhost:3000/login | head -c 200
curl -I http://localhost:3000/dashboard/boss
curl -I http://localhost:3000/production/my-tasks

python -c "from pathlib import Path; root=Path(r'C:\Users\seekreal\MVP'); files=[str(p.relative_to(root)) for p in sorted(root.joinpath('apps/web/src').rglob('*.ts*'))]; print('\n'.join(files))"
# Check no business API calls in placeholder pages
python -c "from pathlib import Path; root=Path(r'C:\Users\seekreal\MVP\apps\web\src'); import re; biz_calls=[]; [biz_calls.append(str(p)) for p in sorted(root.rglob('*.ts*')) if any(kw in p.read_text(encoding='utf-8') for kw in ['/api/customers','/api/projects','/api/quotations','/api/production/tasks','/api/quality/checks','/api/receivables'])]; print('NO biz API calls' if not biz_calls else 'FAIL biz API calls found: '+','.join(biz_calls))"
```

**Verify:**
- PNPM_INSTALL_EXIT=0
- API_TYPECHECK_EXIT=0
- WEB_TYPECHECK_EXIT=0
- PRISMA_VALIDATE_EXIT=0
- SEED_DEMO_EXIT=0
- production_templates >= 3
- quality_checklist_templates >= 1
- API health 200
- Web 3000 accessible
- Login page served (200)
- GET /dashboard/boss returns 200
- GET /production/my-tasks returns 200
- NO business API calls in placeholder pages (customers/projects/quotations/production/tasks/quality/checks/receivables)
- git status only shows Day 3 frontend infra + seed-demo files

**Pass Criteria:**
- ALL above checks pass.

**Failure Handling:**
- Fix failing check and rerun all until all pass.

---

### Task 19: Stop Servers, Show Git Status, Commit

**Files:**
- None

**Execute:**
- Run: `cmd.exe //c powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force; Write-Output NODE_STOPPED"`
- Run: `git status --short`
- Explain why each changed file belongs to Day 3.
- Run: `git add -A && git commit -m "Day 3: Frontend infrastructure (api-client/AuthStore/login/AppLayout/MobileWorkerLayout) + seed-demo (templates) + shared components"`

**Verify:**
- Run: `git log --oneline -1`

**Pass Criteria:**
- Commit created.
- git status only shows Day 3 expected changes.

**Failure Handling:**
- Unstage any Day 4+ files and recommit.
