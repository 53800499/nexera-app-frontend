'use client';

import React, { useEffect, useState } from 'react';
import { PlatformPageHeader } from '@/modules/platform/components/PlatformPageHeader';
import ComponentCard from '@/components/common/ComponentCard';
import Button from '@/components/ui/button/Button';
import Badge from '@/components/ui/badge/Badge';
import { LoadingBlock } from '@/shared/components/feedback';
import { Modal } from '@/components/ui/modal';
import { Table, TableHeader, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { Select2 } from '@/components/ui/Select2';
import { platformApi } from '@/modules/platform/services/platformApi.service';
import type { PlatformAuditLogItem } from '@/modules/platform/types/platform.types';
import {
  getActionDefinition,
  AUDIT_ACTIONS_DICTIONARY,
} from '@/modules/platform/constants/audit-actions';
import {
  FileText,
  Search,
  RefreshCw,
  AlertTriangle,
  Code2,
  Calendar,
  User,
  Globe,
  Tag,
} from 'lucide-react';

export default function PlatformAuditPage() {
  const [logs, setLogs] = useState<PlatformAuditLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal Detail State
  const [selectedLog, setSelectedLog] = useState<PlatformAuditLogItem | null>(null);

  const fetchLogs = async (p = page) => {
    try {
      setLoading(true);
      setError(null);
      const res = await platformApi.getAuditLogs({
        page: p,
        limit: 20,
        search: search.trim() || undefined,
        action: actionFilter || undefined,
      });
      setLogs(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.totalPages);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des journaux d’audit');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, [actionFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLogs(1);
  };

  return (
    <div className="space-y-6">
      <PlatformPageHeader
        pageTitle="Journal d’Audit Plateforme (Append-Only)"
        heading="Piste d'Audit & Traçabilité Inaltérable"
        description="Consignation immuable de toutes les actions Super Admin : organisations, utilisateurs, sessions JIT, crons, sauvegardes et maintenance."
        guidance="Filtrez par type d'action ou recherchez un e-mail / identifiant d'organisation, puis cliquez sur une ligne pour consulter l'adresse IP et les détails techniques complets."
        icon={<FileText className="w-5 h-5" />}
        actions={
          <>
            <Badge variant="light" color="primary">
              {total} entrée{total > 1 ? 's' : ''}
            </Badge>
            <Button
              size="sm"
              variant="primary"
              onClick={() => fetchLogs(page)}
              disabled={loading}
              startIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Actualiser
            </Button>
          </>
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-800 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <ComponentCard
        title="Piste d'Audit & Traçabilité Inaltérable"
        desc="Consignation immuable de toutes les actions d'administration, mutations de données et interventions support."
        action={
          <div className="flex items-center gap-2">
            <Badge variant="light" color="primary">
              {total} entrée{total > 1 ? 's' : ''} consignée{total > 1 ? 's' : ''}
            </Badge>
            <Button
              size="sm"
              variant="outline"
              onClick={() => fetchLogs(page)}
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
                placeholder="Rechercher par e-mail, action ou cible..."
                className="w-full h-11 rounded-lg border border-gray-300 bg-white py-2.5 pr-4 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 pl-9 pr-3"
              />
            </div>
            <Button size="sm" variant="primary" type="submit">
              Filtrer
            </Button>
          </form>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full lg:w-auto justify-between sm:justify-end">
            <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0">Action :</span>
            <div className="w-full sm:w-72 min-w-[160px]">
              <Select2
                searchable
                placeholder="Toutes les actions consignées..."
                value={actionFilter}
                onValueChange={(val) => setActionFilter(val)}
              >
                <option value="">Toutes les actions ({Object.keys(AUDIT_ACTIONS_DICTIONARY).length})</option>
                {Object.values(AUDIT_ACTIONS_DICTIONARY).map((act) => (
                  <option key={act.code} value={act.code}>
                    {act.label} ({act.code})
                  </option>
                ))}
              </Select2>
            </div>
          </div>
        </div>

        {/* Table des logs */}
        <div className="mt-4 overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
          <Table>
            <TableHeader className="bg-gray-50 dark:bg-gray-900/60 border-b border-gray-200 dark:border-gray-800">
              <TableRow>
                <TableCell isHeader className="py-3 px-4 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                  Horodatage
                </TableCell>
                <TableCell isHeader className="py-3 px-4 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                  Action
                </TableCell>
                <TableCell isHeader className="py-3 px-4 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                  Cible
                </TableCell>
                <TableCell isHeader className="py-3 px-4 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                  Administrateur
                </TableCell>
                <TableCell isHeader className="py-3 px-4 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400">
                  Adresse IP
                </TableCell>
                <TableCell isHeader className="py-3 px-4 text-xs font-semibold uppercase text-gray-600 dark:text-gray-400 text-right">
                  Détails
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
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-xs text-gray-500">
                    Aucun événement d&apos;audit ne correspond à vos filtres.
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => {
                  const actionDef = getActionDefinition(log.action);
                  return (
                    <TableRow key={log.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition">
                      <TableCell className="py-3 px-4 font-mono text-xs text-gray-600 dark:text-gray-400">
                        {new Date(log.createdAt).toLocaleDateString('fr-FR')}{' '}
                        {new Date(log.createdAt).toLocaleTimeString('fr-FR')}
                      </TableCell>

                      <TableCell className="py-3 px-4">
                        <div className="space-y-0.5">
                          <Badge variant="light" color={actionDef.badgeColor} size="sm">
                            {actionDef.label}
                          </Badge>
                          <span className="text-[10px] font-mono text-gray-400 block">
                            [{log.action}]
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="py-3 px-4">
                        <span className="font-semibold text-gray-900 dark:text-white text-xs block">
                          {log.targetLabel || log.targetId || log.targetEntity}
                        </span>
                        <span className="text-[10px] text-gray-400 font-mono">
                          Type: {log.targetEntity}
                        </span>
                      </TableCell>

                    <TableCell className="py-3 px-4 text-xs text-gray-700 dark:text-gray-300">
                      {log.adminEmail || 'Système'}
                    </TableCell>

                    <TableCell className="py-3 px-4 font-mono text-xs text-gray-500">
                      {log.ipAddress || '-'}
                    </TableCell>

                    <TableCell className="py-3 px-4 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedLog(log)}
                        startIcon={<Code2 className="w-3.5 h-3.5" />}
                      >
                        Détails
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pt-4 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>
              Page {page} sur {totalPages} ({total} entrées)
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => fetchLogs(page - 1)}
                disabled={page <= 1}
              >
                Précédent
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => fetchLogs(page + 1)}
                disabled={page >= totalPages}
              >
                Suivant
              </Button>
            </div>
          </div>
        )}
      </ComponentCard>

      {/* MODAL DÉTAILS JSON */}
      <Modal
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        className="max-w-xl p-4 sm:p-6 max-h-[85vh] overflow-y-auto"
      >
        {selectedLog && (() => {
          const actionDef = getActionDefinition(selectedLog.action);
          return (
            <div className="space-y-4">
              <div className="flex items-start gap-3 pb-3 border-b border-gray-200 dark:border-gray-800">
                <div className="h-10 w-10 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Code2 className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="light" color={actionDef.badgeColor} size="sm">
                      {actionDef.label}
                    </Badge>
                    <span className="text-xs font-mono text-gray-500 font-semibold">[{selectedLog.action}]</span>
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-300">
                    {actionDef.description}
                  </p>
                  <span className="text-[11px] text-gray-400 font-mono block">
                    ID : {selectedLog.id} • Cible : {selectedLog.targetLabel || selectedLog.targetId} ({selectedLog.targetEntity})
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 text-xs dark:border-gray-800 dark:bg-gray-800/40">
                <div className="flex items-start gap-2">
                  <Globe className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                      Adresse IP de l&apos;appareil
                    </span>
                    <span className="font-mono font-semibold text-gray-900 dark:text-white">
                      {selectedLog.ipAddress || 'Non relevée'}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <User className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                      Administrateur
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {selectedLog.adminEmail || 'Système'}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                      Horodatage
                    </span>
                    <span className="font-mono text-gray-800 dark:text-gray-200">
                      {new Date(selectedLog.createdAt).toLocaleString('fr-FR')}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Tag className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                      Appareil / Navigateur
                    </span>
                    <span className="block truncate text-gray-700 dark:text-gray-300" title={selectedLog.userAgent || ''}>
                      {selectedLog.userAgent || 'Non renseigné'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 p-3.5 text-xs text-gray-700 dark:border-gray-800 dark:text-gray-200">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                  Description
                </span>
                <p className="leading-relaxed">{actionDef.description}</p>
              </div>

              <div>
                <span className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider block mb-2">
                  Métadonnées & Données Modifiées :
                </span>
                <pre className="p-3.5 rounded-xl bg-gray-950 text-emerald-400 border border-gray-800 text-xs font-mono overflow-x-auto max-h-72">
                  {JSON.stringify(selectedLog.details || {}, null, 2)}
                </pre>
              </div>

              <div className="pt-3 border-t border-gray-200 dark:border-gray-800 flex justify-end">
                <Button size="sm" variant="outline" onClick={() => setSelectedLog(null)}>
                  Fermer
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
