# Day 2: Auth + Seed Implementation Plan (v2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add JWT authentication, login endpoint, /auth/me endpoint, JWT Guard, Permissions Guard, @Public decorator, global response interceptor/filter, PrismaService bridge, and seed the database with organizations, departments, 9 roles, 9 users, permissions, menus, and role/menu assignments.

**Architecture:**
- NestJS `AuthModule` with `@nestjs/jwt` for JWT signing/verification
- `AuthController` provides POST /api/auth/login (public) and GET /api/auth/me (guarded)
- `@Public` decorator marks endpoints exempt from JwtAuthGuard
- `JwtAuthGuard` registered globally via APP_GUARD, skips @Public routes
- `PermissionsGuard` enforcing role-based access via `@RequirePermissions` decorator
- `PrismaService`/`PrismaModule` in `apps/api/src/prisma` for DB access
- `TransformInterceptor` + `HttpExceptionFilter` registered via APP_INTERCEPTOR/APP_FILTER
- `prisma/seed-dev.ts` seeds all static data — must be **idempotent** (repeatable)
- No user/role CRUD management APIs (P1).

**Tech Stack:**
- NestJS (@nestjs/jwt, @nestjs/passport, passport, passport-jwt)
- bcryptjs for password hashing
- Prisma ORM

---

## Execution Notes
- Day 2 contains ONLY auth + seed work.
- Do NOT implement business modules.
- Do NOT start Day 3 tasks.
- Do NOT modify Prisma schema unless a Day 2 required field is missing — if found, **stop and report first**.
- Every step must be verified before continuing.
- If a verification step fails, stop and fix before proceeding.
- All commands run from project root.
- API server runs on port 3001.
- All commands use **pnpm** or **pnpm exec** — **never npx**.

---

### Task 1: Install Auth Dependencies

**Files:**
- Modify: `apps/api/package.json`

**Create/Modify:**
- Add @nestjs/jwt, @nestjs/passport, passport, passport-jwt, bcryptjs, @types/bcryptjs.

**Execute:**
- Run: `pnpm --filter api add @nestjs/jwt @nestjs/passport passport passport-jwt bcryptjs`
- Run: `pnpm --filter api add -D @types/passport-jwt @types/bcryptjs`

**Verify:**
- Check each dependency actually exists:
  - `node -e "require('@nestjs/jwt'); console.log('@nestjs/jwt OK')"`
  - `node -e "require('@nestjs/passport'); console.log('@nestjs/passport OK')"`
  - `node -e "require('passport'); console.log('passport OK')"`
  - `node -e "require('passport-jwt'); console.log('passport-jwt OK')"`
  - `node -e "require('bcryptjs'); console.log('bcryptjs OK')"`
  - `node -e "require('@types/passport-jwt'); console.log('@types/passport-jwt OK')" 2>/dev/null || echo "@types check: types only, no runtime require needed"`
  - `node -e "require('@types/bcryptjs'); console.log('@types/bcryptjs OK')" 2>/dev/null || echo "@types check: types only, no runtime require needed"`

**Pass Criteria:**
- Dependencies installed.
- At minimum @nestjs/jwt, @nestjs/passport, passport, passport-jwt, bcryptjs resolve successfully.
- No install errors.

**Failure Handling:**
- Reinstall dependencies if package state corrupt.

---

### Task 2: Create PrismaService Bridge

**Files:**
- Create: `apps/api/src/prisma/prisma.service.ts`
- Create: `apps/api/src/prisma/prisma.module.ts`

**Create/Modify:**
- PrismaService extends PrismaClient, implements OnModuleInit.
- PrismaModule is Global, exports PrismaService.

**Execute:**
- Author minimal PrismaService + PrismaModule bridge in apps/api (not in packages/database — that one already exists for NestJS injection).
- The bridge wraps the existing @prisma/client, does not create new tables.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit`

**Pass Criteria:**
- Files exist.
- Typecheck passes.

**Failure Handling:**
- Fix imports and re-typecheck.

---

### Task 3: Wire PrismaModule into AppModule

**Files:**
- Modify: `apps/api/src/app.module.ts`

**Create/Modify:**
- Import PrismaModule.

**Execute:**
- Edit `app.module.ts` and add PrismaModule to imports array.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit`

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix import and re-typecheck.

---

### Task 4: Create JwtStrategy

**Files:**
- Create: `apps/api/src/auth/jwt.strategy.ts`

