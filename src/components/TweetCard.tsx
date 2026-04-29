import React from 'react';
import { Box, Text } from 'ink';
import type { Tweet } from '../filters/types.js';
import { fmtDate, fmtNumber, truncate } from '../utils/format.js';

type Props = {
  tweet: Tweet;
  spared: boolean;
  selected: boolean;
};

const typeColor = (t: Tweet['type']): string => {
  switch (t) {
    case 'reply': return 'yellow';
    case 'retweet': return 'green';
    case 'quote': return 'blue';
    case 'original': return 'magenta';
  }
};

export const TweetCard: React.FC<Props> = ({ tweet, spared, selected }) => {
  const mediaCount = tweet.media.photos + tweet.media.videos + tweet.media.gifs;
  return (
    <Box flexDirection="row">
      <Box width={2}>
        <Text color={selected ? 'cyan' : undefined}>{selected ? '▸' : ' '}</Text>
      </Box>
      <Box width={3}>
        <Text color={spared ? 'gray' : 'red'}>{spared ? '[ ]' : '[x]'}</Text>
      </Box>
      <Box width={11}>
        <Text dimColor>{fmtDate(tweet.createdAt)}</Text>
      </Box>
      <Box width={9}>
        <Text color={typeColor(tweet.type)}>{tweet.type}</Text>
      </Box>
      <Box width={8}>
        <Text dimColor>♥{fmtNumber(tweet.metrics.likes)}</Text>
      </Box>
      <Box flexGrow={1}>
        <Text>{truncate(tweet.text, 60)}</Text>
        {mediaCount > 0 && <Text dimColor> [{mediaCount} media]</Text>}
      </Box>
    </Box>
  );
};
