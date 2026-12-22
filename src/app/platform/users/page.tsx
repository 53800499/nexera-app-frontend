'use client';

import React, { useEffect, useState } from 'react';
import { PlatformPageHeader } from '@/modules/platform/components/PlatformPageHeader';
import ComponentCard from '@/components/common/ComponentCard';
import Button from '@/components/ui/button/Button';
import Badge from '@/components/ui/badge/Badge';
import { LoadingBlock, useActionFeedback } from '@/shared/components/feedback';
import { Modal } from '@/components/ui/modal';
import { Table, TableHeader, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { Select2 } from '@/components/ui/Select2';
import { platformApi } from '@/modules/platform/services/platformApi.service';
import type { PlatformUserItem, PlatformAuditLogItem } from '@/modules/platform/types/platform.types';
import {
  Users,
  Search,
  Shield,
  KeyRound,
  Lock,
  Unlock,
  LogOut,
  RefreshCw,
  Copy,
  CheckCircle2,
  AlertTriangle,
  History,
  UserCheck,
  Building,
} from 'lucide-react';

function formatDateTimeSafe(dateVal: any, fallback = 'Jamais') {
  if (!dateVal) return fallback;
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) return fallback;
  return d.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function PlatformUsersPage() {
  const { confirm, showResult } = useActionFeedback();
  const [users, setUsers] = useState<PlatformUserItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Security Activity Modal
  const [selectedUserActivity, setSelectedUserActivity] = useState<{
    user: {
      id: string;
      fullName: string;
      email: string;
      lastLoginAt: string | null;
      lastLoginIp: string | null;
      twoFactorEnabled?: boolean;
      isSuperAdmin?: boolean;
      tenant?: { name: string };
    };
    logs: PlatformAuditLogItem[];
  } | null>(null);
  const [loadingActivity, setLoadingActivity] = useState(false);

  // Reset Password Modal State
  const [resetModalUser, setResetModalUser] = useState<{
    id: string;
    email: string;
    fullName?: string;
    tenantName?: string;
  } | null>(null);
  const [resetMethod, setResetMethod] = useState<'EMAIL' | 'LINK' | 'MANUAL'>('EMAIL');
  const [resetManualPassword, setResetManualPassword] = useState('');
  const [resettingPassword, setResettingPassword] = useState(false);
  const [resetResult, setResetResult] = useState<{
    success: boolean;
    message: string;
    resetUrl?: string;
    method?: string;
    mailSent?: boolean;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const fetchUsers = async (p = page) => {
    try {
      setLoading(true);
      setError(null);
      const res = await platformApi.getUsers({
        page: p,
        limit: 15,
        search: search.trim() || undefined,
        isActive: statusFilter === 'ALL' ? undefined : statusFilter === 'ACTIVE' ? 'true' : 'false',
      });
      setUsers(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.totalPages);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des utilisateurs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(1);
  }, [statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers(1);
  };

  const handleToggleStatus = async (user: PlatformUserItem) => {
    const nextState = !user.isActive;
    const actionLabel = nextState ? 'débloquer' : 'bloquer';
    const ok = await confirm({
      title: `${nextState ? 'Débloquer' : 'Bloquer'} cet utilisateur ?`,
      message: `Souhaitez-vous vraiment ${actionLabel} le compte de « ${user.email} » ?`,
      confirmLabel: nextState ? 'Débloquer' : 'Bloquer',
      variant: nextState ? 'default' : 'danger',
    });
    if (!ok) {
      return;
    }

    try {
      setProcessingId(user.id);
      const res = await platformApi.toggleUserStatus(user.id, nextState);
      setFeedback(res.message);
      fetchUsers(page);
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Action impossible', message: err?.message || 'Erreur lors de la mise à jour.' });
    } finally {
      setProcessingId(null);
    }
  };

  const handleToggleSuperAdmin = async (user: PlatformUserItem) => {
    const nextStatus = !user.isSuperAdmin;
    const ok = await confirm({
      title: nextStatus ? 'Promouvoir en Super Administrateur ?' : 'Révoquer les droits Super Admin ?',
      message: nextStatus
        ? `Promouvoir « ${user.email} » au rôle de SUPER ADMINISTRATEUR Nexera ? Cet utilisateur aura les pleins pouvoirs sur toute la plateforme.`
        : `Révoquer les droits Super Admin de « ${user.email} » ?`,
      confirmLabel: nextStatus ? 'Promouvoir' : 'Révoquer',
      variant: 'danger',
    });
    if (!ok) return;

    try {
      setProcessingId(user.id);
      const res = await platformApi.toggleSuperAdmin(user.id, nextStatus);
      setFeedback(res.message);
      fetchUsers(page);
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Action impossible', message: err?.message || 'Erreur lors de la mise à jour.' });
    } finally {
      setProcessingId(null);
    }
  };

  const handleRevokeSessions = async (user: { id: string; email: string }) => {
    const ok = await confirm({
      title: 'Déconnecter tous les appareils ?',
      message: `Forcer la déconnexion immédiate de « ${user.email} » sur tous ses appareils ?`,
      confirmLabel: 'Déconnecter',
      variant: 'danger',
    });
    if (!ok) {
      return;
    }

    try {
      setProcessingId(user.id);
      const res = await platformApi.revokeUserSessions(user.id, 'Déconnexion forcée par le Super Admin');
      setFeedback(res.message);
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Action impossible', message: err?.message || 'Erreur lors de la révocation.' });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReset2FA = async (user: { id: string; email: string }) => {
    const ok = await confirm({
      title: 'Réinitialiser la 2FA ?',
      message: `Réinitialiser l'authentification à deux facteurs (2FA) pour « ${user.email} » ? Utile si l'utilisateur a perdu son smartphone.`,
      confirmLabel: 'Réinitialiser la 2FA',
      variant: 'danger',
    });
    if (!ok) {
      return;
    }

    try {
      setProcessingId(user.id);
      const res = await platformApi.resetUser2FA(user.id, 'Réinitialisation demandée via support');
      setFeedback(res.message);
      fetchUsers(page);
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Action impossible', message: err?.message || 'Erreur lors de la réinitialisation 2FA.' });
    } finally {
      setProcessingId(null);
    }
  };

  const openResetPasswordModal = (user: {
    id: string;
    email: string;
    fullName?: string;
    tenantName?: string;
  }) => {
    setResetModalUser(user);
    setResetMethod('EMAIL');
    setResetManualPassword('');
    setResetResult(null);
    setCopiedLink(false);
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetModalUser) return;
    if (resetMethod === 'MANUAL' && resetManualPassword.length < 8) {
      await showResult({ variant: 'error', title: 'Mot de passe trop court', message: 'Le mot de passe doit comporter au moins 8 caractères.' });
      return;
    }

    try {
      setResettingPassword(true);
      const res = await platformApi.resetUserPassword(resetModalUser.id, {
        method: resetMethod,
        newPassword: resetMethod === 'MANUAL' ? resetManualPassword : undefined,
      });
      setResetResult(res);
      setFeedback(res.message);
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Réinitialisation impossible', message: err?.message || 'Erreur lors de la réinitialisation.' });
    } finally {
      setResettingPassword(false);
    }
  };

  const handleCopyLink = () => {
    if (!resetResult?.resetUrl) return;
    navigator.clipboard.writeText(resetResult.resetUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
    let pass = '';
    for (let i = 0; i < 12; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setResetManualPassword(pass);
  };

  const handleViewActivity = async (user: PlatformUserItem) => {
    try {
      setLoadingActivity(true);
      const data = await platformApi.getUserActivity(user.id);
      const activityLogs = (data as any)?.logs || (data as any)?.auditLogs || [];
      const rawUser = data.user as any;
      const computedFullName =
        rawUser?.fullName ||
        `${rawUser?.firstName || ''} ${rawUser?.lastName || ''}`.trim() ||
        user.fullName ||
        user.email;

      setSelectedUserActivity({
        user: {
          ...data.user,
          fullName: computedFullName,
          twoFactorEnabled: user.twoFactorEnabled,
          isSuperAdmin: user.isSuperAdmin,
          tenant: rawUser?.tenant,
        },
        logs: activityLogs,
      });
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Erreur de chargement', message: err?.message || "Erreur lors du chargement de l'activité." });
    } finally {
      setLoadingActivity(false);
    }
  };

  return (
    <div className="space-y-6">
      <PlatformPageHeader
        pageTitle="Annuaire Global des Utilisateurs"
        heading="Annuaire & Sécurité des Comptes Utilisateurs"
        description="Recherchez un utilisateur dans toute entreprise ou cabinet, débloquez un compte, forcez la déconnexion ou réinitialisez la 2FA / mot de passe."
        guidance="Vérifiez toujours l'identité du demandeur avant un Reset 2FA ou une réinitialisation manuelle de mot de passe. Chaque intervention est consignée dans le Journal d'Audit."
        icon={<Users className="w-5 h-5" />}
        actions={
          <Button
            size="sm"
            variant="primary"
            onClick={() => fetchUsers(page)}
            disabled={loading}
            startIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Actualiser
          </Button>
        }
      />

      {feedback && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-800 dark:text-emerald-300 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-bold text-gray-500 hover:text-gray-800 dark:hover:text-white"
          >
            &times;
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-800 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <ComponentCard
        title="Gestion & Sécurité des Utilisateurs"
        desc="Recherche transversale multi-tenant, gestion des accès, réinitialisation de mots de passe, 2FA et promotion Super Admin."
        action={
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <Badge variant="light" color="primary">
              {total} utilisateur{total > 1 ? 's' : ''} au total
            </Badge>
            <Button
              size="sm"
              variant="outline"
              onClick={() => fetchUsers(page)}
              disabled={loading}
              startIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Actualiser
            </Button>
          </div>
        }
      >
        {/* Filtres & Recherche */}
        <div className="flex flex-col lg:flex-row gap-3 items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-800">
          <form onSubmit={handleSearch} className="flex items-center gap-2 w-full lg:w-96">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher par nom, e-mail ou entreprise..."
                className="w-full h-11 rounded-lg border border-gray-300 bg-white py-2.5 pr-4 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 pl-9 pr-3"
              />
            </div>
            <Button size="sm" variant="primary" type="submit">
              Rechercher
            </Button>
          </form>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto justify-between sm:justify-end">
            <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0">Statut :</span>
            <div className="w-full sm:w-52 min-w-[140px]">
              <Select2
                value={statusFilter}
                onValueChange={(val) => setStatusFilter(val)}
              >
                <option value="ALL">Tous les statuts</option>
                <option value="ACTIVE">Actifs uniquement</option>
                <option value="BLOCKED">Bloqués / Suspendus</option>
              </Select2>
            </div>
          </div>
        </div>

        {/* Table des utilisateurs */}
        <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
          <Table>
            <TableHeader className="bg-gray-50 dark:bg-gray-900/60 border-b border-gray-200 dark:border-gray-800">
              <TableRow>
                <TableCell isHeader className="py-3 px-4 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                  Utilisateur
                </TableCell>
                <TableCell isHeader className="py-3 px-4 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                  Entreprise
                </TableCell>
                <TableCell isHeader className="py-3 px-4 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                  Rôles & Privilèges
                </TableCell>
                <TableCell isHeader className="py-3 px-4 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                  Dernière Connexion
                </TableCell>
                <TableCell isHeader className="py-3 px-4 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                  Statut
                </TableCell>
                <TableCell isHeader className="py-3 px-4 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400 text-right">
                  Actions Sécurité
                </TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-200 dark:divide-gray-800">
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-6 text-center">
                    <LoadingBlock bare size="md" label="Chargement en cours" />
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-xs text-gray-500">
                    Aucun utilisateur trouvé.
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow key={u.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition">
                    <TableCell className="py-3 px-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-gray-900 dark:text-white flex items-center gap-1.5 text-xs">
                          {u.fullName || `${u.firstName} ${u.lastName}`}
                          {u.twoFactorEnabled && (
                            <Badge variant="light" color="success" size="sm">
                              🔒 2FA
                            </Badge>
                          )}
                        </span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">{u.email}</span>
                      </div>
                    </TableCell>

                    <TableCell className="py-3 px-4">
                      <span className="font-medium text-gray-800 dark:text-gray-200 text-xs">{u.tenantName}</span>
                      {u.tenantStatus === 'SUSPENDED' && (
                        <span className="block text-[10px] text-rose-500 font-semibold">Entreprise suspendue</span>
                      )}
                    </TableCell>

                    <TableCell className="py-3 px-4">
                      <div className="flex flex-wrap gap-1 items-center">
                        {u.roles && u.roles.length > 0 ? (
                          u.roles.map((r) => (
                            <Badge key={r} variant="light" color="primary" size="sm">
                              {r}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-gray-400 text-xs">—</span>
                        )}
                        {u.isSuperAdmin && (
                          <Badge variant="solid" color="primary" size="sm">
                            ★ SUPER_ADMIN
                          </Badge>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="py-3 px-4 text-xs font-mono text-gray-600 dark:text-gray-400">
                      {u.lastLoginAt ? (
                        <div>
                          <span className="text-gray-900 dark:text-gray-100 font-medium">
                            {formatDateTimeSafe(u.lastLoginAt)}
                          </span>
                          {u.lastLoginIp && (
                            <span className="text-[10px] text-gray-400 dark:text-gray-500 block">
                              IP : {u.lastLoginIp}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400 italic">Jamais</span>
                      )}
                    </TableCell>

                    <TableCell className="py-3 px-4">
                      {u.isActive ? (
                        <Badge variant="light" color="success" size="sm">
                          Actif
                        </Badge>
                      ) : (
                        <Badge variant="light" color="error" size="sm">
                          Bloqué
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                        {/* Activité (Neutre) */}
                        <Button
                          size="xs"
                          variant="neutral"
                          title="Consulter l'historique d'activité de l'utilisateur"
                          onClick={() => handleViewActivity(u)}
                          disabled={loadingActivity}
                          startIcon={<History className="w-3.5 h-3.5" />}
                        >
                          Activité
                        </Button>

                        {/* Super Admin Toggle (Violet/Indigo pour Promouvoir, Ambre pour Rétrograder) */}
                        <Button
                          size="xs"
                          variant={u.isSuperAdmin ? 'warning' : 'outline'}
                          title={
                            u.isSuperAdmin
                              ? 'Révoquer les privilèges Super Administrateur'
                              : 'Promouvoir cet utilisateur en Super Administrateur'
                          }
                          onClick={() => handleToggleSuperAdmin(u)}
                          disabled={processingId === u.id}
                          startIcon={<Shield className="w-3.5 h-3.5" />}
                          className={
                            u.isSuperAdmin
                              ? ''
                              : 'border border-purple-200 bg-purple-50/70 text-purple-700 ring-0 hover:bg-purple-100 dark:border-purple-500/30 dark:bg-purple-500/10 dark:text-purple-300 dark:hover:bg-purple-500/20'
                          }
                        >
                          {u.isSuperAdmin ? 'Rétrograder' : 'Promouvoir SA'}
                        </Button>

                        {/* Déconnexion forcée (Ambre / Sécurité) */}
                        <Button
                          size="xs"
                          variant="warning"
                          title="Forcer la déconnexion sur tous les appareils actifs"
                          onClick={() => handleRevokeSessions(u)}
                          disabled={processingId === u.id}
                          startIcon={<LogOut className="w-3.5 h-3.5" />}
                        >
                          Déconnecter
                        </Button>

                        {/* Réinitialisation mot de passe (Bleu Brand / Support) */}
                        <Button
                          size="xs"
                          variant="brand"
                          title="Envoyer un lien ou définir un nouveau mot de passe"
                          onClick={() => openResetPasswordModal(u)}
                          startIcon={<KeyRound className="w-3.5 h-3.5" />}
                        >
                          Réinit. MdP
                        </Button>

                        {/* Toggle Status Bloquer (Rouge) / Débloquer (Vert) */}
                        {!u.isSuperAdmin && (
                          <Button
                            size="xs"
                            variant={u.isActive ? 'danger' : 'success'}
                            title={
                              u.isActive
                                ? 'Bloquer immédiatement l’accès de cet utilisateur'
                                : 'Réactiver l’accès de cet utilisateur'
                            }
                            onClick={() => handleToggleStatus(u)}
                            disabled={processingId === u.id}
                          >
                            {u.isActive ? 'Bloquer' : 'Débloquer'}
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pt-4 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>
              Page {page} sur {totalPages} ({total} utilisateurs)
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => fetchUsers(page - 1)}
                disabled={page <= 1}
              >
                Précédent
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => fetchUsers(page + 1)}
                disabled={page >= totalPages}
              >
                Suivant
              </Button>
            </div>
          </div>
        )}
      </ComponentCard>

      {/* MODAL DE RÉINITIALISATION DU MOT DE PASSE */}
      <Modal
        isOpen={!!resetModalUser}
        onClose={() => setResetModalUser(null)}
        className="max-w-lg p-4 sm:p-6 max-h-[85vh] overflow-y-auto"
      >
        {resetModalUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-200 dark:border-gray-800">
              <div className="h-10 w-10 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Réinitialisation du mot de passe
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Compte : <strong className="text-gray-900 dark:text-white">{resetModalUser.fullName || resetModalUser.email}</strong>
                </p>
              </div>
            </div>

            {resetResult ? (
              <div className="space-y-4 py-2">
                <div
                  className={`p-3.5 rounded-xl border ${
                    resetResult.success
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-300'
                  }`}
                >
                  <p className="font-semibold text-sm">{resetResult.message}</p>
                </div>

                {resetResult.resetUrl && (
                  <div className="space-y-2 p-3.5 rounded-xl bg-gray-50 dark:bg-gray-950 border border-gray-200 dark:border-gray-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                        Lien direct de réinitialisation sécurisé :
                      </span>
                      <Button size="sm" variant="primary" onClick={handleCopyLink} startIcon={<Copy className="w-3.5 h-3.5" />}>
                        {copiedLink ? 'Copié !' : 'Copier'}
                      </Button>
                    </div>
                    <p className="font-mono text-xs text-brand-600 dark:text-brand-400 break-all select-all p-2 rounded bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
                      {resetResult.resetUrl}
                    </p>
                    <span className="text-[11px] text-gray-500 block">
                      Valable pendant 60 minutes. Transmettez ce lien directement à l'utilisateur.
                    </span>
                  </div>
                )}

                <div className="pt-2 flex justify-end">
                  <Button size="sm" variant="outline" onClick={() => setResetModalUser(null)}>
                    Fermer
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmResetPassword} className="space-y-4">
                <p className="text-xs text-gray-600 dark:text-gray-300">
                  Choisissez la méthode de réinitialisation pour{' '}
                  <strong className="text-gray-900 dark:text-white font-mono break-all">{resetModalUser.email}</strong> :
                </p>

                <div className="space-y-2.5">
                  {/* Option 1: EMAIL */}
                  <label
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                      resetMethod === 'EMAIL'
                        ? 'border-brand-500 bg-brand-500/5 text-gray-900 dark:text-white'
                        : 'border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="resetMethod"
                      value="EMAIL"
                      checked={resetMethod === 'EMAIL'}
                      onChange={() => setResetMethod('EMAIL')}
                      className="mt-1 text-brand-500 focus:ring-0"
                    />
                    <div>
                      <span className="font-bold text-xs block">1. Envoi par e-mail sécurisé (Standard)</span>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400 block mt-0.5">
                        Transmet un courriel contenant un bouton de réinitialisation chiffré valable 60 minutes.
                      </span>
                    </div>
                  </label>

                  {/* Option 2: DIRECT LINK */}
                  <label
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                      resetMethod === 'LINK'
                        ? 'border-brand-500 bg-brand-500/5 text-gray-900 dark:text-white'
                        : 'border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="resetMethod"
                      value="LINK"
                      checked={resetMethod === 'LINK'}
                      onChange={() => setResetMethod('LINK')}
                      className="mt-1 text-brand-500 focus:ring-0"
                    />
                    <div>
                      <span className="font-bold text-xs block">2. Générer un lien direct (Support / Chat)</span>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400 block mt-0.5">
                        Génère instantanément le lien sécurisé à l'écran sans dépendre du service d'e-mails.
                      </span>
                    </div>
                  </label>

                  {/* Option 3: MANUAL PASSWORD */}
                  <label
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                      resetMethod === 'MANUAL'
                        ? 'border-brand-500 bg-brand-500/5 text-gray-900 dark:text-white'
                        : 'border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="resetMethod"
                      value="MANUAL"
                      checked={resetMethod === 'MANUAL'}
                      onChange={() => setResetMethod('MANUAL')}
                      className="mt-1 text-brand-500 focus:ring-0"
                    />
                    <div className="w-full">
                      <span className="font-bold text-xs block">3. Définir un mot de passe temporaire manuellement</span>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400 block mt-0.5">
                        Attribue immédiatement un nouveau mot de passe et déconnecte les anciennes sessions.
                      </span>

                      {resetMethod === 'MANUAL' && (
                        <div className="mt-3 pt-2.5 border-t border-gray-200 dark:border-gray-800 space-y-2">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-semibold text-gray-700 dark:text-gray-300">
                              Nouveau mot de passe (min 8 car.) <span className="text-rose-500">*</span>
                            </label>
                            <button
                              type="button"
                              onClick={generateRandomPassword}
                              className="text-[10px] text-brand-600 dark:text-brand-400 hover:underline"
                            >
                              🎲 Générer aléatoire
                            </button>
                          </div>
                          <input
                            type="text"
                            required
                            placeholder="Saisir ou générer le mot de passe..."
                            value={resetManualPassword}
                            onChange={(e) => setResetManualPassword(e.target.value)}
                            className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 font-mono"
                          />
                        </div>
                      )}
                    </div>
                  </label>
                </div>

                <div className="pt-3 border-t border-gray-200 dark:border-gray-800 flex flex-wrap sm:flex-nowrap justify-end gap-2">
                  <Button size="sm" variant="outline" type="button" onClick={() => setResetModalUser(null)} className="w-full sm:w-auto justify-center">
                    Annuler
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    type="submit"
                    disabled={resettingPassword || (resetMethod === 'MANUAL' && resetManualPassword.length < 8)}
                    className="w-full sm:w-auto justify-center"
                  >
                    {resettingPassword ? 'Traitement en cours...' : 'Confirmer la réinitialisation'}
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>

      {/* MODAL ACTIVITÉ & SÉCURITÉ UTILISATEUR */}
      <Modal
        isOpen={!!selectedUserActivity}
        onClose={() => setSelectedUserActivity(null)}
        className="max-w-2xl p-4 sm:p-6 max-h-[85vh] overflow-y-auto"
      >
        {selectedUserActivity && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-200 dark:border-gray-800">
              <div className="h-10 w-10 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  {selectedUserActivity.user.fullName}
                </h3>
                <span className="text-xs font-mono text-gray-500 dark:text-gray-400 break-all">
                  {selectedUserActivity.user.email}
                </span>
              </div>
            </div>

            {/* Fiche Sécurité */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-800 space-y-1">
                <span className="text-gray-500 dark:text-gray-400">Dernière connexion :</span>
                <p className="font-bold text-gray-900 dark:text-white">
                  {formatDateTimeSafe(
                    selectedUserActivity.user.lastLoginAt,
                    'Aucune connexion enregistrée'
                  )}
                </p>
                <span className="text-[11px] text-gray-500 font-mono block">
                  Dernière IP : {selectedUserActivity.user.lastLoginIp || 'N/A'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-800 space-y-1">
                <span className="text-gray-500 dark:text-gray-400">Authentification 2FA :</span>
                <p className="font-bold text-gray-900 dark:text-white">
                  {selectedUserActivity.user.twoFactorEnabled ? 'Activée (Sécurisé)' : 'Non configurée'}
                </p>
                {selectedUserActivity.user.twoFactorEnabled && (
                  <button
                    type="button"
                    onClick={() => handleReset2FA(selectedUserActivity.user)}
                    className="mt-1 text-[11px] text-rose-500 hover:underline block"
                  >
                    Réinitialiser la 2FA (perte de téléphone)
                  </button>
                )}
              </div>
            </div>

            {/* Actions Rapides */}
            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleRevokeSessions(selectedUserActivity.user)}
                startIcon={<LogOut className="w-3.5 h-3.5" />}
                className="w-full sm:w-auto justify-center"
              >
                Invalider toutes les sessions actives
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => openResetPasswordModal(selectedUserActivity.user)}
                startIcon={<KeyRound className="w-3.5 h-3.5" />}
                className="w-full sm:w-auto justify-center"
              >
                Réinitialiser le mot de passe
              </Button>
            </div>

            {/* Journal des actions récentes */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
                Historique des Actions Récentes ({(selectedUserActivity.logs || []).length})
              </h4>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 divide-y divide-gray-200 dark:divide-gray-800 max-h-56 overflow-y-auto text-xs">
                {(selectedUserActivity.logs || []).length > 0 ? (
                  (selectedUserActivity.logs || []).map((log) => (
                    <div key={log.id} className="p-2.5 flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-gray-900 dark:text-white">{log.action}</span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400 block">
                          Cible : {log.targetLabel || log.targetEntity}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-gray-500">
                          {new Date(log.createdAt).toLocaleString('fr-FR')}
                        </span>
                        {log.ipAddress && (
                          <span className="text-[10px] text-gray-400 font-mono block">IP: {log.ipAddress}</span>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="p-4 text-center text-xs text-gray-500">Aucun log récent pour cet utilisateur.</p>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-gray-800 flex justify-end">
              <Button size="sm" variant="outline" onClick={() => setSelectedUserActivity(null)}>
                Fermer
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