**Create/Modify:**
- Passport JWT strategy extracting token from Bearer header.
- Validate payload contains sub (userId).
- Return user object with id, loginId, roles.

**Execute:**
- Author `jwt.strategy.ts` per api_decisions.md auth design.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit`

**Pass Criteria:**
- File exists.
- Typecheck passes.

**Failure Handling:**
- Fix import paths and re-typecheck.

---

### Task 5: Create AuthService

**Files:**
- Create: `apps/api/src/auth/auth.service.ts`

**Create/Modify:**
- `validateUser(loginId, password)`: query users table by loginId, compare password with bcryptjs.
- `login(dto)`: call validateUser, sign JWT with payload { sub: userId, loginId }.
- `getMe(userId)`: query user + roles + permissions + menus from DB.

**Execute:**
- Author `auth.service.ts` per api_decisions.md auth design.
- The following fields must be returned for /auth/me:
  - user: { id, name, phone, loginId, avatar, deptName, status }
  - roles: [{ code, name }]
  - permissions: string[]
  - menus: MenuNode[] (tree, filtered by role)

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit`

**Pass Criteria:**
- File exists.
- Typecheck passes.

**Failure Handling:**
- Fix Prisma query issues and re-typecheck.

---

### Task 6: Create AuthController

**Files:**
- Create: `apps/api/src/auth/auth.controller.ts`

**Create/Modify:**
- `POST /api/auth/login`: accept loginId + password, return JWT token. Must be @Public.
- `GET /api/auth/me`: require JWT, return user + roles + permissions + menus.
- All auth endpoints MUST use prefix `/api/auth`; ensure setGlobalPrefix('api') already handles `/api` prefix.

**Execute:**
- Author `auth.controller.ts` per api_decisions.md auth design.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit`

**Pass Criteria:**
- File exists.
- Typecheck passes.

**Failure Handling:**
- Fix controller wiring and re-typecheck.

---

### Task 7: Create @Public Decorator

**Files:**
- Create: `apps/api/src/auth/public.decorator.ts`

**Create/Modify:**
- `@Public()` sets metadata `isPublic: true`.
- Must be importable by `jwt-auth.guard.ts`.

**Execute:**
- Author minimal decorator.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit`

**Pass Criteria:**
- File exists.
- Typecheck passes.

**Failure Handling:**
- Fix decorator syntax.

---

### Task 8: Create JwtAuthGuard (Global, skips @Public)

**Files:**
- Create: `apps/api/src/auth/jwt-auth.guard.ts`

**Create/Modify:**
- Extend AuthGuard('jwt').
- Override `canActivate` to check for @Public metadata — if present, return true (skip auth).
- Register as APP_GUARD in AppModule.
- /api/auth/login must be @Public.
- /api/health must be @Public (add @Public to HealthController).

**Execute:**
- Author guard.
- Add `@Public()` to HealthController (or its /health endpoint).
- Add `@Public()` to AuthController.login endpoint.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit`

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix guard wiring and re-typecheck.

---

### Task 9: Create PermissionsGuard + @RequirePermissions

**Files:**
- Create: `apps/api/src/auth/permissions.guard.ts`
- Create: `apps/api/src/auth/require-permissions.decorator.ts`

**Create/Modify:**
- `@RequirePermissions(...permissions: string[])` metadata decorator.
- `PermissionsGuard` reads metadata, checks user has required permissions.

**Execute:**
- Author decorator and guard per api_decisions.md design.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit`

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix decorator/guard logic and re-typecheck.

---

### Task 10: Create Global Interceptors/Filters

**Files:**
- Create: `apps/api/src/common/transform.interceptor.ts`
- Create: `apps/api/src/common/http-exception.filter.ts`

**Create/Modify:**
- TransformInterceptor wrapping all responses in `{ code: 0, data, message: 'ok', timestamp }`.
- HttpExceptionFilter mapping errors to error codes (40001, 40100, 40300, 40400, 40900, 50000).

**Execute:**
- Author interceptor and filter per api_decisions.md global conventions.
- Register both in AppModule via `APP_INTERCEPTOR` and `APP_FILTER` providers.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit`

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix interceptor/filter logic and re-typecheck.

---

### Task 11: Create AuthModule

**Files:**
- Create: `apps/api/src/auth/auth.module.ts`

**Create/Modify:**
- Import JwtModule.register with secret and expiry.
- Provide AuthService, JwtStrategy, PassportModule.
- Export AuthService for use by Guards.

**Execute:**
- Author `auth.module.ts` per api_decisions.md auth design.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit`

