import type {
  FilterCriteria,
  Tweet,
  WordFilter,
  WordMatchMode,
} from './types.js';

export const matches = (tweet: Tweet, criteria: FilterCriteria): boolean => {
  if (tweet.isPinned) return false;
  if (criteria.excludeIds.includes(tweet.id)) return false;
  if (!criteria.types.includes(tweet.type)) return false;

  if (!matchesWords(tweet.text, criteria.words)) return false;
  if (!matchesDates(tweet.createdAt, criteria.dates)) return false;
  if (!matchesEngagement(tweet, criteria.engagement)) return false;
  if (!matchesMedia(tweet, criteria.media)) return false;
  if (!matchesMentions(tweet.mentions, criteria.mentions)) return false;

  return true;
};

export const filterTweets = (tweets: Tweet[], criteria: FilterCriteria): Tweet[] =>
  tweets.filter((t) => matches(t, criteria));

const matchesWords = (text: string, f: WordFilter): boolean => {
  const haystack = f.caseSensitive ? text : text.toLowerCase();
  const norm = (w: string) => (f.caseSensitive ? w : w.toLowerCase());

  const test = (needle: string) => testWord(haystack, norm(needle), f.mode, f.caseSensitive);

  if (f.containsAny.length > 0 && !f.containsAny.some(test)) return false;
  if (f.containsAll.length > 0 && !f.containsAll.every(test)) return false;
  if (f.doesNotContain.some(test)) return false;

  return true;
};

const testWord = (
  haystack: string,
  needle: string,
  mode: WordMatchMode,
  caseSensitive: boolean,
): boolean => {
  if (needle === '') return false;
  switch (mode) {
    case 'plain':
      return haystack.includes(needle);
    case 'wholeWord': {
      const flags = caseSensitive ? '' : 'i';
      const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(^|\\W)${escaped}(\\W|$)`, flags).test(haystack);
    }
    case 'regex': {
      try {
        const flags = caseSensitive ? '' : 'i';
        return new RegExp(needle, flags).test(haystack);
      } catch {
        return false;
      }
    }
  }
};

const matchesDates = (createdAt: Date, f: { after?: Date; before?: Date }): boolean => {
  if (f.after && createdAt < f.after) return false;
  if (f.before && createdAt > f.before) return false;
  return true;
};

const matchesEngagement = (
  tweet: Tweet,
  f: { maxLikes?: number; maxRetweets?: number; maxReplies?: number },
): boolean => {
  if (f.maxLikes !== undefined && tweet.metrics.likes > f.maxLikes) return false;
  if (f.maxRetweets !== undefined && tweet.metrics.retweets > f.maxRetweets) return false;
  if (f.maxReplies !== undefined && tweet.metrics.replies > f.maxReplies) return false;
  return true;
};

const matchesMedia = (
  tweet: Tweet,
  mode: 'any' | 'photosOnly' | 'videosOnly' | 'noMedia',
): boolean => {
  const { photos, videos, gifs } = tweet.media;
  const total = photos + videos + gifs;
  switch (mode) {
    case 'any':
      return true;
    case 'noMedia':
      return total === 0;
    case 'photosOnly':
      return photos > 0 && videos === 0 && gifs === 0;
    case 'videosOnly':
      return videos > 0 && photos === 0;
  }
};

const matchesMentions = (
  mentions: string[],
  f: { contains: string[]; doesNotContain: string[] },
): boolean => {
  const lower = mentions.map((m) => m.toLowerCase().replace(/^@/, ''));
  const norm = (h: string) => h.toLowerCase().replace(/^@/, '');

  if (f.contains.length > 0 && !f.contains.every((h) => lower.includes(norm(h)))) {
    return false;
  }
  if (f.doesNotContain.some((h) => lower.includes(norm(h)))) {
    return false;
  }
  return true;
};
