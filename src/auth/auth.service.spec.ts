import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const configMock = {
    get: vi.fn((key: string) => {
      const env: Record<string, string> = {
        ADMIN_USERNAME: 'admin',
        ADMIN_PASSWORD: 'password123',
        JWT_SECRET: 'test-secret',
        JWT_EXPIRES_IN: '1h',
      };
      return env[key];
    }),
  } as unknown as ConfigService;

  const jwtService = new JwtService();
  const authService = new AuthService(jwtService, configMock);

  it('returns a valid JWT accessToken for correct credentials', async () => {
    const result = await authService.login({
      username: 'admin',
      password: 'password123',
    });

    expect(result.tokenType).toBe('Bearer');
    expect(result.accessToken).toBeTruthy();

    const verified = await jwtService.verifyAsync<{ username: string }>(
      result.accessToken,
      { secret: 'test-secret' },
    );
    expect(verified.username).toBe('admin');
  });

  it('throws UnauthorizedException for wrong password', async () => {
    await expect(
      authService.login({ username: 'admin', password: 'wrong' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
