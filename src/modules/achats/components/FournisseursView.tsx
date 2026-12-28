"use client";

import { usePagination } from "@/shared/components/table/usePagination";
import { TablePaginationBar } from "@/shared/components/table/TablePaginationBar";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Building2,
  CircleHelp,
  Info,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import Button from "@/components/ui/button/Button";
import Badge from "@/components/ui/badge/Badge";
import { Modal } from "@/components/ui/modal";
import { Select2 } from "@/components/ui/Select2";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { useHelpDrawer } from "@/modules/help-center";
import { achatsApi } from "../services/achatsApi.service";
import type { SupplierCategory, SupplierItem } from "../types/achats.types";

const formatXof = (val?: number | null) =>
  `${Math.round(Number(val || 0)).toLocaleString("fr-FR")} FCFA`;

const CATEGORY_LABELS: Record<SupplierCategory, string> = {
  MARCHANDISES: "Marchandises",
  SERVICES: "Prestations de services",
  TRAVAUX: "Travaux",
  IMMOBILISATIONS: "Immobilisations",
  AUTRE: "Autre",
};

const INPUT_CLASS =
  "w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800";

export function FournisseursView() {
  const { confirm, showResult } = useActionFeedback();
  const { openHelp } = useHelpDrawer();
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const suppliersPagination = usePagination(suppliers, 15);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [ifu, setIfu] = useState("");
  const [rccm, setRccm] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [category, setCategory] = useState<SupplierCategory>("MARCHANDISES");
  const [compteComptable, setCompteComptable] = useState("401100");
  const [paymentTermDays, setPaymentTermDays] = useState(30);

  const loadSuppliers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await achatsApi.listSuppliers({ search: search.trim() || undefined });
      setSuppliers(data);
    } catch (err: any) {
      setError(err?.message || "Impossible de charger les fournisseurs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSuppliers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreateModal = () => {
    setEditingSupplier(null);
    setName("");
    setIfu("");
    setRccm("");
    setEmail("");
    setPhone("");
    setAddress("");
    setCategory("MARCHANDISES");
    setCompteComptable("401100");
    setPaymentTermDays(30);
    setShowModal(true);
  };

  const openEditModal = (s: SupplierItem) => {
    setEditingSupplier(s);
    setName(s.name || "");
    setIfu(s.ifu || "");
    setRccm(s.rccm || "");
    setEmail(s.email || "");
    setPhone(s.phone || "");
    setAddress(s.address || "");
    setCategory(s.category || "MARCHANDISES");
    setCompteComptable(s.compteComptable || "401100");
    setPaymentTermDays(s.paymentTermDays ?? 30);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      setSaving(true);
      if (editingSupplier) {
        const updated = await achatsApi.updateSupplier(editingSupplier.id, {
          name: name.trim(),
          ifu: ifu.trim() || "",
          rccm: rccm.trim() || "",
          email: email.trim() || "",
          phone: phone.trim() || "",
          address: address.trim() || "",
          category,
          compteComptable: compteComptable.trim() || "401100",
          paymentTermDays: Number(paymentTermDays),
        });
        setShowModal(false);
        setEditingSupplier(null);
        await loadSuppliers();
        await showResult({
          variant: "success",
          title: "Fournisseur mis à jour",
          message: `La fiche « ${updated.name} » (${updated.code}) a été mise à jour.`,
        });
      } else {
        const created = await achatsApi.createSupplier({
          name: name.trim(),
          ifu: ifu.trim() || undefined,
          rccm: rccm.trim() || undefined,
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
          address: address.trim() || undefined,
          category,
          compteComptable: compteComptable.trim() || "401100",
          paymentTermDays: Number(paymentTermDays),
        });
        setShowModal(false);
        await loadSuppliers();
        await showResult({
          variant: "success",
          title: "Fournisseur créé",
          message: `La fiche « ${created.name} » (${created.code}) a été ajoutée.`,
        });
      }
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: editingSupplier ? "Mise à jour impossible" : "Création impossible",
        message: err?.message || "Impossible d'enregistrer ce fournisseur.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (s: SupplierItem) => {
    const ok = await confirm({
      title: `Désactiver « ${s.name} » ?`,
      message:
        "Le fournisseur ne sera plus proposé lors des nouvelles factures d'achat (son historique reste conservé).",
      confirmLabel: "Désactiver",
      variant: "danger",
    });
    if (!ok) return;

    try {
      const res = await achatsApi.deactivateSupplier(s.id);
      await loadSuppliers();
      await showResult({ variant: "success", title: "Fournisseur désactivé", message: res.message });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Action impossible",
        message: err?.message || "Impossible de désactiver ce fournisseur.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Répertoire des Fournisseurs" />

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900/70 space-y-3">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                Fournisseurs &amp; Tiers Créditeurs (Compte 401)
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Administrez vos fournisseurs, leur IFU à 13 chiffres, leur compte auxiliaire 401 et suivez les soldes dus.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/achats">
              <Button size="sm" variant="outline" startIcon={<ShoppingCart className="w-3.5 h-3.5" />}>
                Factures d&apos;Achat
              </Button>
            </Link>
            <Button
              size="sm"
              variant="outline"
              onClick={loadSuppliers}
              disabled={loading}
              startIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />}
            >
              Actualiser
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={openCreateModal}
              startIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Nouveau Fournisseur
            </Button>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-brand-200/70 bg-brand-50/50 px-3.5 py-2.5 text-xs text-brand-800 dark:border-brand-500/25 dark:bg-brand-500/10 dark:text-brand-200">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-brand-600 dark:text-brand-400" />
          <span>
            Renseignez l&apos;IFU (13 chiffres) pour appliquer automatiquement le taux d&apos;AIB réduit (1 % marchandises / 3 % services) au lieu de 5 % pour les prestataires non immatriculés (CGI Art. 132).
          </span>
        </div>
      </div>

      {error && <ErrorState title="Erreur Fournisseurs" message={error} onRetry={loadSuppliers} />}

      <ComponentCard
        title="Liste des Fournisseurs"
        desc="Suivi de l'immatriculation IFU, du compte 401 et des soldes dus"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadSuppliers();
          }}
          className="mb-4 flex items-center gap-2 w-full sm:w-96"
        >
          <div className="relative w-full">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par nom, code, IFU ou email..."
              className={`${INPUT_CLASS} pl-9`}
            />
          </div>
          <Button size="sm" variant="outline" type="submit">
            Rechercher
          </Button>
        </form>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-500">
              <TableRow>
                <TableCell isHeader className="py-3 px-3">Code / Fournisseur</TableCell>
                <TableCell isHeader className="py-3 px-3">IFU / Régime AIB</TableCell>
                <TableCell isHeader className="py-3 px-3">Catégorie / Compte</TableCell>
                <TableCell isHeader className="py-3 px-3">Contact</TableCell>
                <TableCell isHeader className="py-3 px-3 text-right">Solde Dû (401)</TableCell>
                <TableCell isHeader className="py-3 px-3">Statut</TableCell>
                <TableCell isHeader className="py-3 px-3 text-right">Actions</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center">
                    <LoadingBlock bare size="md" label="Chargement des fournisseurs..." />
                  </TableCell>
                </TableRow>
              ) : suppliers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-10 text-center text-gray-500">
                    Aucun fournisseur enregistré pour le moment.
                  </TableCell>
                </TableRow>
              ) : (
                suppliersPagination.paginatedItems.map((s) => (
                  <TableRow key={s.id} className="hover:bg-gray-50/50 dark:hover:bg-white/[0.02]">
                    <TableCell className="py-3 px-3">
                      <span className="font-semibold text-gray-900 dark:text-white block">
                        {s.name}
                      </span>
                      <span className="text-[11px] font-mono text-gray-400">{s.code}</span>
                    </TableCell>
                    <TableCell className="py-3 px-3">
                      {s.ifu ? (
                        <div>
                          <span className="font-mono text-gray-800 dark:text-gray-200 block">
                            {s.ifu}
                          </span>
                          <Badge color="success" variant="light" size="sm">
                            AIB {s.category === "SERVICES" ? "3%" : "1%"}
                          </Badge>
                        </div>
                      ) : (
                        <Badge color="warning" variant="light" size="sm">
                          Sans IFU (AIB 5%)
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="py-3 px-3">
                      <span className="block text-gray-700 dark:text-gray-300">
                        {CATEGORY_LABELS[s.category] || s.category}
                      </span>
                      <span className="text-[11px] font-mono text-gray-400">
                        Cpt {s.compteComptable} • {s.paymentTermDays} j
                      </span>
                    </TableCell>
                    <TableCell className="py-3 px-3 text-gray-500">
                      <span className="block">{s.email || "-"}</span>
                      <span className="text-[11px]">{s.phone || ""}</span>
                    </TableCell>
                    <TableCell className="py-3 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                      {formatXof(s.soldeDu)}
                    </TableCell>
                    <TableCell className="py-3 px-3">
                      <Badge color={s.isActive ? "success" : "light"} variant="light" size="sm">
                        {s.isActive ? "Actif" : "Inactif"}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(s)}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Modifier
                        </button>
                        {s.isActive && (
                          <button
                            type="button"
                            onClick={() => handleDeactivate(s)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Désactiver
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <TablePaginationBar
            currentPage={suppliersPagination.currentPage}
            totalPages={suppliersPagination.totalPages}
            totalItems={suppliersPagination.totalItems}
            pageSize={suppliersPagination.pageSize}
            startItem={suppliersPagination.startItem}
            endItem={suppliersPagination.endItem}
            onPageChange={suppliersPagination.setCurrentPage}
            onPageSizeChange={suppliersPagination.setPageSize}
            itemLabel="fournisseurs"
          />
        </div>
      </ComponentCard>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)}>
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 text-xs">
          <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              {editingSupplier
                ? `Modifier le fournisseur ${editingSupplier.code}`
                : "Nouveau Fournisseur (Compte 401)"}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Raison sociale / Nom <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: SOBEBRA SA, Cabinet Conseil..."
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">IFU (13 chiffres)</label>
              <input
                type="text"
                maxLength={13}
                value={ifu}
                onChange={(e) => setIfu(e.target.value)}
                placeholder="Ex: 3201800123456"
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Catégorie</label>
              <Select2 value={category} onValueChange={(v) => setCategory(v as SupplierCategory)}>
                <option value="MARCHANDISES">Marchandises</option>
                <option value="SERVICES">Prestations de services</option>
                <option value="TRAVAUX">Travaux</option>
                <option value="IMMOBILISATIONS">Immobilisations</option>
                <option value="AUTRE">Autre</option>
              </Select2>
            </div>

            <div>
              <label className="block font-medium mb-1">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Téléphone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Compte comptable (SYSCOHADA)</label>
              <input
                type="text"
                value={compteComptable}
                onChange={(e) => setCompteComptable(e.target.value)}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Délai de règlement (jours)</label>
              <input
                type="number"
                min="0"
                value={paymentTermDays}
                onChange={(e) => setPaymentTermDays(Number(e.target.value))}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <Button size="sm" variant="outline" type="button" onClick={() => setShowModal(false)}>
              Annuler
            </Button>
            <Button size="sm" variant="primary" type="submit" disabled={saving}>
              {saving
                ? "Enregistrement..."
                : editingSupplier
                  ? "Enregistrer les modifications"
                  : "Créer le fournisseur"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
