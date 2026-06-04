# Day 1: Scaffold + Database Implementation Plan (v6)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Initialize the MVP monorepo with runnable API and Web apps, set up PostgreSQL via Docker Compose, create the complete P0 Prisma schema (25 tables), run the first migration, and verify a clean end-to-end local dev environment.

**Architecture:**  
- Monorepo layout with pnpm + Turborepo
- `apps/api` (NestJS) as backend entrypoint
- `apps/web` (Next.js App Router) as frontend entrypoint
- `packages/database` (Prisma + PostgreSQL) as single source of truth
- `packages/shared` for pure TypeScript enums/constants
- Docker Compose for local PostgreSQL

**Tech Stack:**  
- Node.js, pnpm, Turborepo
- NestJS, Next.js
- Prisma, PostgreSQL 16
- Tailwind CSS, shadcn/ui (initialized only today)

---

## Execution Notes
- Day 1 contains ONLY scaffold + database work.
- Do NOT implement business modules.
- Do NOT start Day 2 tasks.
- Do NOT write feature code beyond the scaffold and Prisma schema.
- Every step must be verified before continuing.
- If a verification step fails, stop and fix before proceeding.
- Assume bash shell in Claude Code with Windows paths.
- Prefer `docker exec` for Postgres verification because `psql` may not be installed locally.

---

### Task 1: Create Monorepo Root Config

**Files:**
- Create: `package.json`

**Create/Modify:**
- Must set `private: true`.

**Execute:**
- Run: `node -e "const fs=require('fs'); if(!fs.existsSync('package.json')){fs.writeFileSync('package.json',JSON.stringify({name:'factorydx-mvp',version:'0.1.0',private:true},null,2)+'\n');} else {const p=JSON.parse(fs.readFileSync('package.json','utf-8')); p.private=true; fs.writeFileSync('package.json',JSON.stringify(p,null,2)+'\n');}"`

**Verify:**
- Run: `node -e "const p=require('./package.json'); if(p.private!==true){throw new Error('FAIL');} console.log('OK: private=true')"`
- Expected: `OK: private=true`

**Pass Criteria:**
- `package.json` exists.
- `private` is `true`.

**Failure Handling:**
- Recreate `package.json` and rerun verify.

---

### Task 2: Create pnpm-workspace.yaml

**Files:**
- Create: `pnpm-workspace.yaml`

**Create/Modify:**
- Must contain `packages: ['apps/*', 'packages/*']`.

**Execute:**
- Run: `node -e "require('fs').writeFileSync('pnpm-workspace.yaml','packages:\n  - \"apps/*\"\n  - \"packages/*\"\n')"`

**Verify:**
- Run: `node -e "const c=require('fs').readFileSync('pnpm-workspace.yaml','utf-8'); if(!c.includes('apps/*')||!c.includes('packages/*')){throw new Error('FAIL');} console.log('OK: workspace')"`

**Pass Criteria:**
- File exists.
- Workspace paths correct.

**Failure Handling:**
- Recreate file and re-verify.

---

### Task 3: Add turbo.json

**Files:**
- Create: `turbo.json`

**Create/Modify:**
- Must use `tasks` (not legacy `pipeline`).

**Execute:**
- Run: `node -e "const fs=require('fs'); fs.writeFileSync('turbo.json',JSON.stringify({'\$schema':'https://turbo.build/schema.json',tasks:{build:{dependsOn:['^build']},dev:{persistent:true},lint:{},test:{}}},null,2)+'\n')"`

**Verify:**
- Run: `node -e "const c=JSON.parse(require('fs').readFileSync('turbo.json','utf-8')); if(!c.tasks){throw new Error('FAIL');} console.log('OK: turbo tasks')"`

**Pass Criteria:**
- `turbo.json` exists.
- Uses `tasks`.

**Failure Handling:**
- Rewrite `turbo.json` with correct structure.

---

### Task 4: Create monorepo directories

**Files:**
- Create: `apps/api`, `apps/web`, `packages/database`, `packages/shared`

**Execute:**
- Run: `mkdir -p apps/api apps/web packages/database packages/shared`

**Verify:**
- Run: `python -c "from pathlib import Path; missing=[str(p) for p in [Path('apps/api'),Path('apps/web'),Path('packages/database'),Path('packages/shared')] if not p.exists()]; raise SystemExit('FAIL: '+','.join(missing)) if missing else print('OK: dirs')"`

**Pass Criteria:**
- All directories exist.

**Failure Handling:**
- Recreate missing directories and re-verify.

---

### Task 5: Run initial pnpm install

**Files:**
- Create: `pnpm-lock.yaml`, `node_modules/`

**Execute:**
- Run: `pnpm install`

