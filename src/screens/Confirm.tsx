import React from 'react';
import { Box, Text, useInput } from 'ink';
import { AppShell } from '../components/AppShell.js';
import { TextField } from '../components/TextField.js';
import { useApp } from '../store/state.js';
import { filterTweets } from '../filters/apply.js';
import { estimateDeleteCost, estimateDuration, fmtUsd } from '../utils/format.js';

const COUNTDOWN_THRESHOLD = 1000;
const COUNTDOWN_SECONDS = 5;

export const Confirm: React.FC = () => {
  const setScreen = useApp((s) => s.setScreen);
  const tweets = useApp((s) => s.tweets);
  const criteria = useApp((s) => s.criteria);
  const spared = useApp((s) => s.spared);
  const dryRun = useApp((s) => s.dryRun);
  const setDryRun = useApp((s) => s.setDryRun);

  const willDelete = React.useMemo(
    () => filterTweets(tweets, criteria).filter((t) => !spared.has(t.id)),
    [tweets, criteria, spared],
  );

  const needsCountdown = willDelete.length >= COUNTDOWN_THRESHOLD && !dryRun;
  const [secondsLeft, setSecondsLeft] = React.useState(needsCountdown ? COUNTDOWN_SECONDS : 0);
  const [confirmText, setConfirmText] = React.useState('');

  React.useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft]);

  useInput((input) => {
    if (input === 'd') {
      const next = !dryRun;
      setDryRun(next);
      setSecondsLeft(next ? 0 : (willDelete.length >= COUNTDOWN_THRESHOLD ? COUNTDOWN_SECONDS : 0));
    } else if (input === 'b') {
      setScreen('preview');
    }
  });

  const submit = (v: string) => {
    if (v.trim() === 'DELETE' && secondsLeft <= 0) {
      setScreen('delete');
    }
  };

  return (
    <AppShell step="Confirm" hints="d=toggle dry-run · b=back · type DELETE + enter to proceed">
      <Box flexDirection="column">
        {dryRun ? (
          <Text color="green">DRY-RUN MODE — no tweets will actually be deleted. Toggle with <Text bold>d</Text>.</Text>
        ) : (
          <Text color="red" bold>LIVE MODE — this will permanently delete tweets. Toggle dry-run with <Text bold>d</Text>.</Text>
        )}

        <Box marginTop={1}>
          <Text>
            About to {dryRun ? 'simulate deletion of' : 'delete'}{' '}
            <Text bold color="red">{willDelete.length.toLocaleString()}</Text> tweets.
          </Text>
        </Box>

        <Box flexDirection="column">
          {dryRun ? (
            <Text dimColor>
              Dry-run mode — no API calls, no charges. Audit log will record planned deletes.
            </Text>
          ) : (
            <Text color="yellow">
              Estimated X API cost: $0.01 × {willDelete.length.toLocaleString()} ={' '}
              <Text bold>{fmtUsd(estimateDeleteCost(willDelete.length))}</Text>
              <Text dimColor> (Pay-Per-Use, $0.01 per DELETE call)</Text>
            </Text>
          )}
          <Text dimColor>
            Pacing: at 2s/delete this run takes ~{estimateDuration(willDelete.length, 2)}.
          </Text>
        </Box>

        {secondsLeft > 0 ? (
          <Box marginTop={2}>
            <Text color="yellow">
              Large deletion detected — confirm input unlocks in {secondsLeft}s…
            </Text>
          </Box>
        ) : (
          <Box marginTop={2} flexDirection="column">
            <Text>Type <Text bold color="red">DELETE</Text> and press enter to proceed:</Text>
            <Box marginTop={1}>
              <TextField
                label=""
                value={confirmText}
                onChange={setConfirmText}
                onSubmit={submit}
                width={0}
              />
            </Box>
          </Box>
        )}
      </Box>
    </AppShell>
  );
};
