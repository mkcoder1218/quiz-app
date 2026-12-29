import { Body, Controller, Post } from '@nestjs/common';
import { AdminAuthService } from './admin-auth.service';

@Controller('admin/auth')
export class AdminAuthController {
  constructor(private readonly authService: AdminAuthService) {}

  @Post('login')
  login(@Body() body: { email?: string; password?: string }) {
    return this.authService.login(String(body.email ?? '').trim(), String(body.password ?? ''));
  }
}
