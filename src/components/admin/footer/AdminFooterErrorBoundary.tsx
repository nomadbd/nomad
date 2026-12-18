import React, { Component, ErrorInfo, ReactNode } from 'react';

interface AdminFooterErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface AdminFooterErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class AdminFooterErrorBoundary extends Component<
  AdminFooterErrorBoundaryProps,
  AdminFooterErrorBoundaryState
> {
  public state: AdminFooterErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  public static getDerivedStateFromError(error: Error): AdminFooterErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error.',
    };
  }

  public componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {}

  private handleRetry = () => {
    this.setState({ hasError: false, errorMessage: null });
    this.props.onReset?.();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            backgroundColor: '#110505',
            border: '1px solid #441111',
            color: '#ff6b6b',
            padding: '16px',
            borderRadius: '8px',
            fontFamily: 'monospace, sans-serif',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.8px' }}>
            {this.props.fallbackTitle || 'FOOTER ADMIN ERROR'}
          </div>
          <div style={{ fontSize: '11px', color: '#fca5a5', wordBreak: 'break-word' }}>
            {this.state.errorMessage}
          </div>
          <div>
            <button
              type="button"
              onClick={this.handleRetry}
              style={{
                backgroundColor: '#ffffff',
                color: '#000000',
                border: 'none',
                borderRadius: '4px',
                padding: '6px 12px',
                fontSize: '10px',
                fontWeight: 700,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              RETRY
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
