// Pure configuration checks shared by server guards and isolated tests.
export function billingConfiguration(env: Record<string, string | undefined> = process.env) {
  const environment = env.PADDLE_ENVIRONMENT;
  const problems: string[] = [];
  if (!['sandbox', 'production'].includes(environment || ''))
    problems.push('Set an explicit Paddle environment.');
  if (env.NEXT_PUBLIC_PADDLE_ENVIRONMENT !== environment)
    problems.push('Server and browser Paddle environments must match.');
  const apiPrefix = environment === 'production' ? 'pdl_live_apikey_' : 'pdl_sdbx_apikey_';
  const clientPrefix = environment === 'production' ? 'live_' : 'test_';
  if (!env.PADDLE_API_KEY?.trim().startsWith(apiPrefix))
    problems.push('The Paddle API key must match the selected environment.');
  if (!env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN?.trim().startsWith(clientPrefix))
    problems.push('The Paddle client token must match the selected environment.');
  if (!env.PADDLE_WEBHOOK_SECRET?.trim()) problems.push('Configure the webhook signing secret.');
  if (environment === 'sandbox') {
    // Deliberately opt in to one isolated Auth/database target. Merely adding
    // test payment credentials to the usual production .env must not enable billing.
    if (
      !env.PADDLE_SANDBOX_SUPABASE_URL?.trim() ||
      env.PADDLE_SANDBOX_SUPABASE_URL !== env.NEXT_PUBLIC_SUPABASE_URL
    )
      problems.push('Sandbox billing requires an explicitly selected isolated Supabase project.');
  }
  const prices = ['CREATOR', 'PRO', 'STUDIO'].map((plan) => env[`PADDLE_PRICE_${plan}`]?.trim());
  const pricesReady =
    prices.every((price) => /^pri_[a-z0-9]+$/.test(price || '')) &&
    new Set(prices).size === prices.length;
  return {
    environment: environment === 'production' ? ('production' as const) : ('sandbox' as const),
    connected: problems.length === 0,
    checkoutReady: problems.length === 0 && pricesReady,
    problems: [
      ...problems,
      ...(pricesReady ? [] : ['Configure three distinct recurring plan prices.']),
    ],
  };
}
