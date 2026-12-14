import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string;
  compact?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan saat menampilkan halaman.',
    };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '' });
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        className={
          this.props.compact
            ? 'apple-card p-8 text-center space-y-3 my-6'
            : 'min-h-screen bg-canvas flex items-center justify-center p-6'
        }
      >
        <div className="apple-card max-w-md w-full p-7 text-center space-y-3.5 mx-auto">
          <div className="w-11 h-11 rounded-2xl bg-sys-red/12 text-sys-red flex items-center justify-center mx-auto">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-[16px] font-semibold font-display text-label-primary">
              Terjadi Kesalahan Tampilan
            </h2>
            <p className="text-[13px] text-label-secondary break-words">{this.state.message}</p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <Button size="sm" variant="secondary" onClick={this.handleReset}>
              <RotateCcw className="w-3.5 h-3.5" /> Coba Lagi
            </Button>
            <Button size="sm" onClick={() => window.location.reload()}>
              Muat Ulang
            </Button>
          </div>
        </div>
      </div>
    );
  }
}
