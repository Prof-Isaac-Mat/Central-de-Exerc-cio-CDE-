import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  details: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    details: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      details: error.message || 'Ocorreu um erro inesperado.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Algo não saiu como esperado ao carregar a página.';
      try {
        const parsed = JSON.parse(this.state.details) as { error?: string };
        if (parsed.error && /permission/i.test(parsed.error)) {
          friendly =
            'Sem permissão para acessar estes dados na nuvem. Verifique se você entrou com a conta Google autorizada do professor.';
        }
      } catch {
        // non-JSON error message
      }

      return (
        <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-bold text-slate-900">Ops, tivemos um imprevisto</h1>
              <p className="text-sm text-slate-600 leading-relaxed">{friendly}</p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] transition-colors"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Recarregar aplicativo
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
