'use client';

import React, { useEffect, useState } from 'react';
import { PlatformPageHeader } from '@/modules/platform/components/PlatformPageHeader';
import ComponentCard from '@/components/common/ComponentCard';
import Badge from '@/components/ui/badge/Badge';
import { LoadingBlock, useActionFeedback } from '@/shared/components/feedback';
import Button from '@/components/ui/button/Button';
import { Modal } from '@/components/ui/modal';
import { Table, TableHeader, TableBody, TableRow, TableCell } from '@/components/ui/table';
import { Select2 } from '@/components/ui/Select2';
import { platformApi } from '@/modules/platform/services/platformApi.service';
import type { PlatformTenant, PlatformTenantDetail, CreateTenantByAdminPayload } from '@/modules/platform/types/platform.types';
import { Building2, Download, Plus, Search, ShieldAlert, Users, HardDrive } from 'lucide-react';

const AVAILABLE_MODULES = [
  { id: 'billing', label: 'Facturation & Ventes' },
  { id: 'accounting', label: 'Comptabilité SYSCOHADA' },
  { id: 'tax', label: 'Fiscalité & Déclarations' },
  { id: 'hr', label: 'RH & Paie' },
  { id: 'expenses', label: 'Notes de Frais' },
  { id: 'stock', label: 'Stocks & Inventaires' },
  { id: 'crm', label: 'CRM & Clients' },
  { id: 'cabinet', label: 'Espace Cabinet' },
];