**Verify:**
- Run: `python -c "from pathlib import Path; raise SystemExit('FAIL lockfile') if not Path('pnpm-lock.yaml').exists() else print('OK lockfile')"`

**Pass Criteria:**
- Install completes.
- Lockfile created.

**Failure Handling:**
- Remove `pnpm-lock.yaml` and `node_modules`, then rerun `pnpm install`.

---

### Task 6: Add docker-compose.yml

**Files:**
- Create: `docker-compose.yml`

**Create/Modify:**
- Must define Postgres service with container name `factorydx-postgres`.

**Execute:**
- Run: `node -e "require('fs').writeFileSync('docker-compose.yml','version: \"3.9\"\nservices:\n  postgres:\n    image: postgres:16\n    container_name: factorydx-postgres\n    environment:\n      POSTGRES_USER: postgres\n      POSTGRES_PASSWORD: postgres\n      POSTGRES_DB: factorydx\n    ports:\n      - \"5432:5432\"\n')"`

**Verify:**
- Run: `node -e "const c=require('fs').readFileSync('docker-compose.yml','utf-8'); if(!c.includes('factorydx-postgres')||!c.includes('postgres:16')){throw new Error('FAIL');} console.log('OK compose')"`

**Pass Criteria:**
- File exists.
- Service config correct.

**Failure Handling:**
- Recreate compose file and re-verify.

---

### Task 7: Start PostgreSQL

**Files:**
- None

**Execute:**
- Run: `docker compose up -d`

**Verify:**
- Run: `cmd.exe /c powershell -NoProfile -Command "if((docker ps --filter name=factorydx-postgres --format '{{.Status}}') -match 'Up'){Write-Output 'OK docker'} else {Write-Error 'FAIL docker'}"`

**Pass Criteria:**
- Postgres container is up.

**Failure Handling:**
- Run `docker compose logs postgres` and restart container.

---

### Task 8: Verify database connectivity

**Files:**
- None

**Execute:**
- Run: `docker exec factorydx-postgres pg_isready -U postgres`

**Verify:**
- Run: `docker exec factorydx-postgres psql -U postgres -d factorydx -c "SELECT 1;" -t -A`

**Pass Criteria:**
- No auth/connection error.
- Query returns `1`.

**Failure Handling:**
- Recreate container and rerun check.

---

### Task 9: Initialize packages/database

**Files:**
- Create: `packages/database/package.json`

**Execute:**
- Run: `bash -lc "cd packages/database && npm init -y && npm install prisma @prisma/client"`

**Verify:**
- Run: `node -e "require('./packages/database/package.json'); console.log('OK database pkg')"`

**Pass Criteria:**
- Package exists.
- Dependencies installed.

**Failure Handling:**
- Reinstall dependencies if package state corrupt.

---

### Task 10: Create Prisma schema skeleton（仅创建文件并验证文件存在）

**Files:**
- Create: `packages/database/prisma/schema.prisma`

**Execute:**
- Run: `node -e "require('fs').mkdirSync('packages/database/prisma',{recursive:true}); require('fs').writeFileSync('packages/database/prisma/schema.prisma','generator client {\n  provider = \"prisma-client-js\"\n}\n\ndatasource db {\n  provider = \"postgresql\"\n  url      = env(\"DATABASE_URL\")\n}\n')"`

**Verify:**
- Run: `python -c "from pathlib import Path; p=Path('packages/database/prisma/schema.prisma'); raise SystemExit('FAIL') if not p.exists() else print('OK schema file')"`

**Pass Criteria:**
- Schema file exists.

**Failure Handling:**
- Recreate file if missing.

---

### Task 11: Add .env for Prisma and validate schema

**Files:**
- Create: `packages/database/.env`

**Create/Modify:**
- Must set `DATABASE_URL` to factorydx.

**Execute:**
- Run:
  - `node -e "require('fs').writeFileSync('packages/database/.env','DATABASE_URL=\"postgresql://postgres:postgres@localhost:5432/factorydx\"\n')"`
  - `bash -lc "cd packages/database && npx prisma validate"`

**Verify:**
- Run:
  - `node -e "const c=require('fs').readFileSync('packages/database/.env','utf-8'); if(!c.includes('factorydx')){throw new Error('FAIL');} console.log('OK env')"`
  - `bash -lc "cd packages/database && npx prisma validate"`

**Pass Criteria:**
- `.env` exists.
- `DATABASE_URL` correct.
- `prisma validate` passes.

**Failure Handling:**
- Recreate `.env` and rerun `prisma validate`.

---

### Task 12: Author complete Prisma schema from schema_decisions.md v3

**Files:**
- Modify: `packages/database/prisma/schema.prisma`

