'use client';

import React, { useEffect, useState } from 'react';
import { PlatformPageHeader } from '@/modules/platform/components/PlatformPageHeader';
import ComponentCard from '@/components/common/ComponentCard';
import Button from '@/components/ui/button/Button';
import Badge from '@/components/ui/badge/Badge';
import { LoadingBlock, useActionFeedback } from '@/shared/components/feedback';
import { Table, TableHeader, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { Select2 } from '@/components/ui/Select2';
import { platformApi } from '@/modules/platform/services/platformApi.service';
import type { PlatformAssistanceSessionItem, PlatformTenant } from '@/modules/platform/types/platform.types';
import { TokenStorageService } from '@/modules/auth/services/tokenStorage.service';
import { useAuthStore } from '@/modules/auth/store/authStore';
import {
  ShieldAlert,
  LogIn,
  XCircle,
  Clock,
  Building,
  Ticket,
  FileText,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Radio,
} from 'lucide-react';

export default function PlatformAssistancePage() {
  const { confirm, showResult } = useActionFeedback();
  const [sessions, setSessions] = useState<PlatformAssistanceSessionItem[]>([]);
  const [tenants, setTenants] = useState<PlatformTenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Form State
  const [tenantId, setTenantId] = useState('');
  const [ticketRef, setTicketRef] = useState('');
  const [justification, setJustification] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [sessionsRes, tenantsRes] = await Promise.all([
        platformApi.getAssistanceSessions(),
        platformApi.getTenants({ limit: 100 }),
      ]);
      setSessions(sessionsRes);
      setTenants(tenantsRes.items);
      if (tenantsRes.items.length > 0 && !tenantId) {
        setTenantId(tenantsRes.items[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des sessions');
    } finally {
      setLoading(false);
    }
  };

  const [fromEntrepriseNotice, setFromEntrepriseNotice] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('from') === 'entreprise') {
        setFromEntrepriseNotice(true);
      }
    }
    loadData();
  }, []);

  const handleInitiate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId || !ticketRef.trim() || !justification.trim()) {
      await showResult({
        variant: 'error',
        title: 'Champs obligatoires',
        message: 'Veuillez remplir tous les champs obligatoires (organisation, ticket et justification).',
      });
      return;
    }

    try {
      setSubmitting(true);
      const res = await platformApi.initiateAssistance({
        tenantId,
        ticketRef: ticketRef.trim(),
        justification: justification.trim(),
        durationMinutes,
      });
      setFeedback(
        `${res.message} Vous pouvez maintenant cliquer sur « Se connecter à l'espace » pour basculer directement sur le dossier client.`
      );
      setTicketRef('');
      setJustification('');
      await loadData();
    } catch (err: any) {
      await showResult({
        variant: 'error',
        title: "Erreur d'initiation",
        message: err?.message || "Impossible d'initier la session d'assistance.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinSession = (session: PlatformAssistanceSessionItem) => {
    if (!session.sessionToken) {
      void showResult({
        variant: 'error',
        title: 'Jeton indisponible',
        message: "Le jeton de session n'est plus disponible. Veuillez révoquer puis initier une nouvelle session.",
      });
      return;
    }

    const tokenStorage = new TokenStorageService();
    const currentAccess = tokenStorage.getAccessToken();
    const currentRefresh = tokenStorage.getRefreshToken();
    const currentUser = useAuthStore.getState().user || tokenStorage.getStoredUser();
    const targetTenant = tenants.find((t) => t.id === session.tenantId);
    const isCabinetTarget = targetTenant?.type === 'cabinet';

    // 1. Sauvegarder les identifiants Super Admin en sessionStorage
    if (currentAccess) {
      sessionStorage.setItem('nexera_superadmin_access_backup', currentAccess);
      if (currentRefresh) sessionStorage.setItem('nexera_superadmin_refresh_backup', currentRefresh);
      if (currentUser) sessionStorage.setItem('nexera_superadmin_user_backup', JSON.stringify(currentUser));
      sessionStorage.setItem(
        'nexera_assistance_info',
        JSON.stringify({
          ticketRef: session.ticketRef,
          tenantName: session.tenantName || targetTenant?.name || session.tenantId,
          tenantType: isCabinetTarget ? 'cabinet' : 'company',
          sessionId: session.id,
        })
      );
    }

    // 2. Mettre en place le token JIT d'assistance dans le stockage actif
    tokenStorage.setTokens({
      accessToken: session.sessionToken,
      refreshToken: currentRefresh || session.sessionToken,
      expiresAt: new Date(session.expiresAt).getTime(),
    });

    // 3. Mettre à jour l'utilisateur actif dans localStorage + authStore avec le bon espace (entreprise ou cabinet)
    const actingUser = {
      id: currentUser?.id || session.adminUserId || 'superadmin',
      email: currentUser?.email || session.adminEmail,
      firstName: currentUser?.firstName || 'Support',
      lastName: currentUser?.lastName || 'Plateforme',
      tenantId: session.tenantId,
      tenantType: (isCabinetTarget ? 'cabinet' : 'company') as 'cabinet' | 'company',
      role: 'SUPER_ADMIN' as any,
      roles: ['SUPER_ADMIN', 'PLATFORM_SUPPORT'],
      permissions: ['*'],
      workspace: (isCabinetTarget ? 'cabinet' : 'entreprise') as any,
      isSuperAdmin: true,
    };
    tokenStorage.setStoredUser(actingUser);
    useAuthStore.getState().setUser(actingUser);

    // 4. Rediriger directement vers l'espace de travail de l'entreprise ou du cabinet
    window.location.href = isCabinetTarget ? '/cabinet' : '/';
  };

  const handleRevoke = async (session: PlatformAssistanceSessionItem) => {
    const ok = await confirm({
      title: 'Révoquer la session ?',
      message: `Confirmez-vous la révocation immédiate de la session ${session.ticketRef} ?`,
      confirmLabel: 'Révoquer',
      variant: 'danger',
    });
    if (!ok) {
      return;
    }

    try {
      const res = await platformApi.revokeAssistance(session.id);
      setFeedback(res.message);
      await loadData();
    } catch (err: any) {
      await showResult({
        variant: 'error',
        title: 'Révocation impossible',
        message: err?.message || 'Impossible de révoquer cette session.',
      });
    }
  };

  const activeSessions = sessions.filter((s) => s.status === 'ACTIVE');
  const pastSessions = sessions.filter((s) => s.status !== 'ACTIVE');

  return (
    <div className="space-y-6">
      <PlatformPageHeader
        pageTitle="Assistance Contrôlée & Support JIT (Just-In-Time)"
        heading="Sessions d'Assistance Contrôlée (Entreprises & Cabinets)"
        description="Ouvrez une session d'assistance éphémère (15 à 60 min) dans l'espace d'une entreprise ou d'un cabinet avec ticket et justification obligatoires."
        guidance="Étape 1 : Sélectionnez l'organisation (Entreprise ou Cabinet), saisissez la référence du ticket et le motif. Étape 2 : Cliquez sur « Se connecter à l'espace » pour intervenir, puis révoquez la session dès la résolution."
        icon={<ShieldAlert className="w-5 h-5" />}
        actions={
          <Button
            size="sm"
            variant="primary"
            onClick={loadData}
            disabled={loading}
            startIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Actualiser
          </Button>
        }
      />

      {fromEntrepriseNotice && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs sm:text-sm text-amber-900 dark:text-amber-200 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Sélection d&apos;organisation requise :</strong> votre compte Super Administrateur n&apos;est rattaché à aucune entreprise propre. Choisissez une entreprise ou un cabinet ci-dessous pour ouvrir une session d&apos;assistance JIT sécurisée et accéder à son espace.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFromEntrepriseNotice(false)}
            className="font-bold text-amber-700 hover:text-amber-900 dark:text-amber-300"
          >
            &times;
          </button>
        </div>
      )}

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

      {/* Grid: Formulaire d'initiation + Sessions en cours */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulaire (1 colonne) */}
        <div className="lg:col-span-1">
          <ComponentCard
            title="Démarrer une Intervention"
            desc="Traçabilité obligatoire conforme OWASP & RGPD avec jeton JIT éphémère."
          >
            <form onSubmit={handleInitiate} className="space-y-4 pt-2">
              <div>
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 block mb-1.5">
                  Organisation cible (Entreprise ou Cabinet) * :
                </label>
                <Select2
                  required
                  searchable
                  placeholder="Sélectionner une entreprise ou un cabinet..."
                  value={tenantId}
                  onValueChange={(val) => setTenantId(val)}
                  options={tenants.map((t) => ({
                    value: t.id,
                    label: `${t.name} (${t.type === 'cabinet' ? 'Cabinet' : 'Entreprise'})`,
                  }))}
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 block mb-1.5">
                  Réf. Ticket Support * :
                </label>
                <input
                  type="text"
                  required
                  value={ticketRef}
                  onChange={(e) => setTicketRef(e.target.value)}
                  placeholder="Ex: TICK-1024, INC-89"
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 block mb-1.5">
                  Durée autorisée * :
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[15, 30, 60].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDurationMinutes(d)}
                      className={`py-1.5 rounded-lg border text-center font-bold text-xs transition ${
                        durationMinutes === d
                          ? 'bg-brand-500 border-brand-500 text-white shadow-sm'
                          : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                    >
                      {d} min
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 block mb-1.5">
                  Justification détaillée de l&apos;intervention * :
                </label>
                <textarea
                  required
                  rows={3}
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  placeholder="Ex: Demande client suite à anomalie d'affichage des écritures de clôture..."
                  className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              <div className="pt-2">
                <Button
                  size="md"
                  variant="primary"
                  type="submit"
                  disabled={submitting}
                  className="w-full justify-center"
                  startIcon={<ShieldAlert className="w-4 h-4" />}
                >
                  {submitting ? 'Validation...' : 'Autoriser & Ouvrir la session'}
                </Button>
              </div>
            </form>
          </ComponentCard>
        </div>

        {/* Sessions Actives & Historique (2 colonnes) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Sessions */}
          <ComponentCard
            title={`Sessions en Cours d'Activité (${activeSessions.length})`}
            desc="Sessions avec jetons temporaires actifs permettant le basculement contextuel direct."
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={loadData}
                disabled={loading}
                startIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
              >
                Actualiser
              </Button>
            }
          >
            {loading ? (
              <LoadingBlock bare size="md" label="Chargement en cours" />
            ) : activeSessions.length === 0 ? (
              <p className="py-8 text-center text-xs text-gray-500">
                Aucune session d&apos;assistance active pour le moment.
              </p>
            ) : (
              <div className="space-y-3 pt-2">
                {activeSessions.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl border border-amber-500/40 bg-amber-500/5 dark:bg-amber-950/20 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900 dark:text-white text-sm">
                          {s.tenantName || s.tenantId}
                        </span>
                        <Badge variant="light" color="primary" size="sm">
                          {s.ticketRef}
                        </Badge>
                      </div>
                      <p className="text-gray-700 dark:text-gray-300 italic text-xs">
                        « {s.justification} »
                      </p>
                      <p className="text-gray-500 text-[11px]">
                        Initié par {s.adminEmail} • Expire à {new Date(s.expiresAt).toLocaleTimeString('fr-FR')}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 w-full md:w-auto shrink-0">
                      <div className="text-left md:text-right mr-1">
                        <span className="text-sm font-mono font-bold text-amber-600 dark:text-amber-400 block">
                          ~{s.remainingMinutes} min
                        </span>
                        <span className="text-[10px] text-gray-400">restantes</span>
                      </div>

                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleJoinSession(s)}
                        startIcon={<LogIn className="w-3.5 h-3.5" />}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white w-full sm:w-auto justify-center"
                      >
                        Se connecter à l&apos;espace
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleRevoke(s)}
                        startIcon={<XCircle className="w-3.5 h-3.5" />}
                        className="border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 w-full sm:w-auto justify-center"
                      >
                        Révoquer
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ComponentCard>

          {/* Past Sessions Table */}
          <ComponentCard
            title="Historique des Interventions Récentes"
            desc="Journal chronologique des sessions révoquées et expirées."
          >
            <div className="mt-2 overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
              <Table>
                <TableHeader className="bg-gray-50 dark:bg-gray-900/60 border-b border-gray-200 dark:border-gray-800">
                  <TableRow>
                    <TableCell isHeader className="py-2.5 px-3 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                      Date
                    </TableCell>
                    <TableCell isHeader className="py-2.5 px-3 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                      Entreprise
                    </TableCell>
                    <TableCell isHeader className="py-2.5 px-3 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                      Ticket
                    </TableCell>
                    <TableCell isHeader className="py-2.5 px-3 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                      Opérateur
                    </TableCell>
                    <TableCell isHeader className="py-2.5 px-3 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                      Statut
                    </TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {pastSessions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="py-6 text-center text-xs text-gray-500">
                        Aucun historique passé.
                      </TableCell>
                    </TableRow>
                  ) : (
                    pastSessions.map((s) => (
                      <TableRow key={s.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 text-xs">
                        <TableCell className="py-2 px-3 text-gray-500 font-mono">
                          {new Date(s.startedAt).toLocaleDateString('fr-FR')}{' '}
                          {new Date(s.startedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </TableCell>
                        <TableCell className="py-2 px-3 font-semibold text-gray-900 dark:text-white">
                          {s.tenantName || s.tenantId}
                        </TableCell>
                        <TableCell className="py-2 px-3 font-mono text-brand-600 dark:text-brand-400">
                          {s.ticketRef}
                        </TableCell>
                        <TableCell className="py-2 px-3 text-gray-600 dark:text-gray-400">
                          {s.adminEmail}
                        </TableCell>
                        <TableCell className="py-2 px-3">
                          {s.status === 'REVOKED' ? (
                            <Badge variant="light" color="error" size="sm">
                              Révoquée
                            </Badge>
                          ) : (
                            <Badge variant="light" color="light" size="sm">
                              Expirée
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </ComponentCard>
        </div>
      </div>
    </div>
  );
}
