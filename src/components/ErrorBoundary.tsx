import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Ocurrió un error inesperado.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('IdeaSearch ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col items-center justify-center px-6 text-center">
          <img
            src="/logo.png"
            alt="IdeaSearch"
            className="w-16 h-16 rounded-2xl mb-5 object-cover"
          />
          <h1 className="font-display text-2xl font-bold text-[#D4AF37] mb-2">
            Algo salió mal
          </h1>
          <p className="text-sm text-white/70 max-w-sm mb-6 leading-relaxed">
            No pudimos cargar esta pantalla. Comprueba tu conexión e inténtalo de nuevo.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="bg-gold-gradient text-[#0A0A0A] font-semibold text-sm px-6 py-3 rounded-xl active:scale-[0.98] transition-transform"
          >
            Recargar IdeaSearch
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
