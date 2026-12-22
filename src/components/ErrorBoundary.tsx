import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected interruption occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed.error) friendly = parsed.error;
      } catch {
        // Not JSON
      }

      return (
        <div className="min-h-screen bg-[#F7F8F6] dark:bg-[#121714] text-[#1C2420] dark:text-[#ECEFE9] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#1A211D] border border-[#E3E6E0] dark:border-[#2C3630] rounded-2xl p-8 text-center">
            <p className="text-xs tracking-wide text-[#5A655E] dark:text-[#9BA89F] mb-2">
              Seven times a day I will praise you
            </p>
            <h1 className="font-scripture text-2xl font-semibold text-[#1C2420] dark:text-[#ECEFE9] mb-3">
              Something interrupted your quiet space
            </h1>
            <p className="text-sm text-[#5A655E] dark:text-[#9BA89F] leading-relaxed mb-6 break-words">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#3D5A4C] dark:bg-[#4E7461] text-white text-sm font-medium hover:bg-[#2F483C] dark:hover:bg-[#5B8570] transition-colors"
            >
              Return to Sanctuary
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
