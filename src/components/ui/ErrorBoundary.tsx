import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  resetKeys?: unknown[];
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  errorName: string;
  errorMessage: string;
  errorStack: string;
  componentStack: string;
  copied: boolean;
}

const areResetKeysEqual = (a?: unknown[], b?: unknown[]): boolean => {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (!Object.is(a[i], b[i])) {
      return false;
    }
  }
  return true;
};

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorName: 'Error',
    errorMessage: '',
    errorStack: '',
    componentStack: '',
    copied: false,
  };

  public static getDerivedStateFromError(error: unknown): Partial<State> {
    const err =
      error instanceof Error
        ? error
        : new Error(typeof error === 'string' ? error : 'Unknown render error');

    return {
      hasError: true,
      errorName: err.name || 'Error',
      errorMessage: err.message || 'Unknown error',
      errorStack: err.stack || '',
    };
  }

  public componentDidCatch(error: unknown, errorInfo: ErrorInfo) {
    const err =
      error instanceof Error
        ? error
        : new Error(typeof error === 'string' ? error : 'Unknown render error');

    this.setState({
      hasError: true,
      errorName: err.name || 'Error',
      errorMessage: err.message || 'Unknown error',
      errorStack: err.stack || '',
      componentStack: errorInfo?.componentStack || '',
      copied: false,
    });
  }

  public componentDidUpdate(prevProps: Props) {
    if (
      this.state.hasError &&
      !areResetKeysEqual(prevProps.resetKeys, this.props.resetKeys)
    ) {
      this.resetErrorState();
    }
  }

  private resetErrorState = () => {
    this.setState({
      hasError: false,
      errorName: 'Error',
      errorMessage: '',
      errorStack: '',
      componentStack: '',
      copied: false,
    });
    this.props.onReset?.();
  };

  private handleCopyDetails = async () => {
    const details = [
      `Error: ${this.state.errorName}: ${this.state.errorMessage}`,
      this.state.errorStack ? `Stack:\n${this.state.errorStack}` : '',
      this.state.componentStack
        ? `Component Stack:\n${this.state.componentStack}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(details);
        this.setState({ copied: true });
      }
    } catch {
      this.setState({ copied: false });
    }
  };

  private handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      const currentPath =
        typeof window !== 'undefined' ? window.location.pathname : '';

      return (
        <div
          style={{
            minHeight: '100vh',
            backgroundColor: '#09090b',
            color: '#ffffff',
            padding: '24px 16px',
            fontFamily: 'monospace, sans-serif',
            fontSize: '12px',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              maxWidth: '900px',
              margin: '0 auto',
              backgroundColor: '#18181b',
              border: '1px solid #ef4444',
              borderRadius: '10px',
              padding: '14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <div
                style={{
                  color: '#f87171',
                  fontWeight: 'bold',
                  fontSize: '14px',
                }}
              >
                FRONTEND RENDER ERROR
              </div>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={this.resetErrorState}
                  style={{
                    background: '#27272a',
                    color: '#fff',
                    border: '1px solid #3f3f46',
                    borderRadius: '6px',
                    padding: '4px 10px',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={this.handleReload}
                  style={{
                    background: '#27272a',
                    color: '#fff',
                    border: '1px solid #3f3f46',
                    borderRadius: '6px',
                    padding: '4px 10px',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  Reload
                </button>
                <button
                  type="button"
                  onClick={this.handleCopyDetails}
                  style={{
                    background: '#27272a',
                    color: '#fff',
                    border: '1px solid #3f3f46',
                    borderRadius: '6px',
                    padding: '4px 10px',
                    fontSize: '11px',
                    cursor: 'pointer',
                  }}
                >
                  {this.state.copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>

            {currentPath && (
              <div
                style={{
                  marginTop: '6px',
                  color: '#93c5fd',
                  wordBreak: 'break-word',
                }}
              >
                Route: {currentPath}
              </div>
            )}

            <div
              style={{
                color: '#fca5a5',
                marginTop: '8px',
                fontWeight: 'bold',
                wordBreak: 'break-word',
              }}
            >
              {this.state.errorName}: {this.state.errorMessage}
            </div>

            {this.state.errorStack && (
              <pre
                style={{
                  marginTop: '10px',
                  padding: '8px',
                  backgroundColor: '#000',
                  color: '#d4d4d8',
                  overflowX: 'auto',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  fontSize: '11px',
                  borderRadius: '6px',
                }}
              >
                {this.state.errorStack}
              </pre>
            )}

            {this.state.componentStack && (
              <pre
                style={{
                  marginTop: '10px',
                  padding: '8px',
                  backgroundColor: '#000',
                  color: '#a1a1aa',
                  overflowX: 'auto',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  fontSize: '11px',
                  borderRadius: '6px',
                }}
              >
                {this.state.componentStack}
              </pre>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
