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

      return (
        <div
          style={{
            padding: '12px',
            borderRadius: '10px',
            backgroundColor: '#121216',
            border: '1px solid #27272f',
            color: '#a1a1aa',
            fontSize: '12px',
          }}
        >
          Banner view unavailable.
        </div>
      );
    }

    return this.props.children;
  }
}

export default BannerErrorBoundary;
