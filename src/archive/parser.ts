import { readFile } from 'node:fs/promises';
import type { Tweet, TweetType } from '../filters/types.js';

type RawArchiveTweet = {
  id_str: string;
  full_text?: string;
  text?: string;
  created_at: string;
  in_reply_to_status_id_str?: string;
  in_reply_to_user_id_str?: string;
  retweet_count: string | number;
  favorite_count: string | number;
  reply_count?: string | number;
  quote_count?: string | number;
  entities?: {
    user_mentions?: Array<{ screen_name: string }>;
    media?: Array<{ type: string }>;
  };
  extended_entities?: {
    media?: Array<{ type: string }>;
  };
};

export const parseArchive = async (filePath: string): Promise<Tweet[]> => {
  const raw = await readFile(filePath, 'utf-8');
  return parseArchiveString(raw);
};

export const parseArchiveString = (raw: string): Tweet[] => {
  const json = stripJsPrefix(raw);
  const items = JSON.parse(json) as Array<{ tweet: RawArchiveTweet }>;
  return items.map(({ tweet }) => normalize(tweet));
};

const stripJsPrefix = (raw: string): string => {
  const eq = raw.indexOf('=');
  if (eq === -1) {
    throw new Error("Not a Twitter archive tweets.js file (missing 'window.YTD...' assignment).");
  }
  return raw.slice(eq + 1).trim();
};

const normalize = (t: RawArchiveTweet): Tweet => {
  const text = t.full_text ?? t.text ?? '';
  const isRetweet = text.startsWith('RT @');
  const isReply = !!t.in_reply_to_status_id_str;
  const mentions = (t.entities?.user_mentions ?? []).map((m) => m.screen_name);

  let type: TweetType;
  if (isRetweet) type = 'retweet';
  else if (isReply) type = 'reply';
  else type = 'original';

  const mediaList = t.extended_entities?.media ?? t.entities?.media ?? [];
  let photos = 0;
  let videos = 0;
  let gifs = 0;
  for (const m of mediaList) {
    if (m.type === 'photo') photos++;
    else if (m.type === 'video') videos++;
    else if (m.type === 'animated_gif') gifs++;
  }

  return {
    id: t.id_str,
    text,
    createdAt: new Date(t.created_at),
    type,
    metrics: {
      likes: toNum(t.favorite_count),
      retweets: toNum(t.retweet_count),
      replies: toNum(t.reply_count ?? 0),
      quotes: toNum(t.quote_count ?? 0),
    },
    media: { photos, videos, gifs },
    mentions,
    isPinned: false,
    source: 'archive',
  };
};

const toNum = (v: string | number): number => {
  const n = typeof v === 'string' ? parseInt(v, 10) : v;
  return Number.isFinite(n) ? n : 0;
};
