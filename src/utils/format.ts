export const truncate = (s: string, n: number): string => {
  const collapsed = s.replace(/\s+/g, ' ').trim();
  if (collapsed.length <= n) return collapsed;
  return collapsed.slice(0, n - 1) + '…';
};

export const fmtDate = (d: Date): string => {
  if (Number.isNaN(d.getTime())) return '????-??-??';
  return d.toISOString().slice(0, 10);
};

export const fmtNumber = (n: number): string => n.toLocaleString();

export const parseDate = (s: string): Date | undefined => {
  if (!s) return undefined;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

export const parseList = (s: string): string[] =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

export const fmtList = (xs: string[]): string => xs.join(', ');

export const estimateDuration = (count: number, perSecMin: number): string => {
  const seconds = count * perSecMin;
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  if (seconds < 86400) return `${(seconds / 3600).toFixed(1)}h`;
  return `${(seconds / 86400).toFixed(1)}d`;
};

// X API Pay-Per-Use pricing as of April 2026, from
// https://docs.x.com/x-api/getting-started/pricing
export const X_OWNED_READ_PRICE = 0.001; // per tweet returned by GET /users/:id/tweets
export const X_USER_READ_PRICE = 0.01; // per call to GET /users/me
export const X_DELETE_PRICE = 0.01; // per DELETE /tweets/:id

export const fmtUsd = (n: number): string => {
  if (n <= 0) return '$0.00';
  if (n < 0.01) return '<$0.01';
  return '$' + n.toFixed(2);
};

export const estimateApiReadCost = (estimatedTweets: number): number =>
  X_USER_READ_PRICE + estimatedTweets * X_OWNED_READ_PRICE;

export const estimateDeleteCost = (count: number): number => count * X_DELETE_PRICE;
