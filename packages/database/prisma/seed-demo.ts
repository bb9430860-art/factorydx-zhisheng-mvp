import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // 1. Production Templates
  const templates = [
    {
      id: "tmpl-signage",
      name: "普通标识牌",
      productType: "signage",
      stepsConfig: [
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
      ],
    },
    {
      id: "tmpl-light",
      name: "发光字/灯光类",
      productType: "lighting",
      stepsConfig: [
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
      ],
    },
    {
      id: "tmpl-wayfinding",
      name: "地产/园区导视",
      productType: "wayfinding",
      stepsConfig: [
        {"name":"设计确认","order":1,"requirePhoto":false,"departmentCode":"design","estimatedHours":3.0},
        {"name":"深化图","order":2,"requirePhoto":false,"departmentCode":"design","estimatedHours":2.0},
        {"name":"材料准备","order":3,"requirePhoto":false,"departmentCode":"workshop","estimatedHours":1.0},
        {"name":"生产制作","order":4,"requirePhoto":true,"departmentCode":"workshop","estimatedHours":8.0},
        {"name":"质检","order":5,"requirePhoto":true,"departmentCode":"qc","estimatedHours":1.0},
        {"name":"包装","order":6,"requirePhoto":false,"departmentCode":"workshop","estimatedHours":0.5},
        {"name":"现场安装","order":7,"requirePhoto":true,"departmentCode":"install","estimatedHours":8.0},
        {"name":"验收","order":8,"requirePhoto":true,"departmentCode":"install","estimatedHours":1.0}
      ],
    },
  ];

  for (const t of templates) {
    await prisma.production_templates.upsert({
      where: { id: t.id },
      update: { name: t.name, stepsConfig: t.stepsConfig },
      create: { id: t.id, orgId: "org-zhisheng", name: t.name, productType: t.productType, stepsConfig: t.stepsConfig },
    });
  }

  // 2. Quality Template
  const qt = {
    id: "qtmpl-general",
    name: "通用标识质检",
    productType: null,
    items: [
      {"label":"文字内容核对","category":"文字","required":true},
      {"label":"尺寸测量","category":"尺寸","required":true},
      {"label":"颜色比对","category":"颜色","required":true},
      {"label":"灯光测试","category":"灯光","required":false},
      {"label":"包装检查","category":"包装","required":false},
      {"label":"安装验收","category":"安装","required":false}
    ],
  };

  await prisma.quality_checklist_templates.upsert({
    where: { id: qt.id },
    update: { name: qt.name, items: qt.items },
    create: { id: qt.id, orgId: "org-zhisheng", name: qt.name, productType: qt.productType, items: qt.items },
  });

  console.log("Seed-demo completed successfully");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