export default function PlatformTenantsPage() {
  const { confirm, showResult } = useActionFeedback();
  const [tenants, setTenants] = useState<PlatformTenant[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Detail Modal State
  const [selectedTenant, setSelectedTenant] = useState<PlatformTenantDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Quotas Edit inside Detail
  const [editingQuotas, setEditingQuotas] = useState(false);
  const [quotaMaxUsers, setQuotaMaxUsers] = useState<number>(10);
  const [quotaStorageGb, setQuotaStorageGb] = useState<number>(5);
  const [quotaModules, setQuotaModules] = useState<string[]>([]);
  const [savingQuotas, setSavingQuotas] = useState(false);

  // Create Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState<CreateTenantByAdminPayload>({
    name: '',
    type: 'company',
    maxUsers: 10,
    storageLimitGb: 5,
    activeModules: ['billing', 'accounting', 'crm'],
    adminFirstName: '',
    adminLastName: '',
    adminEmail: '',
    adminPassword: '',
  });

  // Suspend Modal State
  const [suspendingId, setSuspendingId] = useState<string | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const fetchTenants = async (p = page) => {
    try {
      setLoading(true);
      setError(null);
      const res = await platformApi.getTenants({
        page: p,
        limit: 15,
        search: search.trim() || undefined,
        status: statusFilter,
        type: typeFilter !== 'ALL' ? typeFilter : undefined,
      });
      setTenants(res.items);
      setTotal(res.total);
      setPage(res.page);
      setTotalPages(res.totalPages);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la récupération des entreprises');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants(1);
  }, [statusFilter, typeFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTenants(1);
  };

  const handleOpenDetail = async (id: string) => {
    try {
      setLoadingDetail(true);
      const detail = await platformApi.getTenantDetail(id);
      setSelectedTenant(detail);
      setQuotaMaxUsers(detail.maxUsers ?? 10);
      setQuotaStorageGb(detail.storageLimitGb ?? 5);
      setQuotaModules(detail.activeModules ?? ['billing', 'accounting']);
      setEditingQuotas(false);
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Erreur de chargement', message: err?.message || 'Impossible de charger les détails.' });
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSaveQuotas = async () => {
    if (!selectedTenant) return;
    try {
      setSavingQuotas(true);
      const res = await platformApi.updateTenantQuotas(selectedTenant.id, {
        maxUsers: Number(quotaMaxUsers),
        storageLimitGb: Number(quotaStorageGb),
        activeModules: quotaModules,
      });
      setSelectedTenant({
        ...selectedTenant,
        maxUsers: res.tenant.maxUsers,
        storageLimitGb: res.tenant.storageLimitGb,
        activeModules: res.tenant.activeModules,
      });
      setEditingQuotas(false);
      fetchTenants(page);
      await showResult({ variant: 'success', title: 'Quotas mis à jour', message: 'Les quotas et modules actifs ont été enregistrés.' });
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Mise à jour impossible', message: err?.message || 'Erreur lors de la mise à jour des quotas.' });
    } finally {
      setSavingQuotas(false);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.name.trim() || !createForm.adminEmail.trim()) {
      await showResult({ variant: 'error', title: 'Champs requis', message: 'Veuillez renseigner le nom et l’e-mail de l’administrateur.' });
      return;
    }

    try {
      setCreating(true);
      await platformApi.createTenant(createForm);
      setShowCreateModal(false);
      setCreateForm({
        name: '',
        type: 'company',
        maxUsers: 10,
        storageLimitGb: 5,
        activeModules: ['billing', 'accounting', 'crm'],
        adminFirstName: '',
        adminLastName: '',
        adminEmail: '',
        adminPassword: '',
      });
      fetchTenants(1);
      await showResult({ variant: 'success', title: 'Organisation créée', message: 'Organisation et compte administrateur créés avec succès.' });
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Création impossible', message: err?.message || 'Erreur lors de la création.' });
    } finally {
      setCreating(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const csvData = await platformApi.exportTenants();
      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `nexera-tenants-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Export impossible', message: err?.message || "Erreur lors de l'exportation CSV." });
    }
  };

  const handleSuspendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspendingId || !suspendReason.trim()) return;

    try {
      setProcessing(true);
      await platformApi.suspendTenant(suspendingId, suspendReason.trim());
      setSuspendingId(null);
      setSuspendReason('');
      fetchTenants(page);
      await showResult({ variant: 'success', title: 'Organisation suspendue', message: 'La suspension a été appliquée immédiatement.' });
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Suspension impossible', message: err?.message || 'Erreur lors de la suspension.' });
    } finally {
      setProcessing(false);
    }
  };

  const handleActivate = async (tenant: PlatformTenant) => {
    const ok = await confirm({
      title: 'Réactiver cette organisation ?',
      message: `Confirmez-vous la réactivation immédiate de « ${tenant.name} » ?`,
      confirmLabel: 'Réactiver',
    });
    if (!ok) {
      return;
    }

    try {
      setProcessing(true);
      await platformApi.activateTenant(tenant.id);
      fetchTenants(page);
      await showResult({ variant: 'success', title: 'Organisation réactivée', message: `« ${tenant.name} » est de nouveau active.` });
    } catch (err: any) {
      await showResult({ variant: 'error', title: 'Réactivation impossible', message: err?.message || 'Erreur lors de la réactivation.' });
    } finally {
      setProcessing(false);
    }
  };

  const toggleModule = (modId: string, form: boolean) => {
    if (form) {
      const current = createForm.activeModules || [];
      const updated = current.includes(modId)
        ? current.filter((m) => m !== modId)
        : [...current, modId];
      setCreateForm({ ...createForm, activeModules: updated });
    } else {
      const updated = quotaModules.includes(modId)
        ? quotaModules.filter((m) => m !== modId)
        : [...quotaModules, modId];
      setQuotaModules(updated);
    }
  };

  return (
    <div className="space-y-6">
      <PlatformPageHeader
        pageTitle="Organisations (Entreprises & Cabinets)"
        heading="Gestion des Organisations Multi-Tenant"
        description="Créez des entreprises ou cabinets, ajustez les quotas et modules Nexera, et vérifiez les liaisons Cabinet ↔ Entreprises."
        guidance="Cliquez sur « Détails & Quotas » d'une organisation pour inspecter ses modules activés, son code d'invitation cabinet et ses relations Cabinet ↔ Entreprises sans ouvrir d'assistance JIT."
        icon={<Building2 className="w-5 h-5" />}
        actions={
          <>
            <Button size="sm" variant="outline" onClick={handleExportCsv} startIcon={<Download className="w-3.5 h-3.5" />}>
              Export CSV
            </Button>
            <Button size="sm" variant="primary" onClick={() => setShowCreateModal(true)} startIcon={<Plus className="w-3.5 h-3.5" />}>
              Nouvelle organisation
            </Button>
          </>
        }
      />

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-800 dark:text-rose-300">
          <strong>Erreur :</strong> {error}
        </div>
      )}

      {/* Filter and Search Bar using ComponentCard */}
      <ComponentCard title="Recherche & Filtres" desc="Supervision de l'ensemble des comptes clients et statuts multi-tenant">
        <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full lg:w-96">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher par nom ou UUID..."
                className="w-full h-11 rounded-lg border border-gray-300 bg-white py-2.5 pr-4 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 pl-9 pr-3"
              />
            </div>
            <Button size="sm" variant="primary">
              Filtrer
            </Button>
          </form>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full lg:w-auto justify-between sm:justify-end">
            <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0">Type :</span>
            <div className="w-full sm:w-44 min-w-[130px]">
              <Select2
                value={typeFilter}
                onValueChange={(val) => setTypeFilter(val)}
              >
                <option value="ALL">Tous les types</option>
                <option value="company">Entreprises</option>
                <option value="cabinet">Cabinets</option>
              </Select2>
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400 shrink-0">Statut :</span>
            <div className="w-full sm:w-48 min-w-[140px]">
              <Select2
                value={statusFilter}
                onValueChange={(val) => setStatusFilter(val)}
              >
                <option value="ALL">Tous les statuts</option>
                <option value="ACTIVE">Actives uniquement</option>
                <option value="SUSPENDED">Suspendues uniquement</option>
              </Select2>
            </div>
            <div className="shrink-0">
              <Badge color="primary" variant="light" size="sm">
                {total} organisation{total > 1 ? 's' : ''}
              </Badge>
            </div>
          </div>
        </div>
      </ComponentCard>

      {/* Main Table using Nexera Table component */}
      <ComponentCard title="Répertoire des Entreprises" desc="Liste consolidée des entreprises avec quotas, modules et statuts">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-500 dark:text-gray-400">
              <TableRow>
                <TableCell isHeader className="py-3 px-4">Entreprise</TableCell>
                <TableCell isHeader className="py-3 px-4">Type</TableCell>
                <TableCell isHeader className="py-3 px-4">Utilisateurs / Quota</TableCell>
                <TableCell isHeader className="py-3 px-4">Stockage</TableCell>
                <TableCell isHeader className="py-3 px-4">Statut</TableCell>
                <TableCell isHeader className="py-3 px-4">Date Inscription</TableCell>
                <TableCell isHeader className="py-3 px-4 text-right">Actions</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs text-gray-700 dark:text-gray-300">
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-6 text-center text-gray-500">
                    <LoadingBlock bare size="md" label="Chargement en cours" />
                  </TableCell>
                </TableRow>
              ) : tenants.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-12 text-center text-gray-500">
                    Aucune organisation ne correspond aux critères de recherche.
                  </TableCell>
                </TableRow>
              ) : (
                tenants.map((t) => (
                  <TableRow key={t.id} className="hover:bg-gray-50/50 dark:hover:bg-white/[0.02]">
                    <TableCell className="py-3.5 px-4 font-semibold text-gray-900 dark:text-white">
                      <div className="flex flex-col">
                        <span>{t.name}</span>
                        <span className="text-[10px] text-gray-400 font-mono">{t.id}</span>
                      </div>
                    </TableCell>
                    <TableCell className="py-3.5 px-4">
                      <Badge color="light" variant="light" size="sm">
                        {t.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3.5 px-4 font-mono font-medium">
                      <span>{t.usersCount}</span>
                      <span className="text-gray-400 text-[11px]"> / {t.maxUsers ?? 10} max</span>
                    </TableCell>
                    <TableCell className="py-3.5 px-4 font-mono font-medium text-gray-600 dark:text-gray-300">
                      {t.storageLimitGb ?? 5} Go
                    </TableCell>
                    <TableCell className="py-3.5 px-4">
                      {t.status === 'ACTIVE' ? (
                        <Badge color="success" variant="light" size="sm">
                          Active
                        </Badge>
                      ) : (
                        <div className="flex flex-col gap-0.5">
                          <Badge color="error" variant="light" size="sm">
                            Suspendue
                          </Badge>
                          {t.statusReason && (
                            <span className="text-[10px] text-gray-400 truncate max-w-xs" title={t.statusReason}>
                              {t.statusReason}
                            </span>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="py-3.5 px-4 text-gray-500 dark:text-gray-400">
                      {new Date(t.createdAt).toLocaleDateString('fr-FR')}
                    </TableCell>
                    <TableCell className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex flex-wrap sm:flex-nowrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(t.id)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition shadow-theme-xs whitespace-nowrap"
                        >
                          Détails &amp; Quotas
                        </button>

                        {t.status === 'ACTIVE' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSuspendingId(t.id);
                              setSuspendReason('');
                            }}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 transition shadow-theme-xs whitespace-nowrap"
                          >
                            Suspendre
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleActivate(t)}
                            disabled={processing}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20 transition shadow-theme-xs whitespace-nowrap"
                          >
                            Réactiver
                          </button>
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
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>
              Page {page} sur {totalPages} ({total} résultats)
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => fetchTenants(page - 1)}
                disabled={page <= 1}
              >
                Précédent
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => fetchTenants(page + 1)}
                disabled={page >= totalPages}
              >
                Suivant
              </Button>
            </div>
          </div>
        )}
      </ComponentCard>

      {/* Modal Créer une Entreprise using Nexera Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)}>
        <form onSubmit={handleCreateSubmit} className="p-4 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">Créer une entreprise (Tenant)</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="sm:col-span-2 space-y-1">
              <label className="block text-gray-700 dark:text-gray-300 font-medium">Raison sociale / Nom <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                placeholder="Ex: ACME SARL, Cabinet Alpha..."
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-gray-700 dark:text-gray-300 font-medium">Type de structure</label>
              <Select2
                value={createForm.type}
                onValueChange={(val) => setCreateForm({ ...createForm, type: val as any })}
              >
                <option value="company">Entreprise Standard (Company)</option>
                <option value="cabinet">Cabinet d'expertise (Cabinet)</option>
              </Select2>
            </div>

            <div className="space-y-1">
              <label className="block text-gray-700 dark:text-gray-300 font-medium">Quota utilisateurs max</label>
              <input
                type="number"
                min={1}
                value={createForm.maxUsers || 10}
                onChange={(e) => setCreateForm({ ...createForm, maxUsers: Number(e.target.value) })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-gray-700 dark:text-gray-300 font-medium">Stockage documents (Go)</label>
              <input
                type="number"
                min={1}
                value={createForm.storageLimitGb || 5}
                onChange={(e) => setCreateForm({ ...createForm, storageLimitGb: Number(e.target.value) })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>
          </div>

          {/* Modules autorisés */}
          <div className="space-y-2">
            <label className="block font-medium text-gray-700 dark:text-gray-300">Modules ERP activés :</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {AVAILABLE_MODULES.map((m) => {
                const checked = (createForm.activeModules || []).includes(m.id);
                return (
                  <label
                    key={m.id}
                    className={`flex items-center gap-2 p-2.5 rounded-lg border cursor-pointer transition ${
                      checked
                        ? 'border-brand-500 bg-brand-50/40 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                        : 'border-gray-200 bg-gray-50/50 text-gray-600 dark:border-gray-800 dark:bg-white/[0.02] dark:text-gray-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleModule(m.id, true)}
                      className="rounded border-gray-300 text-brand-600 focus:ring-0"
                    />
                    <span>{m.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Administrateur initial */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <h4 className="font-semibold text-gray-800 dark:text-white uppercase tracking-wider text-[11px]">
              Compte Administrateur Initial
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-gray-700 dark:text-gray-300 font-medium">Prénom <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={createForm.adminFirstName}
                  onChange={(e) => setCreateForm({ ...createForm, adminFirstName: e.target.value })}
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-gray-700 dark:text-gray-300 font-medium">Nom <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={createForm.adminLastName}
                  onChange={(e) => setCreateForm({ ...createForm, adminLastName: e.target.value })}
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-gray-700 dark:text-gray-300 font-medium">E-mail de connexion <span className="text-rose-500">*</span></label>
                <input
                  type="email"
                  required
                  placeholder="admin@entreprise.com"
                  value={createForm.adminEmail}
                  onChange={(e) => setCreateForm({ ...createForm, adminEmail: e.target.value })}
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-gray-700 dark:text-gray-300 font-medium">
                  Mot de passe initial (optionnel, min 8 car.) :
                </label>
                <input
                  type="password"
                  placeholder="Généré par défaut si vide..."
                  value={createForm.adminPassword || ''}
                  onChange={(e) => setCreateForm({ ...createForm, adminPassword: e.target.value })}
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap sm:flex-nowrap justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowCreateModal(false)} className="w-full sm:w-auto justify-center">
              Annuler
            </Button>
            <Button size="sm" variant="primary" disabled={creating} className="w-full sm:w-auto justify-center">
              {creating ? 'Création en cours...' : 'Créer l’entreprise'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Détail & Quotas Entreprise using Nexera Modal */}
      {selectedTenant && (
        <Modal isOpen={!!selectedTenant} onClose={() => setSelectedTenant(null)}>
          <div className="p-4 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">{selectedTenant.name}</h3>
                <span className="text-[11px] font-mono text-gray-400 break-all">UUID: {selectedTenant.id}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02]">
                <span className="text-gray-500 dark:text-gray-400">Statut actuel :</span>
                <div className="mt-1">
                  <Badge color={selectedTenant.status === 'ACTIVE' ? 'success' : 'error'} variant="light" size="sm">
                    {selectedTenant.status}
                  </Badge>
                </div>
                {selectedTenant.statusReason && (
                  <p className="text-[11px] text-error-600 dark:text-error-400 mt-1">Motif: {selectedTenant.statusReason}</p>
                )}
              </div>
              <div className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02]">
                <span className="text-gray-500 dark:text-gray-400">Type de structure :</span>
                <p className="font-semibold text-gray-800 dark:text-white mt-1 uppercase">
                  {selectedTenant.type === 'cabinet' ? 'Cabinet d’expertise comptable' : 'Entreprise'}
                </p>
                {selectedTenant.cabinetInviteCode && (
                  <p className="text-[11px] font-mono text-brand-600 dark:text-brand-400 mt-0.5">
                    Code invitation : {selectedTenant.cabinetInviteCode}
                  </p>
                )}
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Inscrite le {new Date(selectedTenant.createdAt).toLocaleDateString('fr-FR')}
                </p>
              </div>
            </div>

            {/* Quotas Section */}
            <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-white/[0.02] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h4 className="font-semibold text-gray-800 dark:text-white">Quotas & Limites Alloués</h4>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">Plafonds d'utilisateurs et modules actifs.</p>
                </div>
                {!editingQuotas ? (
                  <Button
                    size="xs"
                    variant="brand"
                    title="Ajuster les limites d'utilisateurs et de factures de cette organisation"
                    onClick={() => setEditingQuotas(true)}
                  >
                    Modifier les quotas
                  </Button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => setEditingQuotas(false)}>
                      Annuler
                    </Button>
                    <Button size="sm" variant="primary" onClick={handleSaveQuotas} disabled={savingQuotas}>
                      {savingQuotas ? 'Enregistrement...' : 'Enregistrer'}
                    </Button>
                  </div>
                )}
              </div>

              {!editingQuotas ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800">
                    <span className="text-gray-500 dark:text-gray-400">Utilisateurs autorisés :</span>
                    <p className="font-mono font-semibold text-gray-800 dark:text-white mt-1">
                      {selectedTenant.usersCount} utilisés / {selectedTenant.maxUsers ?? 10} max
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800">
                    <span className="text-gray-500 dark:text-gray-400">Stockage accordé :</span>
                    <p className="font-mono font-semibold text-gray-800 dark:text-white mt-1">
                      {selectedTenant.storageLimitGb ?? 5} Go
                    </p>
                  </div>
                  <div className="sm:col-span-2 p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-800">
                    <span className="text-gray-500 dark:text-gray-400 block mb-1.5">Modules activés :</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(selectedTenant.activeModules && selectedTenant.activeModules.length > 0
                        ? selectedTenant.activeModules
                        : ['billing', 'accounting']
                      ).map((mod) => (
                        <Badge key={mod} color="primary" variant="light" size="sm">
                          {AVAILABLE_MODULES.find((m) => m.id === mod)?.label || mod}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-gray-700 dark:text-gray-300 font-medium">Quota utilisateurs max</label>
                      <input
                        type="number"
                        min={1}
                        value={quotaMaxUsers}
                        onChange={(e) => setQuotaMaxUsers(Number(e.target.value))}
                        className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-gray-700 dark:text-gray-300 font-medium">Stockage documents (Go)</label>
                      <input
                        type="number"
                        min={1}
                        value={quotaStorageGb}
                        onChange={(e) => setQuotaStorageGb(Number(e.target.value))}
                        className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-gray-700 dark:text-gray-300 font-medium">Sélection des modules :</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {AVAILABLE_MODULES.map((m) => {
                        const checked = quotaModules.includes(m.id);
                        return (
                          <label
                            key={m.id}
                            className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition ${
                              checked
                                ? 'border-brand-500 bg-brand-50/40 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                                : 'border-gray-200 bg-white text-gray-600 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-400'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleModule(m.id, false)}
                              className="rounded border-gray-300 text-brand-600 focus:ring-0"
                            />
                            <span>{m.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Relations Cabinet ↔ Entreprises */}
            <div className="space-y-2">
              <h4 className="font-semibold text-gray-800 dark:text-white uppercase tracking-wider text-[11px]">
                {selectedTenant.type === 'cabinet'
                  ? `Entreprises Clientes Mandatées (${selectedTenant.cabinetLinks?.length || 0})`
                  : `Cabinets Comptables Autorisés (${selectedTenant.companyLinks?.length || 0})`}
              </h4>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800 max-h-48 overflow-y-auto">
                {selectedTenant.type === 'cabinet' ? (
                  selectedTenant.cabinetLinks && selectedTenant.cabinetLinks.length > 0 ? (
                    selectedTenant.cabinetLinks.map((link) => (
                      <div key={link.id} className="p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-medium text-gray-900 dark:text-white block truncate">
                            {link.companyTenant.name}
                          </span>
                          <span className="text-[11px] text-gray-500 dark:text-gray-400 block">
                            {link.permissions?.length || 0} permission{(link.permissions?.length || 0) > 1 ? 's' : ''} active{(link.permissions?.length || 0) > 1 ? 's' : ''}
                            {link.createdAt ? ` • Liée le ${new Date(link.createdAt).toLocaleDateString('fr-FR')}` : ''}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge color={link.companyTenant.status === 'SUSPENDED' ? 'error' : 'success'} variant="light" size="sm">
                            {link.companyTenant.status === 'SUSPENDED' ? 'Suspendue' : 'Active'}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(link.companyTenant.id)}
                            className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-[11px] font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition"
                          >
                            Voir fiche
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="p-4 text-center text-xs text-gray-500">
                      Aucune entreprise cliente rattachée à ce cabinet.
                    </p>
                  )
                ) : selectedTenant.companyLinks && selectedTenant.companyLinks.length > 0 ? (
                  selectedTenant.companyLinks.map((link) => (
                    <div key={link.id} className="p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-medium text-gray-900 dark:text-white block truncate">
                          {link.cabinetTenant.name}
                        </span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400 block">
                          {link.cabinetTenant.cabinetInviteCode ? `Code ${link.cabinetTenant.cabinetInviteCode} • ` : ''}
                          {link.permissions?.length || 0} permission{(link.permissions?.length || 0) > 1 ? 's' : ''} accordée{(link.permissions?.length || 0) > 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge color={link.cabinetTenant.status === 'SUSPENDED' ? 'error' : 'success'} variant="light" size="sm">
                          {link.cabinetTenant.status === 'SUSPENDED' ? 'Suspendu' : 'Actif'}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(link.cabinetTenant.id)}
                          className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-[11px] font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition"
                        >
                          Voir fiche
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="p-4 text-center text-xs text-gray-500">
                    Aucun cabinet comptable autorisé sur cette entreprise.
                  </p>
                )}
              </div>
            </div>

            {/* Utilisateurs du tenant */}
            <div className="space-y-2">
              <h4 className="font-semibold text-gray-800 dark:text-white uppercase tracking-wider text-[11px]">
                Utilisateurs Rattachés ({selectedTenant.users?.length || 0})
              </h4>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800 max-h-48 overflow-y-auto">
                {selectedTenant.users && selectedTenant.users.length > 0 ? (
                  selectedTenant.users.map((u) => (
                    <div key={u.id} className="p-3 flex items-center justify-between">
                      <div>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {u.firstName} {u.lastName}
                        </span>
                        <span className="text-[11px] text-gray-500 dark:text-gray-400 block">{u.email}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge color="primary" variant="light" size="sm">
                          {u.roles?.join(', ') || 'USER'}
                        </Badge>
                        <Badge color={u.isActive ? 'success' : 'error'} variant="light" size="sm">
                          {u.isActive ? 'Actif' : 'Bloqué'}
                        </Badge>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="p-4 text-center text-xs text-gray-500">Aucun utilisateur rattaché.</p>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex justify-end">
              <Button size="sm" variant="outline" onClick={() => setSelectedTenant(null)}>
                Fermer
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Suspension Tenant using Nexera Modal */}
      {suspendingId && (
        <Modal isOpen={!!suspendingId} onClose={() => setSuspendingId(null)}>
          <form onSubmit={handleSuspendSubmit} className="p-4 sm:p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-base font-semibold text-error-600 dark:text-error-400">Suspendre l'entreprise cliente</h3>
            </div>

            <p className="text-gray-600 dark:text-gray-400">
              La suspension révoque immédiatement les sessions actives et interdit toute nouvelle connexion des utilisateurs de cette entreprise.
            </p>

            <div className="space-y-1">
              <label className="text-gray-700 dark:text-gray-300 font-medium block">
                Motif obligatoire de suspension * :
              </label>
              <textarea
                required
                rows={3}
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="Ex: Impayé persistant, non-respect des CGU..."
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 focus:ring-error-500"
              />
            </div>

            <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setSuspendingId(null)}>
                Annuler
              </Button>
              <Button
                size="sm"
                variant="primary"
                disabled={processing || !suspendReason.trim()}
                className="bg-error-600 hover:bg-error-700 text-white"
              >
                {processing ? 'Suspension en cours...' : 'Confirmer la suspension'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
