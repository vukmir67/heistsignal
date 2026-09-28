import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AppError, currentUser } from './auth';
import { isDemo } from './env';
import { limitRequest } from './rate-limit';
export async function boundedText(request: Request, limit = 32768) {
  const length = request.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length) > limit))
    throw new AppError('Request too large.', 413);
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new AppError('Request too large.', 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, size).toString('utf8');
}
export async function jsonBody(request: Request) {
  if (
    request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json'
  )
    throw new AppError('Use application/json.', 415);
  const text = await boundedText(request);
  try {
    return JSON.parse(text);
  } catch {
    throw new AppError('Invalid JSON.');
  }
}
export function assertOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const configured = process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_URL;
  if (!configured && process.env.NODE_ENV === 'production')
    throw new AppError('Request origin protection is not configured.', 503);
  const expected = new URL(configured || request.url).origin;
  const host = request.headers.get('host') || '';
  const localOrigin =
    process.env.NODE_ENV !== 'production' && /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)
      ? `http://${host}`
      : null;
  if (
    !origin ||
    request.headers.get('sec-fetch-site') === 'cross-site' ||
    (origin !== expected && origin !== localOrigin)
  )
    throw new AppError('Request origin is not allowed.', 403);
}
export function route(handler: (req: Request) => Promise<unknown>) {
  return async (req: Request) => {
    try {
      if (!['GET', 'HEAD'].includes(req.method)) assertOrigin(req);
      const path = new URL(req.url).pathname;
      if (!isDemo() && req.method !== 'GET' && !path.startsWith('/api/auth')) {
        const user = await currentUser();
        if (user) await limitRequest(path, user.id, 60, 60);
      }
      return NextResponse.json(await handler(req), { headers: { 'Cache-Control': 'no-store' } });
    } catch (error) {
      const headers: Record<string, string> = { 'Cache-Control': 'private, no-store' };
      if (error instanceof AppError) {
        if (error.status === 429) headers['Retry-After'] = String(error.retryAfter || 60);
        return NextResponse.json({ error: error.message }, { status: error.status, headers });
      }
      if (error instanceof ZodError)
        return NextResponse.json(
          { error: error.issues[0]?.message || 'Check your input.' },
          { status: 400, headers },
        );
      console.error('Request failed:', error instanceof Error ? error.name : 'unknown');
      return NextResponse.json(
        { error: 'This service is temporarily unavailable. Please try again.' },
        { status: 503, headers },
      );
    }
  };
}
