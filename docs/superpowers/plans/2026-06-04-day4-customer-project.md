# Day 4: Customer + Project Implementation Plan (v2 — Phased Execution)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement Customer CRUD API (with soft delete), Project CRUD API (with status machine + file upload), customer list page, project list/new/detail pages with inline "quick-create customer" dialog.

**Architecture:**
- NestJS `CustomersModule` (`CustomersController` + `CustomersService`) — Prisma-backed CRUD with soft delete
- NestJS `ProjectsModule` (`ProjectsController` + `ProjectsService`) — CRUD with status machine, file upload (3-phase)
- Frontend: customer list, project list, project new (with inline customer dialog), project detail
- All API calls use existing `api-client.ts`, all UI uses shadcn/ui

**Tech Stack:**
- NestJS, Prisma, `multer` for file upload
- Next.js App Router + React + Tailwind CSS v3 + shadcn/ui

---

## Phased Execution Rules
- **Each phase (4A/4B/4C/4D/4E) is independent.**
- After completing a phase, **STOP and wait for user review.** Do NOT proceed to the next phase.
- Within each phase, complete all tasks before stopping.
- All commands: `pnpm` / `pnpm exec` only (no npm, no npx).
- Before starting API, always clean old Node processes: `cmd.exe //c powershell ... Stop-Process node -Force`.
- curl tests extract TOKEN in a separate step, not nested complex quotes.
- Verify failure = STOP and fix, never skip.

---

## Day 4A: Customers Backend API

### Task 4A-1: Create CustomersModule (Controller + Service + Module)

**Files:**
- Create: `apps/api/src/customers/customers.module.ts`
- Create: `apps/api/src/customers/customers.service.ts`
- Create: `apps/api/src/customers/customers.controller.ts`

**Create/Modify:**
- `CustomersController`: endpoints prefixed with `/api/customers` (via `@Controller('customers')`):
  - `GET /` — list with `?keyword=&page=1&pageSize=20`, filter `deletedAt IS NULL`
    - **Must return paginated format**: `{ items: T[], total: number, page: number, pageSize: number }`
    - `items` contains the records, `total` is the total matching count
  - `GET /:id` — detail
  - `POST /` — create (name, contactPerson, contactPhone, contactEmail, source, type)
  - `PUT /:id` — update
  - `DELETE /:id` — soft delete (set `deletedAt = now()`)
- `CustomersService`: all Prisma queries filter `deletedAt: null` on list/detail
- `CustomersModule`: import PrismaModule, register controller + service
- Default orgId for new records: `'org-zhisheng'`

**Execute:**
- Author all 3 files.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit 2>&1; echo "4A_TYPECHECK=$?"`

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix import errors and re-typecheck.

---

### Task 4A-2: Wire CustomersModule into AppModule

**Files:**
- Modify: `apps/api/src/app.module.ts`

**Create/Modify:**
- Import `CustomersModule` into `AppModule.imports`.

**Execute:**
- Edit `app.module.ts`.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit 2>&1; echo "4A_TYPECHECK=$?"`

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix module import.

---

### Task 4A-3: Test Customer API via curl

**Files:**
- None

**Execute:**
- Cleanup Node, start API.
- Get boss token first: save to variable TOKEN.
- Test create, list, detail, soft delete.

**Verify:**
- POST /api/customers returns 200/201 with customer object.
- GET /api/customers returns array.
- GET /api/customers/:id returns single object.
- DELETE /api/customers/:id returns success; subsequent GET excludes it.

**Pass Criteria:**
- All 4 CRUD operations work.
- Soft delete correctly filters deleted records.

**Failure Handling:**
- Fix controller/service and retest.

---

### Day 4A Stop Point

**After Task 4A-3 passes:**
- Stop Node processes.
- Output verification summary.
- **STOP and wait for user review.**
- Do NOT start Day 4B.

---

## Day 4B: Projects Backend API + Status Machine

### Task 4B-1: Create ProjectsModule (Controller + Service + Module)

**Files:**
- Create: `apps/api/src/projects/projects.module.ts`
- Create: `apps/api/src/projects/projects.service.ts`
- Create: `apps/api/src/projects/projects.controller.ts`

**Create/Modify:**
- `ProjectsController`: endpoints prefixed with `/api/projects`:
  - `GET /` — list with `?customerId=&status=&keyword=&page=1&pageSize=20`
    - **Must return paginated format**: `{ items: T[], total: number, page: number, pageSize: number }`
  - `GET /:id` — detail (include customer name via Prisma include)
  - `POST /` — create (customerId, name, code, type, location, deliveryDate, responsibleUserId)
  - `PUT /:id` — update
  - `DELETE /:id` — soft delete
  - `PATCH /:id/status` — status transition
