import { Component, type ErrorInfo, type ReactNode } from 'react';

/** Keeps one broken panel from taking the whole workspace down. */
export class PanelErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[workspace] panel crashed', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return <p className="p-4 text-sm text-negative">This panel failed to load: {this.state.error.message}</p>;
    }
    return this.props.children;
  }
}
