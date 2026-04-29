import React from 'react';
import { Box, Text } from 'ink';
import Divider from 'ink-divider';

const STEPS = ['Welcome', 'Auth', 'Source', 'Filters', 'Preview', 'Confirm', 'Delete'] as const;

type Props = {
  step: typeof STEPS[number];
  hints: string;
  children: React.ReactNode;
};

export const AppShell: React.FC<Props> = ({ step, hints, children }) => {
  const idx = STEPS.indexOf(step);
  return (
    <Box flexDirection="column" paddingX={1}>
      <Box flexDirection="row" justifyContent="space-between">
        <Text bold color="magenta">x-deleter</Text>
        <Text dimColor>step {idx + 1} of {STEPS.length} · {step}</Text>
      </Box>
      <Divider />
      <Box flexDirection="column" paddingY={1} flexGrow={1}>
        {children}
      </Box>
      <Divider />
      <Box>
        <Text dimColor>{hints}</Text>
      </Box>
    </Box>
  );
};
