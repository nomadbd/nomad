import React, { Component, ErrorInfo, ReactNode } from 'react';

interface ProductErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ProductErrorBoundaryState {
  hasError: boolean;
}

export default class ProductErrorBoundary extends Component<
  ProductErrorBoundaryProps,
  ProductErrorBoundaryState
> {
  constructor(props: ProductErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ProductErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Product component error:', error, errorInfo);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          style={{
            padding: '24px 16px',
            textAlign: 'center',
            color: '#aaa',
            backgroundColor: '#000',
            fontSize: '12px',
            letterSpacing: '0.8px',
          }}
        >
          Unable to display products right now.
        </div>
      );
    }

    return this.props.children;
  }
}
