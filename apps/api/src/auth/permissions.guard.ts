import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from './require-permissions.decorator';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required || required.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const userId = request.user?.userId;
    if (!userId) return false;

    const userRoles = await this.prisma.user_roles.findMany({
      where: { userId },
    });
    const roleIds = userRoles.map((r) => r.roleId);

    const rps = await this.prisma.role_permissions.findMany({
      where: { roleId: { in: roleIds } },
    });
    const permIds = rps.map((p) => p.permissionId);
    const perms = await this.prisma.permissions.findMany({
      where: { id: { in: permIds } },
    });
    const userPermissions = new Set(perms.map((p) => p.code));
    return required.every((p) => userPermissions.has(p));
  }
}
