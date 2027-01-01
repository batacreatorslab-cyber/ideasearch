import React, { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Flag,
  Lightbulb,
  Loader2,
  Shield,
  ShieldAlert,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { useAuth } from '../contexts/AuthContext';
import { useIdeas } from '../contexts/IdeasContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  deleteIdea,
  fetchAdminStats,
  fetchAllReportsForAdmin,
  fetchAllUsersForAdmin,
  fetchSeedStatus,
  resolveReport,
  seedSampleIdeasOnce,
  toggleUserVerified,
} from '../services/ideasService';
import { ReportItem, SeedStatus, UserProfile } from '../types';
import { formatCompactNumber } from '../utils/format';

export const AdminPage: React.FC = () => {
  const { profile, isAdmin, authReady } = useAuth();
  const { reloadIdeas, showToast } = useIdeas();
  const { lang, t } = useLanguage();

  const [stats, setStats] = useState({ totalUsers: 0, totalIdeas: 0, totalSaves: 0, totalReports: 0 });
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [seedStatus, setSeedStatus] = useState<SeedStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [reportToDelete, setReportToDelete] = useState<ReportItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [s, u, r, seed] = await Promise.all([
        fetchAdminStats(),
        fetchAllUsersForAdmin(),
        fetchAllReportsForAdmin(),
        fetchSeedStatus(),
      ]);
      setStats(s);
      setUsers(u);
      setReports(r);
      setSeedStatus(seed);
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) void load();
    else if (authReady) setLoading(false);
  }, [authReady, isAdmin, load]);

  if (!authReady) {
    return (
      <main className="py-24 text-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#D4AF37] mx-auto" />
      </main>
    );
  }

  if (!isAdmin || !profile) {
    return (
      <main className="max-w-md mx-auto px-6 py-24 text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto mb-5">
          <ShieldAlert className="w-8 h-8 text-red-400" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white mb-2">
          {t('admin.onlyTitle')}
        </h1>
        <p className="text-sm text-[#A3A3A3] mb-6 leading-relaxed">
          Esta sección requiere <code className="text-[#D4AF37]">role: "admin"</code> en tu documento de Firestore.
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center bg-gold-gradient text-[#0A0A0A] font-semibold text-sm px-6 py-3 rounded-2xl"
        >
          {t('common.back')}
        </Link>
      </main>
    );
  }

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await seedSampleIdeasOnce(profile);
      showToast(
        res.alreadySeeded
          ? t('admin.seededDone')
          : `Se cargaron ${res.inserted} ideas semilla sin duplicar`
      );
      await Promise.all([load(), reloadIdeas()]);
    } catch {
      showToast('Error al cargar ideas semilla');
    } finally {
      setSeeding(false);
    }
  };

  const handleVerifyToggle = async (u: UserProfile) => {
    try {
      await toggleUserVerified(u.uid, !u.verified);
      setUsers((prev) =>
        prev.map((item) => (item.uid === u.uid ? { ...item, verified: !u.verified } : item))
      );
      showToast(!u.verified ? `${u.displayName} verificado` : 'Verificación quitada');
    } catch {
      showToast('No se pudo actualizar el usuario');
    }
  };

  const handleApproveReport = async (rep: ReportItem) => {
    await resolveReport(rep.id);
    setReports((prev) => prev.filter((r) => r.id !== rep.id));
    setStats((s) => ({ ...s, totalReports: Math.max(0, s.totalReports - 1) }));
    showToast('Reporte aprobado / cerrado');
  };

  const confirmDeleteReported = async () => {
    if (!reportToDelete) return;
    setDeleting(true);
    try {
      await deleteIdea(reportToDelete.ideaId);
      await resolveReport(reportToDelete.id);
      setReports((prev) => prev.filter((r) => r.id !== reportToDelete.id));
      setStats((s) => ({
        ...s,
        totalIdeas: Math.max(0, s.totalIdeas - 1),
        totalReports: Math.max(0, s.totalReports - 1),
      }));
      await reloadIdeas();
      setReportToDelete(null);
      showToast('Idea eliminada');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 md:px-6 pt-5 pb-28 md:pb-14">
      <div className="flex items-center justify-between gap-3 mb-6">
        <h1 className="font-display text-2xl md:text-3xl font-bold text-white">
          {t('admin.title')}
        </h1>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-gradient text-[#0A0A0A] text-xs font-bold px-3.5 py-1.5">
          <Shield className="w-3.5 h-3.5" />
          <span>ADMIN</span>
        </span>
      </div>

      {/* 4 Stats cards */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: t('admin.users'), value: stats.totalUsers, Icon: Users },
          { label: t('admin.ideas'), value: stats.totalIdeas, Icon: Lightbulb },
          { label: t('admin.saves'), value: stats.totalSaves, Icon: Bookmark },
          { label: t('admin.reports'), value: stats.totalReports, Icon: Flag },
        ].map(({ label, value, Icon }) => (
          <div
            key={label}
            className="rounded-2xl bg-[#1A1A1A] border border-[#D4AF37]/20 p-4"
          >
            <Icon className="w-5 h-5 text-[#D4AF37] mb-2" />
            <p className="font-heading text-2xl font-bold text-white tabular-nums">
              {formatCompactNumber(value, lang)}
            </p>
            <p className="text-xs text-[#A3A3A3] mt-0.5">{label}</p>
          </div>
        ))}
      </section>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#D4AF37] mx-auto" />
        </div>
      ) : (
        <div className="space-y-7">
          {/* Users list */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-white">{t('admin.users')}</h2>
              <span className="text-xs text-[#D4AF37]">
                {users.length} {t('admin.registered')}
              </span>
            </div>
            <div className="space-y-2.5">
              {users.map((u) => (
                <div
                  key={u.uid}
                  className="flex items-center gap-3 rounded-2xl bg-[#1A1A1A] border border-white/[0.06] px-3.5 py-3"
                >
                  <img
                    src={u.avatarUrl || '/logo-sm.webp'}
                    alt={u.displayName}
                    className="w-10 h-10 rounded-full object-cover shrink-0 border border-[#D4AF37]/30"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <p className="text-sm font-semibold text-white truncate">{u.displayName}</p>
                      <VerifiedBadge verified={u.verified} role={u.role} />
                    </div>
                    <p className="text-xs text-[#A3A3A3] truncate">
                      {u.username} • {u.city || 'Global'}
                    </p>
                  </div>
                  <button
                    onClick={() => handleVerifyToggle(u)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors ${
                      u.verified
                        ? 'bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#F5E09B]'
                        : 'bg-white/10 text-white/80 hover:bg-[#D4AF37] hover:text-[#0A0A0A]'
                    }`}
                  >
                    {u.verified ? t('admin.unverify') : t('admin.verify')}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Reported ideas */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-white flex items-center gap-1.5">
                <Flag className="w-4 h-4 text-[#D4AF37]" />
                <span>{t('admin.reported')}</span>
              </h2>
            </div>

            {reports.length === 0 ? (
              <div className="rounded-2xl bg-[#1A1A1A] border border-white/[0.06] px-4 py-6 text-center text-sm text-[#A3A3A3]">
                {t('admin.noReports')}
              </div>
            ) : (
              <div className="space-y-3">
                {reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl bg-[#1A1A1A] border border-white/[0.06] p-3"
                  >
                    <img
                      src={rep.ideaThumb || '/logo-sm.webp'}
                      alt={rep.ideaTitle}
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{rep.ideaTitle}</p>
                      <p className="text-xs text-amber-300/80 mt-0.5">{rep.reason}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleApproveReport(rep)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-semibold"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t('admin.approve')}</span>
                      </button>
                      <button
                        onClick={() => setReportToDelete(rep)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/15 text-red-300 text-xs font-semibold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t('admin.delete')}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Load seed button */}
          <button
            onClick={handleSeed}
            disabled={seeding || Boolean(seedStatus?.seeded)}
            className="w-full h-13 rounded-2xl bg-gold-gradient text-[#0A0A0A] font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-55"
          >
            {seeding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>
              {seedStatus?.seeded ? t('admin.seededDone') : t('admin.seedBtn')}
            </span>
          </button>
        </div>
      )}

      <ConfirmDeleteModal
        open={Boolean(reportToDelete)}
        itemName={reportToDelete?.ideaTitle}
        loading={deleting}
        onCancel={() => setReportToDelete(null)}
        onConfirm={confirmDeleteReported}
      />
    </main>
  );
};
