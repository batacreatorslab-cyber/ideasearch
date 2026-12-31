import { Idea } from '../types';

export function normalizeText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

const SYNONYM_GROUPS: string[][] = [
  ['pagne', 'ankara', 'tela', 'vestido', 'wax', 'moda', 'dashiki'],
  ['trenzas', 'braids', 'fulani', 'peinado', 'knotless', 'cabello', 'pelo'],
  ['comida', 'gastronomia', 'plato', 'restaurante', 'cocina', 'receta', 'sopa', 'pollo', 'pescado', 'arroz'],
  ['boda', 'matrimonio', 'gala', 'novia', 'ceremonia', 'fiesta'],
  ['decoracion', 'interior', 'interiores', 'casa', 'salon', 'hogar', 'dormitorio', 'boho', 'muebles'],
  ['viaje', 'viajes', 'playa', 'turismo', 'escapada', 'costa', 'isla', 'malabo', 'ureka'],
  ['negocio', 'negocios', 'tienda', 'boutique', 'emprendimiento', 'empresa', 'peluqueria', 'salon'],
];

function expandToken(token: string): string[] {
  for (const group of SYNONYM_GROUPS) {
    if (group.includes(token)) {
      return group;
    }
  }
  return [token];
}

export function matchesSearch(idea: Idea, rawQuery: string): boolean {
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
      idea.city,
      idea.authorUsername,
      idea.authorName,
    ].join(' ')
  );

  // Every query word (or one of its synonyms) must match
  return tokens.every((token) => {
    const candidates = expandToken(token);
    return candidates.some((word) => haystack.includes(word));
  });
}
