export function formatCompactNumber(num: number, lang: 'es' | 'en' | 'fr' | 'pt' = 'es'): string {
  const value = Number.isFinite(num) ? Math.max(0, num) : 0;
  const decimalSep = lang === 'en' ? '.' : ',';
  const trimZero = `${decimalSep}0`;
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace('.', decimalSep).replace(trimZero, '')}M`;
  }
  if (value >= 1_000) {
    const suffix = lang === 'en' || lang === 'fr' ? 'k' : ' mil';
    return `${(value / 1_000).toFixed(1).replace('.', decimalSep).replace(trimZero, '')}${suffix}`;
  }
  return String(value);
}

export function formatRelativeTime(input: unknown, lang: 'es' | 'en' | 'fr' | 'pt' = 'es'): string {
  const nowLabel = { es: 'ahora', en: 'now', fr: 'à l’instant', pt: 'agora' }[lang];
  if (!input) return nowLabel;
  let ms = Date.now();
  if (typeof input === 'object' && input !== null && 'toMillis' in input) {
    ms = (input as { toMillis: () => number }).toMillis();
  } else if (typeof input === 'string' || typeof input === 'number') {
    ms = new Date(input).getTime();
  }
  if (Number.isNaN(ms)) return nowLabel;
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return nowLabel;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return { es: `hace ${diffMin} min`, en: `${diffMin}m ago`, fr: `il y a ${diffMin} min`, pt: `há ${diffMin} min` }[lang];
  }
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) {
    return { es: `hace ${diffHrs} h`, en: `${diffHrs}h ago`, fr: `il y a ${diffHrs} h`, pt: `há ${diffHrs} h` }[lang];
  }
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 30) {
    return { es: `hace ${diffDays} d`, en: `${diffDays}d ago`, fr: `il y a ${diffDays} j`, pt: `há ${diffDays} d` }[lang];
  }
  const months = Math.floor(diffDays / 30);
  return { es: `hace ${months} mes`, en: `${months}mo ago`, fr: `il y a ${months} mois`, pt: `há ${months} mês` }[lang];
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
