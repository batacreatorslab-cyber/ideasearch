import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useIdeas } from '../contexts/IdeasContext';
import { mapAuthErrorEs } from '../utils/format';

export const AuthPage: React.FC = () => {
  const { loginWithEmail, registerWithEmail, loginWithGoogle, resetPassword } = useAuth();
  const { showToast } = useIdeas();
  const navigate = useNavigate();
  const location = useLocation();
  const reason = (location.state as { reason?: string } | null)?.reason;

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [city, setCity] = useState('Bata');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
        showToast('¡Bienvenido de nuevo!');
        navigate('/');
      } else if (mode === 'register') {
        await registerWithEmail(email, password, name, username || name, city);
        showToast('¡Cuenta creada en IdeaSearch!');
        navigate('/');
      } else {
        await resetPassword(email);
        setInfo('Te enviamos un enlace a tu correo para restablecer la contraseña.');
      }
    } catch (err) {
      setError(mapAuthErrorEs(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle();
      showToast('Sesión iniciada con Google');
      navigate('/');
    } catch (err) {
      setError(mapAuthErrorEs(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[82vh] flex items-center justify-center px-4 py-10 pb-24">
      <div className="w-full max-w-md rounded-[28px] bg-[#121212] border border-[#D4AF37]/20 p-6 sm:p-8">
        <div className="text-center mb-6">
          <img
            src="/logo-lg.webp"
            alt="IdeaSearch"
            className="w-20 h-20 rounded-2xl mx-auto mb-3 object-cover shadow-[0_8px_28px_rgba(212,175,55,0.25)]"
          />
          <p className="font-display text-2xl font-bold text-gold-gradient">IdeaSearch</p>
          <p className="text-xs text-[#A3A3A3] mt-0.5">Inspiración de Bata para ti</p>
          <h1 className="font-heading text-xl font-bold text-white mt-4">
            {mode === 'login'
              ? 'Bienvenido de nuevo'
              : mode === 'register'
              ? 'Crea tu cuenta'
              : 'Recuperar contraseña'}
          </h1>
          <p className="text-xs text-[#A3A3A3] mt-1">
            {reason ||
              (mode === 'login'
                ? 'Inicia sesión para guardar y descubrir ideas.'
                : mode === 'register'
                ? 'Únete gratis a la comunidad creativa de Guinea Ecuatorial.'
                : 'Te enviaremos un correo para crear una nueva contraseña.')}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nombre completo"
                className="w-full h-12 rounded-2xl bg-[#1A1A1A] border border-white/10 px-4 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#D4AF37]"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="@usuario"
                  className="w-full h-12 rounded-2xl bg-[#1A1A1A] border border-white/10 px-4 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#D4AF37]"
                />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ciudad (Bata)"
                  className="w-full h-12 rounded-2xl bg-[#1A1A1A] border border-white/10 px-4 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </>
          )}

          <div className="relative">
            <Mail className="w-4 h-4 text-[#D4AF37] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tucorreo@ejemplo.com"
              autoComplete="email"
              className="w-full h-12 rounded-2xl bg-[#1A1A1A] border border-white/10 pl-11 pr-4 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          {mode !== 'reset' && (
            <div className="relative">
              <Lock className="w-4 h-4 text-[#D4AF37] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contraseña"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="w-full h-12 rounded-2xl bg-[#1A1A1A] border border-white/10 pl-11 pr-11 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#D4AF37]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label="Mostrar u ocultar contraseña"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-white/50 hover:text-white"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          )}

          {mode === 'login' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setError('');
                  setInfo('');
                }}
                className="text-xs text-[#D4AF37] hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-red-300 bg-red-500/10 border border-red-500/25 rounded-2xl px-4 py-2.5">
              {error}
            </p>
          )}
          {info && (
            <p role="status" className="text-xs text-[#F5E09B] bg-[#D4AF37]/15 border border-[#D4AF37]/30 rounded-2xl px-4 py-2.5">
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-2xl bg-gold-gradient text-[#0A0A0A] font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>
                  {mode === 'login'
                    ? 'Iniciar sesión'
                    : mode === 'register'
                    ? 'Crear cuenta'
                    : 'Enviar enlace'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {mode !== 'reset' && (
          <>
            <div className="flex items-center gap-3 my-4 text-xs text-white/40">
              <span className="h-px flex-1 bg-white/10" />
              <span>o continúa con</span>
              <span className="h-px flex-1 bg-white/10" />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGoogle}
              className="w-full h-12 rounded-2xl bg-[#1A1A1A] border border-white/15 text-white font-semibold text-sm flex items-center justify-center gap-2.5 hover:border-[#D4AF37]/50 active:scale-[0.98] transition-all"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
                <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z" />
                <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
              </svg>
              <span>Continuar con Google</span>
            </button>
          </>
        )}

        <div className="mt-6 text-center text-xs text-[#A3A3A3]">
          {mode === 'login' ? (
            <>
              ¿No tienes cuenta?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className="text-[#D4AF37] font-semibold hover:underline"
              >
                Crear cuenta
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setInfo('');
              }}
              className="text-[#D4AF37] font-semibold hover:underline"
            >
              Volver a iniciar sesión
            </button>
          )}
        </div>

        <p className="text-center text-[11px] text-white/30 mt-5">
          IdeaSearch • Bata, Guinea Ecuatorial
        </p>
      </div>
    </main>
  );
};
