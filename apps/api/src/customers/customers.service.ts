import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly defaultOrgId = 'org-zhisheng';

  async findAll(query: { keyword?: string; page?: string; pageSize?: string }) {
    const page = parseInt(query.page || '1', 10);
    const pageSize = parseInt(query.pageSize || '20', 10);
    const skip = (page - 1) * pageSize;
    const keyword = query.keyword?.trim();

    const where: any = { orgId: this.defaultOrgId, deletedAt: null };
    if (keyword) {
      where.OR = [
        { name: { contains: keyword } },
        { contactPerson: { contains: keyword } },
        { contactPhone: { contains: keyword } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.customers.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.customers.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async findOne(id: string) {
    const customer = await this.prisma.customers.findFirst({
      where: { id, orgId: this.defaultOrgId, deletedAt: null },
    });
    if (!customer) throw new NotFoundException('客户不存在');
    return customer;
  }

  async create(data: {
    name: string;
    contactPerson?: string;
    contactPhone?: string;
    contactEmail?: string;
    source?: string;
    type?: string;
  }) {
    return this.prisma.customers.create({
      data: { ...data, orgId: this.defaultOrgId },
    });
  }

  async update(id: string, data: Record<string, any>) {
    await this.findOne(id);
    return this.prisma.customers.update({ where: { id }, data });
  }

  async softDelete(id: string) {
    await this.findOne(id);
    return this.prisma.customers.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
