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
