import { Component } from 'react';
import Button from './Button';
import Card from './Card';

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Page failed to render.', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <Card className="mx-auto max-w-xl">
        <div className="p-6">
          <h1 className="text-lg font-bold">This page ran into a problem</h1>
          <p className="mt-2 text-sm text-text-muted">
            Your other pages and saved data are still available. Try rendering this page again.
          </p>
          <Button className="mt-4" onClick={() => this.setState({ hasError: false })}>
            Try again
          </Button>
        </div>
      </Card>
    );
  }
}