**Pass Criteria:**
- File exists.
- Typecheck passes.

**Failure Handling:**
- Fix module imports and re-typecheck.

---

### Task 12: Wire AuthModule into AppModule

**Files:**
- Modify: `apps/api/src/app.module.ts`

**Create/Modify:**
- Import AuthModule.
- Ensure PrismaModule, AuthModule, JwtAuthGuard (APP_GUARD), TransformInterceptor (APP_INTERCEPTOR), HttpExceptionFilter (APP_FILTER) are all registered.

**Execute:**
- Edit `app.module.ts`.

**Verify:**
- Run: `pnpm --filter api exec tsc --noEmit`

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix import and re-typecheck.

---

### Task 13: Add Seed Config to Database Package

**Files:**
- Modify: `packages/database/package.json`

**Create/Modify:**
- Add prisma seed config pointing to seed-dev.ts.
- Must be done before running any seed command.

**Execute:**
- Run: `node -e "const fs=require('fs'); const p=JSON.parse(fs.readFileSync('packages/database/package.json','utf-8')); p.prisma={seed:'ts-node prisma/seed-dev.ts'}; fs.writeFileSync('packages/database/package.json',JSON.stringify(p,null,2)+'\n')"`

**Verify:**
- Run: `node -e "const p=require('./packages/database/package.json'); if(!p.prisma||!p.prisma.seed){throw new Error('FAIL');} console.log('OK seed config')"`

**Pass Criteria:**
- prisma.seed configured.

**Failure Handling:**
- Re-add config entry.

---

### Task 14: Write Idempotent Seed-Dev Script

**Files:**
- Create: `packages/database/prisma/seed-dev.ts`

**Create/Modify:**
- Must seed:
  - 1 organization ("至胜标识")
  - 5 departments (设计部/生产部/质检部/安装部/财务部)
  - 9 roles (admin/boss/project_manager/designer/workshop_leader/worker/qc_inspector/installer/finance)
  - 9 users (loginId matches role code, password 123456, bcrypt hashed)
  - permissions points for all 10 modules
  - role_permissions M2M assignments
  - menus tree (top-level items for dashboard/projects/customers/quotations/approvals/production/quality/receivables/admin)
  - role_menus M2M assignments

- **Seed must be idempotent:**
  - Use `upsert` or check-before-insert for users/roles/permissions/menus.
  - Use `deleteMany` + `createMany` for M2M tables before re-inserting (or use upsert with composite keys).
  - Running `pnpm db:seed:dev` twice must succeed without unique constraint violations.

**Execute:**
- Author complete idempotent seed script.

**Verify:**
- Run once: `cd packages/database && pnpm exec prisma db seed`
- Run twice: `cd packages/database && pnpm exec prisma db seed`
- Both must exit 0.

**Pass Criteria:**
- Seed executes twice without error.
- All tables populated.

**Failure Handling:**
- Fix idempotency issues (add upserts) and re-seed.

---

### Task 15: Verify Seed Counts

**Files:**
- None

**Execute:**
- Run: `docker exec factorydx-postgres psql -U postgres -d factorydx -c "select count(*) from users;" -t -A`
- Run: `docker exec factorydx-postgres psql -U postgres -d factorydx -c "select count(*) from roles;" -t -A`
- Run: `docker exec factorydx-postgres psql -U postgres -d factorydx -c "select count(*) from permissions;" -t -A`

**Verify:**
- users = `9`
- roles = `9`
- permissions > `0`

**Pass Criteria:**
- All counts correct.

**Failure Handling:**
- Fix seed script and rerun.

---

### Task 16: Start API and Test Login

**Files:**
- None

**Execute:**
- Cleanup: `cmd.exe //c powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force; Write-Output NODE_STOPPED"`
- Start API: `pnpm --filter api run dev` (background)
- Run: `curl -i -X POST http://localhost:3001/api/auth/login -H "Content-Type: application/json" -d '{"loginId":"boss","password":"123456"}'`

**Verify:**
- Must show HTTP status line `HTTP/1.1 200 OK` (or 201).
- Response body must contain `accessToken`.
- Response must use unified format `{ code: 0, data: { accessToken: "..." }, message: "ok" }`.

**Pass Criteria:**
- HTTP 200.
- accessToken present.

**Failure Handling:**
- Fix auth service/controller and retest.

---

### Task 17: Test /auth/me with Token

**Files:**
- None

