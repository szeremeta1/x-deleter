import { mkdir, appendFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Tweet } from '../filters/types.js';
import { RUNS_DIR } from '../store/credentials.js';

export type RunLogger = {
  path: string;
  logPlanned: (tweet: Tweet) => Promise<void>;
  logResult: (tweet: Tweet, result: { ok: boolean; status: number; dryRun: boolean; error?: string }) => Promise<void>;
};

export const createRunLogger = async (): Promise<RunLogger> => {
  await mkdir(RUNS_DIR, { recursive: true, mode: 0o700 });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const path = join(RUNS_DIR, `${stamp}.jsonl`);
  return {
    path,
    logPlanned: async (tweet) => {
      await appendFile(path, JSON.stringify({ event: 'planned', at: new Date().toISOString(), tweet }) + '\n');
    },
    logResult: async (tweet, result) => {
      await appendFile(
        path,
        JSON.stringify({ event: 'result', at: new Date().toISOString(), id: tweet.id, ...result }) + '\n',
      );
    },
  };
};
