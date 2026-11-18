'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import PageBreadcrumb from '@/components/common/PageBreadCrumb';
import ComponentCard from '@/components/common/ComponentCard';
import Button from '@/components/ui/button/Button';
import Badge from '@/components/ui/badge/Badge';
import { platformApi } from '@/modules/platform/services/platformApi.service';
import { getActionDefinition } from '@/modules/platform/constants/audit-actions';
import type { PlatformAuditLogItem, PlatformHealthStatus, PlatformKpis } from '@/modules/platform/types/platform.types';
import {
  Building2,
  Users,
  ShieldCheck,
  Activity,
  ArrowRight,
  RefreshCw,
  AlertTriangle,
  Server,
  Zap,
} from 'lucide-react';

export default function PlatformDashboardPage() {
  const [kpis, setKpis] = useState<PlatformKpis | null>(null);
  const [health, setHealth] = useState<PlatformHealthStatus | null>(null);
  const [recentLogs, setRecentLogs] = useState<PlatformAuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [kpiRes, healthRes, logsRes] = await Promise.all([
        platformApi.getKpis(),
        platformApi.getHealth().catch(() => null),
        platformApi.getRecentActivity(8).catch(() => []),
      ]);
      setKpis(kpiRes);
      setHealth(healthRes);
      setRecentLogs(logsRes);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des métriques');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Vue d'Ensemble de la Plateforme SaaS" />

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-800 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 shadow-xs">
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            Pilotage Central de la Plateforme (Control Plane)
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Supervision temps réel de l&apos;infrastructure multi-tenant, gestion des entreprises et sécurité globale.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/platform/tenants">
            <Button size="sm" variant="outline" startIcon={<Building2 className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />}>
              Entreprises
            </Button>
          </Link>
          <Link href="/platform/users">
            <Button size="sm" variant="outline" startIcon={<Users className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />}>
              Utilisateurs
            </Button>
          </Link>
          <Link href="/platform/monitoring">
            <Button size="sm" variant="outline" startIcon={<Activity className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}>
              Santé &amp; Incidents
            </Button>
          </Link>
          <Button
            size="sm"
            variant="primary"
            onClick={loadData}
            disabled={loading}
            startIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Actualiser
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Entreprises */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/70 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Entreprises (Tenants)</span>
            <div className="h-8 w-8 rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-gray-900 dark:text-white">
              {kpis?.tenants.total ?? '—'}
            </span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              +{kpis?.tenants.newThisMonth ?? 0} ce mois
            </span>
          </div>
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>Actives : <strong className="text-emerald-600 dark:text-emerald-400">{kpis?.tenants.active ?? 0}</strong></span>
            <span>Suspendues : <strong className="text-rose-600 dark:text-rose-400">{kpis?.tenants.suspended ?? 0}</strong></span>
          </div>
        </div>

        {/* Card 2: Utilisateurs */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/70 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Utilisateurs Globaux</span>
            <div className="h-8 w-8 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-gray-900 dark:text-white">
              {kpis?.users.total ?? '—'}
            </span>
            <span className="text-xs text-gray-500">
              ({kpis?.users.active ?? 0} actifs)
            </span>
          </div>
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>Inscrits ce mois : <strong className="text-gray-900 dark:text-white">{kpis?.users.newThisMonth ?? 0}</strong></span>
            <span>Bloqués : <strong className="text-rose-600 dark:text-rose-400">{kpis?.users.blocked ?? 0}</strong></span>
          </div>
        </div>

        {/* Card 3: Assistance & Sécurité */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/70 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Assistance & Support JIT</span>
            <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-gray-900 dark:text-white">
              {kpis?.operations.activeAssistanceSessions ?? 0}
            </span>
            <span className="text-xs text-amber-600 dark:text-amber-400">session(s) active(s)</span>
          </div>
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>Accès JIT limité</span>
            <Link href="/platform/assistance" className="text-brand-600 dark:text-brand-400 font-medium hover:underline inline-flex items-center gap-1">
              Gérer <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>

        {/* Card 4: État Système */}
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/70 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Infrastructure Système</span>
            <Badge
              variant="light"
              color={health?.status === 'ONLINE' ? 'success' : 'error'}
              size="sm"
            >
              {health?.status || 'ONLINE'}
            </Badge>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-bold font-mono text-gray-900 dark:text-white">
              {health?.database.latencyMs ?? 5} ms
            </span>
            <span className="text-xs text-gray-500">Latence DB</span>
          </div>
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>Uptime : <strong className="text-gray-900 dark:text-white">{health?.process.uptimeFormatted ?? '—'}</strong></span>
            <span>RAM : <strong className="text-gray-900 dark:text-white">{health?.process.memory.rssMb ?? '—'} MB</strong></span>
          </div>
        </div>
      </div>

      {/* Grid 2 cols: Recent Companies & Recent Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dernières Entreprises Inscrites */}
        <ComponentCard
          title="Dernières Entreprises Inscrites"
          desc="Dossiers récents créés sur la plateforme Nexera ERP."
          action={
            <Link
              href="/platform/tenants"
              className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1"
            >
              Voir toutes <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        >
          <div className="mt-2 divide-y divide-gray-100 dark:divide-gray-800">
            {kpis?.recentTenants && kpis.recentTenants.length > 0 ? (
              kpis.recentTenants.map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between text-xs">
                  <div className="min-w-0 pr-3">
                    <span className="font-semibold text-gray-900 dark:text-white block truncate">{t.name}</span>
                    <span className="text-[11px] text-gray-500 block">
                      Type: {t.type} • {t.usersCount} utilisateur{t.usersCount > 1 ? 's' : ''} • Créée le{' '}
                      {new Date(t.createdAt).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                  <Badge
                    variant="light"
                    color={t.status === 'ACTIVE' ? 'success' : 'error'}
                    size="sm"
                  >
                    {t.status === 'ACTIVE' ? 'Active' : 'Suspendue'}
                  </Badge>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-xs text-gray-500">Aucune entreprise trouvée.</p>
            )}
          </div>
        </ComponentCard>

        {/* Flux d'Audit Récent */}
        <ComponentCard
          title="Dernières Actions Administrateur"
          desc="Journal de traçabilité inaltérable des événements récents."
          action={
            <Link
              href="/platform/audit"
              className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline inline-flex items-center gap-1"
            >
              Consulter le journal <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        >
          <div className="mt-2 divide-y divide-gray-100 dark:divide-gray-800">
            {recentLogs && recentLogs.length > 0 ? (
              recentLogs.map((log) => {
                const actionDef = getActionDefinition(log.action);
                return (
                  <div key={log.id} className="py-3 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge variant="light" color={actionDef.badgeColor} size="sm">
                          {actionDef.label}
                        </Badge>
                        <span className="text-[10px] text-gray-400 font-mono">[{log.action}]</span>
                      </div>
                      <span className="text-[11px] text-gray-400 font-mono">
                        {new Date(log.createdAt).toLocaleTimeString('fr-FR')}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-700 dark:text-gray-300">
                      Cible : <span className="font-medium text-gray-900 dark:text-white">{log.targetLabel || log.targetId || 'Système'}</span>
                      {log.adminEmail && <span className="text-gray-400"> • Par {log.adminEmail}</span>}
                    </p>
                  </div>
                );
              })
            ) : (
              <p className="py-6 text-center text-xs text-gray-500">Aucun événement d&apos;audit récent.</p>
            )}
          </div>
        </ComponentCard>
      </div>
    </div>
  );
}