**Execute:**
- Run: `TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login -H "Content-Type: application/json" -d '{"loginId":"boss","password":"123456"}' | node -e "process.stdin.on('data',d=>console.log(JSON.parse(d).data.accessToken))") && curl -i http://localhost:3001/api/auth/me -H "Authorization: Bearer $TOKEN"`

**Verify:**
- Must show HTTP status line `HTTP/1.1 200 OK`.
- Response body must contain `user` object with roles, permissions, menus.
- Response must use unified format.

**Pass Criteria:**
- HTTP 200.
- Response contains user + roles + permissions + menus.

**Failure Handling:**
- Fix auth/me logic and retest.

---

### Task 18: Test JWT Guard (401)

**Files:**
- None

**Execute:**
- Run: `curl -i http://localhost:3001/api/auth/me`

**Verify:**
- Must show HTTP status line `HTTP/1.1 401 Unauthorized`.
- Response must use unified error format `{ code: 40100, data: null, message: "..." }`.

**Pass Criteria:**
- HTTP 401.

**Failure Handling:**
- Fix JWT Guard registration.

---

### Task 19: Test /api/health Still Public (200)

**Files:**
- None

**Execute:**
- Run: `curl -i http://localhost:3001/api/health`

**Verify:**
- Must show HTTP status line `HTTP/1.1 200 OK`.
- Must NOT require token.
- Response `{ code: 0, data: { status: "ok" }, message: "ok" }`.

**Pass Criteria:**
- HTTP 200 without token.

**Failure Handling:**
- Ensure @Public is on health endpoint.

---

### Task 20: Day 2 Final Verification

**Files:**
- None

**Execute:**
- Run all checks in order:

```bash
pnpm install
echo "PNPM_INSTALL_EXIT=$?"

pnpm --filter api exec tsc --noEmit
echo "API_TYPECHECK_EXIT=$?"

cd packages/database && pnpm exec prisma validate
echo "PRISMA_VALIDATE_EXIT=$?"
cd ../..

pnpm db:seed:dev  # first run
pnpm db:seed:dev  # second run (idempotency)
echo "SEED_IDEMPOTENT_EXIT=$?"

docker exec factorydx-postgres psql -U postgres -d factorydx -c "select count(*) from users;" -t -A
docker exec factorydx-postgres psql -U postgres -d factorydx -c "select count(*) from roles;" -t -A
docker exec factorydx-postgres psql -U postgres -d factorydx -c "select count(*) from permissions;" -t -A

curl -i -X POST http://localhost:3001/api/auth/login -H "Content-Type: application/json" -d '{"loginId":"boss","password":"123456"}'
TOKEN=$(curl -s -X POST http://localhost:3001/api/auth/login -H "Content-Type: application/json" -d '{"loginId":"boss","password":"123456"}' | node -e "process.stdin.on('data',d=>console.log(JSON.parse(d).data.accessToken))") && curl -i http://localhost:3001/api/auth/me -H "Authorization: Bearer $TOKEN"
curl -i http://localhost:3001/api/auth/me
curl -i http://localhost:3001/api/health

find apps/api/src apps/web/src packages/shared/src -type f | sort
```

**Verify:**
- `PNPM_INSTALL_EXIT=0`
- `API_TYPECHECK_EXIT=0`
- `PRISMA_VALIDATE_EXIT=0`
- Seed runs twice without error
- users = 9, roles = 9, permissions > 0
- POST /api/auth/login → 200 with accessToken
- GET /api/auth/me with token → 200 with user + roles + permissions + menus
- GET /api/auth/me without token → 401
- GET /api/health without token → 200
- Source files list: only Day 2 auth/seed related; no Day 3+ business modules

**Pass Criteria:**
- ALL above checks pass.

**Failure Handling:**
- Fix failing check and rerun all until all pass.

---

### Task 21: Stop Server, Show Git Status, Commit

**Files:**
- None

**Execute:**
- Run: `cmd.exe //c powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force; Write-Output NODE_STOPPED"`
- Run: `git status --short`
- Explain why each changed file belongs to Day 2 Auth + Seed.
- Run: `git add -A && git commit -m "Day 2: Auth (JWT login/me/Guard/PermissionsGuard/@Public) + seed-dev (9 roles/users/permissions/menus)"`

**Verify:**
- Run: `git log --oneline -1`

**Pass Criteria:**
- Commit created.
- git status only shows Day 2 expected changes.

**Failure Handling:**
- Unstage any Day 3+ files and recommit.
