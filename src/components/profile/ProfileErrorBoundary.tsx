import React, { Component, ErrorInfo, ReactNode } from 'react';

interface ProfileErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ProfileErrorBoundaryState {
  hasError: boolean;
}

export default class ProfileErrorBoundary extends Component<
  ProfileErrorBoundaryProps,
  ProfileErrorBoundaryState
> {
  constructor(props: ProfileErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ProfileErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ProfileErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '60vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#000000',
            color: '#FFFFFF',
            padding: '24px',
            textAlign: 'center',
            boxSizing: 'border-box',
          }}
        >
          <h3
            style={{
              margin: '0 0 8px 0',
              fontSize: '15px',
              letterSpacing: '1.5px',
              fontWeight: '600',
            }}
          >
            {this.props.fallbackTitle || 'SOMETHING WENT WRONG'}
          </h3>
          <p
            style={{
              margin: '0 0 20px 0',
              fontSize: '13px',
              color: '#888888',
              maxWidth: '300px',
            }}
          >
            Unable to load this section right now.
          </p>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={this.handleReset}
              style={{
                background: '#FFFFFF',
                color: '#000000',
                border: 'none',
                borderRadius: '6px',
                padding: '9px 16px',
                fontSize: '11px',
                fontWeight: '700',
                letterSpacing: '1.2px',
                cursor: 'pointer',
              }}
            >
              TRY AGAIN
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                background: 'transparent',
                color: '#AAAAAA',
                border: '1px solid #333333',
                borderRadius: '6px',
                padding: '9px 16px',
                fontSize: '11px',
                fontWeight: '600',
                letterSpacing: '1.2px',
                cursor: 'pointer',
              }}
            >
              RELOAD
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
