import { Idea } from '../types';

export function normalizeText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const SYNONYM_GROUPS: string[][] = [
  ['pagne', 'ankara', 'tela', 'vestido', 'wax', 'moda', 'fashion', 'mode', 'dashiki'],
  ['trenzas', 'braids', 'fulani', 'peinado', 'knotless', 'cabello', 'pelo', 'belleza', 'beauty'],
  ['comida', 'food', 'cuisine', 'gastronomia', 'plato', 'restaurante', 'cocina', 'receta', 'ramen', 'tapas', 'cafe', 'coffee'],
  ['boda', 'wedding', 'mariage', 'casamento', 'matrimonio', 'gala', 'novia'],
  ['decoracion', 'decor', 'interior', 'interiores', 'casa', 'home', 'salon', 'hogar', 'riad', 'boho'],
  ['viaje', 'viajes', 'travel', 'voyage', 'viagem', 'playa', 'turismo', 'safari', 'trekking'],
  ['negocio', 'negocios', 'business', 'tienda', 'boutique', 'emprendimiento', 'startup', 'empresa', 'coworking'],
  ['tecnologia', 'tech', 'technology', 'innovacion', 'app', 'digital', 'software'],
  ['agricultura', 'agriculture', 'cafe', 'organico', 'sostenible', 'cultivo'],
  ['salud', 'health', 'sante', 'saude', 'bienestar', 'wellness', 'yoga'],
  ['educacion', 'education', 'ciencia', 'estudio', 'aprender', 'aurora'],
];

function expandToken(token: string): string[] {
  for (const group of SYNONYM_GROUPS) {
    if (group.includes(token)) {
      return group;
    }
  }
  return [token];
}

export function matchesSearch(idea: Idea, rawQuery: string, extraText = ''): boolean {
  const normalizedQuery = normalizeText(rawQuery);
  if (!normalizedQuery) return true;

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const haystack = normalizeText(
    [
      idea.title,
      idea.description,
      idea.category,
      idea.subcategory || '',
      idea.continent || '',
      idea.country || '',
      idea.city,
      idea.authorUsername,
      idea.authorName,
      extraText,
    ].join(' ')
  );

  return tokens.every((token) => {
    const candidates = expandToken(token);
    return candidates.some((word) => haystack.includes(word));
  });
}
