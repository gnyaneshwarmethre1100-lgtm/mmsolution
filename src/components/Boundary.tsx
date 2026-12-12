import { Component, ReactNode } from 'react';
export class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <section className="shop" role="alert">
        <h1>This page could not load.</h1>
        <button className="water-button mt-6" onClick={() => location.reload()}>
          Try again
        </button>
        <a href="/">Return home</a>
      </section>
    ) : (
      this.props.children
    );
  }
}