- `ProjectsService`:
  - CRUD with soft delete
  - **Status machine**: define allowed transitions:
    - `draft → quoting`
    - `quoting → pending_approval`
    - `pending_approval → approved|rejected`
    - `approved → in_production`
    - `in_production → qa`
    - `qa → installing`
    - `installing → delivered`
    - `delivered → closed`
  - Reject invalid transitions with 400 or 409.
- Default orgId: `'org-zhisheng'`

**Execute:**
- Author all 3 files.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit 2>&1; echo "4B_TYPECHECK=$?"`

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix import errors and re-typecheck.

---

### Task 4B-2: Wire ProjectsModule into AppModule

**Files:**
- Modify: `apps/api/src/app.module.ts`

**Create/Modify:**
- Import `ProjectsModule` into `AppModule.imports`.

**Execute:**
- Edit `app.module.ts`.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit 2>&1; echo "4B_TYPECHECK=$?"`

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix module import.

---

### Task 4B-3: Test Project API + Status Machine via curl

**Files:**
- None

**Execute:**
- Cleanup Node, start API.
- Get boss token.
- **Use 4A API to create a test customer first** (there is no seed-demo data for customers/projects).
- Test:
  1. POST /api/projects → create project with status=draft
  2. PATCH /api/projects/:id/status body `{"status":"quoting"}` → verified allowed
  3. PATCH /api/projects/:id/status body `{"status":"closed"}` → expected 400/409 (invalid transition)
  4. GET /api/projects → list
  5. DELETE /api/projects/:id → soft delete

**Verify:**
- Valid transition (draft→quoting) returns 200.
- Invalid transition (quoting→closed) returns 400 or 409 with error message.
- List returns created project.
- Soft delete excludes deleted project from list.

**Pass Criteria:**
- Project CRUD functional.
- Status machine enforces valid transitions and rejects invalid ones.

**Failure Handling:**
- Fix status machine logic and retest.

---

### Day 4B Stop Point

**After Task 4B-3 passes:**
- Stop Node processes.
- Output verification summary.
- **STOP and wait for user review.**
- Do NOT start Day 4C.

---

## Day 4C: Frontend Customer / Project Pages

### Task 4C-1: Customer List Page

**Files:**
- Modify: `apps/web/src/app/(app)/customers/page.tsx`

**Create/Modify:**
- `'use client'` component.
- Fetch `GET /api/customers` on mount via api-client.
- Render table (or simple card list) with columns: name, contactPerson, contactPhone.
- Search input for keyword filter.
- "新增客户" button opens a Dialog with form (name, contactPerson, contactPhone).
- Dialog submit calls `POST /api/customers` then refreshes list.
- Use shadcn/ui: Table/div + Card + Dialog + Input + Button.

**Execute:**
- Author customer list page.

**Verify:**
- Run: `pnpm --filter web exec tsc --noEmit 2>&1; echo "4C_TYPECHECK=$?"`

**Pass Criteria:**
- Typecheck passes.
- Page renders at `/customers` (curl 200).

**Failure Handling:**
- Fix import errors and re-typecheck.

---

### Task 4C-2: Project List Page

**Files:**
- Modify: `apps/web/src/app/(app)/projects/page.tsx`

**Create/Modify:**
- `'use client'` component.
- Fetch `GET /api/projects` on mount.
- Render table with: code, name, customer name (nested include), status (StatusBadge), deliveryDate.
- Filter: status dropdown, customer dropdown (both optional).
- Link to `/projects/[id]` and `/projects/new`.

**Execute:**
- Author project list page.

**Verify:**
- Run: `pnpm --filter web exec tsc --noEmit 2>&1; echo "4C_TYPECHECK=$?"`

**Pass Criteria:**
- Typecheck passes.
- Page renders at `/projects` (curl 200).

**Failure Handling:**
- Fix import errors and re-typecheck.

---

### Task 4C-3: New Project Page (with Inline Customer Dialog)

**Files:**
- Modify: `apps/web/src/app/(app)/projects/new/page.tsx`

**Create/Modify:**
- `'use client'` component.
- Form fields: name, code, type, location, deliveryDate.
- Customer selector: dropdown from `GET /api/customers`, with "+ 快速新建客户" button at bottom.
- Clicking "+" opens same customer Dialog (reuse component from Task 4C-1, or inline).
- Submit calls `POST /api/projects`, on success redirect to `/projects/[id]` or `/projects`.
- Use shadcn/ui: Card + Input + Button + Dialog + Select.

