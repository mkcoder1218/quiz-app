import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { AdminRepository } from './admin.repository';
import type { AdminIdentity } from './admin.types';

const TOKEN_TTL_SECONDS = 60 * 60 * 12;

@Injectable()
export class AdminAuthService {
  private readonly secret = process.env.ADMIN_JWT_SECRET ?? process.env.DATABASE_URL ?? 'quiz-app-development-secret';

  constructor(private readonly adminRepository: AdminRepository) {}

  async login(email: string, password: string) {
    const admin = await this.adminRepository.findAdminByEmail(email);
    if (!admin || !admin.is_active || !this.verifyPassword(password, admin.password_hash)) {
      throw new UnauthorizedException('Invalid admin credentials.');
    }

    const identity = { id: admin.id, email: admin.email };
    return { accessToken: this.createToken(identity), admin: identity };
  }

  verifyToken(token: string): AdminIdentity | undefined {
    const [encodedPayload, signature] = token.split('.');
    if (!encodedPayload || !signature) return undefined;

    const expected = this.sign(encodedPayload);
    if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
      return undefined;
    }

    try {
      const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString()) as AdminIdentity & { exp: number };
      return payload.exp > Math.floor(Date.now() / 1000) ? { id: payload.id, email: payload.email } : undefined;
    } catch {
      return undefined;
    }
  }

  private createToken(identity: AdminIdentity) {
    const payload = Buffer.from(JSON.stringify({ ...identity, exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS })).toString('base64url');
    return `${payload}.${this.sign(payload)}`;
  }

  private sign(value: string) {
    return createHmac('sha256', this.secret).update(value).digest('base64url');
  }

  private verifyPassword(password: string, storedHash: string) {
    const [algorithm, cost, blockSize, parallelization, salt, digest] = storedHash.split('$');
    if (algorithm !== 'scrypt' || !cost || !blockSize || !parallelization || !salt || !digest) return false;
    const derived = scryptSync(password, salt, Buffer.from(digest, 'base64url').length, {
      N: Number(cost), r: Number(blockSize), p: Number(parallelization), maxmem: 32 * 1024 * 1024,
    }) as Buffer;
    const expected = Buffer.from(digest, 'base64url');
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  }
}
