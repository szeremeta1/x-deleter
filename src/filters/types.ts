export type TweetType = 'original' | 'reply' | 'retweet' | 'quote';

export type Tweet = {
  id: string;
  text: string;
  createdAt: Date;
  type: TweetType;
  metrics: {
    likes: number;
    retweets: number;
    replies: number;
    quotes: number;
  };
  media: {
    photos: number;
    videos: number;
    gifs: number;
  };
  mentions: string[];
  isPinned: boolean;
  source: 'api' | 'archive';
};

export type WordMatchMode = 'plain' | 'wholeWord' | 'regex';

export type WordFilter = {
  containsAny: string[];
  containsAll: string[];
  doesNotContain: string[];
  caseSensitive: boolean;
  mode: WordMatchMode;
};

export type DateFilter = {
  after?: Date;
  before?: Date;
};

export type EngagementFilter = {
  maxLikes?: number;
  maxRetweets?: number;
  maxReplies?: number;
};

export type MediaFilter = 'any' | 'photosOnly' | 'videosOnly' | 'noMedia';

export type MentionFilter = {
  contains: string[];
  doesNotContain: string[];
};

export type FilterCriteria = {
  types: TweetType[];
  words: WordFilter;
  dates: DateFilter;
  engagement: EngagementFilter;
  media: MediaFilter;
  mentions: MentionFilter;
  excludeIds: string[];
};

export const emptyCriteria = (): FilterCriteria => ({
  types: ['original', 'reply', 'retweet', 'quote'],
  words: {
    containsAny: [],
    containsAll: [],
    doesNotContain: [],
    caseSensitive: false,
    mode: 'plain',
  },
  dates: {},
  engagement: {},
  media: 'any',
  mentions: { contains: [], doesNotContain: [] },
  excludeIds: [],
});

export const PROFANITY_PRESET = [
  'fuck', 'shit', 'bitch', 'asshole', 'damn', 'cunt', 'dick', 'piss',
  'bastard', 'crap', 'douche', 'prick', 'twat', 'wanker',
];
