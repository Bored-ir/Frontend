import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { ApiProvider } from './app/providers/ApiProvider';
import { App } from './app/App';
import { AppErrorBoundary } from './app/AppErrorBoundary';
import { restoreSession } from './shared/api/http';
import './app/styles/global.css';

const root = document.getElementById('root');
if (!root) throw new Error('The application root element is missing.');

void restoreSession();

createRoot(root, {
  // The boundary presents recovery. Raw errors can contain private data; reporting is pending
  // an approved scrubbed adapter (docs/decisions/0003-local-compliance.md).
  onCaughtError: () => {},
}).render(
  <StrictMode>
    <AppErrorBoundary locale={document.documentElement.lang === 'fa' ? 'fa' : 'en'}>
      <ApiProvider>
        <App />
      </ApiProvider>
    </AppErrorBoundary>
  </StrictMode>,
);
