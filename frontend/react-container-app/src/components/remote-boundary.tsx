import React from 'react';

type RemoteBoundaryProps = { name: string; children: React.ReactNode };
type RemoteBoundaryState = { failed: boolean };

// A remote that fails to load or render shows a message in its own page instead of blanking the whole app
export class RemoteBoundary extends React.Component<RemoteBoundaryProps, RemoteBoundaryState> {
  static getDerivedStateFromError(): RemoteBoundaryState {
    return { failed: true };
  }

  state: RemoteBoundaryState = { failed: false };

  componentDidCatch(error: unknown) {
    console.error(`${this.props.name} failed to load`, error);
  }

  render() {
    if (this.state.failed) {
      return <div className="text-danger text-center p-3" role="alert">{this.props.name} is unavailable. Reload the page to try again.</div>;
    }
    return this.props.children;
  }
}
