// Input is supplied only by server-side configuration, never by user metadata or cookies.
export function reviewAccessUntil(userId: string, configuration?: string, now = Date.now()) {
  if (!configuration) return undefined;
  try {
    const grant = JSON.parse(configuration) as {
      userId?: string;
      startsAt?: string;
      expiresAt?: string;
    };
    if (
      !grant ||
      typeof grant.userId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        grant.userId,
      ) ||
      grant.userId !== userId ||
      typeof grant.startsAt !== 'string' ||
      typeof grant.expiresAt !== 'string'
    )
      return undefined;
    const start = Date.parse(grant.startsAt),
      end = Date.parse(grant.expiresAt);
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start > now ||
      end <= now ||
      end <= start ||
      end - start > 14 * 86400000
    )
      return undefined;
    return new Date(end).toISOString();
  } catch {
    return undefined;
  }
}
