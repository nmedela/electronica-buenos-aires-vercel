import { NextResponse, type NextRequest } from 'next/server';
import { toErrorResponse } from '@/server/errors/api-error';
import { requireAuth } from '@/server/security/jwt';

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    return NextResponse.json({
      code: 0,
      message: 'Ok',
      user,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
