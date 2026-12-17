import React, { Component, ErrorInfo, ReactNode } from 'react';

interface SearchErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface SearchErrorBoundaryState {
  hasError: boolean;
}

export default class SearchErrorBoundary extends Component<
  SearchErrorBoundaryProps,
  SearchErrorBoundaryState
> {
  public state: SearchErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): SearchErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Search system error:', error, errorInfo);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          style={{
            padding: '40px 24px',
            maxWidth: '520px',
            color: '#ffffff',
            fontFamily: 'sans-serif',
          }}
        >
          <div
            style={{
              fontSize: 'clamp(24px, 7vw, 36px)',
              fontWeight: 900,
              lineHeight: 1,
              letterSpacing: '-0.02em',
              color: '#ef4444',
              textTransform: 'uppercase',
            }}
          >
            SEARCH UNAVAILABLE
          </div>

          <p
            style={{
              marginTop: '12px',
              fontSize: '12px',
              fontFamily: 'monospace',
              color: '#999999',
              lineHeight: 1.6,
            }}
          >
            Something went wrong while rendering search results.
          </p>

          <button
            type="button"
            onClick={this.handleRetry}
            style={{
              marginTop: '18px',
              padding: '10px 18px',
              backgroundColor: '#ffffff',
              color: '#000000',
              border: 'none',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            RETRY SEARCH
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
