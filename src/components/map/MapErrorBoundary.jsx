import { Component } from 'react';

export default class MapErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unable to initialize interactive 3D map.',
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[GoCeylon] Map Error Boundary caught an error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="relative w-full h-full bg-[#050d1a] flex items-center justify-center p-6">
          <div className="max-w-sm p-6 rounded-2xl futuristic-blue-glass text-center flex flex-col items-center gap-3">
            <h3 className="text-base font-semibold text-sky-100">
              Interactive 3D Map Temporarily Unavailable
            </h3>
            <p className="text-xs text-sky-200/80 leading-relaxed">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleRetry}
              className="mt-1 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white text-xs font-semibold transition cursor-pointer"
            >
              Reload 3D Globe
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
