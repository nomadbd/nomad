import React, { Component, ErrorInfo, ReactNode } from 'react';

interface CheckoutErrorBoundaryProps {
  readonly children: ReactNode;
  readonly fallback?: ReactNode;
}

interface CheckoutErrorBoundaryState {
  readonly hasError: boolean;
}

export class CheckoutErrorBoundary extends Component<
  CheckoutErrorBoundaryProps,
  CheckoutErrorBoundaryState
> {
  public state: CheckoutErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): CheckoutErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {}

  public render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }

    return this.props.children;
  }
}