**Execute:**
- Author new project page.

**Verify:**
- Run: `pnpm --filter web exec tsc --noEmit 2>&1; echo "4C_TYPECHECK=$?"`
- Curl: `curl -o /dev/null -s -w "%{http_code}" http://localhost:3000/projects/new`
- Expected: 200

**Pass Criteria:**
- Typecheck passes.
- Page renders at `/projects/new` (200).

**Failure Handling:**
- Fix import errors and re-typecheck.

---

### Task 4C-4: Project Detail Page

**Files:**
- Modify: `apps/web/src/app/(app)/projects/[id]/page.tsx`

**Create/Modify:**
- `'use client'` component.
- Fetch `GET /api/projects/:id` on mount.
- Display: project info card (name, code, customer, status badge, deliveryDate).
- Files section: **show placeholder "文件列表待实现"** (file upload endpoints are in Day 4D, DO NOT call them here).
- Timeline section: basic status history (show updatedAt).
- PATCH status button if user has permission (show current → next valid states).

**Execute:**
- Author project detail page.

**Verify:**
- Run: `pnpm --filter web exec tsc --noEmit 2>&1; echo "4C_TYPECHECK=$?"`

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix import errors and re-typecheck.

---

### Task 4C-5: Web Typecheck + Route Verification

**Files:**
- None

**Execute:**
- Cleanup Node, start API + Web.
- Curl verify routes: /customers, /projects, /projects/new, and /projects/:id (with valid id from seed or test data).
- Verify no Day 5+ calls: scan for quotations/production tasks/quality/receivables API calls.

**Verify:**
- All 4 routes return 200.
- No Day 5+ API call references in frontend code.

**Pass Criteria:**
- All customer/project pages accessible.
- Typecheck passes.

**Failure Handling:**
- Fix individual page issues.

---

### Day 4C Stop Point

**After Task 4C-5 passes:**
- Stop Node processes.
- Output verification summary.
- **STOP and wait for user review.**
- Do NOT start Day 4D.

---

## Day 4D: Project File Upload

### Task 4D-1: Install multer

**Files:**
- Modify: `apps/api/package.json`

**Create/Modify:**
- Add multer dependency for multipart file handling.

**Execute:**
- Run: `pnpm --filter api add multer`
- Run: `pnpm --filter api add -D @types/multer`

**Verify:**
- Run: `pnpm --filter api exec node -e "require('multer'); console.log('OK multer')"`

**Pass Criteria:**
- Dependencies installed.

**Failure Handling:**
- Reinstall.

---

### Task 4D-2: Add File Upload Endpoints to ProjectsController

**Files:**
- Modify: `apps/api/src/projects/projects.controller.ts`

**Create/Modify:**
- `POST /api/projects/:id/files`: accept multipart file, 3-phase pattern:
  1. Validate file exists + size limit + type.
  2. Save to disk (`/uploads/projects/{projectId}/{uuid}.{ext}`).
  3. Create `project_files` record in DB transaction.
  4. On DB failure, unlink saved file as cleanup.
- `GET /api/projects/:id/files`: list files for project.

**Execute:**
- Update ProjectsController.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit 2>&1; echo "4D_TYPECHECK=$?"`

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix multer config and re-typecheck.

---

### Task 4D-3: Test File Upload via curl

**Files:**
- None

**Execute:**
- Cleanup Node, start API.
- Get boss token.
- Create a test file: `echo "test content" > /tmp/test-upload.txt`
- Upload: `curl -X POST http://localhost:3001/api/projects/{projectId}/files -H "Authorization: Bearer $TOKEN" -F "file=@/tmp/test-upload.txt"`
- List files: `curl http://localhost:3001/api/projects/{projectId}/files -H "Authorization: Bearer $TOKEN"`
- Verify DB record exists via docker exec psql.

**Verify:**
- Upload returns 200/201 with file object.
- List returns array with file record.
- DB has project_files record.
- File exists on disk at `/uploads/projects/{projectId}/`.

**Pass Criteria:**
- File upload, list, DB record, and disk file all verified.

**Failure Handling:**
- Fix multer/storage path issues.

---

### Day 4D Stop Point

**After Task 4D-3 passes:**
- Stop Node processes.
- Output verification summary.
- **STOP and wait for user review.**
- Do NOT start Day 4E.

---

## Day 4E: Final Verification + Commit

### Task 4E-1: Run Full Verification Suite

**Files:**
- None

