import React from 'react';
import { useApp as useInkApp } from 'ink';
import { useApp } from './store/state.js';
import { Welcome } from './screens/Welcome.js';
import { Auth } from './screens/Auth.js';
import { Source } from './screens/Source.js';
import { Filters } from './screens/Filters.js';
import { Preview } from './screens/Preview.js';
import { Confirm } from './screens/Confirm.js';
import { Delete } from './screens/Delete.js';

export const App: React.FC = () => {
  const screen = useApp((s) => s.screen);
  const { exit } = useInkApp();

  React.useEffect(() => {
    const onSig = () => exit();
    process.on('SIGINT', onSig);
    return () => {
      process.off('SIGINT', onSig);
    };
  }, [exit]);

  switch (screen) {
    case 'welcome': return <Welcome />;
    case 'auth': return <Auth />;
    case 'source':
    case 'loading': return <Source />;
    case 'filters': return <Filters />;
    case 'preview': return <Preview />;
    case 'confirm': return <Confirm />;
    case 'delete':
    case 'done': return <Delete />;
  }
};
