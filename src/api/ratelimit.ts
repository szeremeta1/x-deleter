export type RateLimit = {
  limit: number;
  remaining: number;
  resetAt: Date;
};

export const parseRateLimit = (headers: Headers): RateLimit | undefined => {
  const limit = headers.get('x-rate-limit-limit');
  const remaining = headers.get('x-rate-limit-remaining');
  const reset = headers.get('x-rate-limit-reset');
  if (!limit || !remaining || !reset) return undefined;
  return {
    limit: parseInt(limit, 10),
    remaining: parseInt(remaining, 10),
    resetAt: new Date(parseInt(reset, 10) * 1000),
  };
};

export const sleepUntilSafe = async (rl: RateLimit | undefined, minDelayMs: number): Promise<void> => {
  if (rl && rl.remaining <= 1) {
    const waitMs = Math.max(rl.resetAt.getTime() - Date.now() + 1000, minDelayMs);
    await sleep(waitMs);
    return;
  }
  await sleep(minDelayMs);
};

export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
