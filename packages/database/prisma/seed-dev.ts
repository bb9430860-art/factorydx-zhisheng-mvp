import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // 1. Organization (idempotent)
  const org = await prisma.organizations.upsert({
    where: { id: 'org-zhisheng' },
    update: {},
    create: { id: 'org-zhisheng', name: '至胜标识' },
  });

  // 2. Departments (idempotent)
  const deptData = [
    { id: 'dept-design', name: '设计部' },
    { id: 'dept-workshop', name: '生产部' },
    { id: 'dept-qc', name: '质检部' },
    { id: 'dept-install', name: '安装部' },
    { id: 'dept-finance', name: '财务部' },
  ];
  for (const d of deptData) {
    await prisma.departments.upsert({
      where: { id: d.id },
      update: {},
      create: { ...d, orgId: org.id },
    });
  }

  // 3. Roles (idempotent)
  const roleData = [
    { id: 'role-admin', code: 'admin', name: '管理员' },
    { id: 'role-boss', code: 'boss', name: '老板' },
    { id: 'role-pm', code: 'project_manager', name: '项目经理/跟单' },
    { id: 'role-designer', code: 'designer', name: '设计师' },
    { id: 'role-leader', code: 'workshop_leader', name: '车间组长' },
    { id: 'role-worker', code: 'worker', name: '工人' },
    { id: 'role-qc', code: 'qc_inspector', name: '质检员' },
    { id: 'role-installer', code: 'installer', name: '安装人员' },
    { id: 'role-finance', code: 'finance', name: '财务/办公室' },
  ];
  for (const r of roleData) {
    await prisma.roles.upsert({
      where: { id: r.id },
      update: {},
      create: { ...r, isSystem: true },
    });
  }

  // 4. Users (idempotent, password 123456)
  const hash = await bcrypt.hash('123456', 10);
  const userData = [
    { id: 'user-admin', loginId: 'admin', name: '管理员', roleId: 'role-admin', deptId: 'dept-design' },
    { id: 'user-boss', loginId: 'boss', name: '老板', roleId: 'role-boss', deptId: 'dept-finance' },
    { id: 'user-pm', loginId: 'project_manager', name: '项目经理', roleId: 'role-pm', deptId: 'dept-design' },
    { id: 'user-designer', loginId: 'designer', name: '设计师', roleId: 'role-designer', deptId: 'dept-design' },
    { id: 'user-leader', loginId: 'workshop_leader', name: '车间组长', roleId: 'role-leader', deptId: 'dept-workshop' },
    { id: 'user-worker', loginId: 'worker', name: '工人', roleId: 'role-worker', deptId: 'dept-workshop' },
    { id: 'user-qc', loginId: 'qc_inspector', name: '质检员', roleId: 'role-qc', deptId: 'dept-qc' },
    { id: 'user-installer', loginId: 'installer', name: '安装人员', roleId: 'role-installer', deptId: 'dept-install' },
    { id: 'user-finance', loginId: 'finance', name: '财务', roleId: 'role-finance', deptId: 'dept-finance' },
  ];
  for (const u of userData) {
    await prisma.users.upsert({
      where: { id: u.id },
      update: {},
      create: {
        id: u.id,
        orgId: org.id,
        deptId: u.deptId,
        loginId: u.loginId,
        name: u.name,
        phone: '13800000000',
        passwordHash: hash,
        status: 'active',
      },
    });
  }

  // 5. User-Roles M2M (delete + re-insert)
  await prisma.user_roles.deleteMany();
  for (const u of userData) {
    await prisma.user_roles.create({
      data: { userId: u.id, roleId: u.roleId },
    });
  }

  // 6. Permissions (idempotent via findFirst + create)
  const permissionCodes = [
    'project:create','project:read','project:update','project:delete',
    'customer:create','customer:read','customer:update','customer:delete',
    'quotation:create','quotation:read','quotation:update','quotation:delete',
    'approval:approve','approval:reject',
    'production:template:create','production:template:read','production:task:create',
    'production:task:read','production:task:update','production:step:start',
    'production:step:complete','production:step:skip',
    'quality:create','quality:read','quality:update',
    'receivable:create','receivable:read','receivable:update',
    'dashboard:boss','dashboard:board','dashboard:tasks',
    'activity:read',
  ];
  for (const code of permissionCodes) {
    const existing = await prisma.permissions.findFirst({ where: { code } });
    if (!existing) {
      await prisma.permissions.create({
        data: { code, name: code, action: 'read' },
      });
    }
  }

  // 7. Role-Permissions M2M (delete + re-insert)
  await prisma.role_permissions.deleteMany();
  const rolePermMap: Record<string, string[]> = {
    'role-admin': permissionCodes,
    'role-boss': ['project:read','customer:read','quotation:read','approval:approve','approval:reject',
      'production:template:read','production:task:read','production:task:update',
      'quality:read','receivable:read','dashboard:boss','dashboard:board','activity:read'],
    'role-pm': ['project:create','project:read','project:update','customer:create','customer:read','customer:update',
      'quotation:create','quotation:read','quotation:update',
      'production:template:create','production:template:read','production:task:create',
      'production:task:read','production:task:update','production:step:start','production:step:complete','production:step:skip',
      'quality:create','quality:read','quality:update','dashboard:board'],
    'role-finance': ['quotation:create','quotation:read','quotation:update','receivable:create','receivable:read','receivable:update','customer:read','project:read','dashboard:board'],
    'role-leader': ['production:template:read','production:task:create','production:task:read','production:task:update',
      'production:step:start','production:step:complete','production:step:skip','project:read','dashboard:board'],
    'role-worker': ['production:step:start','production:step:complete','dashboard:tasks'],
    'role-designer': ['production:step:start','production:step:complete','project:read','dashboard:board','dashboard:tasks'],
    'role-qc': ['quality:create','quality:read','quality:update','project:read','dashboard:board'],
    'role-installer': ['production:step:start','production:step:complete','dashboard:tasks'],
  };
  for (const [roleId, perms] of Object.entries(rolePermMap)) {
    for (const code of perms) {
      const perm = await prisma.permissions.findFirst({ where: { code } });
      if (perm) {
        await prisma.role_permissions.create({
          data: { roleId, permissionId: perm.id },
        });
      }
    }
  }

  // 8. Menus (idempotent)
  const menuData = [
    { id: 'menu-dashboard', parentId: null, name: '工作台', path: null, icon: null, sortOrder: 1 },
    { id: 'menu-boss', parentId: 'menu-dashboard', name: '老板驾驶舱', path: '/dashboard/boss', icon: null, sortOrder: 10 },
    { id: 'menu-board', parentId: 'menu-dashboard', name: '项目看板', path: '/dashboard/project-board', icon: null, sortOrder: 20 },
    { id: 'menu-business', parentId: null, name: '业务管理', path: null, icon: null, sortOrder: 100 },
    { id: 'menu-customer-list', parentId: 'menu-business', name: '客户管理', path: '/customers', icon: null, sortOrder: 10 },
    { id: 'menu-project-list', parentId: 'menu-business', name: '项目列表', path: '/projects', icon: null, sortOrder: 20 },
    { id: 'menu-project-new', parentId: 'menu-business', name: '新建项目', path: '/projects/new', icon: null, sortOrder: 30 },
    { id: 'menu-projects', parentId: null, name: '项目', path: null, icon: null, sortOrder: 900 },
    { id: 'menu-customers', parentId: null, name: '客户', path: null, icon: null, sortOrder: 910 },
    { id: 'menu-quotations', parentId: null, name: '报价', path: null, icon: null, sortOrder: 300 },
    { id: 'menu-quotation-list', parentId: 'menu-quotations', name: '报价列表', path: '/quotations', icon: null, sortOrder: 10 },
    { id: 'menu-approvals', parentId: null, name: '审批管理', path: null, icon: null, sortOrder: 400 },
    { id: 'menu-approval-pending', parentId: 'menu-approvals', name: '待审批', path: '/approvals/pending', icon: null, sortOrder: 10 },
    { id: 'menu-production', parentId: null, name: '生产', path: null, icon: null, sortOrder: 500 },
    { id: 'menu-production-tasks', parentId: 'menu-production', name: '任务管理', path: '/production/tasks', icon: null, sortOrder: 10 },
    { id: 'menu-production-my-tasks', parentId: 'menu-production', name: '我的任务', path: '/production/my-tasks', icon: null, sortOrder: 20 },
    { id: 'menu-quality', parentId: null, name: '质量', path: null, icon: null, sortOrder: 600 },
    { id: 'menu-quality-checks', parentId: 'menu-quality', name: '质检列表', path: '/quality/checks', icon: null, sortOrder: 10 },
    { id: 'menu-receivables', parentId: null, name: '财务管理', path: null, icon: null, sortOrder: 700 },
    { id: 'menu-receivable-list', parentId: 'menu-receivables', name: '应收管理', path: '/receivables', icon: null, sortOrder: 10 },
  ];
  for (const m of menuData) {
    await prisma.menus.upsert({
      where: { id: m.id },
      update: {
        parentId: m.parentId,
        name: m.name,
        path: m.path,
        icon: m.icon,
        sortOrder: m.sortOrder,
      },
      create: m,
    });
  }

  // 9. Role-Menus M2M (delete + re-insert)
  await prisma.role_menus.deleteMany();
  const roleMenuMap: Record<string, string[]> = {
    'role-admin': [],
    'role-boss': ['menu-dashboard','menu-boss','menu-board','menu-business','menu-customer-list','menu-project-list','menu-approvals','menu-approval-pending','menu-receivables','menu-receivable-list'],
    'role-pm': ['menu-dashboard','menu-board','menu-business','menu-customer-list','menu-project-list','menu-project-new'],
    'role-designer': ['menu-dashboard','menu-board','menu-production','menu-production-my-tasks'],
    'role-leader': ['menu-dashboard','menu-board','menu-production','menu-production-tasks','menu-production-my-tasks'],
    'role-worker': ['menu-dashboard','menu-production','menu-production-my-tasks'],
    'role-qc': ['menu-dashboard','menu-board','menu-quality','menu-quality-checks','menu-production','menu-production-my-tasks'],
    'role-installer': ['menu-dashboard','menu-production','menu-production-my-tasks'],
    'role-finance': ['menu-dashboard','menu-board','menu-receivables','menu-receivable-list'],
  };
  for (const [roleId, menuIds] of Object.entries(roleMenuMap)) {
    for (const menuId of menuIds) {
      await prisma.role_menus.create({
        data: { roleId, menuId },
      });
    }
  }

  console.log('Seed completed successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
