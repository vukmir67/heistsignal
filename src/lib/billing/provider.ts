import 'server-only';
import { AppError } from '@/lib/auth';
import { billingConfiguration } from './config';
export function requireBillingConnection() {
  const config = billingConfiguration();
  if (!config.connected)
    throw new AppError('Billing is not available. No payment request was created.', 503);
  return config;
}
export interface BillingProvider {
  request<T>(path: string, body?: unknown, method?: string): Promise<T>;
}
export class BillingRequestRejected extends AppError {}
export class PaddleProvider implements BillingProvider {
  async request<T>(path: string, body?: unknown, method = 'POST'): Promise<T> {
    const config = requireBillingConnection();
    const root =
      config.environment === 'production'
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
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      const ErrorType =
        response.status >= 400 && response.status < 500 && response.status !== 408
          ? BillingRequestRejected
          : AppError;
      throw new ErrorType(
        'Paddle could not complete this billing request. Please check your billing details and try again.',
        502,
      );
    }
    if (!result?.data)
      throw new AppError(
        'The payment service returned an incomplete response. Check billing before retrying.',
        502,
      );
    return result.data as T;
  }
}
export const billing: BillingProvider = new PaddleProvider();
