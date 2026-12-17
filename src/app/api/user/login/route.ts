import { NextResponse, type NextRequest } from 'next/server';
import { loginRequestSchema } from '@/server/contracts/schemas';
import { toErrorResponse } from '@/server/errors/api-error';
import { readJsonBody } from '@/server/http/helpers';
import { buildAuthCookieOptions } from '@/server/security/jwt';
import { createLoginUserUseCase } from '@/server/usecases/auth-usecases';

export async function POST(request: NextRequest) {
  try {
    const body = await readJsonBody(request);
    const parsed = loginRequestSchema.parse(body);

    const loginUser = createLoginUserUseCase();
    const result = await loginUser.execute(parsed.username, parsed.password);

    const response = NextResponse.json({
      code: result.code,
      message: result.message,
      token: result.token,
    });

    response.cookies.set({
      ...buildAuthCookieOptions(result.ttlSeconds),
      value: result.token,
    });

    return response;
  } catch (err) {
    return toErrorResponse(err);
  }
}
