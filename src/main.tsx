import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from '@/App';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { DatabaseGate } from '@/components/DatabaseGate';
import { AppRuntimeProvider } from '@/components/security/AppRuntimeProvider';
import '@/index.css';

registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DatabaseGate>
      <AuthProvider>
        <AppRuntimeProvider>
          <App />
        </AppRuntimeProvider>
      </AuthProvider>
    </DatabaseGate>
  </StrictMode>,
);
