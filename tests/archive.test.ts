import { describe, expect, it } from 'vitest';
import { parseArchive, parseArchiveString } from '../src/archive/parser.js';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FIXTURE = join(__dirname, '..', 'fixtures', 'tweets.js');

describe('parseArchive', () => {
  it('parses the fixture into 4 tweets', async () => {
    const tweets = await parseArchive(FIXTURE);
    expect(tweets).toHaveLength(4);
  });

  it('classifies post types correctly', async () => {
    const tweets = await parseArchive(FIXTURE);
    expect(tweets.find((t) => t.id === '1001')?.type).toBe('original');
    expect(tweets.find((t) => t.id === '1002')?.type).toBe('retweet');
    expect(tweets.find((t) => t.id === '1003')?.type).toBe('reply');
  });

  it('parses metrics from string fields', async () => {
    const tweets = await parseArchive(FIXTURE);
    const first = tweets.find((t) => t.id === '1001');
    expect(first?.metrics.likes).toBe(12);
    expect(first?.metrics.retweets).toBe(3);
  });

  it('parses media counts', async () => {
    const tweets = await parseArchive(FIXTURE);
    const withMedia = tweets.find((t) => t.id === '1004');
    expect(withMedia?.media.photos).toBe(1);
    expect(withMedia?.media.videos).toBe(1);
  });

  it('parses mentions', async () => {
    const tweets = await parseArchive(FIXTURE);
    const reply = tweets.find((t) => t.id === '1003');
    expect(reply?.mentions).toEqual(['friend']);
  });

  it('marks all archive tweets with source=archive', async () => {
    const tweets = await parseArchive(FIXTURE);
    expect(tweets.every((t) => t.source === 'archive')).toBe(true);
  });

  it('throws on non-archive content', () => {
    expect(() => parseArchiveString('not a real archive')).toThrow();
  });
});
