import React from 'react';
import { Box, Text, useInput } from 'ink';
import Spinner from 'ink-spinner';
import { AppShell } from '../components/AppShell.js';
import { ProgressBar } from '../components/ProgressBar.js';
import { useApp } from '../store/state.js';
import { filterTweets } from '../filters/apply.js';
import { ApiClient, CreditsDepletedError } from '../api/client.js';
import { createRunLogger } from '../utils/logger.js';
import { truncate } from '../utils/format.js';
import type { Tweet } from '../filters/types.js';

type LogLine = { text: string; tone: 'ok' | 'fail' | 'skip' };

export const Delete: React.FC = () => {
  const setScreen = useApp((s) => s.setScreen);
  const tweets = useApp((s) => s.tweets);
  const criteria = useApp((s) => s.criteria);
  const spared = useApp((s) => s.spared);
  const dryRun = useApp((s) => s.dryRun);
  const tokens = useApp((s) => s.tokens);
  const oauthClient = useApp((s) => s.oauthClient);
  const setTokens = useApp((s) => s.setTokens);

  const willDelete = React.useMemo(
    () => filterTweets(tweets, criteria).filter((t) => !spared.has(t.id)),
    [tweets, criteria, spared],
  );

  const [done, setDone] = React.useState(0);
  const [failed, setFailed] = React.useState(0);
  const [skippedArchive, setSkippedArchive] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [aborted, setAborted] = React.useState(false);
  const [logPath, setLogPath] = React.useState<string>('');
  const [lines, setLines] = React.useState<LogLine[]>([]);
  const [finished, setFinished] = React.useState(false);
  const [rateLimit, setRateLimit] = React.useState<{ remaining: number; resetAt: Date } | undefined>();

  const pausedRef = React.useRef(paused);
  pausedRef.current = paused;
  const abortRef = React.useRef(aborted);
  abortRef.current = aborted;

  const pushLine = (text: string, tone: LogLine['tone']) => {
    setLines((prev) => [...prev.slice(-30), { text, tone }]);
  };

  useInput((input) => {
    if (input === 'p') setPaused((p) => !p);
    else if (input === 'q') setAborted(true);
    else if (finished && (input === '\r' || input === ' ')) setScreen('welcome');
  });

  React.useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const logger = await createRunLogger();
      setLogPath(logger.path);

      const apiClient = tokens
        ? new ApiClient({
            tokens,
            client: oauthClient,
            onTokensRefreshed: (t) => setTokens(t),
            onRateLimit: (rl) => setRateLimit({ remaining: rl.remaining, resetAt: rl.resetAt }),
          })
        : undefined;

      for (const t of willDelete) {
        if (cancelled || abortRef.current) break;
        while (pausedRef.current && !abortRef.current) {
          await new Promise((r) => setTimeout(r, 250));
        }

        await logger.logPlanned(t);

        if (t.source === 'archive' && dryRun === false && !apiClient) {
          setSkippedArchive((n) => n + 1);
          pushLine(`[skip] ${t.id} archive-only tweet, no API client`, 'skip');
          continue;
        }

        if (!apiClient) {
          await logger.logResult(t, { ok: true, status: 200, dryRun: true });
          setDone((n) => n + 1);
          pushLine(`[dry] ${t.id} ${truncate(t.text, 60)}`, 'ok');
          await new Promise((r) => setTimeout(r, 50));
          continue;
        }

        try {
          const result = await apiClient.deleteTweet(t.id, { dryRun, minDelayMs: 2000 });
          if (result.ok) {
            await logger.logResult(t, { ok: true, status: result.status, dryRun });
            setDone((n) => n + 1);
            pushLine(`[${dryRun ? 'dry' : 'ok'}] ${t.id} ${truncate(t.text, 60)}`, 'ok');
          } else {
            await logger.logResult(t, { ok: false, status: result.status, dryRun, error: result.body });
            setFailed((n) => n + 1);
            pushLine(`[fail ${result.status}] ${t.id} ${truncate(result.body ?? '', 80)}`, 'fail');
          }
        } catch (e) {
          if (e instanceof CreditsDepletedError) {
            await logger.logResult(t, { ok: false, status: 402, dryRun, error: e.detail });
            pushLine(`[stopped] X account out of API credits — aborting run.`, 'fail');
            abortRef.current = true;
            setAborted(true);
            break;
          }
          const msg = e instanceof Error ? e.message : String(e);
          await logger.logResult(t, { ok: false, status: 0, dryRun, error: msg });
          setFailed((n) => n + 1);
          pushLine(`[err] ${t.id} ${truncate(msg, 80)}`, 'fail');
        }
      }

      if (!cancelled) setFinished(true);
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [willDelete, dryRun, tokens, oauthClient, setTokens]);

  const total = willDelete.length;
  const processed = done + failed + skippedArchive;

  return (
    <AppShell
      step="Delete"
      hints={
        finished
          ? 'enter or space to return to welcome'
          : 'p=pause/resume · q=abort'
      }
    >
      <Box flexDirection="column">
        <Box>
          {finished ? (
            <Text color="green">{aborted ? 'Aborted.' : 'Done.'}</Text>
          ) : paused ? (
            <Text color="yellow">Paused. Press p to resume.</Text>
          ) : (
            <Text>
              <Text color="cyan"><Spinner /></Text> {dryRun ? 'Simulating' : 'Deleting'}…
            </Text>
          )}
        </Box>

        <Box marginTop={1}>
          <ProgressBar value={processed} total={total} />
        </Box>

        <Box marginTop={1}>
          <Text>
            <Text color="green">ok: {done}</Text>
            {failed > 0 && <Text color="red"> · failed: {failed}</Text>}
            {skippedArchive > 0 && <Text dimColor> · skipped: {skippedArchive}</Text>}
          </Text>
        </Box>

        {rateLimit && (
          <Box>
            <Text dimColor>
              rate limit remaining: {rateLimit.remaining} (resets {rateLimit.resetAt.toLocaleTimeString()})
            </Text>
          </Box>
        )}

        <Box marginTop={1}>
          <Text dimColor>audit log: {logPath}</Text>
        </Box>

        <Box marginTop={1} flexDirection="column">
          {lines.slice(-10).map((line, i) => (
            <Text key={i} color={line.tone === 'fail' ? 'red' : line.tone === 'skip' ? 'gray' : undefined}>
              {line.text}
            </Text>
          ))}
        </Box>
      </Box>
    </AppShell>
  );
};
