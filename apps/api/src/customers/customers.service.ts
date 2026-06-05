import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { QueryCustomersDto } from './dto/query-customers.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly defaultOrgId = 'org-zhisheng';

  async findAll(query: QueryCustomersDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;
    const keyword = query.keyword?.trim();
    const source = query.source?.trim();
    const type = query.type?.trim();

    const where: Record<string, unknown> = {
      orgId: this.defaultOrgId,
      deletedAt: null,
    };

    if (source) {
      where.source = source;
    }

    if (type) {
      where.type = type;
    }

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

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return customer;
  }

  async create(data: CreateCustomerDto) {
    return this.prisma.customers.create({
      data: {
        orgId: this.defaultOrgId,
        name: data.name,
        contactPerson: data.contactPerson,
        contactPhone: data.contactPhone,
        contactEmail: data.contactEmail,
        source: data.source,
        type: data.type,
      },
    });
  }

  async update(id: string, data: UpdateCustomerDto) {
    await this.findOne(id);

    const updateData: Record<string, string> = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.contactPerson !== undefined) {
      updateData.contactPerson = data.contactPerson;
    }
    if (data.contactPhone !== undefined) {
      updateData.contactPhone = data.contactPhone;
    }
    if (data.contactEmail !== undefined) {
      updateData.contactEmail = data.contactEmail;
    }
    if (data.source !== undefined) updateData.source = data.source;
    if (data.type !== undefined) updateData.type = data.type;

    return this.prisma.customers.update({
      where: { id },
      data: updateData,
    });
  }

  async softDelete(id: string) {
    await this.findOne(id);
    return this.prisma.customers.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
