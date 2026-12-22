import React from 'react';

interface ProductsErrorBoundaryProps {
  children: React.ReactNode;
  onReset?: () => void;
}

interface ProductsErrorBoundaryState {
  hasError: boolean;
  errorId: string | null;
}

export class ProductsErrorBoundary extends React.Component<
  ProductsErrorBoundaryProps,
  ProductsErrorBoundaryState
> {
  state: ProductsErrorBoundaryState = { hasError: false, errorId: null };

  static getDerivedStateFromError(): ProductsErrorBoundaryState {
    const errorId = `PRD-${Date.now().toString(36).toUpperCase()}`;
    return { hasError: true, errorId };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    const payload = {
      boundary: 'ProductsErrorBoundary',
      errorId: this.state.errorId,
      message: error.message,
      stack: error.stack,
      componentStack: info.componentStack,
    };
    window.dispatchEvent(new CustomEvent('admin-error-boundary', { detail: payload }));
    console.error(payload);
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorId: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          aria-live="assertive"
          style={{
            padding: '28px 20px',
            backgroundColor: '#09090b',
            border: '1px solid #27272f',
            color: '#e4e4e7',
            display: 'grid',
            gap: '12px',
            maxWidth: '520px',
            margin: '16px auto',
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: 600, letterSpacing: '0.02em' }}>
            Unable to display products
          </div>
          <div style={{ fontSize: '12px', color: '#a1a1aa', lineHeight: 1.5 }}>
            A rendering error occurred in this section. Your data is safe. Retry or reload if the issue persists.
          </div>
          {this.state.errorId && (
            <div style={{ fontSize: '11px', color: '#71717a', fontFamily: 'monospace' }}>
              Ref: {this.state.errorId}
            </div>
          )}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '4px' }}>
            <button
              type="button"
              onClick={this.handleRetry}
              style={{
                padding: '7px 14px',
                backgroundColor: '#fafafa',
                color: '#09090b',
                border: 'none',
                fontWeight: 600,
                fontSize: '11.5px',
                cursor: 'pointer',
              }}
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '7px 14px',
                backgroundColor: 'transparent',
                color: '#d4d4d8',
                border: '1px solid #27272f',
                fontSize: '11.5px',
                cursor: 'pointer',
              }}
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ProductsErrorBoundary;
