import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useIdeas } from '../contexts/IdeasContext';
import { createIdea } from '../services/ideasService';
import { CATEGORY_META, Category } from '../types';
import { compressIdeaImages } from '../utils/imageCompression';

export const CreateIdeaPage: React.FC = () => {
  const { firebaseUser, profile, isAdmin } = useAuth();
  const { boards, reloadIdeas, showToast } = useIdeas();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Category>('Moda Africana');
  const [subcategory, setSubcategory] = useState('Pagne');
  const [city, setCity] = useState(profile?.city || 'Bata');
  const [boardId, setBoardId] = useState('');
  const [featured, setFeatured] = useState(false);
  const [statusLabel, setStatusLabel] = useState('');
  const [error, setError] = useState('');

  if (!firebaseUser || !profile) {
    return (
      <main className="max-w-md mx-auto px-6 py-24 text-center">
        <img
          src="/logo-lg.webp"
          alt="IdeaSearch"
          className="w-20 h-20 rounded-2xl mx-auto mb-5 object-cover"
        />
        <h1 className="font-display text-2xl font-bold text-[#D4AF37] mb-2">
          Publica tu inspiración
        </h1>
        <p className="text-sm text-[#A3A3A3] mb-6 leading-relaxed">
          Crea tu cuenta para subir fotos, inspirar a Bata y crecer tu comunidad.
        </p>
        <Link
          to="/login"
          state={{ reason: 'Crea tu cuenta para publicar una idea' }}
          className="inline-flex items-center justify-center bg-gold-gradient text-[#0A0A0A] font-semibold text-sm px-6 py-3.5 rounded-2xl min-h-[48px]"
        >
          Iniciar sesión o crear cuenta
        </Link>
      </main>
    );
  }

  const currentCatMeta = CATEGORY_META.find((c) => c.id === category) || CATEGORY_META[0];

  const onFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    if (!picked.type.startsWith('image/')) {
      setError('Selecciona una imagen válida (JPG, PNG o WebP).');
      return;
    }
    setError('');
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  };

  const handleCategorySelect = (cat: Category) => {
    setCategory(cat);
    const meta = CATEGORY_META.find((c) => c.id === cat);
    setSubcategory(meta?.subcategories[0] || '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!file) {
      setError('Selecciona una foto de tu galería o cámara.');
      return;
    }
    if (title.trim().length < 2) {
      setError('Escribe un título de al menos 2 caracteres.');
      return;
    }

    try {
      setStatusLabel('Comprimiendo imagen...');
      const compressed = await compressIdeaImages(file);

      setStatusLabel('Publicando idea...');
      const created = await createIdea(profile, {
        title,
        description,
        category,
        subcategory,
        city,
        thumbUrl: compressed.thumb,
        fullMediaUrl: compressed.full,
        boardId,
        featured: isAdmin && featured,
        isAdmin,
      });

      await reloadIdeas();
      showToast('¡Idea publicada!');
      navigate(`/idea/${created.id}`);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo publicar tu idea. Comprueba tu conexión.'
      );
    } finally {
      setStatusLabel('');
    }
  };

  const busy = Boolean(statusLabel);

  return (
    <main className="max-w-2xl mx-auto px-4 md:px-6 pt-5 pb-28 md:pb-14">
      <div className="mb-6">
        <h1 className="font-display text-2xl md:text-3xl font-bold text-white mb-1">
          Crear idea
        </h1>
        <p className="text-sm text-[#A3A3A3]">
          Optimización automática en WebP para cargar rápido en toda Guinea Ecuatorial.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={onFilePick}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-full rounded-[24px] border border-dashed border-[#D4AF37]/45 bg-[#1A1A1A] hover:border-[#D4AF37] overflow-hidden transition-colors"
        >
          {preview ? (
            <div className="relative aspect-[4/3] w-full">
              <img src={preview} alt="Vista previa" className="w-full h-full object-cover" />
              <span className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-md text-white text-xs font-medium px-3.5 py-1.5 rounded-full">
                Cambiar foto
              </span>
            </div>
          ) : (
            <div className="py-14 px-6 flex flex-col items-center justify-center text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center mb-3">
                <ImagePlus className="w-7 h-7" />
              </div>
              <p className="text-sm font-semibold text-white mb-1">
                Subir foto desde galería o cámara
              </p>
              <p className="text-xs text-[#A3A3A3]">
                Se comprime automáticamente a WebP ligero (0 €)
              </p>
            </div>
          )}
        </button>

        <label className="block">
          <span className="text-xs font-medium text-white/80 block mb-1.5">Título *</span>
          <input
            type="text"
            required
            maxLength={120}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Trenzas Fulani con cuentas doradas"
            className="w-full h-12 rounded-2xl bg-[#1A1A1A] border border-white/10 px-4 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#D4AF37]"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-white/80 block mb-1.5">Descripción</span>
          <textarea
            rows={3}
            maxLength={600}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe estilo, materiales o dónde encontrarlo en Bata o Malabo..."
            className="w-full rounded-2xl bg-[#1A1A1A] border border-white/10 p-4 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#D4AF37] resize-none"
          />
        </label>

        {/* Category chips */}
        <div>
          <span className="text-xs font-medium text-white/80 block mb-2">Categoría</span>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_META.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategorySelect(cat.id)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors ${
                  category === cat.id
                    ? 'bg-gold-gradient text-[#0A0A0A]'
                    : 'bg-[#1A1A1A] border border-white/10 text-white/75'
                }`}
              >
                {cat.shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Subcategory chips */}
        <div>
          <span className="text-xs font-medium text-white/80 block mb-2">Subcategoría</span>
          <div className="flex flex-wrap gap-2">
            {currentCatMeta.subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSubcategory(sub)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  subcategory === sub
                    ? 'bg-[#D4AF37]/20 border border-[#D4AF37] text-[#F5E09B]'
                    : 'bg-[#1A1A1A] border border-white/10 text-[#A3A3A3]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-white/80 block mb-1.5">Ciudad</span>
            <input
              type="text"
              maxLength={80}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Bata, Malabo, Mongomo..."
              className="w-full h-12 rounded-2xl bg-[#1A1A1A] border border-white/10 px-4 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-white/80 block mb-1.5">
              Tablero destino
            </span>
            <select
              value={boardId}
              onChange={(e) => setBoardId(e.target.value)}
              className="w-full h-12 rounded-2xl bg-[#1A1A1A] border border-white/10 px-4 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
            >
              <option value="" className="bg-[#1A1A1A]">Sin tablero</option>
              {boards.map((b) => (
                <option key={b.id} value={b.id} className="bg-[#1A1A1A]">
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {isAdmin && (
          <label className="flex items-center justify-between gap-3 rounded-2xl bg-[#1A1A1A] border border-[#D4AF37]/30 px-4 py-3 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-white">Idea destacada</p>
              <p className="text-xs text-[#A3A3A3]">Priorizar en la parte superior del Inicio</p>
            </div>
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="w-5 h-5 accent-[#D4AF37]"
            />
          </label>
        )}

        {error && (
          <p role="alert" className="text-xs text-red-300 bg-red-500/10 border border-red-500/25 rounded-2xl px-4 py-3">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full h-13 rounded-2xl bg-gold-gradient text-[#0A0A0A] font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
        >
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{statusLabel || 'Publicar idea'}</span>
        </button>
      </form>
    </main>
  );
};
