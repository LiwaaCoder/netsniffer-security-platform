import React from 'react';

interface State {
  hasError: boolean;
  error?: Error | null;
}

class ErrorBoundary extends React.Component<React.PropsWithChildren<{}>, State> {
  constructor(props: React.PropsWithChildren<{}>) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: any) {
    // Log to console for now — could integrate with Sentry or similar
    console.error('Captured error in ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-full bg-slate-950 flex items-center justify-center p-6">
          <div className="max-w-2xl w-full bg-slate-900/80 border border-slate-700 rounded-xl p-6 text-slate-200">
            <h2 className="text-xl font-bold text-white mb-2">Something went wrong</h2>
            <p className="text-sm text-slate-400 mb-4">An unexpected error occurred while rendering the application.</p>
            <div className="bg-slate-800 p-3 rounded text-xs text-rose-300 mb-4 overflow-auto max-h-40">
              <pre>{this.state.error?.message}</pre>
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => window.location.reload()} className="px-3 py-2 bg-green-600 rounded">Reload</button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children as React.ReactElement;
  }
}

export default ErrorBoundary;
