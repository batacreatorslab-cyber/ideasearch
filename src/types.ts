export const CATEGORIES = [
  'Moda Africana',
  'Comida',
  'Belleza',
  'Decoración de Interiores',
  'Viajes',
  'Negocios de Bata',
  'Guinea Ecuatorial',
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CONTINENTS = ['Todas', 'África', 'Europa', 'Asia', 'América'] as const;
export type ContinentFilter = (typeof CONTINENTS)[number];
export type Continent = Exclude<ContinentFilter, 'Todas'>;

export interface CategoryMeta {
  id: Category;
  shortLabel: string;
  image: string;
  subcategories: string[];
}

export const CATEGORY_META: CategoryMeta[] = [
  {
    id: 'Moda Africana',
    shortLabel: 'Moda',
    image: '/categories/moda.webp',
    subcategories: ['Pagne', 'Ankara', 'Boda', 'Hombre', 'Mujer'],
  },
  {
    id: 'Comida',
    shortLabel: 'Comida',
    image: '/categories/comida.webp',
    subcategories: ['Tradicional', 'Brasas', 'Pescado', 'Postres', 'Restaurantes'],
  },
  {
    id: 'Belleza',
    shortLabel: 'Belleza',
    image: '/categories/belleza.webp',
    subcategories: ['Trenzas', 'Knotless', 'Uñas', 'Maquillaje', 'Novia'],
  },
  {
    id: 'Decoración de Interiores',
    shortLabel: 'Decoración',
    image: '/categories/decoracion.webp',
    subcategories: ['Salón', 'Dormitorio', 'Cocina', 'Boho', 'Dorada'],
  },
  {
    id: 'Viajes',
    shortLabel: 'Viajes',
    image: '/categories/viajes.webp',
    subcategories: ['Playas', 'Escapadas', 'Bata', 'Malabo', 'Ureka'],
  },
  {
    id: 'Negocios de Bata',
    shortLabel: 'Negocios de Bata',
    image: '/categories/negocios-bata.webp',
    subcategories: ['Boutique', 'Peluquería', 'Tecnología', 'Café', 'Emprendimiento'],
  },
  {
    id: 'Guinea Ecuatorial',
    shortLabel: 'Guinea Ecuatorial',
    image: '/categories/guinea-ecuatorial.webp',
    subcategories: ['Bata', 'Malabo', 'Mercado', 'Cultura', 'Arquitectura'],
  },
];

export type UserRole = 'user' | 'admin';
export type IdeaStatus = 'approved' | 'pending' | 'rejected';

export interface UserProfile {
  uid: string;
  displayName: string;
  username: string;
  avatarUrl: string;
  bio: string;
  city: string;
  tagline?: string;
  badge?: string;
  role: UserRole;
  verified: boolean;
  followersCount: number;
  followingCount: number;
  ideasCount: number;
  savedCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Idea {
  id: string;
  title: string;
  description: string;
  category: Category;
  subcategory?: string;
  continent?: Continent;
  country?: string;
  city: string;
  imageUrl: string;
  fallbackImageUrl?: string;
  hasMedia?: boolean;
  boardId?: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  authorVerified?: boolean;
  status: IdeaStatus;
  featured: boolean;
  likesCount: number;
  savesCount: number;
  viewsCount: number;
  commentsCount: number;
  seedKey?: string;
  aspectClass?: string;
  isSeed?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Board {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  coverUrl: string;
  ideasCount: number;
  isPrivate: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedIdea {
  id: string;
  userId: string;
  ideaId: string;
  boardId: string;
  ideaTitle: string;
  ideaImageUrl: string;
  ideaCategory: string;
  createdAt?: unknown;
}

export interface CommentItem {
  id: string;
  ideaId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  text: string;
  likesCount: number;
  createdAt?: unknown;
}

export interface ReportItem {
  id: string;
  ideaId: string;
  ideaTitle: string;
  ideaThumb: string;
  reporterId: string;
  reason: string;
  status: 'open' | 'resolved';
  createdAt?: unknown;
}

export type NotificationType = 'like' | 'save' | 'follow' | 'comment';

export interface NotificationItem {
  id: string;
  recipientId: string;
  actorId: string;
  actorName: string;
  actorAvatar: string;
  type: NotificationType;
  message: string;
  ideaId?: string;
  ideaThumb?: string;
  read: boolean;
  createdAt?: unknown;
}

export interface SeedStatus {
  seeded: boolean;
  count: number;
  seededAt?: unknown;
  seededBy: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}
