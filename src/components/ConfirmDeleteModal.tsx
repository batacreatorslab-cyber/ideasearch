import React from 'react';
import { Trash2, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ConfirmDeleteModalProps {
  open: boolean;
  itemName?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  open,
  itemName,
  loading = false,
  onCancel,
  onConfirm,
}) => {
  const { t } = useLanguage();
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-[#1A1A1A] border border-[#D4AF37]/25 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="w-11 h-11 rounded-2xl bg-red-500/12 border border-red-500/25 flex items-center justify-center text-red-400 shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t('common.cancel')}
            className="w-8 h-8 rounded-full flex items-center justify-center text-white/60 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h3
          id="confirm-delete-title"
          className="font-display text-xl font-bold text-white leading-snug mb-1.5"
        >
          {t('confirmDelete.title')}
        </h3>
        {itemName && (
          <p className="text-xs text-[#D4AF37] font-medium mb-1.5 truncate">
            {itemName}
          </p>
        )}
        <p className="text-sm text-[#A3A3A3] leading-relaxed mb-6">
          {t('confirmDelete.desc')}
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="h-11 rounded-2xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-sm font-medium text-white transition-colors disabled:opacity-50"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="h-11 rounded-2xl bg-red-500 hover:bg-red-600 text-sm font-semibold text-white transition-colors disabled:opacity-60"
          >
            {t('common.delete')}
          </button>
        </div>
      </div>
    </div>
  );
};
