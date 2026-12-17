import { ApiError } from '../errors/api-error';
import { createUserRepository, type UserRepository } from '../repositories/user-repository';
import { signAuthToken } from '../security/jwt';
import { verifyPassword } from '../security/password';

export interface LoginResult {
  code: number;
  message: string;
  token: string;
  ttlSeconds: number;
}

export function createLoginUserUseCase(userRepo: UserRepository = createUserRepository()) {
  return {
    async execute(username: string, password: string): Promise<LoginResult> {
      const normalizedUsername = username.trim();
      if (!normalizedUsername || !password) {
        throw ApiError.badRequest('username and password are required');
      }

      const user = await userRepo.findActiveByUsername(normalizedUsername);
      const isValid = await verifyPassword(password, user?.hashPassword ?? null);

      if (!user || !isValid) {
        throw ApiError.unauthorized('invalid credentials');
      }

      const { token, ttlSeconds } = await signAuthToken({
        userId: user.id,
        username: user.username,
        email: user.email,
      });

      return {
        code: 0,
        message: 'ok',
        token,
        ttlSeconds,
      };
    },
  };
}
