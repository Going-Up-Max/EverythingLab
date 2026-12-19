import { Component, type ReactNode } from 'react';
import { Btn, EmptyState } from './controls';

export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null; key?: string }> {
  state = { error: null as Error | null, key: this.props.resetKey };
  static getDerivedStateFromError(error: Error) { return { error }; }
  static getDerivedStateFromProps(p: { resetKey?: string }, s: { key?: string; error: Error | null }) {
    return p.resetKey !== s.key ? { error: null, key: p.resetKey } : null;
  }
  componentDidCatch(e: Error) { console.error('EverythingLab experience error:', e); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <EmptyState glyph="🧪" title="This experiment fizzled">
        <p>Something went wrong while loading it. Your other experiments are fine.</p>
        <Btn variant="primary" icon="reset" onClick={() => location.reload()}>Reload the page</Btn>
      </EmptyState>
    );
  }
}
