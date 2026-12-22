import { Component } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

// React Error Boundary: catches unexpected render errors in child components
// so the user sees a clean recovery screen instead of a blank page or stack trace.
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
    this.handleRetry = this.handleRetry.bind(this);
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // Log diagnostics in development only; never expose stack traces in the UI.
    if (import.meta.env.DEV) {
      console.error("UI ErrorBoundary caught:", error, info?.componentStack);
    }
  }

  handleRetry() {
    this.setState({ hasError: false });
    if (typeof this.props.onReset === "function") {
      this.props.onReset();
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main
        role="alert"
        className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-5 py-20"
      >
        <div className="w-full max-w-md rounded-3xl border border-velvet-rose/30 bg-velvet-card/80 backdrop-blur-xl p-8 text-center space-y-5 shadow-2xl shadow-black/40">
          <div className="w-12 h-12 rounded-2xl border border-velvet-rose/35 bg-velvet-rose/12 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-5 h-5 text-velvet-rose" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-medium text-velvet-ink">
              Something went{" "}
              <span className="font-serif italic font-normal text-velvet-rose">
                wrong
              </span>
            </h1>
            <p className="text-sm text-velvet-muted">
              We ran into an unexpected display error. Try reloading this view or return home.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleRetry}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2.5 text-xs font-semibold text-velvet-lavender-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Try again</span>
            </button>
            <a
              href="/"
              className="w-full sm:w-auto rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-5 py-2.5 text-xs font-medium text-velvet-body transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
            >
              Go home
            </a>
          </div>
        </div>
      </main>
    );
  }
}

export default ErrorBoundary;
