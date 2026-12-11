import React, { Component, ErrorInfo, ReactNode } from 'react';

interface BannerErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface BannerErrorBoundaryState {
  hasError: boolean;
}

export class BannerErrorBoundary extends Component<
  BannerErrorBoundaryProps,
  BannerErrorBoundaryState
> {
  constructor(props: BannerErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): BannerErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {}

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return null;
    }

    return this.props.children;
  }
}

export default BannerErrorBoundary;
