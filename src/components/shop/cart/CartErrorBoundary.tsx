import React, { Component, ErrorInfo, ReactNode } from 'react';

interface CartErrorBoundaryProps {
  readonly children: ReactNode;
  readonly fallback?: ReactNode;
}

interface CartErrorBoundaryState {
  readonly hasError: boolean;
}

export class CartErrorBoundary extends Component<
  CartErrorBoundaryProps,
  CartErrorBoundaryState
> {
  public state: CartErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): CartErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Safe fallback so cart errors do not crash the entire app
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }

    return this.props.children;
  }
}
