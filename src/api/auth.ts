import { createServer, type Server } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import open from 'open';

export const REDIRECT_URI = 'http://localhost:8765/callback';
const CALLBACK_PORT = 8765;
const SCOPES = ['tweet.read', 'tweet.write', 'users.read', 'offline.access'];

export type Tokens = {
  accessToken: string;
  refreshToken?: string;
  expiresAt: Date;
};

export type OAuthClient = {
  clientId: string;
  clientSecret: string;
};

const base64url = (buf: Buffer): string =>
  buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const generatePkce = (): { verifier: string; challenge: string } => {
  const verifier = base64url(randomBytes(32));
  const challenge = base64url(createHash('sha256').update(verifier).digest());
  return { verifier, challenge };
};

export const buildAuthorizeUrl = (
  client: OAuthClient,
  state: string,
  challenge: string,
): string => {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: client.clientId,
    redirect_uri: REDIRECT_URI,
    scope: SCOPES.join(' '),
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  });
  return `https://twitter.com/i/oauth2/authorize?${params.toString()}`;
};

const waitForCallback = (expectedState: string, timeoutMs = 5 * 60_000): Promise<string> =>
  new Promise((resolve, reject) => {
    let server: Server | undefined;
    const timer = setTimeout(() => {
      server?.close();
      reject(new Error('OAuth callback timed out after 5 minutes.'));
    }, timeoutMs);

    server = createServer((req, res) => {
      if (!req.url) {
        res.writeHead(400).end('Bad request');
        return;
      }
      const url = new URL(req.url, `http://localhost:${CALLBACK_PORT}`);
      if (url.pathname !== '/callback') {
        res.writeHead(404).end('Not found');
        return;
      }
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      const error = url.searchParams.get('error');

      if (error) {
        res.writeHead(400, { 'content-type': 'text/html' }).end(htmlPage(`Authorization failed: ${error}`));
        clearTimeout(timer);
        server?.close();
        reject(new Error(`OAuth error: ${error}`));
        return;
      }
      if (!code || state !== expectedState) {
        res.writeHead(400, { 'content-type': 'text/html' }).end(htmlPage('Invalid callback. You can close this tab.'));
        clearTimeout(timer);
        server?.close();
        reject(new Error('Invalid OAuth callback (missing code or state mismatch).'));
        return;
      }
      res.writeHead(200, { 'content-type': 'text/html' }).end(
        htmlPage('Authorized. You can close this tab and return to the terminal.'),
      );
      clearTimeout(timer);
      server?.close();
      resolve(code);
    });

    server.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });

    server.listen(CALLBACK_PORT);
  });

const htmlPage = (message: string): string => `<!doctype html>
<html><head><meta charset="utf-8"><title>x-deleter</title>
<style>body{font:16px/1.5 -apple-system,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#0f172a;color:#f1f5f9}</style>
</head><body><div>${message}</div></body></html>`;

const exchangeCodeForToken = async (
  client: OAuthClient,
  code: string,
  verifier: string,
): Promise<Tokens> => {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: REDIRECT_URI,
    client_id: client.clientId,
    code_verifier: verifier,
  });
  const auth = Buffer.from(`${client.clientId}:${client.clientSecret}`).toString('base64');
  const res = await fetch('https://api.twitter.com/2/oauth2/token', {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      authorization: `Basic ${auth}`,
    },
    body,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Token exchange failed (${res.status}): ${text}`);
  }
  const data = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
  };
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: new Date(Date.now() + data.expires_in * 1000),
  };
};

export const refreshTokens = async (
  client: OAuthClient,
  refreshToken: string,
): Promise<Tokens> => {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: client.clientId,
  });
  const auth = Buffer.from(`${client.clientId}:${client.clientSecret}`).toString('base64');
  const res = await fetch('https://api.twitter.com/2/oauth2/token', {
    method: 'POST',
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      authorization: `Basic ${auth}`,
    },
    body,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Token refresh failed (${res.status}): ${text}`);
  }
  const data = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
  };
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? refreshToken,
    expiresAt: new Date(Date.now() + data.expires_in * 1000),
  };
};

export const authorize = async (
  client: OAuthClient,
  onUrl: (url: string) => void,
): Promise<Tokens> => {
  const { verifier, challenge } = generatePkce();
  const state = base64url(randomBytes(16));
  const url = buildAuthorizeUrl(client, state, challenge);
  onUrl(url);
  await open(url).catch(() => {
    // If we can't open the browser we still return the URL via onUrl so the user can copy it.
  });
  const code = await waitForCallback(state);
  return exchangeCodeForToken(client, code, verifier);
};
