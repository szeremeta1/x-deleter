import { create } from 'zustand';
import type { Tweet, FilterCriteria } from '../filters/types.js';
import { emptyCriteria } from '../filters/types.js';
import type { Me } from '../api/client.js';
import type { OAuthClient, Tokens } from '../api/auth.js';

export type Screen =
  | 'welcome'
  | 'auth'
  | 'source'
  | 'loading'
  | 'filters'
  | 'preview'
  | 'confirm'
  | 'delete'
  | 'done';

export type Source = 'api' | 'archive' | 'both';

type AppState = {
  screen: Screen;
  setScreen: (s: Screen) => void;

  oauthClient?: OAuthClient;
  setOauthClient: (c: OAuthClient | undefined) => void;

  tokens?: Tokens;
  setTokens: (t: Tokens | undefined) => void;

  me?: Me;
  setMe: (m: Me | undefined) => void;

  source: Source;
  setSource: (s: Source) => void;

  archivePath: string;
  setArchivePath: (p: string) => void;

  tweets: Tweet[];
  setTweets: (t: Tweet[]) => void;

  criteria: FilterCriteria;
  setCriteria: (c: FilterCriteria) => void;

  spared: Set<string>;
  toggleSpared: (id: string) => void;

  dryRun: boolean;
  setDryRun: (b: boolean) => void;

  errorMessage?: string;
  setError: (m: string | undefined) => void;

  reset: () => void;
};

export const useApp = create<AppState>((set) => ({
  screen: 'welcome',
  setScreen: (s) => set({ screen: s }),

  oauthClient: undefined,
  setOauthClient: (c) => set({ oauthClient: c }),

  tokens: undefined,
  setTokens: (t) => set({ tokens: t }),

  me: undefined,
  setMe: (m) => set({ me: m }),

  source: 'api',
  setSource: (s) => set({ source: s }),

  archivePath: '',
  setArchivePath: (p) => set({ archivePath: p }),

  tweets: [],
  setTweets: (t) => set({ tweets: t }),

  criteria: emptyCriteria(),
  setCriteria: (c) => set({ criteria: c }),

  spared: new Set<string>(),
  toggleSpared: (id) =>
    set((state) => {
      const next = new Set(state.spared);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { spared: next };
    }),

  dryRun: true,
  setDryRun: (b) => set({ dryRun: b }),

  errorMessage: undefined,
  setError: (m) => set({ errorMessage: m }),

  reset: () =>
    set({
      screen: 'welcome',
      tweets: [],
      criteria: emptyCriteria(),
      spared: new Set<string>(),
      dryRun: true,
      errorMessage: undefined,
    }),
}));
