import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

async function clearStaleServiceWorkersAndCaches(): Promise<void> {
  try {
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
    if ('caches' in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    }
  } catch {
    // ignore cleanup errors in restricted browser environments
  }
}

void clearStaleServiceWorkersAndCaches();

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage?: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: undefined };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || undefined,
    };
  }

  componentDidCatch(error: Error) {
    console.error('Kwanza Market render error:', error);
  }

  private handleReload = async () => {
    await clearStaleServiceWorkersAndCaches();
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F4F7F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200 p-8 text-center shadow-sm">
            <h1 className="font-display text-xl font-bold text-gray-900">
              Kwanza Market
            </h1>
            <p className="text-sm text-gray-600 mt-2">
              Ocorreu uma instabilidade temporária ao apresentar esta secção.
            </p>
            {this.state.errorMessage && (
              <p className="text-[11px] text-gray-400 mt-2 break-words">
                {this.state.errorMessage}
              </p>
            )}
            <button
              type="button"
              onClick={() => void this.handleReload()}
              className="mt-5 px-6 py-2.5 rounded-full bg-[#15803D] text-white text-sm font-bold hover:bg-[#166534] transition-colors"
            >
              Recarregar Interface
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
);
