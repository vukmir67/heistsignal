import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AppError } from './auth';
export async function jsonBody(request: Request) {
  if (Number(request.headers.get('content-length') || 0) > 32768)
    throw new AppError('Request too large.', 413);
  const text = await request.text();
  if (text.length > 32768) throw new AppError('Request too large.', 413);
  try {
    return JSON.parse(text);
  } catch {
    throw new AppError('Invalid JSON.');
  }
}
export function assertOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const expected = new URL(process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_URL || request.url)
    .origin;
  const host = request.headers.get('host') || '';
  const localOrigin =
    process.env.NODE_ENV !== 'production' && /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)
      ? `http://${host}`
      : null;
  if (origin && origin !== expected && origin !== localOrigin)
    throw new AppError('Request origin is not allowed.', 403);
}
export function route(handler: (req: Request) => Promise<unknown>) {
  return async (req: Request) => {
    try {
      if (!['GET', 'HEAD'].includes(req.method)) assertOrigin(req);
      return NextResponse.json(await handler(req), { headers: { 'Cache-Control': 'no-store' } });
    } catch (error) {
      if (error instanceof AppError)
        return NextResponse.json({ error: error.message }, { status: error.status });
      if (error instanceof ZodError)
        return NextResponse.json(
          { error: error.issues[0]?.message || 'Check your input.' },
          { status: 400 },
        );
      console.error('Request failed:', error instanceof Error ? error.name : 'unknown');
      return NextResponse.json(
        { error: 'This service is temporarily unavailable. Please try again.' },
        { status: 503 },
      );
    }
  };
}
