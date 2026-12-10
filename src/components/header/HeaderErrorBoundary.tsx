import React, { Component, ErrorInfo, ReactNode } from 'react';

interface HeaderErrorBoundaryProps {
  readonly children: ReactNode;
  readonly fallback?: ReactNode;
}

interface HeaderErrorBoundaryState {
  readonly hasError: boolean;
}

export class HeaderErrorBoundary extends Component<
  HeaderErrorBoundaryProps,
  HeaderErrorBoundaryState
> {
  public state: HeaderErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): HeaderErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Intentionally safe fallback to keep application shell resilient
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }

    return this.props.children;
  }
}
