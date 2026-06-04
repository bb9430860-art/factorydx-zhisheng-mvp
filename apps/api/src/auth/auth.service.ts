import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async validateUser(loginId: string, password: string) {
    const user = await this.prisma.users.findFirst({
      where: { loginId },
    });
    if (!user) return null;
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return null;
    return user;
  }

  async login(dto: { loginId: string; password: string }) {
    const user = await this.validateUser(dto.loginId, dto.password);
    if (!user) {
      throw new UnauthorizedException('登录账号或密码错误');
    }
    const payload = { sub: user.id, loginId: user.loginId };
    return {
      accessToken: this.jwtService.sign(payload),
    };
  }

  async getMe(userId: string) {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: { id: true, name: true, phone: true, loginId: true, status: true },
    });
    if (!user) throw new UnauthorizedException('用户不存在');

    // Get role IDs
    const userRoles = await this.prisma.user_roles.findMany({ where: { userId } });
    const roleIds = userRoles.map((r: { roleId: string }) => r.roleId);

    // Get roles
    const roles = await this.prisma.roles.findMany({
      where: { id: { in: roleIds } },
      select: { code: true, name: true },
    });

    // Get permissions
    const rps = await this.prisma.role_permissions.findMany({
      where: { roleId: { in: roleIds } },
    });
    const permIds = rps.map((p: { permissionId: string }) => p.permissionId);
    const perms = await this.prisma.permissions.findMany({
      where: { id: { in: permIds } },
      select: { code: true },
    });
    const permissions = [...new Set(perms.map((p: { code: string }) => p.code))];

    // Get menus
    const rms = await this.prisma.role_menus.findMany({
      where: { roleId: { in: roleIds } },
    });
    const menuIds = rms.map((m: { menuId: string }) => m.menuId);
    const menus = await this.prisma.menus.findMany({
      where: { id: { in: menuIds } },
      select: { id: true, parentId: true, name: true, path: true, icon: true, sortOrder: true },
    });

    return {
      user: { ...user, avatar: null },
      roles,
      permissions,
      menus,
    };
  }
}