**Create/Modify:**
- Must read `docs/context/schema_decisions.md v3`.
- Must write 25 P0 business models in one pass.
- Must not use P1 tables.
- Must not free-style fields.

**核对清单（生成后逐项确认）:**
- 25 个 model 名称
- 关键 enum
- Decimal 字段
- JSONB 字段
- `deletedAt` 软删除字段
- `createdAt` / `updatedAt`
- `@@index` / `@@unique`

**Execute:**
- Author `packages/database/prisma/schema.prisma` exactly per `docs/context/schema_decisions.md v3`.

**Verify:**
- Run: `bash -lc "cd packages/database && npx prisma validate"`

**Pass Criteria:**
- 25 models present.
- Schema validates.

**Failure Handling:**
- Reconcile with `docs/context/schema_decisions.md v3`.

---

### Task 13: Verify 25 P0 business models present

**Files:**
- Create: `docs/superpowers/plans/_check_prisma_models.py`

**Execute:**
- Run: `python docs/superpowers/plans/_check_prisma_models.py`

**Verify:**
- Expected: `OK models 25`

**Pass Criteria:**
- All 25 models found.

**Failure Handling:**
- Fix missing model names and rerun check.

---

### Task 14: Run first Prisma migration

**Files:**
- Create: `packages/database/prisma/migrations/*`

**Execute:**
- Run: `bash -lc "cd packages/database && npx prisma migrate dev --name init"`

**Verify:**
- Run: `bash -lc "cd packages/database && npx prisma migrate status"`

**Pass Criteria:**
- Migration succeeds.
- Status clean.

**Failure Handling:**
- Fix schema/env and rerun migration.

---

### Task 15: Verify database tables by name

**Files:**
- Create: `docs/superpowers/plans/_check_db_tables.py`

**Execute:**
- Run: `python docs/superpowers/plans/_check_db_tables.py`

**Verify:**
- Expected: `OK db tables 25`

**Pass Criteria:**
- 25 business table names exist.

**Failure Handling:**
- Reapply migration or fix schema.

---

### Task 16: Add NestJS API minimal scaffold

**Files:**
- Create: `apps/api/package.json`
- Create: `apps/api/tsconfig.json`
- Create: `apps/api/src/app.module.ts`
- Create: `apps/api/src/health.controller.ts`
- Create: `apps/api/src/main.ts`

**Create/Modify:**
- `apps/api/src/main.ts` must include:
  - `import 'reflect-metadata'`
  - `NestFactory.create(AppModule)`
  - `app.setGlobalPrefix('api')`
  - `await app.listen(3001)`

**Execute:**
- Author minimal NestJS skeleton files.

**Verify:**
- Run: `node -e "require('./apps/api/package.json'); console.log('OK api pkg')"`

**Pass Criteria:**
- API package exists.
- Skeleton files created.

**Failure Handling:**
- Recreate missing files.

---

### Task 17: Install API dependencies

**Files:**
- Create: `apps/api/node_modules`

**Execute:**
- Run: `bash -lc "cd apps/api && npm install"`

**Verify:**
- Run: `python -c "from pathlib import Path; raise SystemExit('FAIL node_modules') if not Path('apps/api/node_modules').exists() else print('OK api deps')"`

**Pass Criteria:**
- Dependencies installed.

**Failure Handling:**
- Reinstall dependencies.

---

### Task 18: Typecheck API

**Files:**
- None

**Execute:**
- Run: `bash -lc "cd apps/api && npx tsc --noEmit"`

**Verify:**
- Run: `bash -lc "cd apps/api && npx tsc --noEmit"`

**Pass Criteria:**
- Typecheck passes.

**Failure Handling:**
- Fix type errors.

---

### Task 19: Start API dev server（Terminal A 长期进程）

**Files:**
- None

**Create/Modify:**
- Long-running process.

**Execute:**
- Run: `bash -lc "cd apps/api && npm run dev"`

**Verify:**
- Process starts without error.

**Pass Criteria:**
- API server starts.

**Failure Handling:**
- Stop conflicting process and restart.

---

### Task 20: Verify API health endpoint（Terminal C）

**Files:**
- None

**Execute:**
- Run: `curl -s http://localhost:3001/api/health`

**Verify:**
- Expected: contains `ok`.

**Pass Criteria:**
- API returns healthy response.

**Failure Handling:**
- Check running server and rerun curl.

---

### Task 21: Add Next.js minimal scaffold

**Files:**
- Create: `apps/web/package.json`
- Create: `apps/web/tsconfig.json`
- Create: `apps/web/next.config.js`
- Create: `apps/web/src/app/globals.css`
- Create: `apps/web/src/app/layout.tsx`
- Create: `apps/web/src/app/page.tsx`

