import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { locale, messages } from './i18n';
import './styles.css';

document.documentElement.lang = locale;
document.title = messages.dashboardTitle;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
