import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import 'leaflet/dist/leaflet.css';
import './styles/brand-tokens.css';
import './styles/tokens.css';
import './styles/app-tokens.css';
import './styles/shadcn-theme.css';
import './styles/base.css';
import App from './App.jsx';
import AppErrorBoundary from './app/AppErrorBoundary.jsx';
import { StationsProvider } from './app/providers/StationsProvider.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <HashRouter>
        <StationsProvider>
          <App />
        </StationsProvider>
      </HashRouter>
    </AppErrorBoundary>
  </React.StrictMode>
);
