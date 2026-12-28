import { Component } from "react";

// Without this, one broken part leaves an empty white page. The usual cause is an update of the
// site while it was open: the old page asks for files that are gone. Loading it again fixes that.
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="call">
        <div className="empty">
          <h1>Something went wrong</h1>
          <p className="dim">Load the page again. If it keeps happening, log out and in again.</p>
          <button type="button" className="btn primary" onClick={() => location.reload()}>Load again</button>
        </div>
      </main>
    );
  }
}
