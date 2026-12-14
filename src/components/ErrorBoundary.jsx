import { Component } from "react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Unexpected rendering error.",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            background: "var(--nw-bg-ivory)",
            color: "var(--nw-text)",
          }}
        >
          <div
            style={{
              maxWidth: "460px",
              width: "100%",
              padding: "32px",
              borderRadius: "var(--nw-radius-lg)",
              background: "var(--nw-surface)",
              border: "1px solid var(--nw-border)",
              boxShadow: "var(--nw-shadow-md)",
              textAlign: "center",
            }}
          >
            <h1 style={{ fontFamily: "var(--nw-font-heading)", marginBottom: "10px" }}>
              Something went wrong
            </h1>
            <p style={{ color: "var(--nw-text-muted)", marginBottom: "20px", fontSize: "14px" }}>
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.assign("/")}
              style={{
                padding: "11px 22px",
                border: "none",
                borderRadius: "var(--nw-radius-sm)",
                background: "var(--nw-forest)",
                color: "var(--nw-bg-ivory)",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Return to NestWise Home
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
