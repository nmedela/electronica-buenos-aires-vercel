import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, message: string, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }

  static badRequest(message: string): ApiError {
    return new ApiError(400, message, 'bad_request');
  }

  static unauthorized(message = 'unauthorized'): ApiError {
    return new ApiError(401, message, 'unauthorized');
  }

  static notFound(entity: string, id: string | number): ApiError {
    return new ApiError(404, `${entity} ${id} not found`, 'not_found');
  }

  static internal(): ApiError {
    return new ApiError(500, 'internal server error', 'internal_server_error');
  }
}

export function toErrorResponse(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    if (err.status >= 500) {
      console.error('[API 5xx]', err.message);
      return NextResponse.json(
        {
          message: 'internal server error',
          error: 'internal_server_error',
          status: err.status,
        },
        { status: err.status },
      );
    }

    return NextResponse.json(
      {
        message: err.message,
        error: err.code,
        status: err.status,
      },
      { status: err.status },
    );
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    const message = firstIssue
      ? `${firstIssue.path.join('.') || 'payload'}: ${firstIssue.message}`
      : 'invalid request payload';
    return NextResponse.json(
      {
        message,
        error: 'validation_error',
        status: 400,
      },
      { status: 400 },
    );
  }

  console.error('[API Unhandled Error]', err);
  return NextResponse.json(
    {
      message: 'internal server error',
      error: 'internal_server_error',
      status: 500,
    },
    { status: 500 },
  );
}
