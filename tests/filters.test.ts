import { describe, expect, it } from 'vitest';
import { filterTweets, matches } from '../src/filters/apply.js';
import { emptyCriteria, type Tweet } from '../src/filters/types.js';

const baseTweet = (overrides: Partial<Tweet> = {}): Tweet => ({
  id: '1',
  text: 'hello world',
  createdAt: new Date('2023-01-15T12:00:00Z'),
  type: 'original',
  metrics: { likes: 5, retweets: 1, replies: 0, quotes: 0 },
  media: { photos: 0, videos: 0, gifs: 0 },
  mentions: [],
  isPinned: false,
  source: 'api',
  ...overrides,
});

describe('matches', () => {
  it('passes through with empty criteria', () => {
    expect(matches(baseTweet(), emptyCriteria())).toBe(true);
  });

  it('always spares pinned tweets', () => {
    expect(matches(baseTweet({ isPinned: true }), emptyCriteria())).toBe(false);
  });

  it('respects excludeIds allowlist', () => {
    const c = { ...emptyCriteria(), excludeIds: ['1'] };
    expect(matches(baseTweet({ id: '1' }), c)).toBe(false);
    expect(matches(baseTweet({ id: '2' }), c)).toBe(true);
  });

  it('filters by post type', () => {
    const c = { ...emptyCriteria(), types: ['reply' as const] };
    expect(matches(baseTweet({ type: 'original' }), c)).toBe(false);
    expect(matches(baseTweet({ type: 'reply' }), c)).toBe(true);
  });
});

describe('word filters', () => {
  it('plain contains-any', () => {
    const c = emptyCriteria();
    c.words.containsAny = ['hello'];
    expect(matches(baseTweet({ text: 'hello world' }), c)).toBe(true);
    expect(matches(baseTweet({ text: 'goodbye' }), c)).toBe(false);
  });

  it('plain contains-all', () => {
    const c = emptyCriteria();
    c.words.containsAll = ['hello', 'world'];
    expect(matches(baseTweet({ text: 'hello world' }), c)).toBe(true);
    expect(matches(baseTweet({ text: 'hello there' }), c)).toBe(false);
  });

  it('plain does-not-contain', () => {
    const c = emptyCriteria();
    c.words.doesNotContain = ['banned'];
    expect(matches(baseTweet({ text: 'this is banned content' }), c)).toBe(false);
    expect(matches(baseTweet({ text: 'this is fine' }), c)).toBe(true);
  });

  it('case sensitivity', () => {
    const c = emptyCriteria();
    c.words.containsAny = ['Hello'];
    c.words.caseSensitive = true;
    expect(matches(baseTweet({ text: 'hello' }), c)).toBe(false);
    expect(matches(baseTweet({ text: 'Hello' }), c)).toBe(true);
  });

  it('whole word mode does not match substrings', () => {
    const c = emptyCriteria();
    c.words.doesNotContain = ['ass'];
    c.words.mode = 'wholeWord';
    expect(matches(baseTweet({ text: 'class is fun' }), c)).toBe(true);
    expect(matches(baseTweet({ text: 'what an ass' }), c)).toBe(false);
  });

  it('regex mode', () => {
    const c = emptyCriteria();
    c.words.containsAny = ['^hello'];
    c.words.mode = 'regex';
    expect(matches(baseTweet({ text: 'hello world' }), c)).toBe(true);
    expect(matches(baseTweet({ text: 'oh hello' }), c)).toBe(false);
  });

  it('invalid regex returns false instead of throwing', () => {
    const c = emptyCriteria();
    c.words.containsAny = ['[unclosed'];
    c.words.mode = 'regex';
    expect(matches(baseTweet({ text: 'anything' }), c)).toBe(false);
  });
});

describe('date filters', () => {
  it('after', () => {
    const c = { ...emptyCriteria(), dates: { after: new Date('2024-01-01') } };
    expect(matches(baseTweet({ createdAt: new Date('2023-06-01') }), c)).toBe(false);
    expect(matches(baseTweet({ createdAt: new Date('2024-06-01') }), c)).toBe(true);
  });

  it('between', () => {
    const c = {
      ...emptyCriteria(),
      dates: { after: new Date('2023-01-01'), before: new Date('2023-12-31') },
    };
    expect(matches(baseTweet({ createdAt: new Date('2023-06-01') }), c)).toBe(true);
    expect(matches(baseTweet({ createdAt: new Date('2024-06-01') }), c)).toBe(false);
  });
});

describe('engagement filters', () => {
  it('maxLikes', () => {
    const c = { ...emptyCriteria(), engagement: { maxLikes: 10 } };
    expect(matches(baseTweet({ metrics: { likes: 5, retweets: 0, replies: 0, quotes: 0 } }), c)).toBe(true);
    expect(matches(baseTweet({ metrics: { likes: 100, retweets: 0, replies: 0, quotes: 0 } }), c)).toBe(false);
  });
});

describe('media filters', () => {
  it('noMedia', () => {
    const c = { ...emptyCriteria(), media: 'noMedia' as const };
    expect(matches(baseTweet({ media: { photos: 0, videos: 0, gifs: 0 } }), c)).toBe(true);
    expect(matches(baseTweet({ media: { photos: 1, videos: 0, gifs: 0 } }), c)).toBe(false);
  });

  it('photosOnly excludes mixed', () => {
    const c = { ...emptyCriteria(), media: 'photosOnly' as const };
    expect(matches(baseTweet({ media: { photos: 2, videos: 0, gifs: 0 } }), c)).toBe(true);
    expect(matches(baseTweet({ media: { photos: 1, videos: 1, gifs: 0 } }), c)).toBe(false);
  });
});

describe('mention filters', () => {
  it('contains @user (handles @ prefix)', () => {
    const c = { ...emptyCriteria(), mentions: { contains: ['@elon'], doesNotContain: [] } };
    expect(matches(baseTweet({ mentions: ['elon'] }), c)).toBe(true);
    expect(matches(baseTweet({ mentions: ['jack'] }), c)).toBe(false);
  });

  it('doesNotContain blocks', () => {
    const c = { ...emptyCriteria(), mentions: { contains: [], doesNotContain: ['boss'] } };
    expect(matches(baseTweet({ mentions: ['boss'] }), c)).toBe(false);
    expect(matches(baseTweet({ mentions: ['friend'] }), c)).toBe(true);
  });
});

describe('filterTweets', () => {
  it('combines criteria', () => {
    const tweets: Tweet[] = [
      baseTweet({ id: 'a', text: 'profanity here', metrics: { likes: 0, retweets: 0, replies: 0, quotes: 0 } }),
      baseTweet({ id: 'b', text: 'wholesome', metrics: { likes: 1000, retweets: 0, replies: 0, quotes: 0 } }),
      baseTweet({ id: 'c', text: 'profanity again', metrics: { likes: 1000, retweets: 0, replies: 0, quotes: 0 } }),
    ];
    const c = emptyCriteria();
    c.words.containsAny = ['profanity'];
    c.engagement.maxLikes = 10;
    expect(filterTweets(tweets, c).map((t) => t.id)).toEqual(['a']);
  });
});
