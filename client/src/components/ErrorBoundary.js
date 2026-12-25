'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 rounded-3xl border border-error-pale bg-white text-center space-y-4 shadow-sm">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-error-light text-error border border-error-pale">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <h5 className="text-sm font-bold text-navy">Interface Exception Occurred</h5>
            <p className="text-xs text-steel max-w-xs mx-auto leading-relaxed font-medium">
              This specific component failed to render. Please try reloading your browser tab.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