**Create/Modify:**
- `layout.tsx` must import `./globals.css`.

**Execute:**
- Author minimal Next.js skeleton files.

**Verify:**
- Run: `node -e "require('./apps/web/package.json'); console.log('OK web pkg')"`

**Pass Criteria:**
- Web package exists.
- Skeleton files created.

**Failure Handling:**
- Recreate missing files.

---

### Task 22: Install web dependencies

**Files:**
- Create: `apps/web/node_modules`

**Execute:**
- Run: `bash -lc "cd apps/web && npm install"`

**Verify:**
- Run: `python -c "from pathlib import Path; raise SystemExit('FAIL node_modules') if not Path('apps/web/node_modules').exists() else print('OK web deps')"`

**Pass Criteria:**
- Dependencies installed.

**Failure Handling:**
- Reinstall dependencies.

---

### Task 23: Add Tailwind + postcss + autoprefixer

**Files:**
- Create/Modify: Tailwind config and deps.

**Execute:**
- Run: `bash -lc "cd apps/web && npm install tailwindcss postcss autoprefixer && npx tailwindcss init -p"`

**Verify:**
- Run: `python -c "from pathlib import Path; ok=Path('apps/web/tailwind.config.ts').exists() or Path('apps/web/tailwind.config.js').exists(); print('OK tailwind') if ok else print('WARN tailwind skipped')"`

**Pass Criteria:**
- Init succeeds or warning recorded.

**Failure Handling:**
- Rerun init after deps install.

---

### Task 24: Add shadcn/ui（Should Have fallback）

**Files:**
- Optional: `apps/web/components.json`

**Execute:**
- Run: `bash -lc "cd apps/web && npx shadcn@latest init -d"`

**Verify:**
- Run: `python -c "from pathlib import Path; ok=any(Path('apps/web').rglob('components.json')); print('OK shadcn') if ok else print('WARN shadcn skipped')"`

**Pass Criteria:**
- Init succeeds or warning recorded.

**Failure Handling:**
- Mark as Should Have fallback.

---

### Task 25: Create shared package stub

**Files:**
- Create: `packages/shared/package.json`

**Execute:**
- Run: `bash -lc "cd packages/shared && npm init -y"`

**Verify:**
- Run: `node -e "require('./packages/shared/package.json'); console.log('OK shared pkg')"`

**Pass Criteria:**
- Package exists.

**Failure Handling:**
- Recreate package metadata.

---

### Task 26: Add shared constants skeleton

**Files:**
- Create: `packages/shared/src/index.ts`

**Execute:**
- Run: `node -e "require('fs').mkdirSync('packages/shared/src',{recursive:true}); require('fs').writeFileSync('packages/shared/src/index.ts','export {};\n')"`

**Verify:**
- Run: `python -c "from pathlib import Path; raise SystemExit('FAIL') if not Path('packages/shared/src/index.ts').exists() else print('OK shared index')"`

**Pass Criteria:**
- Entry file exists.

**Failure Handling:**
- Recreate file.

---

### Task 27: Add db:reset / db:seed:dev scripts

**Files:**
- Modify: `package.json`

**Execute:**
- Run: `node -e "const fs=require('fs'); const p=JSON.parse(fs.readFileSync('package.json','utf-8')); p.scripts=p.scripts||{}; p.scripts['db:reset']='cd packages/database && npx prisma migrate reset --force'; p.scripts['db:seed:dev']='cd packages/database && npx prisma db seed'; fs.writeFileSync('package.json',JSON.stringify(p,null,2)+'\n')"`

**Verify:**
- Run: `node -e "const p=require('./package.json'); if(!p.scripts['db:reset']||!p.scripts['db:seed:dev']){throw new Error('FAIL');} console.log('OK scripts')"`

**Pass Criteria:**
- Scripts exist.

**Failure Handling:**
- Recreate script entries.

---

### Task 28: Run full scaffold verification

**Files:**
- None

**Create/Modify:**
- Final validation environment.

**Execute:**
- Run:
  - Terminal A: `bash -lc "cd apps/api && npm run dev"`
  - Terminal B: `bash -lc "cd apps/web && npm run dev"`
  - Terminal C: `python docs/superpowers/plans/_check_db_tables.py`
  - Terminal C: `curl -I http://localhost:3000`
  - Terminal C: `curl -s http://localhost:3001/api/health`

**Verify:**
- Run:
  - `python docs/superpowers/plans/_check_db_tables.py`
  - `curl -I http://localhost:3000`
  - `curl -s http://localhost:3001/api/health`

**Pass Criteria:**
- 25 business tables exist.
- Web 3000 accessible.
- API health returns ok.

**Failure Handling:**
- Fix failing subsystem and rerun Day 1 verification.
