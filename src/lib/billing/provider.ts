import 'server-only';
import { AppError } from '@/lib/auth';
export interface BillingProvider {
  request<T>(path: string, body?: unknown, method?: string): Promise<T>;
}
export class PaddleProvider implements BillingProvider {
  async request<T>(path: string, body?: unknown, method = 'POST'): Promise<T> {
    if (!process.env.PADDLE_API_KEY)
      throw new AppError('Billing is not connected. You have not been charged.', 503);
    const root =
      process.env.PADDLE_ENVIRONMENT === 'production'
        ? 'https://api.paddle.com'
        : 'https://sandbox-api.paddle.com';
    let response: Response;
    try {
      response = await fetch(`${root}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${process.env.PADDLE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(20000),
        cache: 'no-store',
      });
    } catch {
      throw new AppError(
        'The payment service did not respond. Check your billing status before retrying.',
        502,
      );
    }
    const result = await response.json();
    if (!response.ok)
      throw new AppError(
        'Paddle could not complete this billing request. Please check your billing details and try again.',
        502,
      );
    return result.data as T;
  }
}
export const billing: BillingProvider = new PaddleProvider();
