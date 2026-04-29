import { mkdir, readFile, writeFile, chmod } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import type { Tokens, OAuthClient } from '../api/auth.js';

export const CONFIG_DIR = join(homedir(), '.config', 'x-deleter');
export const CRED_PATH = join(CONFIG_DIR, 'credentials.json');
export const RUNS_DIR = join(CONFIG_DIR, 'runs');

export type StoredCredentials = {
  client?: OAuthClient;
  tokens?: {
    accessToken: string;
    refreshToken?: string;
    expiresAt: string;
  };
};

export const loadCredentials = async (): Promise<StoredCredentials> => {
  try {
    const raw = await readFile(CRED_PATH, 'utf-8');
    return JSON.parse(raw) as StoredCredentials;
  } catch {
    return {};
  }
};

export const saveCredentials = async (creds: StoredCredentials): Promise<void> => {
  await mkdir(dirname(CRED_PATH), { recursive: true, mode: 0o700 });
  await writeFile(CRED_PATH, JSON.stringify(creds, null, 2), { mode: 0o600 });
  await chmod(CRED_PATH, 0o600);
};

export const tokensToStored = (t: Tokens): NonNullable<StoredCredentials['tokens']> => ({
  accessToken: t.accessToken,
  refreshToken: t.refreshToken,
  expiresAt: t.expiresAt.toISOString(),
});

export const storedToTokens = (s: NonNullable<StoredCredentials['tokens']>): Tokens => ({
  accessToken: s.accessToken,
  refreshToken: s.refreshToken,
  expiresAt: new Date(s.expiresAt),
});
