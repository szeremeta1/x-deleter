import React from 'react';
import { Box, Text } from 'ink';

type Props = {
  value: number;
  total: number;
  width?: number;
  label?: string;
};

export const ProgressBar: React.FC<Props> = ({ value, total, width = 40, label }) => {
  const pct = total > 0 ? Math.min(1, value / total) : 0;
  const filled = Math.round(pct * width);
  const empty = width - filled;
  return (
    <Box flexDirection="row">
      {label && <Text>{label} </Text>}
      <Text color="green">{'█'.repeat(filled)}</Text>
      <Text dimColor>{'░'.repeat(empty)}</Text>
      <Text> {value}/{total} ({Math.round(pct * 100)}%)</Text>
    </Box>
  );
};
