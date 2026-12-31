export function formatCompactNumber(num: number): string {
  const value = Number.isFinite(num) ? Math.max(0, num) : 0;
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '')} M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace('.', ',').replace(',0', '')} mil`;
  }
  return String(value);
}

export function formatRelativeTime(input: unknown): string {
  if (!input) return 'ahora';
  let ms = Date.now();
  if (typeof input === 'object' && input !== null && 'toMillis' in input) {
    ms = (input as { toMillis: () => number }).toMillis();
  } else if (typeof input === 'string' || typeof input === 'number') {
    ms = new Date(input).getTime();
  }
  if (Number.isNaN(ms)) return 'ahora';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'ahora';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `hace ${diffMin} min`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `hace ${diffHrs} h`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 30) return `hace ${diffDays} d`;
  return `hace ${Math.floor(diffDays / 30)} mes`;
}

export function mapAuthErrorEs(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('username-taken')) return 'Ese @usuario ya está en uso. Prueba con otro.';
  if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password'))
    return 'Correo o contraseña incorrectos.';
  if (msg.includes('auth/user-not-found'))
    return 'No existe ninguna cuenta con este correo.';
  if (msg.includes('auth/invalid-email'))
    return 'Escribe un correo electrónico válido.';
  if (msg.includes('auth/email-already-in-use'))
    return 'Este correo ya está registrado. Inicia sesión.';
  if (msg.includes('auth/weak-password'))
    return 'La contraseña debe tener al menos 6 caracteres.';
  if (msg.includes('auth/too-many-requests'))
    return 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.';
  if (msg.includes('auth/operation-not-allowed'))
    return 'El acceso con correo aún no está activado en Firebase Console. Puedes entrar con Google.';
  if (msg.includes('auth/popup-closed-by-user'))
    return 'Cerraste la ventana de Google antes de terminar.';
  if (msg.includes('auth/network-request-failed'))
    return 'Sin conexión a internet. Revisa tus datos móviles.';
  return 'No pudimos completar la acción. Inténtalo de nuevo.';
}
