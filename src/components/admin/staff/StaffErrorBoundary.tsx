import React from 'react';

interface StaffErrorBoundaryProps {
  children: React.ReactNode;
  title?: string;
  onReset?: () => void;
}

interface StaffErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class StaffErrorBoundary extends React.Component<
  StaffErrorBoundaryProps,
  StaffErrorBoundaryState
> {
  constructor(props: StaffErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): StaffErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('StaffErrorBoundary caught error:', error, errorInfo);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            backgroundColor: '#09090b',
            border: '1px solid #3f3f46',
            borderRadius: '12px',
            padding: '20px',
            color: '#ffffff',
            fontFamily: 'monospace',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div
            style={{
              fontSize: '12px',
              fontWeight: 700,
              color: '#f87171',
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
            }}
          >
            {this.props.title || 'STAFF MODULE ERROR'}
          </div>
          <div
            style={{
              fontSize: '11px',
              color: '#a1a1aa',
              lineHeight: 1.5,
              overflowWrap: 'anywhere',
            }}
          >
            {this.state.errorMessage}
          </div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
            <button
              type="button"
              onClick={this.handleRetry}
              style={{
                backgroundColor: '#ffffff',
                color: '#000000',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 14px',
                fontSize: '11px',
                fontWeight: 700,
                fontFamily: 'monospace',
                cursor: 'pointer',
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
