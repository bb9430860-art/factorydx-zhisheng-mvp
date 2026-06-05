import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateProjectDto } from "./dto/create-project.dto";
import { QueryProjectsDto } from "./dto/query-projects.dto";
import { UpdateProjectDto } from "./dto/update-project.dto";

const PROJECT_STATUS_TRANSITIONS: Record<string, string[]> = {
  draft: ["quoting"],
  quoting: ["pending_approval"],
  pending_approval: ["approved", "rejected"],
  approved: ["in_production"],
  in_production: ["qa"],
  qa: ["installing"],
  installing: ["delivered"],
  delivered: ["closed"],
};

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly defaultOrgId = "org-zhisheng";

  private toDate(value?: string | Date | null) {
    if (!value) return undefined;
    if (value instanceof Date) return value;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException("deliveryDate 无效");
    }
    return date;
  }

  private async ensureCustomerExists(customerId: string) {
    const customer = await this.prisma.customers.findFirst({
      where: {
        id: customerId,
        orgId: this.defaultOrgId,
        deletedAt: null,
      },
    });

    if (!customer) {
      throw new BadRequestException("客户不存在");
    }

    return customer;
  }

  private async ensureResponsibleUserExists(responsibleUserId: string | null | undefined) {
    if (responsibleUserId === undefined || responsibleUserId === null) {
      return;
    }

    const user = await this.prisma.users.findFirst({
      where: {
        id: responsibleUserId,
        orgId: this.defaultOrgId,
      },
    });

    if (!user) {
      throw new BadRequestException("负责人不存在");
    }
  }

  private async ensureProjectCodeAvailable(code: string, excludeProjectId?: string) {
    // MVP service-level protection only; this does not replace a DB unique constraint.
    const existingProject = await this.prisma.projects.findFirst({
      where: {
        orgId: this.defaultOrgId,
        code,
        deletedAt: null,
        ...(excludeProjectId ? { id: { not: excludeProjectId } } : {}),
      },
    });

    if (existingProject) {
      throw new ConflictException("项目编号已存在");
    }
  }

  private async attachCustomer<T extends { customerId: string }>(project: T) {
    const customer = await this.prisma.customers.findFirst({
      where: {
        id: project.customerId,
        orgId: this.defaultOrgId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        contactPerson: true,
        contactPhone: true,
        contactEmail: true,
        source: true,
        type: true,
      },
    });

    return {
      ...project,
      customer,
    };
  }

  private async attachCustomers<T extends { customerId: string }[]>(projects: T) {
    const customerIds = Array.from(new Set(projects.map((project) => project.customerId)));

    const customers = customerIds.length
      ? await this.prisma.customers.findMany({
          where: {
            id: { in: customerIds },
            orgId: this.defaultOrgId,
            deletedAt: null,
          },
          select: {
            id: true,
            name: true,
            contactPerson: true,
            contactPhone: true,
            contactEmail: true,
            source: true,
            type: true,
          },
        })
      : [];

    const customerMap = new Map(customers.map((customer) => [customer.id, customer]));

    return projects.map((project) => ({
      ...project,
      customer: customerMap.get(project.customerId) || null,
    }));
  }

  async findAll(query: QueryProjectsDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const skip = (page - 1) * pageSize;
    const keyword = query.keyword?.trim();

    const where: any = {
      orgId: this.defaultOrgId,
      deletedAt: null,
    };

    if (query.customerId) {
      where.customerId = query.customerId;
    }

    if (query.status) {
      where.status = query.status;
    }

    if (keyword) {
      where.OR = [
        { name: { contains: keyword } },
        { code: { contains: keyword } },
        { location: { contains: keyword } },
      ];
    }

    const [projects, total] = await Promise.all([
      this.prisma.projects.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.projects.count({ where }),
    ]);

    const items = await this.attachCustomers(projects);

    return { items, total, page, pageSize };
  }

  async findOne(id: string) {
    const project = await this.prisma.projects.findFirst({
      where: {
        id,
        orgId: this.defaultOrgId,
        deletedAt: null,
      },
    });

    if (!project) {
      throw new NotFoundException("项目不存在");
    }

    return this.attachCustomer(project);
  }

  async create(data: CreateProjectDto) {
    await this.ensureCustomerExists(data.customerId);
    await this.ensureProjectCodeAvailable(data.code);
    await this.ensureResponsibleUserExists(data.responsibleUserId);

    const project = await this.prisma.projects.create({
      data: {
        orgId: this.defaultOrgId,
        customerId: data.customerId,
        name: data.name,
        code: data.code,
        type: data.type,
        location: data.location,
        deliveryDate: this.toDate(data.deliveryDate),
        responsibleUserId: data.responsibleUserId,
        status: "draft",
      },
    });

    return this.attachCustomer(project);
  }

  async update(id: string, data: UpdateProjectDto) {
    await this.findOne(id);

    if (data.customerId !== undefined) {
      await this.ensureCustomerExists(data.customerId);
    }

    if (data.code !== undefined) {
      await this.ensureProjectCodeAvailable(data.code, id);
    }

    if (data.responsibleUserId !== undefined) {
      await this.ensureResponsibleUserExists(data.responsibleUserId);
    }

    const updateData: Record<string, unknown> = {};

    if (data.customerId !== undefined) updateData.customerId = data.customerId;
    if (data.name !== undefined) updateData.name = data.name;
    if (data.code !== undefined) updateData.code = data.code;
    if (data.type !== undefined) updateData.type = data.type;
    if (data.location !== undefined) updateData.location = data.location;
    if (data.deliveryDate !== undefined) {
      updateData.deliveryDate = data.deliveryDate === null ? null : this.toDate(data.deliveryDate);
    }
    if (data.responsibleUserId !== undefined) {
      updateData.responsibleUserId = data.responsibleUserId;
    }

    const project = await this.prisma.projects.update({
      where: { id },
      data: updateData,
    });

    return this.attachCustomer(project);
  }

  async updateStatus(id: string, status: string) {
    const project = await this.prisma.projects.findFirst({
      where: {
        id,
        orgId: this.defaultOrgId,
        deletedAt: null,
      },
    });

    if (!project) {
      throw new NotFoundException("项目不存在");
    }

    const allowedStatuses = PROJECT_STATUS_TRANSITIONS[project.status] || [];
    if (!allowedStatuses.includes(status)) {
      throw new ConflictException("不允许状态流转: " + project.status + " -> " + status);
    }

    const updatedProject = await this.prisma.projects.update({
      where: { id },
      data: { status },
    });

    return this.attachCustomer(updatedProject);
  }

  async softDelete(id: string) {
    await this.findOne(id);

    const project = await this.prisma.projects.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return this.attachCustomer(project);
  }
}
