import {
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { timingSafeEqual } from 'node:crypto';
import { LoginDto } from './dto/login.dto.js';
import type { JwtPayload } from './jwt-auth.guard.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(dto: LoginDto) {
    const expectedUsername = this.configService.get<string>('ADMIN_USERNAME');
    const expectedPassword = this.configService.get<string>('ADMIN_PASSWORD');
    const jwtSecret = this.configService.get<string>('JWT_SECRET');

    if (!expectedUsername || !expectedPassword || !jwtSecret) {
      throw new InternalServerErrorException(
        'Konfigurasi autentikasi (ADMIN_USERNAME, ADMIN_PASSWORD, JWT_SECRET) belum lengkap di .env.',
      );
    }

    const usernameMatch = this.safeCompare(dto.username, expectedUsername);
    const passwordMatch = this.safeCompare(dto.password, expectedPassword);

    if (!usernameMatch || !passwordMatch) {
      throw new UnauthorizedException('Username atau password salah.');
    }

    const payload: JwtPayload = {
      sub: expectedUsername,
      username: expectedUsername,
      role: 'admin',
    };

    const expiresIn = this.configService.get<string>('JWT_EXPIRES_IN') ?? '1d';
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: jwtSecret,
      expiresIn: expiresIn as `${number}${'s' | 'm' | 'h' | 'd'}`,
    });

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn,
    };
  }

  private safeCompare(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) {
      return false;
    }
    return timingSafeEqual(bufA, bufB);
  }
}
