'use client';

import React, { useEffect, useState } from 'react';
import { PlatformPageHeader } from '@/modules/platform/components/PlatformPageHeader';
import ComponentCard from '@/components/common/ComponentCard';
import Badge from '@/components/ui/badge/Badge';
import Button from '@/components/ui/button/Button';
import { Modal } from '@/components/ui/modal';
import { useActionFeedback } from '@/shared/components/feedback';
import { Table, TableHeader, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { Select2 } from '@/components/ui/Select2';
import { platformApi } from '@/modules/platform/services/platformApi.service';
import type {
  PlatformHealthStatus,
  PlatformIncidentItem,
  PlatformCronItem,
  PlatformExternalServiceItem,
  PlatformBackupStatus,
  PlatformBroadcastItem,
  PlatformMaintenanceStatus,
} from '@/modules/platform/types/platform.types';
import {
  Activity,
  AlertTriangle,
  Clock,
  Database,
  Megaphone,
  PlusCircle,
  RefreshCw,
  Server,
  ShieldAlert,
  Trash2,
  Power,
} from 'lucide-react';

function formatDateTimeSafe(dateVal: any, fallback = '—') {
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

export default function PlatformMonitoringPage() {
  const { confirm, showResult } = useActionFeedback();
  const [activeTab, setActiveTab] = useState<'health' | 'crons_backups' | 'maintenance_broadcast'>('health');

  // Tab 1: Health & Incidents
  const [health, setHealth] = useState<PlatformHealthStatus | null>(null);
  const [incidents, setIncidents] = useState<PlatformIncidentItem[]>([]);
  const [services, setServices] = useState<PlatformExternalServiceItem[]>([]);

  // Tab 2: Crons & Backups
  const [crons, setCrons] = useState<PlatformCronItem[]>([]);
  const [runningCronId, setRunningCronId] = useState<string | null>(null);
  const [backups, setBackups] = useState<PlatformBackupStatus | null>(null);
  const [triggeringBackup, setTriggeringBackup] = useState(false);

  // Tab 3: Maintenance & Broadcast
  const [maintenance, setMaintenance] = useState<PlatformMaintenanceStatus | null>(null);
  const [maintenanceMsg, setMaintenanceMsg] = useState('');
  const [savingMaintenance, setSavingMaintenance] = useState(false);
  const [broadcasts, setBroadcasts] = useState<PlatformBroadcastItem[]>([]);
  const [newBroadcastTitle, setNewBroadcastTitle] = useState('');
  const [newBroadcastMessage, setNewBroadcastMessage] = useState('');
  const [newBroadcastType, setNewBroadcastType] = useState<'INFO' | 'WARNING' | 'ALERT'>('INFO');
  const [creatingBroadcast, setCreatingBroadcast] = useState(false);

  // Modals & General
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showIncidentModal, setShowIncidentModal] = useState(false);
  const [incidentTitle, setIncidentTitle] = useState('');
  const [incidentSeverity, setIncidentSeverity] = useState('MEDIUM');
  const [incidentService, setIncidentService] = useState('API');
  const [incidentDesc, setIncidentDesc] = useState('');
  const [submittingIncident, setSubmittingIncident] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      setError(null);
      const [hRes, incRes, srvRes, crnRes, bkpRes, mntRes, bcastRes] = await Promise.allSettled([
        platformApi.getHealth(),
        platformApi.getIncidents(),
        platformApi.getExternalServices(),
        platformApi.getCrons(),
        platformApi.getBackups(),
        platformApi.getMaintenanceStatus(),
        platformApi.listBroadcasts(),
      ]);

      if (hRes.status === 'fulfilled') setHealth(hRes.value);
      if (incRes.status === 'fulfilled') setIncidents(incRes.value);
      if (srvRes.status === 'fulfilled') setServices(srvRes.value);
      if (crnRes.status === 'fulfilled') setCrons(crnRes.value);
      if (bkpRes.status === 'fulfilled') setBackups(bkpRes.value);
      if (mntRes.status === 'fulfilled') {
        setMaintenance(mntRes.value);
        setMaintenanceMsg(mntRes.value?.message || '');
      }
      if (bcastRes.status === 'fulfilled') setBroadcasts(bcastRes.value);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des métriques');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentTitle.trim() || !incidentDesc.trim()) return;

    try {
      setSubmittingIncident(true);
      await platformApi.createIncident({
        title: incidentTitle.trim(),
        severity: incidentSeverity,
        impactedService: incidentService,
        description: incidentDesc.trim(),
      });
      setShowIncidentModal(false);
      setIncidentTitle('');
      setIncidentDesc('');
      const updatedInc = await platformApi.getIncidents();
      setIncidents(updatedInc);
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Erreur', message: err?.message || "Impossible de créer l'incident." });
    } finally {
      setSubmittingIncident(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await platformApi.updateIncident(id, { status });
      const updatedInc = await platformApi.getIncidents();
      setIncidents(updatedInc);
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Mise à jour impossible', message: err?.message || "Impossible de mettre à jour l'incident." });
    }
  };

  const handleRunCron = async (cron: PlatformCronItem) => {
    try {
      setRunningCronId(cron.id);
      const res = await platformApi.runCron(cron.id);
      const updatedCrons = await platformApi.getCrons();
      setCrons(updatedCrons);
      await showResult({
        variant: res.success ? 'success' : 'error',
        title: res.success ? `Tâche exécutée (${res.durationMs} ms)` : 'Échec de la tâche',
        message: res.summary,
      });
    } catch (err: any) {
      await showResult({
        variant: 'error',
        title: 'Exécution impossible',
        message: err?.message || 'Impossible de lancer cette tâche.',
      });
    } finally {
      setRunningCronId(null);
    }
  };

  const handleTriggerBackup = async () => {
    try {
      setTriggeringBackup(true);
      const res = await platformApi.triggerBackup();
      const updatedBkp = await platformApi.getBackups();
      setBackups(updatedBkp);
      await showResult({ variant: 'success', title: 'Instantané déclenché', message: `Instantané déclenché avec succès (ID : ${res.backup.id}).` });
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Déclenchement impossible', message: err?.message || "Impossible de déclencher l'instantané." });
    } finally {
      setTriggeringBackup(false);
    }
  };

  const handleToggleMaintenance = async () => {
    if (!maintenance) return;
    const nextState = !maintenance.enabled;
    const ok = await confirm({
      title: nextState ? 'Activer le mode maintenance ?' : 'Désactiver le mode maintenance ?',
      message: nextState
        ? "Les utilisateurs réguliers ne pourront plus se connecter à l'ERP tant que la maintenance est active."
        : "Rétablir immédiatement l'accès général à l'ERP pour tous les utilisateurs ?",
      confirmLabel: nextState ? 'Activer la maintenance' : 'Rétablir l’accès',
      variant: nextState ? 'danger' : 'default',
    });
    if (!ok) return;

    try {
      setSavingMaintenance(true);
      const res = await platformApi.updateMaintenanceStatus({
        enabled: nextState,
        message: maintenanceMsg || undefined,
      });
      setMaintenance(res.maintenance);
      await showResult({
        variant: 'success',
        title: nextState ? 'Mode maintenance activé' : 'Mode maintenance désactivé',
        message: nextState ? "L'ERP est maintenant en maintenance." : "L'accès général à l'ERP est rétabli.",
      });
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Action impossible', message: err?.message || 'Erreur lors du changement de mode maintenance.' });
    } finally {
      setSavingMaintenance(false);
    }
  };

  const handleSaveMaintenanceMsg = async () => {
    if (!maintenance) return;
    try {
      setSavingMaintenance(true);
      const res = await platformApi.updateMaintenanceStatus({
        enabled: maintenance.enabled,
        message: maintenanceMsg,
      });
      setMaintenance(res.maintenance);
      await showResult({ variant: 'success', title: 'Message enregistré', message: 'Le message de maintenance a été mis à jour.' });
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Erreur', message: err?.message || 'Impossible de mettre à jour le message.' });
    } finally {
      setSavingMaintenance(false);
    }
  };

  const handleCreateBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBroadcastTitle.trim() || !newBroadcastMessage.trim()) return;

    try {
      setCreatingBroadcast(true);
      await platformApi.createBroadcast({
        title: newBroadcastTitle.trim(),
        message: newBroadcastMessage.trim(),
        type: newBroadcastType,
        isActive: true,
      });
      setNewBroadcastTitle('');
      setNewBroadcastMessage('');
      const updated = await platformApi.listBroadcasts();
      setBroadcasts(updated);
      await showResult({
        variant: 'success',
        title: 'Annonce publiée',
        message: 'Le message de diffusion globale est actif sur l’ensemble de l’ERP.',
      });
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Publication impossible', message: err?.message || 'Impossible de publier ce message.' });
    } finally {
      setCreatingBroadcast(false);
    }
  };

  const handleToggleBroadcast = async (id: string, currentState: boolean) => {
    try {
      await platformApi.toggleBroadcast(id, !currentState);
      const updated = await platformApi.listBroadcasts();
      setBroadcasts(updated);
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Erreur', message: err?.message || 'Impossible de modifier ce message.' });
    }
  };

  const handleDeleteBroadcast = async (id: string) => {
    const ok = await confirm({
      title: 'Supprimer ce message ?',
      message: 'Ce message diffusé sera définitivement supprimé.',
      confirmLabel: 'Supprimer',
      variant: 'danger',
    });
    if (!ok) return;
    try {
      await platformApi.deleteBroadcast(id);
      setBroadcasts(broadcasts.filter((b) => b.id !== id));
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Suppression impossible', message: err?.message || 'Impossible de supprimer ce message.' });
    }
  };

  return (
    <div className="space-y-6">
      <PlatformPageHeader
        pageTitle="Supervision Technique & Opérations"
        heading="Santé Système, Incidents, Crons & Maintenance"
        description="Surveillez la latence PostgreSQL, Brevo et le runtime, exécutez les crons, déclenchez des sauvegardes ou diffusez des annonces globales."
        guidance="Avant d'activer le Mode Maintenance (onglet 3), publiez d'abord une Diffusion Globale pour prévenir les entreprises et cabinets connectés."
        icon={<Activity className="w-5 h-5" />}
        actions={
          <>
            {maintenance?.enabled && (
              <Badge color="error" variant="solid" size="sm">
                <Power className="w-3.5 h-3.5 mr-1" />
                MAINTENANCE ACTIVE
              </Badge>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowIncidentModal(true)}
              className="text-rose-600 border-rose-300 hover:bg-rose-50 dark:text-rose-400"
              startIcon={<AlertTriangle className="w-3.5 h-3.5" />}
            >
              Déclarer un Incident
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={loadAll}
              disabled={loading}
              startIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              {loading ? 'Chargement...' : 'Actualiser'}
            </Button>
          </>
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-800 dark:text-rose-300">
          <strong>Erreur :</strong> {error}
        </div>
      )}

      {/* Tabs Styled as TailAdmin / Nexera Pill Tabs */}
      <div className="flex overflow-x-auto no-scrollbar border-b border-gray-200 dark:border-gray-800 gap-4 sm:gap-6 text-xs sm:text-sm font-medium whitespace-nowrap">
        <button
          type="button"
          onClick={() => setActiveTab('health')}
          className={`pb-3 transition border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'health'
              ? 'border-brand-500 text-brand-500 dark:text-brand-400 font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
          }`}
        >
          <Activity className="w-4 h-4" />
          Diagnostic Système & Incidents
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('crons_backups')}
          className={`pb-3 transition border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'crons_backups'
              ? 'border-brand-500 text-brand-500 dark:text-brand-400 font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
          }`}
        >
          <Clock className="w-4 h-4" />
          Tâches de Fond (Crons) & Sauvegardes
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('maintenance_broadcast')}
          className={`pb-3 transition border-b-2 flex items-center gap-2 shrink-0 ${
            activeTab === 'maintenance_broadcast'
              ? 'border-brand-500 text-brand-500 dark:text-brand-400 font-semibold'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
          }`}
        >
          <Megaphone className="w-4 h-4" />
          Mode Maintenance & Diffusion Globale
        </button>
      </div>

      {/* TAB 1: SYSTEM HEALTH & INCIDENTS */}
      {activeTab === 'health' && (
        <div className="space-y-6">
          {/* Telemetry ComponentCards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Database Card */}
            <ComponentCard
              title="PostgreSQL Neon (Cloud)"
              desc="Moteur transactionnel multi-tenant"
            >
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold font-mono text-gray-800 dark:text-white">
                  {health?.database.latencyMs ?? '—'}{' '}
                  <span className="text-xs font-normal text-gray-500 dark:text-gray-400">ms latence</span>
                </span>
                <Badge
                  color={health?.database.status === 'HEALTHY' ? 'success' : 'error'}
                  variant="light"
                  size="sm"
                >
                  {health?.database.status || 'OK'}
                </Badge>
              </div>
              <div className="pt-3 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400 space-y-1">
                <div>Isolation : <strong className="text-brand-500 font-medium">Strict Tenant Partitioning</strong></div>
                <div>Moteur : <strong className="text-gray-700 dark:text-gray-200">Neon Cloud Serverless</strong></div>
              </div>
            </ComponentCard>

            {/* Server Runtime Card */}
            <ComponentCard
              title="Serveur Applicatif NestJS"
              desc="Runtime & Processus d'arrière-plan"
            >
              <div className="flex items-center justify-between">
                <span className="text-3xl font-bold font-mono text-gray-800 dark:text-white">
                  {health?.process.memory.rssMb ?? '—'}{' '}
                  <span className="text-xs font-normal text-gray-500 dark:text-gray-400">MB RAM</span>
                </span>
                <Badge color="primary" variant="light" size="sm">
                  {health?.process.nodeVersion || 'Node.js'}
                </Badge>
              </div>
              <div className="pt-3 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400 space-y-1">
                <div>Uptime : <strong className="text-gray-700 dark:text-gray-200">{health?.process.uptimeFormatted ?? '—'}</strong></div>
                <div>Heap actif : <strong className="text-gray-700 dark:text-gray-200">{health?.process.memory.heapUsedMb ?? '—'} MB</strong></div>
              </div>
            </ComponentCard>

            {/* Third-party & Security Card */}
            <ComponentCard
              title="Services Tiers & Sécurité"
              desc="Intégrations & conformité"
            >
              <div className="flex items-center justify-between">
                <span className="text-base font-semibold text-gray-800 dark:text-white">
                  Brevo HTTPS Transactionnel
                </span>
                <Badge color="success" variant="light" size="sm">
                  Opérationnel
                </Badge>
              </div>
              <div className="pt-3 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400 space-y-1">
                <div>Audit Trail : <strong className="text-success-600 dark:text-success-400">Append-Only Inaltérable</strong></div>
                <div>Sessions JIT : <strong className="text-brand-500">Éphémères (60 min max)</strong></div>
              </div>
            </ComponentCard>
          </div>

          {/* External Services ComponentCard */}
          <ComponentCard
            title="Disponibilité des Composants & Services Dépendants"
            desc="Sonde de latence et état de fonctionnement en temps réel"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {services.map((srv, idx) => {
                const srvName = srv.name || (srv as any).service || `Service ${idx + 1}`;
                const srvKey = srv.id || srv.name || (srv as any).service || `srv-${idx}`;
                const isOperational = srv.status === 'OPERATIONAL' || srv.status === 'ONLINE';
                return (
                  <div
                    key={srvKey}
                    className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-800 dark:text-white">{srvName}</span>
                      <Badge
                        color={isOperational ? 'success' : 'warning'}
                        variant="light"
                        size="sm"
                      >
                        {isOperational ? 'Opérationnel' : srv.status}
                      </Badge>
                    </div>
                    <div className="text-gray-500 dark:text-gray-400 text-xs">{srv.details}</div>
                    <div className="text-[11px] font-mono text-gray-400">
                      Latence : {srv.latencyMs} ms
                    </div>
                  </div>
                );
              })}
            </div>
          </ComponentCard>

          {/* Incidents ComponentCard */}
          <ComponentCard
            title="Centre d'Incidents Plateforme"
            desc="Journal officiel des perturbations et interventions techniques"
          >
            {incidents.length === 0 ? (
              <div className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                Aucun incident déclaré. Tous les systèmes fonctionnent nominalement.
              </div>
            ) : (
              <div className="space-y-3">
                {incidents.map((inc) => (
                  <div
                    key={inc.id}
                    className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-white/[0.02] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge
                          color={inc.severity === 'CRITICAL' ? 'error' : inc.severity === 'HIGH' ? 'warning' : 'primary'}
                          variant="solid"
                          size="sm"
                        >
                          {inc.severity}
                        </Badge>
                        <h4 className="font-semibold text-gray-900 dark:text-white text-sm">{inc.title}</h4>
                        <span className="text-[11px] font-mono text-gray-400">[{inc.impactedService}]</span>
                      </div>
                      <p className="text-gray-600 dark:text-gray-300 mt-1">{inc.description}</p>
                      <p className="text-[11px] text-gray-400 mt-1">
                        Déclaré le {formatDateTimeSafe(inc.createdAt)}
                        {inc.resolvedAt && (
                          <span className="text-success-600 dark:text-success-400 font-semibold ml-2">
                            • Résolu le {formatDateTimeSafe(inc.resolvedAt)}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0">
                      <span className="text-gray-500 text-xs shrink-0">Statut :</span>
                      <div className="w-full sm:w-36">
                        <Select2
                          value={inc.status}
                          onValueChange={(val) => handleUpdateStatus(inc.id, val)}
                        >
                          <option value="INVESTIGATING">Investigation</option>
                          <option value="IDENTIFIED">Identifié</option>
                          <option value="MONITORING">Surveillance</option>
                          <option value="RESOLVED">Résolu</option>
                        </Select2>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ComponentCard>
        </div>
      )}

      {/* TAB 2: CRONS & BACKUPS */}
      {activeTab === 'crons_backups' && (
        <div className="space-y-6">
          {/* Crons ComponentCard */}
          <ComponentCard
            title="Supervision des Tâches Programmées (Crons)"
            desc="Traitements récurrents d'arrière-plan exécutés automatiquement"
          >
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="border-b border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-500 dark:text-gray-400">
                  <TableRow>
                    <TableCell isHeader className="py-3 px-4">Tâche (Cron Job)</TableCell>
                    <TableCell isHeader className="py-3 px-4">Fréquence</TableCell>
                    <TableCell isHeader className="py-3 px-4">Dernière Exécution</TableCell>
                    <TableCell isHeader className="py-3 px-4">Dernier Statut</TableCell>
                    <TableCell isHeader className="py-3 px-4 text-right">Action</TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs text-gray-700 dark:text-gray-300">
                  {crons.map((cron) => {
                    const statusStr = String(cron.lastStatus || 'NEVER_RUN');
                    const statusColor =
                      statusStr === 'SUCCESS' || statusStr === 'ACTIVE'
                        ? 'success'
                        : statusStr === 'FAILED'
                          ? 'error'
                          : 'light';
                    const statusLabel =
                      statusStr === 'NEVER_RUN'
                        ? 'Jamais exécutée'
                        : statusStr === 'SUCCESS'
                          ? 'Succès'
                          : statusStr === 'FAILED'
                            ? 'Échec'
                            : statusStr;

                    return (
                      <TableRow key={cron.id} className="hover:bg-gray-50/50 dark:hover:bg-white/[0.02]">
                        <TableCell className="py-3.5 px-4">
                          <span className="font-semibold text-gray-900 dark:text-white block">{cron.name}</span>
                          <span className="text-[11px] text-gray-500 dark:text-gray-400 block">{cron.description}</span>
                          {cron.lastSummary && (
                            <span className="text-[11px] text-brand-600 dark:text-brand-400 block mt-0.5">
                              Résultat : {cron.lastSummary}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="py-3.5 px-4 font-mono text-[11px] text-brand-500">
                          {cron.schedule}
                        </TableCell>
                        <TableCell className="py-3.5 px-4 text-gray-500 dark:text-gray-400">
                          <div>{formatDateTimeSafe(cron.lastRunAt || (cron as any).lastRun, 'Jamais exécutée')}</div>
                          {typeof cron.lastDurationMs === 'number' && (
                            <div className="text-[10px] font-mono text-gray-400">
                              Durée : {cron.lastDurationMs} ms{cron.triggeredBy ? ` • ${cron.triggeredBy}` : ''}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="py-3.5 px-4">
                          <Badge color={statusColor} variant="light" size="sm">
                            {statusLabel}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleRunCron(cron)}
                            disabled={runningCronId === cron.id}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition shadow-theme-xs"
                          >
                            {runningCronId === cron.id ? 'Exécution...' : 'Exécuter'}
                          </button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </ComponentCard>

          {/* Backups ComponentCard */}
          <ComponentCard
            title="Sauvegardes & Restauration PostgreSQL Neon"
            desc="Snapshots automatiques quotidiens et instantanés manuels"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-gray-100 dark:border-gray-800">
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Politique de rétention Point-in-Time Recovery (PITR) avec snapshots PostgreSQL décentralisés.
              </div>
              <Button
                size="sm"
                variant="primary"
                onClick={handleTriggerBackup}
                disabled={triggeringBackup}
                className="w-full sm:w-auto justify-center"
              >
                <Database className="w-4 h-4 mr-1.5" />
                {triggeringBackup ? 'Création de l’instantané...' : 'Déclencher un instantané maintenant'}
              </Button>
            </div>

            {backups && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02]">
                  <span className="text-gray-500 dark:text-gray-400">Dernier snapshot automatique :</span>
                  <p className="font-semibold text-gray-800 dark:text-white mt-1">
                    {formatDateTimeSafe(backups.lastBackupAt, 'Non disponible')}
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02]">
                  <span className="text-gray-500 dark:text-gray-400">Politique de rétention :</span>
                  <p className="font-semibold text-gray-800 dark:text-white mt-1">
                    {backups.retentionDays} jours d'historique (PITR)
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02]">
                  <span className="text-gray-500 dark:text-gray-400">Taille estimée des données :</span>
                  <p className="font-semibold text-gray-800 dark:text-white mt-1">{backups.sizeEstimateMb} Mo</p>
                </div>
              </div>
            )}

            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Historique des Instantanés Récents
              </h4>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                {backups?.history && backups.history.length > 0 ? (
                  backups.history.map((bk) => (
                    <div key={bk.id} className="p-3.5 flex items-center justify-between">
                      <div>
                        <span className="font-mono font-semibold text-gray-900 dark:text-white">{bk.id}</span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400 block mt-0.5">
                          Type : {bk.type || 'MANUAL_SNAPSHOT'}
                          {bk.sizeMb != null ? ` • Taille : ${bk.sizeMb} Mo` : ''}
                          {bk.triggeredBy ? ` • Par : ${bk.triggeredBy}` : ''}
                        </span>
                      </div>
                      <div className="text-right">
                        <Badge color="success" variant="light" size="sm">
                          {bk.status}
                        </Badge>
                        <span className="text-[11px] text-gray-400 block mt-1">
                          {formatDateTimeSafe((bk as any).createdAt || (bk as any).timestamp, 'Non daté')}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="p-4 text-center text-xs text-gray-500 dark:text-gray-400">
                    Aucun instantané enregistré.
                  </p>
                )}
              </div>
            </div>
          </ComponentCard>
        </div>
      )}

      {/* TAB 3: MAINTENANCE & BROADCAST */}
      {activeTab === 'maintenance_broadcast' && (
        <div className="space-y-6">
          {/* Maintenance Controller ComponentCard */}
          <ComponentCard
            title="Bascule en Mode Maintenance (Arrêt d'Urgence)"
            desc="Bloque immédiatement l'accès standard à Nexera ERP tout en autorisant les Super Administrateurs"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Statut actuel :</span>
                {maintenance?.enabled ? (
                  <Badge color="error" variant="solid" size="md">
                    Mode Maintenance ACTIF
                  </Badge>
                ) : (
                  <Badge color="success" variant="solid" size="md">
                    ERP En Ligne (Nominal)
                  </Badge>
                )}
              </div>

              <Button
                size="sm"
                variant={maintenance?.enabled ? 'primary' : 'outline'}
                onClick={handleToggleMaintenance}
                disabled={savingMaintenance}
                className={
                  maintenance?.enabled
                    ? 'bg-success-600 hover:bg-success-700 text-white'
                    : 'text-error-600 border-error-300 hover:bg-error-50 dark:text-error-400'
                }
              >
                <Power className="w-4 h-4 mr-1.5" />
                {maintenance?.enabled ? 'Désactiver le Mode Maintenance' : 'ACTIVER LE MODE MAINTENANCE'}
              </Button>
            </div>

            <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] space-y-3">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                Message explicatif diffusé aux utilisateurs déconnectés :
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={maintenanceMsg}
                  onChange={(e) => setMaintenanceMsg(e.target.value)}
                  placeholder="Ex: Mise à jour planifiée de la plateforme. Retour en ligne à 23h30..."
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSaveMaintenanceMsg}
                  disabled={savingMaintenance}
                  className="w-full sm:w-auto shrink-0 justify-center"
                >
                  Enregistrer
                </Button>
              </div>
            </div>
          </ComponentCard>

          {/* Broadcast Banners ComponentCard */}
          <ComponentCard
            title="Bannière d'Information Globale (Diffusion Plateforme)"
            desc="Diffusez instantanément une alerte, un rappel ou un avis technique en tête de tous les espaces clients"
          >
            {/* Create Broadcast Form */}
            <form onSubmit={handleCreateBroadcast} className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02] space-y-4 text-xs">
              <h4 className="font-semibold text-gray-800 dark:text-white">Diffuser une nouvelle annonce :</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="block font-medium text-gray-700 dark:text-gray-300">Titre de l'annonce <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Maintenance programmée ce soir à 23h00"
                    value={newBroadcastTitle}
                    onChange={(e) => setNewBroadcastTitle(e.target.value)}
                    className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block font-medium text-gray-700 dark:text-gray-300">Niveau d'alerte</label>
                  <Select2
                    value={newBroadcastType}
                    onValueChange={(val) => setNewBroadcastType(val as any)}
                  >
                    <option value="INFO">Information (Bleu)</option>
                    <option value="WARNING">Avertissement (Orange)</option>
                    <option value="ALERT">Alerte Critique (Rouge)</option>
                  </Select2>
                </div>
                <div className="flex items-end sm:col-span-1">
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={creatingBroadcast || !newBroadcastTitle.trim() || !newBroadcastMessage.trim()}
                    className="w-full justify-center"
                  >
                    <Megaphone className="w-4 h-4 mr-1.5" />
                    {creatingBroadcast ? 'Publication...' : 'Diffuser'}
                  </Button>
                </div>
                <div className="col-span-1 sm:col-span-2 lg:col-span-4 space-y-1">
                  <label className="block font-medium text-gray-700 dark:text-gray-300">Message détaillé <span className="text-rose-500">*</span></label>
                  <textarea
                    required
                    rows={2}
                    placeholder="Message clair et concis expliquant la situation..."
                    value={newBroadcastMessage}
                    onChange={(e) => setNewBroadcastMessage(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                </div>
              </div>
            </form>

            {/* Broadcasts List */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                Historique des Messages de Diffusion ({broadcasts.length})
              </h4>
              <div className="divide-y divide-gray-100 dark:divide-gray-800 rounded-xl border border-gray-200 dark:border-gray-800 text-xs">
                {broadcasts.length > 0 ? (
                  broadcasts.map((b) => (
                    <div key={b.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            color={b.type === 'ALERT' ? 'error' : b.type === 'WARNING' ? 'warning' : 'primary'}
                            variant="solid"
                            size="sm"
                          >
                            {b.type}
                          </Badge>
                          <h4 className="font-semibold text-gray-900 dark:text-white text-sm">{b.title}</h4>
                          <Badge
                            color={b.isActive ? 'success' : 'light'}
                            variant="light"
                            size="sm"
                          >
                            {b.isActive ? 'En cours de diffusion' : 'Inactif'}
                          </Badge>
                        </div>
                        <p className="text-gray-600 dark:text-gray-300 mt-1">{b.message}</p>
                        <span className="text-[11px] text-gray-400 block mt-1">
                          Créé le {formatDateTimeSafe(b.createdAt)}
                        </span>
                      </div>

                      <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-2 w-full sm:w-auto shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleToggleBroadcast(b.id, b.isActive)}
                          className="w-full sm:w-auto justify-center"
                        >
                          {b.isActive ? 'Suspendre' : 'Activer'}
                        </Button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBroadcast(b.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20 transition shadow-theme-xs"
                          title="Supprimer la diffusion"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="p-4 text-center text-xs text-gray-500 dark:text-gray-400">
                    Aucun message de diffusion enregistré.
                  </p>
                )}
              </div>
            </div>
          </ComponentCard>
        </div>
      )}

      {/* Shared Modal for New Incident */}
      <Modal isOpen={showIncidentModal} onClose={() => setShowIncidentModal(false)}>
        <form onSubmit={handleCreateIncident} className="p-4 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Déclarer un Incident Technique</h3>
          </div>

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-gray-700 dark:text-gray-300 font-medium block">Titre de l'incident * :</label>
              <input
                type="text"
                required
                value={incidentTitle}
                onChange={(e) => setIncidentTitle(e.target.value)}
                placeholder="Ex: Ralentissement des requêtes PostgreSQL, latence API..."
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-gray-700 dark:text-gray-300 font-medium block">Gravité :</label>
                <Select2
                  value={incidentSeverity}
                  onValueChange={(val) => setIncidentSeverity(val)}
                >
                  <option value="LOW">Faible (LOW)</option>
                  <option value="MEDIUM">Moyenne (MEDIUM)</option>
                  <option value="HIGH">Élevée (HIGH)</option>
                  <option value="CRITICAL">Critique (CRITICAL)</option>
                </Select2>
              </div>

              <div className="space-y-1">
                <label className="text-gray-700 dark:text-gray-300 font-medium block">Service impacté :</label>
                <input
                  type="text"
                  required
                  value={incidentService}
                  onChange={(e) => setIncidentService(e.target.value)}
                  placeholder="API, DATABASE, MAIL..."
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-gray-700 dark:text-gray-300 font-medium block">Description & symptômes * :</label>
              <textarea
                required
                rows={3}
                value={incidentDesc}
                onChange={(e) => setIncidentDesc(e.target.value)}
                placeholder="Détails techniques, cause racine suspectée et actions en cours..."
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap sm:flex-nowrap justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowIncidentModal(false)} className="w-full sm:w-auto justify-center">
              Annuler
            </Button>
            <Button size="sm" variant="primary" disabled={submittingIncident || !incidentTitle.trim()} className="w-full sm:w-auto justify-center">
              {submittingIncident ? 'Enregistrement...' : 'Publier l’incident'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
