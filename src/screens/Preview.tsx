import React from 'react';
import { Box, Text, useInput } from 'ink';
import { AppShell } from '../components/AppShell.js';
import { TweetCard } from '../components/TweetCard.js';
import { useApp } from '../store/state.js';
import { filterTweets } from '../filters/apply.js';

const PAGE_SIZE = 15;

export const Preview: React.FC = () => {
  const setScreen = useApp((s) => s.setScreen);
  const tweets = useApp((s) => s.tweets);
  const criteria = useApp((s) => s.criteria);
  const spared = useApp((s) => s.spared);
  const toggleSpared = useApp((s) => s.toggleSpared);

  const matches = React.useMemo(() => filterTweets(tweets, criteria), [tweets, criteria]);
  const willDelete = matches.filter((t) => !spared.has(t.id));

  const [cursor, setCursor] = React.useState(0);
  const page = Math.floor(cursor / PAGE_SIZE);
  const start = page * PAGE_SIZE;
  const visible = matches.slice(start, start + PAGE_SIZE);

  useInput((input, key) => {
    if (key.upArrow) setCursor((c) => Math.max(0, c - 1));
    else if (key.downArrow) setCursor((c) => Math.min(matches.length - 1, c + 1));
    else if (key.pageUp) setCursor((c) => Math.max(0, c - PAGE_SIZE));
    else if (key.pageDown) setCursor((c) => Math.min(matches.length - 1, c + PAGE_SIZE));
    else if (input === ' ') {
      const t = matches[cursor];
      if (t) toggleSpared(t.id);
    } else if (input === 'b') setScreen('filters');
    else if (key.return) setScreen('confirm');
  });

  if (matches.length === 0) {
    return (
      <AppShell step="Preview" hints="b=back to filters · enter=continue">
        <Box flexDirection="column">
          <Text>No tweets match your filters. Press <Text bold>b</Text> to adjust them.</Text>
        </Box>
      </AppShell>
    );
  }

  return (
    <AppShell step="Preview" hints="↑/↓ navigate · pgup/pgdn page · space=spare · enter=continue · b=back">
      <Box flexDirection="column">
        <Box>
          <Text>
            <Text bold>{matches.length.toLocaleString()}</Text> matches ·{' '}
            <Text bold color="red">{willDelete.length.toLocaleString()}</Text> will be deleted ·{' '}
            <Text bold color="gray">{spared.size.toLocaleString()}</Text> spared
          </Text>
        </Box>
        <Box marginTop={1} flexDirection="row">
          <Box width={2}><Text dimColor> </Text></Box>
          <Box width={3}><Text dimColor>del</Text></Box>
          <Box width={11}><Text dimColor>date</Text></Box>
          <Box width={9}><Text dimColor>type</Text></Box>
          <Box width={8}><Text dimColor>likes</Text></Box>
          <Box flexGrow={1}><Text dimColor>text</Text></Box>
        </Box>
        <Box flexDirection="column">
          {visible.map((t, i) => (
            <TweetCard
              key={t.id}
              tweet={t}
              spared={spared.has(t.id)}
              selected={start + i === cursor}
            />
          ))}
        </Box>
        <Box marginTop={1}>
          <Text dimColor>page {page + 1}/{Math.ceil(matches.length / PAGE_SIZE)} · row {cursor + 1}/{matches.length}</Text>
        </Box>
      </Box>
    </AppShell>
  );
};
