import type { Tweet, TweetType } from '../filters/types.js';
import { parseRateLimit, type RateLimit, sleepUntilSafe } from './ratelimit.js';
import { refreshTokens, type OAuthClient, type Tokens } from './auth.js';

const API = 'https://api.twitter.com/2';

export class CreditsDepletedError extends Error {
  constructor(public detail: string) {
    super(detail);
    this.name = 'CreditsDepletedError';
  }
}

export type Me = {
  id: string;
  username: string;
  name: string;
  pinnedTweetId?: string;
};

export type ApiClientOptions = {
  client?: OAuthClient;
  tokens: Tokens;
  onTokensRefreshed?: (tokens: Tokens) => void;
  onRateLimit?: (rl: RateLimit) => void;
};

export class ApiClient {
  private tokens: Tokens;
  private readonly oauthClient: OAuthClient | undefined;
  private readonly onTokensRefreshed: ((tokens: Tokens) => void) | undefined;
  private readonly onRateLimit: ((rl: RateLimit) => void) | undefined;
  public lastRateLimit: RateLimit | undefined;

  constructor(opts: ApiClientOptions) {
    this.tokens = opts.tokens;
    this.oauthClient = opts.client;
    this.onTokensRefreshed = opts.onTokensRefreshed;
    this.onRateLimit = opts.onRateLimit;
  }

  private async ensureFresh(): Promise<void> {
    // Refresh proactively if the token expires within 5 minutes — long-running
    // fetch loops can otherwise outlive the access token mid-paginate.
    if (this.tokens.expiresAt.getTime() - Date.now() > 5 * 60_000) return;
    if (!this.oauthClient || !this.tokens.refreshToken) return;
    this.tokens = await refreshTokens(this.oauthClient, this.tokens.refreshToken);
    this.onTokensRefreshed?.(this.tokens);
  }

  private async forceRefresh(): Promise<boolean> {
    if (!this.oauthClient || !this.tokens.refreshToken) return false;
    try {
      this.tokens = await refreshTokens(this.oauthClient, this.tokens.refreshToken);
      this.onTokensRefreshed?.(this.tokens);
      return true;
    } catch {
      return false;
    }
  }

  private async request(path: string, init: RequestInit = {}, retried = false): Promise<Response> {
    await this.ensureFresh();
    const res = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        ...(init.headers ?? {}),
        authorization: `Bearer ${this.tokens.accessToken}`,
      },
    });
    const rl = parseRateLimit(res.headers);
    if (rl) {
      this.lastRateLimit = rl;
      this.onRateLimit?.(rl);
    }
    if (res.status === 402) {
      let detail = 'X reports no API credits available on this account.';
      try {
        const j = (await res.clone().json()) as { detail?: string };
        if (j.detail) detail = j.detail;
      } catch {}
      throw new CreditsDepletedError(detail);
    }
    // 401 mid-loop usually means the access token expired or was invalidated.
    // Try a forced refresh once, then retry the request before giving up.
    if (res.status === 401 && !retried) {
      const refreshed = await this.forceRefresh();
      if (refreshed) return this.request(path, init, true);
    }
    return res;
  }

  async getMe(): Promise<Me> {
    const res = await this.request('/users/me?user.fields=pinned_tweet_id');
    if (!res.ok) throw new Error(`getMe failed (${res.status}): ${await res.text()}`);
    const json = (await res.json()) as { data: { id: string; username: string; name: string; pinned_tweet_id?: string } };
    return {
      id: json.data.id,
      username: json.data.username,
      name: json.data.name,
      pinnedTweetId: json.data.pinned_tweet_id,
    };
  }

  async *streamUserTweets(userId: string, pinnedTweetId: string | undefined, max = 3200): AsyncGenerator<Tweet> {
    let token: string | undefined;
    let count = 0;
    do {
      const params = new URLSearchParams({
        max_results: '100',
        'tweet.fields': 'created_at,public_metrics,referenced_tweets,attachments,entities,in_reply_to_user_id',
      });
      if (token) params.set('pagination_token', token);
      const res = await this.request(`/users/${userId}/tweets?${params.toString()}`);
      if (!res.ok) throw new Error(`getUserTweets failed (${res.status}): ${await res.text()}`);
      const json = (await res.json()) as {
        data?: RawApiTweet[];
        meta?: { next_token?: string };
      };
      for (const t of json.data ?? []) {
        yield normalize(t, pinnedTweetId);
        count++;
        if (count >= max) return;
      }
      token = json.meta?.next_token;
    } while (token);
  }

  async deleteTweet(id: string, opts: { dryRun: boolean; minDelayMs: number }): Promise<{ ok: boolean; status: number; body?: string }> {
    if (opts.dryRun) {
      await sleepUntilSafe(this.lastRateLimit, opts.minDelayMs);
      return { ok: true, status: 200 };
    }
    const res = await this.request(`/tweets/${id}`, { method: 'DELETE' });
    await sleepUntilSafe(this.lastRateLimit, opts.minDelayMs);
    if (!res.ok) return { ok: false, status: res.status, body: await res.text() };
    return { ok: true, status: res.status };
  }
}

type RawApiTweet = {
  id: string;
  text: string;
  created_at: string;
  public_metrics?: {
    retweet_count: number;
    reply_count: number;
    like_count: number;
    quote_count: number;
  };
  referenced_tweets?: Array<{ type: 'replied_to' | 'quoted' | 'retweeted'; id: string }>;
  attachments?: { media_keys?: string[] };
  entities?: {
    mentions?: Array<{ username: string }>;
  };
  in_reply_to_user_id?: string;
};

const normalize = (t: RawApiTweet, pinnedTweetId: string | undefined): Tweet => {
  const ref = t.referenced_tweets?.[0];
  let type: TweetType = 'original';
  if (ref?.type === 'replied_to') type = 'reply';
  else if (ref?.type === 'retweeted') type = 'retweet';
  else if (ref?.type === 'quoted') type = 'quote';

  const photos = t.attachments?.media_keys?.length ?? 0;

  return {
    id: t.id,
    text: t.text,
    createdAt: new Date(t.created_at),
    type,
    metrics: {
      likes: t.public_metrics?.like_count ?? 0,
      retweets: t.public_metrics?.retweet_count ?? 0,
      replies: t.public_metrics?.reply_count ?? 0,
      quotes: t.public_metrics?.quote_count ?? 0,
    },
    media: { photos, videos: 0, gifs: 0 },
    mentions: (t.entities?.mentions ?? []).map((m) => m.username),
    isPinned: t.id === pinnedTweetId,
    source: 'api',
  };
};

export const dedupeTweets = (tweets: Tweet[]): Tweet[] => {
  const seen = new Map<string, Tweet>();
  for (const t of tweets) {
    const existing = seen.get(t.id);
    if (!existing || (existing.source === 'archive' && t.source === 'api')) {
      seen.set(t.id, t);
    }
  }
  return Array.from(seen.values());
};