**Execute:**
```bash
cmd.exe //c powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force; Write-Output NODE_STOPPED"

pnpm install
echo "PNPM_INSTALL_EXIT=$?"

pnpm --filter api exec tsc --noEmit
echo "API_TYPECHECK_EXIT=$?"

pnpm --filter web exec tsc --noEmit
echo "WEB_TYPECHECK_EXIT=$?"

pnpm --filter database exec prisma validate
echo "PRISMA_VALIDATE_EXIT=$?"
```

**(restart API + Web, then curl tests)**

```bash
pnpm --filter api run dev > /tmp/api-day4e.log 2>&1 &
pnpm --filter web run dev > /tmp/web-day4e.log 2>&1 &
sleep 8

# Get token
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login -H 'Content-Type: application/json' -d '{"loginId":"boss","password":"123456"}' | node -e "process.stdin.on('data',d=>console.log(JSON.parse(d).data.accessToken))")

# Customer CRUD
curl -s -X POST http://localhost:3001/api/customers -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"name":"验收客户","contactPerson":"李四"}' | head -c 200
curl -s http://localhost:3001/api/customers -H "Authorization: Bearer $TOKEN" | head -c 200

# Project CRUD
CID=$(curl -s http://localhost:3001/api/customers -H "Authorization: Bearer $TOKEN" | node -e "process.stdin.on('data',d=>console.log(JSON.parse(d).data.items[0].id))")
curl -s -X POST http://localhost:3001/api/projects -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d "{\"customerId\":\"$CID\",\"name\":\"验收项目\",\"code\":\"PRJ-TEST\"}" | head -c 300

# Status transition: valid (draft→quoting)
PID=$(curl -s http://localhost:3001/api/projects -H "Authorization: Bearer $TOKEN" | node -e "process.stdin.on('data',d=>console.log(JSON.parse(d).data.items[0].id))")
curl -s -X PATCH http://localhost:3001/api/projects/$PID/status -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"status":"quoting"}' | head -c 200

# Status transition: invalid (quoting→closed)
curl -s -X PATCH http://localhost:3001/api/projects/$PID/status -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"status":"closed"}' | head -c 200

# File upload
echo "test" > /tmp/day4-test.txt
curl -s -X POST http://localhost:3001/api/projects/$PID/files -H "Authorization: Bearer $TOKEN" -F "file=@/tmp/day4-test.txt"
curl -s http://localhost:3001/api/projects/$PID/files -H "Authorization: Bearer $TOKEN" | head -c 200

# Frontend pages
curl -o /dev/null -s -w "CUSTOMERS %{http_code}\n" http://localhost:3000/customers
curl -o /dev/null -s -w "PROJECTS %{http_code}\n" http://localhost:3000/projects
curl -o /dev/null -s -w "NEW_PROJECT %{http_code}\n" http://localhost:3000/projects/new
curl -o /dev/null -s -w "PROJECT_DETAIL %{http_code}\n" http://localhost:3000/projects/$PID

# No Day 5+ API calls
python -c "from pathlib import Path; root=Path(r'C:\Users\seekreal\MVP\apps\web\src'); biz=[]; keywords=['/api/quotations','/api/production/tasks','/api/quality/checks','/api/receivables']; [biz.append(str(p)) for p in root.rglob('*.ts*') if any(k in p.read_text(encoding='utf-8') for k in keywords)]; print('NO Day 5+ API calls' if not biz else 'FAIL: '+','.join(biz))"

git status --short
```

**Verify:**
- PNPM_INSTALL_EXIT=0
- API_TYPECHECK_EXIT=0
- WEB_TYPECHECK_EXIT=0
- PRISMA_VALIDATE_EXIT=0
- Customer CRUD all 4 operations work
- Project CRUD all operations work
- Status transition: valid succeeds, invalid rejected
- File upload: record + disk file exist
- All frontend routes 200
- No Day 5+ API calls
- git status only shows Day 4 changes

**Pass Criteria:**
- ALL checks pass.

**Failure Handling:**
- Fix failing check and rerun all.

---

### Task 4E-2: Stop Servers, Git Status, Commit

**Files:**
- None

**Execute:**
- `cmd.exe //c powershell ... Stop-Process node -Force`
- `git status --short`
- Explain each change belongs to Day 4.
- `git add -A && git commit -m "Day 4: Customer CRUD + Project CRUD (status machine/file upload) + customer/project frontend pages"`

**Verify:**
- `git log --oneline -1`

**Pass Criteria:**
- Commit created.

**Failure Handling:**
- Unstage any Day 5+ files and recommit.
