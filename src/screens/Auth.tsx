import React from 'react';
import { Box, Text } from 'ink';
import Spinner from 'ink-spinner';
import { AppShell } from '../components/AppShell.js';
import { TextField } from '../components/TextField.js';
import { useApp } from '../store/state.js';
import { authorize, REDIRECT_URI } from '../api/auth.js';
import { saveCredentials, tokensToStored } from '../store/credentials.js';

type Field = 'clientId' | 'clientSecret' | 'submit';

export const Auth: React.FC = () => {
  const setScreen = useApp((s) => s.setScreen);
  const setOauthClient = useApp((s) => s.setOauthClient);
  const setTokens = useApp((s) => s.setTokens);
  const setError = useApp((s) => s.setError);
  const errorMessage = useApp((s) => s.errorMessage);

  const [clientId, setClientId] = React.useState('');
  const [clientSecret, setClientSecret] = React.useState('');
  const [field, setField] = React.useState<Field>('clientId');
  const [authUrl, setAuthUrl] = React.useState<string | undefined>();
  const [busy, setBusy] = React.useState(false);

  const start = async () => {
    if (!clientId || !clientSecret) {
      setError('Both Client ID and Client Secret are required.');
      return;
    }
    const client = { clientId: clientId.trim(), clientSecret: clientSecret.trim() };
    setOauthClient(client);
    setBusy(true);
    setError(undefined);
    try {
      const tokens = await authorize(client, (url) => setAuthUrl(url));
      setTokens(tokens);
      await saveCredentials({ client, tokens: tokensToStored(tokens) });
      setScreen('source');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  if (busy) {
    return (
      <AppShell step="Auth" hints="waiting for browser callback…">
        <Box flexDirection="column">
          <Text>
            <Text color="cyan"><Spinner /></Text>{' '}
            Waiting for browser callback at <Text bold>{REDIRECT_URI}</Text>
          </Text>
          <Box marginTop={1}>
            <Text dimColor>If your browser didn't open, paste this URL:</Text>
          </Box>
          {authUrl && <Text>{authUrl}</Text>}
          {errorMessage && <Box marginTop={1}><Text color="red">{errorMessage}</Text></Box>}
        </Box>
      </AppShell>
    );
  }

  return (
    <AppShell step="Auth" hints="tab to switch · enter to submit · ctrl+c quit">
      <Box flexDirection="column">
        <Text>Paste your X developer app credentials. Callback URL must be set to:</Text>
        <Text bold color="cyan">  {REDIRECT_URI}</Text>
        <Box marginTop={1} flexDirection="column">
          <TextField
            label="Client ID"
            value={clientId}
            onChange={setClientId}
            onSubmit={() => setField('clientSecret')}
            focus={field === 'clientId'}
          />
          <TextField
            label="Client Secret"
            value={clientSecret}
            onChange={setClientSecret}
            onSubmit={start}
            focus={field === 'clientSecret'}
            mask="•"
          />
        </Box>
        <Box marginTop={1}>
          <Text dimColor>Press enter on the secret field to authorize.</Text>
        </Box>
        {errorMessage && <Box marginTop={1}><Text color="red">{errorMessage}</Text></Box>}
      </Box>
    </AppShell>
  );
};
