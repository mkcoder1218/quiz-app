import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AdminAuthService } from './admin-auth.service';
import type { AdminRequest } from './admin.types';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly authService: AdminAuthService) {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AdminRequest>();
    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;
    const identity = token ? this.authService.verifyToken(token) : undefined;
    if (!identity) throw new UnauthorizedException('Admin authentication is required.');
    request.admin = identity;
    return true;
  }
}
