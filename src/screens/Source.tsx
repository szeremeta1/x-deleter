import React from 'react';
import { Box, Text } from 'ink';
import Spinner from 'ink-spinner';
import { AppShell } from '../components/AppShell.js';
import { Menu } from '../components/Menu.js';
import { TextField } from '../components/TextField.js';
import { useApp } from '../store/state.js';
import { ApiClient, CreditsDepletedError } from '../api/client.js';
import { parseArchive } from '../archive/parser.js';
import { dedupeTweets } from '../api/client.js';
import type { Tweet } from '../filters/types.js';

type Phase = 'pick' | 'archivePath' | 'loading' | 'error';

export const Source: React.FC = () => {
  const setScreen = useApp((s) => s.setScreen);
  const setSource = useApp((s) => s.setSource);
  const source = useApp((s) => s.source);
  const tokens = useApp((s) => s.tokens);
  const oauthClient = useApp((s) => s.oauthClient);
  const setMe = useApp((s) => s.setMe);
  const setTweets = useApp((s) => s.setTweets);
  const setError = useApp((s) => s.setError);
  const setTokens = useApp((s) => s.setTokens);
  const errorMessage = useApp((s) => s.errorMessage);

  const archivePath = useApp((s) => s.archivePath);
  const setArchivePath = useApp((s) => s.setArchivePath);

  const [phase, setPhase] = React.useState<Phase>('pick');
  const [progress, setProgress] = React.useState({ fetched: 0, label: '' });
  const [wasCreditsError, setWasCreditsError] = React.useState(false);

  const onPick = (value: 'api' | 'archive' | 'both') => {
    setSource(value);
    if (value === 'archive' || value === 'both') {
      setPhase('archivePath');
    } else {
      void runLoad('api', '');
    }
  };

  const onArchivePathSubmit = (path: string) => {
    setArchivePath(path);
    void runLoad(source, path);
  };

  const runLoad = async (src: 'api' | 'archive' | 'both', path: string) => {
    setPhase('loading');
    setError(undefined);
    try {
      const apiTweets: Tweet[] = [];
      const archiveTweets: Tweet[] = [];

      if (src === 'archive' || src === 'both') {
        setProgress({ fetched: 0, label: 'Reading archive…' });
        const parsed = await parseArchive(path);
        archiveTweets.push(...parsed);
        setProgress({ fetched: parsed.length, label: 'Reading archive…' });
      }

      if (src === 'api' || src === 'both') {
        if (!tokens) throw new Error('Missing access token. Re-authorize on the Auth screen.');
        const client = new ApiClient({
          tokens,
          client: oauthClient,
          onTokensRefreshed: (t) => setTokens(t),
        });
        setProgress({ fetched: 0, label: 'Fetching account…' });
        const me = await client.getMe();
        setMe(me);
        setProgress({ fetched: 0, label: `Fetching tweets for @${me.username}…` });
        let n = 0;
        for await (const t of client.streamUserTweets(me.id, me.pinnedTweetId)) {
          apiTweets.push(t);
          n++;
          if (n % 25 === 0) setProgress({ fetched: n, label: `Fetching tweets for @${me.username}…` });
        }
      }

      const all = src === 'both' ? dedupeTweets([...apiTweets, ...archiveTweets]) : [...apiTweets, ...archiveTweets];
      setTweets(all);
      setScreen('filters');
    } catch (e) {
      if (e instanceof CreditsDepletedError) {
        setWasCreditsError(true);
        setError(`X reports your account has no API credits remaining: ${e.detail} Switch to archive mode to continue without API calls.`);
      } else {
        setWasCreditsError(false);
        setError(e instanceof Error ? e.message : String(e));
      }
      setPhase('error');
    }
  };

  if (phase === 'loading') {
    return (
      <AppShell step="Source" hints="loading… ctrl+c to abort">
        <Box flexDirection="column">
          <Text>
            <Text color="cyan"><Spinner /></Text> {progress.label}
          </Text>
          <Text dimColor>Fetched: {progress.fetched}</Text>
        </Box>
      </AppShell>
    );
  }

  if (phase === 'error') {
    const items = wasCreditsError
      ? [
          { label: 'Switch to Archive mode (no credits used)', value: 'switch-archive' as const },
          { label: 'Try again (will use credits)', value: 'retry' as const },
          { label: 'Back to auth', value: 'auth' as const },
        ]
      : [
          { label: 'Try again', value: 'retry' as const },
          { label: 'Back to auth', value: 'auth' as const },
        ];
    return (
      <AppShell step="Source" hints="↑/↓ select · enter confirm">
        <Box flexDirection="column">
          <Text color="red">{errorMessage}</Text>
          <Box marginTop={1}>
            <Menu
              items={items}
              onSelect={(v) => {
                if (v === 'switch-archive') {
                  setWasCreditsError(false);
                  setSource('archive');
                  setPhase('archivePath');
                } else if (v === 'retry') {
                  setPhase('pick');
                } else {
                  setScreen('auth');
                }
              }}
            />
          </Box>
        </Box>
      </AppShell>
    );
  }

  if (phase === 'archivePath') {
    return (
      <AppShell step="Source" hints="enter to confirm path · ctrl+c quit">
        <Box flexDirection="column">
          <Text>Path to your <Text bold>tweets.js</Text> file from your X data archive.</Text>
          <Text dimColor>e.g. ~/Downloads/twitter-archive/data/tweets.js</Text>
          <Box marginTop={1}>
            <TextField
              label="Archive path"
              value={archivePath}
              onChange={setArchivePath}
              onSubmit={onArchivePathSubmit}
            />
          </Box>
          {errorMessage && <Box marginTop={1}><Text color="red">{errorMessage}</Text></Box>}
        </Box>
      </AppShell>
    );
  }

  return (
    <AppShell step="Source" hints="↑/↓ select · enter confirm">
      <Box flexDirection="column">
        <Text>Where should we read your tweets from?</Text>
        <Box marginTop={1}>
          <Text dimColor>X charges API credits per call. Archive reads from a local file — no credits used.</Text>
        </Box>
        <Box marginTop={1}>
          <Menu
            items={[
              { label: 'Archive file (tweets.js) — full history, no credits used', value: 'archive' },
              { label: 'Live API (last ~3200 tweets) — uses X API credits', value: 'api' },
              { label: 'Both — combined and deduped (uses credits)', value: 'both' },
            ]}
            onSelect={onPick}
          />
        </Box>
      </Box>
    </AppShell>
  );
};
