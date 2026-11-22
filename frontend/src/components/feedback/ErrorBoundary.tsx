import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '../common/Button';
import { ErrorState } from './ErrorState';

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  isolateWidget?: boolean;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[CivicFix ErrorBoundary] Caught rendering exception:', error, errorInfo);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      const { fallbackTitle, fallbackMessage, isolateWidget } = this.props;

      // Widget-level isolation (e.g., inside MapContainer, Chart containers)
      if (isolateWidget) {
        return (
          <div className="w-full h-full min-h-[220px] flex items-center justify-center p-4">
            <ErrorState
              title={fallbackTitle || 'Widget failed to render'}
              message={
                fallbackMessage ||
                this.state.error?.message ||
                'An unexpected error occurred while rendering this component.'
              }
              onRetry={this.handleReset}
              className="w-full max-w-md py-6"
            />
          </div>
        );
      }

      // Page / Top-level fallback
      return (
        <div className="min-h-[60vh] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#e6f4eb] border border-rose-200 rounded-2xl p-6 sm:p-8 text-center shadow-card">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 border border-rose-200 flex items-center justify-center text-rose-600 mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-navy-900 mb-2">
              {fallbackTitle || 'Something went wrong'}
            </h3>
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
              {fallbackMessage ||
                'An unexpected interface error occurred. You can reload this view or return to the home screen.'}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button
                onClick={this.handleReset}
                variant="outline"
                size="sm"
                leftIcon={<RefreshCw className="w-4 h-4" />}
                className="w-full sm:w-auto border-forest-300 text-forest-800 hover:bg-forest-50"
              >
                Reload View
              </Button>
              <Button
                onClick={() => {
                  window.location.href = '/';
                }}
                variant="primary"
                size="sm"
                leftIcon={<Home className="w-4 h-4" />}
                className="w-full sm:w-auto"
              >
                Go to Home
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

