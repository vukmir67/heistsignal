import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
vi.mock('@/lib/rate-limit', () => ({ limitRequest: vi.fn() }));
import { assertOrigin, boundedText, jsonBody, route } from '@/lib/http';
import { AppError } from '@/lib/auth';
import { contentSecurityPolicy, sessionCookieOptions } from '@/lib/security-policy';

beforeEach(() => {
  vi.stubEnv('HEISTSIGNAL_MODE', 'demo');
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('APP_ORIGIN', 'https://heistsignal.example');
});
afterEach(() => vi.unstubAllEnvs());
const request = (headers: Record<string, string> = {}, body = '{}') =>
  new Request('https://heistsignal.example/api/profile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body,
  });
describe('request trust and resource limits', () => {
  it.each<Record<string, string>>([
    {},
    { Origin: 'null' },
    { Origin: 'https://attacker.example' },
    { Origin: 'https://heistsignal.example', 'Sec-Fetch-Site': 'cross-site' },
  ])('rejects missing, null, foreign or contradictory origins (%j)', (headers) => {
    expect(() => assertOrigin(request(headers))).toThrow(/origin/);
  });
  it('accepts only the configured origin, regardless of a spoofed Host', () => {
    expect(() =>
      assertOrigin(request({ Origin: 'https://heistsignal.example', Host: 'attacker.example' })),
    ).not.toThrow();
    expect(() =>
      assertOrigin(request({ Origin: 'https://attacker.example', Host: 'attacker.example' })),
    ).toThrow();
  });
  it('fails closed when production origin configuration is missing', () => {
    vi.stubEnv('APP_ORIGIN', '');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
    expect(() => assertOrigin(request({ Origin: 'https://heistsignal.example' }))).toThrow(
      /not configured/,
    );
  });
  it('enforces byte limits for streamed bodies without Content-Length and cancels early', async () => {
    const cancel = vi.fn();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(32769));
      },
      cancel,
    });
    const req = new Request('https://heistsignal.example', {
      method: 'POST',
      body: stream,
      duplex: 'half',
    } as RequestInit);
    await expect(boundedText(req)).rejects.toMatchObject({ status: 413 });
    expect(cancel).toHaveBeenCalled();
    await expect(jsonBody(request({}, JSON.stringify('é'.repeat(20000))))).rejects.toMatchObject({
      status: 413,
    });
  });
  it('refuses disguised forms and malformed JSON', async () => {
    await expect(jsonBody(request({ 'Content-Type': 'text/plain' }))).rejects.toMatchObject({
      status: 415,
    });
    await expect(jsonBody(request({}, '{'))).rejects.toMatchObject({ status: 400 });
  });
  it('never caches error responses or exposes provider details', async () => {
    const res = await route(async () => {
      throw new Error('private-secret-provider-error');
    })(request({ Origin: 'https://heistsignal.example' }));
    expect(res.status).toBe(503);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(await res.text()).not.toContain('private-secret');
    const rate = await route(async () => {
      throw new AppError('Please wait.', 429);
    })(request({ Origin: 'https://heistsignal.example' }));
    expect(rate.headers.get('retry-after')).toBe('60');
  });
  it('keeps scripts nonce-restricted in production and cookies unavailable to JavaScript', () => {
    const csp = contentSecurityPolicy('test-nonce');
    expect(csp).toContain("'nonce-test-nonce'");
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).not.toContain('unsafe-eval');
    expect(csp.split(';').find((s) => s.trim().startsWith('script-src'))).not.toContain(
      'unsafe-inline',
    );
    expect(contentSecurityPolicy('test', true)).toContain('unsafe-eval');
    expect(sessionCookieOptions.httpOnly).toBe(true);
  });
});
