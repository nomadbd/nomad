import React from 'react';

interface MessagesErrorBoundaryState {
  hasError: boolean;
}

export class MessagesErrorBoundary extends React.Component<
  { children: React.ReactNode },
  MessagesErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): MessagesErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('MessagesErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100dvh',
            width: '100%',
            backgroundColor: '#000000',
            color: '#f4f4f5',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            padding: '24px',
            boxSizing: 'border-box',
          }}
        >
          <span style={{ fontSize: '13px', color: '#a1a1aa' }}>
            Unable to load messages.
          </span>
          <button
            type="button"
            onClick={this.handleReset}
            style={{
              padding: '7px 14px',
              borderRadius: '8px',
              border: '1px solid #27272f',
              backgroundColor: '#121217',
              color: '#fafafa',
              fontSize: '12px',
              cursor: 'pointer',
            }}
          >
            Reload
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
