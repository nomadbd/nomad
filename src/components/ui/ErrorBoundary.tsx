import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
  componentStack: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
    componentStack: '',
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return {
      hasError: true,
      errorMessage: `${error.name}: ${error.message}`,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({
      errorMessage: `${error.name}: ${error.message}`,
      componentStack: errorInfo.componentStack || '',
    });
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            backgroundColor: '#09090b',
            color: '#ffffff',
            padding: '24px 16px',
            fontFamily: 'monospace, sans-serif',
            fontSize: '12px',
          }}
        >
          <div
            style={{
              backgroundColor: '#18181b',
              border: '1px solid #ef4444',
              borderRadius: '10px',
              padding: '14px',
            }}
          >
            <div style={{ color: '#f87171', fontWeight: 'bold', fontSize: '14px' }}>
              RENDER CRASH DETECTED
            </div>
            <div style={{ color: '#fca5a5', marginTop: '8px', wordBreak: 'break-word' }}>
              {this.state.errorMessage}
            </div>
            {this.state.componentStack && (
              <pre
                style={{
                  marginTop: '10px',
                  padding: '8px',
                  backgroundColor: '#000',
                  color: '#a1a1aa',
                  overflowX: 'auto',
                  whiteSpace: 'pre-wrap',
                  fontSize: '11px',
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
