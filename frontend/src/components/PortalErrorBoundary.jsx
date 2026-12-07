import { Component } from "react";

export default class PortalErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Portal page failed to render.", error, errorInfo);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main
        role="alert"
        style={{
          maxWidth: 560,
          margin: "48px auto",
          padding: 24,
          color: "#17314b",
          fontFamily: "Inter, sans-serif",
          textAlign: "center",
        }}
      >
        <h1 style={{ marginBottom: 8, fontSize: 22 }}>This page couldn’t load</h1>
        <p style={{ marginBottom: 20 }}>
          An unexpected error occurred while displaying this page. Reload to try again.
        </p>
        <button type="button" onClick={() => window.location.reload()}>
          Reload page
        </button>
      </main>
    );
  }
}
