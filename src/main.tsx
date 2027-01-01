import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { ApiProvider } from './app/providers/ApiProvider';
import { App } from './app/App';
import { AppErrorBoundary } from './app/AppErrorBoundary';
import { restoreSession } from './shared/api/http';
import { monitoringConfig } from './shared/config/env';
import { reactErrorHandlers, startMonitoring } from './shared/monitoring/sentry';
import { redirectLoopbackIpToLocalhost } from './shared/lib/dev-localhost-origin';
import './app/styles/global.css';
import './app/styles/trello-surfaces.css';

startMonitoring(monitoringConfig());
redirectLoopbackIpToLocalhost();

const root = document.getElementById('root');
if (!root) throw new Error('The application root element is missing.');

// Marketing links navigate to fresh documents. Restore only on entry into the app.
if (window.location.pathname !== '/') void restoreSession();

createRoot(root, reactErrorHandlers).render(
  <StrictMode>
    <AppErrorBoundary locale={document.documentElement.lang === 'fa' ? 'fa' : 'en'}>
      <ApiProvider>
        <App />
      </ApiProvider>
    </AppErrorBoundary>
  </StrictMode>,
);
