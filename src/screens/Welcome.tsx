import React from 'react';
import { Box, Text } from 'ink';
import Gradient from 'ink-gradient';
import BigText from 'ink-big-text';
import { AppShell } from '../components/AppShell.js';
import { Menu } from '../components/Menu.js';
import { useApp } from '../store/state.js';
import { loadCredentials, storedToTokens } from '../store/credentials.js';

export const Welcome: React.FC = () => {
  const setScreen = useApp((s) => s.setScreen);
  const setOauthClient = useApp((s) => s.setOauthClient);
  const setTokens = useApp((s) => s.setTokens);

  const onSelect = async (value: 'start' | 'resume' | 'quit') => {
    if (value === 'quit') {
      process.exit(0);
    }
    if (value === 'resume') {
      const creds = await loadCredentials();
      if (creds.client) setOauthClient(creds.client);
      if (creds.tokens) {
        setTokens(storedToTokens(creds.tokens));
        setScreen('source');
        return;
      }
    }
    setScreen('auth');
  };

  return (
    <AppShell step="Welcome" hints="↑/↓ navigate · enter select · ctrl+c quit">
      <Box flexDirection="column" alignItems="flex-start">
        <Gradient name="vice">
          <BigText text="x-deleter" font="tiny" />
        </Gradient>
        <Box marginTop={1}>
          <Text dimColor>Bulk-delete your X posts by post type, words, dates, or engagement.</Text>
        </Box>
        <Box marginTop={1}>
          <Menu
            items={[
              { label: 'Start a new deletion run', value: 'start' },
              { label: 'Resume with saved credentials', value: 'resume' },
              { label: 'Quit', value: 'quit' },
            ]}
            onSelect={onSelect}
          />
        </Box>
      </Box>
    </AppShell>
  );
};
