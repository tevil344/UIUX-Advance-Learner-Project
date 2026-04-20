import { Component, type ErrorInfo, type ReactNode } from "react";

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("Unhandled app error", { error, info });
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-light-bg p-6 text-light-text dark:bg-dark-bg dark:text-dark-text">
          <div className="app-glass w-full max-w-lg rounded-card p-8 text-center">
            <h1 className="text-3xl font-semibold">MindEase hit a snag</h1>
            <p className="mt-3 text-light-text-secondary dark:text-dark-text-secondary">
              A temporary app issue occurred. Your data is safe, and you can reload to continue.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex items-center justify-center rounded-btn bg-brand px-6 py-3 font-semibold text-white transition-colors hover:bg-brand-dark"
            >
              Reload app
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
