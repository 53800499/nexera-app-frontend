"use client";

import { usePagination } from "@/shared/components/table/usePagination";
import { previewAndDownloadFile } from "@/shared/utils/exportPreview";
import { TablePaginationBar } from "@/shared/components/table/TablePaginationBar";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CircleHelp,
  CreditCard,
  Download,
  Eye,
  FileText,
  Info,
  PackagePlus,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  Trash2,
  XCircle,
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
import type {
  AchatsSummary,
  PurchaseInvoiceItem,
  PurchaseNature,
  PurchasePaymentMethod,
  PurchaseStatus,
  SupplierItem,
} from "../types/achats.types";

const formatXof = (val?: number | null) =>
  `${Math.round(Number(val || 0)).toLocaleString("fr-FR")} FCFA`;

const STATUS_META: Record<
  PurchaseStatus,
  { label: string; color: "light" | "primary" | "warning" | "success" | "error" }
> = {
  DRAFT: { label: "Brouillon", color: "light" },
  VALIDATED: { label: "Validée (À payer)", color: "primary" },
  PARTIALLY_PAID: { label: "Partiellement payée", color: "warning" },
  PAID: { label: "Soldée", color: "success" },
  CANCELLED: { label: "Annulée", color: "error" },
};

export function AchatsView() {
  const { confirm, showResult } = useActionFeedback();
  const { openHelp } = useHelpDrawer();
  const [summary, setSummary] = useState<AchatsSummary | null>(null);
  const [invoices, setInvoices] = useState<PurchaseInvoiceItem[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const invoicesPagination = usePagination(invoices, 15);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [detailInvoice, setDetailInvoice] = useState<PurchaseInvoiceItem | null>(null);

  // Create Invoice Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [supplierInvoiceRef, setSupplierInvoiceRef] = useState("");
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState("");
  const [nature, setNature] = useState<PurchaseNature>("BIENS");
  const [tvaDeductible, setTvaDeductible] = useState(true);
  const [applyAib, setApplyAib] = useState(true);
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<
    Array<{ description: string; quantity: number; unitPriceHt: number; tvaRate: number; accountNumber: string }>
  >([{ description: "", quantity: 1, unitPriceHt: 0, tvaRate: 18, accountNumber: "601100" }]);

  // Payment Modal
  const [payingInvoice, setPayingInvoice] = useState<PurchaseInvoiceItem | null>(null);
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10));
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PurchasePaymentMethod>("VIREMENT");
  const [payRef, setPayRef] = useState("");
  const [paying, setPaying] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      setError(null);
      const [sumRes, invRes, supRes] = await Promise.all([
        achatsApi.getSummary(),
        achatsApi.listInvoices({
          status: statusFilter !== "ALL" ? statusFilter : undefined,
          search: search.trim() || undefined,
        }),
        achatsApi.listSuppliers({ activeOnly: true }),
      ]);
      setSummary(sumRes);
      setInvoices(invRes);
      setSuppliers(supRes);
    } catch (err: any) {
      setError(err?.message || "Impossible de charger le module Achats.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const selectedSupplier = useMemo(
    () => suppliers.find((s) => s.id === supplierId) || null,
    [suppliers, supplierId],
  );

  const previewTotals = useMemo(() => {
    const ht = lines.reduce(
      (s, l) => s + Number(l.quantity || 0) * Number(l.unitPriceHt || 0),
      0,
    );
    const tva = lines.reduce(
      (s, l) =>
        s +
        (Number(l.quantity || 0) * Number(l.unitPriceHt || 0) * Number(l.tvaRate || 0)) / 100,
      0,
    );
    const ttc = ht + tva;
    const hasIfu = Boolean(selectedSupplier?.ifu);
    const aibRate = !applyAib ? 0 : !hasIfu ? 5 : nature === "SERVICES" ? 3 : 1;
    const aib = (ht * aibRate) / 100;
    const netAPayer = Math.max(0, ttc - aib);
    return { ht, tva, ttc, aibRate, aib, netAPayer };
  }, [lines, selectedSupplier, applyAib, nature]);

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || !supplierInvoiceRef.trim()) return;
    const validLines = lines.filter((l) => l.description.trim() && l.quantity > 0);
    if (validLines.length === 0) {
      await showResult({
        variant: "error",
        title: "Lignes manquantes",
        message: "Ajoutez au moins une ligne d'achat avec une désignation et un montant.",
      });
      return;
    }

    try {
      setCreating(true);
      const created = await achatsApi.createInvoice({
        supplierId,
        supplierInvoiceRef: supplierInvoiceRef.trim(),
        issueDate,
        dueDate: dueDate || undefined,
        nature,
        tvaDeductible,
        applyAib,
        notes: notes.trim() || undefined,
        lines: validLines,
      });
      setShowCreateModal(false);
      setSupplierInvoiceRef("");
      setNotes("");
      setLines([{ description: "", quantity: 1, unitPriceHt: 0, tvaRate: 18, accountNumber: "601100" }]);
      await loadAll();
      await showResult({
        variant: "success",
        title: "Facture d'achat enregistrée",
        message: `La facture ${created.internalNumber} a été créée en brouillon. Validez-la pour alimenter la Comptabilité et la Fiscalité (TVA/AIB).`,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Création impossible",
        message: err?.message || "Impossible d'enregistrer la facture d'achat.",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleValidate = async (inv: PurchaseInvoiceItem) => {
    const ok = await confirm({
      title: `Valider la facture ${inv.internalNumber} ?`,
      message: `La validation enregistre la dette fournisseur (${formatXof(inv.netAPayer)}), transmet l'écriture au journal ACH en Comptabilité et alimente la TVA déductible / AIB opérée en Fiscalité.`,
      confirmLabel: "Valider définitivement",
    });
    if (!ok) return;

    try {
      setBusyId(inv.id);
      const res = await achatsApi.validateInvoice(inv.id);
      await loadAll();
      await showResult({
        variant: "success",
        title: "Facture d'achat validée",
        message: res.message,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Validation impossible",
        message: err?.message || "Erreur lors de la validation.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (inv: PurchaseInvoiceItem) => {
    const ok = await confirm({
      title: `Annuler la facture ${inv.internalNumber} ?`,
      message: "Cette facture d'achat sera marquée comme annulée.",
      confirmLabel: "Annuler la facture",
      variant: "danger",
    });
    if (!ok) return;

    try {
      setBusyId(inv.id);
      const res = await achatsApi.cancelInvoice(inv.id);
      await loadAll();
      await showResult({ variant: "success", title: "Facture annulée", message: res.message });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Annulation impossible",
        message: err?.message || "Impossible d'annuler cette facture.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const openPaymentModal = (inv: PurchaseInvoiceItem) => {
    const restant = Math.max(0, Math.round(inv.netAPayer - inv.amountPaid));
    setPayingInvoice(inv);
    setPayAmount(restant);
    setPayMethod(restant >= 100000 ? "VIREMENT" : "ESPECES");
    setPayRef("");
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice || payAmount <= 0) return;

    try {
      setPaying(true);
      const res = await achatsApi.recordPayment(payingInvoice.id, {
        paymentDate: payDate,
        amount: Number(payAmount),
        method: payMethod,
        reference: payRef.trim() || undefined,
      });
      setPayingInvoice(null);
      await loadAll();
      await showResult({
        variant: "success",
        title: "Règlement fournisseur enregistré",
        message: res.message,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Règlement refusé",
        message: err?.message || "Impossible d'enregistrer le règlement.",
      });
    } finally {
      setPaying(false);
    }
  };

  const handleExportCsv = async () => {
    if (invoices.length === 0) return;
    const rows = [
      "Numero Interne;Ref Fournisseur;Fournisseur;IFU;Date Emission;Echeance;Total HT;TVA;AIB Operee;Net a Payer;Montant Paye;Statut",
      ...invoices.map((inv) =>
        [
          inv.internalNumber,
          inv.supplierInvoiceRef.replace(/;/g, ","),
          (inv.supplier?.name || "").replace(/;/g, ","),
          inv.supplier?.ifu || "",
          new Date(inv.issueDate).toISOString().slice(0, 10),
          new Date(inv.dueDate).toISOString().slice(0, 10),
          inv.totalHt,
          inv.totalTva,
          inv.aibAmount,
          inv.netAPayer,
          inv.amountPaid,
          STATUS_META[inv.status]?.label || inv.status,
        ].join(";"),
      ),
    ];
    await previewAndDownloadFile(
      "\uFEFF" + rows.join("\r\n"),
      `nexera-registre-achats-${new Date().toISOString().slice(0, 10)}.csv`,
      {
        title: "Registre des Achats & Factures Fournisseurs",
        summary: [{ label: "Factures", value: `${invoices.length} ligne(s)` }],
        onDownloaded: () => {
          void showResult({
            variant: "success",
            title: "Registre des achats exporté",
            message: `${invoices.length} facture(s) d'achat exportée(s) au format CSV.`,
          });
        },
      },
    );
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Achats & Factures Fournisseurs" />

      {/* En-tête & Actions */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900/70 space-y-3">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                Cycle Achats &amp; Dettes Fournisseurs (Compte 401)
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Enregistrez vos factures fournisseurs, calculez automatiquement la TVA déductible et l&apos;AIB opérée (CGI Art. 132), et suivez vos règlements.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/achats/fournisseurs">
              <Button size="sm" variant="outline" startIcon={<Building2 className="w-3.5 h-3.5" />}>
                Fournisseurs ({summary?.suppliersCount ?? suppliers.length})
              </Button>
            </Link>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              disabled={invoices.length === 0}
              startIcon={<Download className="w-3.5 h-3.5" />}
            >
              Export CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={loadAll}
              disabled={loading}
              startIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />}
            >
              Actualiser
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => setShowCreateModal(true)}
              startIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Nouvelle Facture d&apos;Achat
            </Button>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-brand-200/70 bg-brand-50/50 px-3.5 py-2.5 text-xs text-brand-800 dark:border-brand-500/25 dark:bg-brand-500/10 dark:text-brand-200">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-brand-600 dark:text-brand-400" />
          <span>
            Étape 1 : Créez le fournisseur (avec IFU 13 chiffres). Étape 2 : Enregistrez la facture d&apos;achat et validez-la pour alimenter automatiquement la Comptabilité (journal ACH) et la Fiscalité (TVA déductible + AIB opérée).
          </span>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs font-medium text-gray-500">Achats Validés HT</p>
          <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
            {formatXof(summary?.totalAchatsHt)}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">
            {summary?.invoicesCount ?? 0} facture(s) • {summary?.brouillonsCount ?? 0} brouillon(s)
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs font-medium text-gray-500">Dettes Fournisseurs (401)</p>
          <p className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400">
            {formatXof(summary?.dettesFournisseurs)}
          </p>
          <p className="mt-1 text-[11px] text-rose-500">
            Échu : {formatXof(summary?.montantEchu)} ({summary?.facturesEchuesCount ?? 0} facture(s))
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs font-medium text-gray-500">TVA Déductible Récupérable</p>
          <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatXof(summary?.totalTvaDeductible)}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">Alimente Fiscalité → TVA</p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs font-medium text-gray-500">AIB Opérée (À Reverser DGI)</p>
          <p className="mt-1 text-xl font-bold text-indigo-600 dark:text-indigo-400">
            {formatXof(summary?.totalAibOperee)}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">Échéance le 10 du mois suivant</p>
        </div>
      </div>

      {error && <ErrorState title="Erreur Achats" message={error} onRetry={loadAll} />}

      {/* Table */}
      <ComponentCard
        title="Registre des Factures d'Achat"
        desc="Validez vos brouillons pour générer l'écriture comptable ACH et mettre à jour vos déclarations TVA & AIB"
      >
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadAll();
            }}
            className="flex items-center gap-2 w-full sm:w-80"
          >
            <div className="relative w-full">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="N° interne, réf. fournisseur, nom..."
                className="w-full h-11 rounded-lg border border-gray-300 bg-white pl-9 pr-3 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
            <Button size="sm" variant="outline" type="submit">
              Filtrer
            </Button>
          </form>

          <div className="w-full sm:w-52">
            <Select2 value={statusFilter} onValueChange={setStatusFilter}>
              <option value="ALL">Tous les statuts</option>
              <option value="DRAFT">Brouillons</option>
              <option value="VALIDATED">Validées (À payer)</option>
              <option value="PARTIALLY_PAID">Partiellement payées</option>
              <option value="PAID">Soldées</option>
              <option value="CANCELLED">Annulées</option>
            </Select2>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-500">
              <TableRow>
                <TableCell isHeader className="py-3 px-3">N° / Réf. Fournisseur</TableCell>
                <TableCell isHeader className="py-3 px-3">Fournisseur</TableCell>
                <TableCell isHeader className="py-3 px-3">Échéance</TableCell>
                <TableCell isHeader className="py-3 px-3 text-right">HT / TVA</TableCell>
                <TableCell isHeader className="py-3 px-3 text-right">AIB Opérée</TableCell>
                <TableCell isHeader className="py-3 px-3 text-right">Net à payer / Payé</TableCell>
                <TableCell isHeader className="py-3 px-3">Statut</TableCell>
                <TableCell isHeader className="py-3 px-3 text-right">Actions</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center">
                    <LoadingBlock bare size="md" label="Chargement des factures d'achat..." />
                  </TableCell>
                </TableRow>
              ) : invoices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-gray-500">
                    Aucune facture d&apos;achat enregistrée. Créez d&apos;abord un fournisseur puis votre première facture d&apos;achat.
                  </TableCell>
                </TableRow>
              ) : (
                invoicesPagination.paginatedItems.map((inv) => {
                  const st = STATUS_META[inv.status] || STATUS_META.DRAFT;
                  const restant = Math.max(0, inv.netAPayer - inv.amountPaid);
                  return (
                    <TableRow key={inv.id} className="hover:bg-gray-50/50 dark:hover:bg-white/[0.02]">
                      <TableCell className="py-3 px-3">
                        <span className="font-mono font-semibold text-gray-900 dark:text-white block">
                          {inv.internalNumber}
                        </span>
                        <span className="text-[11px] text-gray-500">
                          Réf : {inv.supplierInvoiceRef}
                        </span>
                      </TableCell>
                      <TableCell className="py-3 px-3">
                        <span className="font-medium text-gray-900 dark:text-white block">
                          {inv.supplier?.name || "-"}
                        </span>
                        <span className="text-[11px] text-gray-400 font-mono">
                          {inv.supplier?.ifu ? `IFU ${inv.supplier.ifu}` : "Sans IFU (AIB 5%)"}
                        </span>
                      </TableCell>
                      <TableCell className="py-3 px-3 text-gray-600 dark:text-gray-300">
                        {new Date(inv.dueDate).toLocaleDateString("fr-FR")}
                      </TableCell>
                      <TableCell className="py-3 px-3 text-right font-mono">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {formatXof(inv.totalHt)}
                        </div>
                        <div className="text-[11px] text-emerald-600">
                          TVA {formatXof(inv.totalTva)}
                        </div>
                      </TableCell>
                      <TableCell className="py-3 px-3 text-right font-mono text-indigo-600 dark:text-indigo-400">
                        {inv.aibAmount > 0 ? `${formatXof(inv.aibAmount)} (${inv.aibRate}%)` : "-"}
                      </TableCell>
                      <TableCell className="py-3 px-3 text-right font-mono">
                        <div className="font-bold text-gray-900 dark:text-white">
                          {formatXof(inv.netAPayer)}
                        </div>
                        {inv.amountPaid > 0 && (
                          <div className="text-[11px] text-emerald-600">
                            Payé : {formatXof(inv.amountPaid)}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="py-3 px-3">
                        <div className="flex flex-col gap-1 items-start">
                          <Badge color={st.color} variant="light" size="sm">
                            {st.label}
                          </Badge>
                          {inv.accountingEntryId && (
                            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              Compta ACH ✓
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailInvoice(inv)}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Détails
                          </button>
                          {inv.status === "DRAFT" && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === inv.id}
                                onClick={() => handleValidate(inv)}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Valider
                              </button>
                              <button
                                type="button"
                                disabled={busyId === inv.id}
                                onClick={() => handleCancel(inv)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Annuler
                              </button>
                            </>
                          )}
                          {(inv.status === "VALIDATED" || inv.status === "PARTIALLY_PAID" || inv.status === "PAID") &&
                            (inv.lines || []).some((l) => {
                              const acc = String(l.accountNumber || "").trim();
                              return acc.startsWith("2") && !acc.startsWith("28") && !acc.startsWith("29");
                            }) && (
                              <button
                                type="button"
                                disabled={busyId === inv.id}
                                onClick={async () => {
                                  const ok = await confirm({
                                    title: `Créer les fiches d'immobilisations (${inv.internalNumber}) ?`,
                                    message:
                                      "Chaque ligne imputée en Classe 2 sera ajoutée au registre des Immobilisations avec son plan d'amortissement automatique (sans doublon d'écriture comptable).",
                                    confirmLabel: "Créer les immobilisations",
                                  });
                                  if (!ok) return;
                                  setBusyId(inv.id);
                                  try {
                                    const res = await achatsApi.createFixedAssetsFromInvoice(inv.id);
                                    await showResult({
                                      variant: "success",
                                      title: "Immobilisations créées",
                                      message: res.message,
                                    });
                                  } catch (err: any) {
                                    await showResult({
                                      variant: "error",
                                      title: "Création impossible",
                                      message:
                                        err?.message ||
                                        "Impossible de créer les fiches d'immobilisations.",
                                    });
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                              >
                                <Building2 className="w-3.5 h-3.5" />
                                Créer Immo
                              </button>
                            )}
                          {(inv.status === "VALIDATED" || inv.status === "PARTIALLY_PAID" || inv.status === "PAID") && (
                            <button
                              type="button"
                              disabled={busyId === inv.id}
                              onClick={async () => {
                                const ok = await confirm({
                                  title: `Générer l'entrée de stock (${inv.internalNumber}) ?`,
                                  message:
                                    "Un bon d'entrée fournisseur (brouillon) sera créé automatiquement dans Stocks → Mouvements pour toutes les lignes de cette facture.",
                                  confirmLabel: "Générer l'entrée stock",
                                });
                                if (!ok) return;
                                setBusyId(inv.id);
                                try {
                                  const res = await achatsApi.generateStockReceipt(inv.id);
                                  await showResult({
                                    variant: "success",
                                    title: "Entrée de stock générée",
                                    message: res.message,
                                  });
                                } catch (err: any) {
                                  await showResult({
                                    variant: "error",
                                    title: "Génération impossible",
                                    message:
                                      err?.message ||
                                      "Impossible de générer le bon d'entrée de stock.",
                                  });
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300"
                            >
                              <PackagePlus className="w-3.5 h-3.5" />
                              Entrée Stock
                            </button>
                          )}
                          {(inv.status === "VALIDATED" || inv.status === "PARTIALLY_PAID") &&
                            restant > 0 && (
                              <button
                                type="button"
                                onClick={() => openPaymentModal(inv)}
                                className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300"
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                                Régler
                              </button>
                            )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
          <TablePaginationBar
            currentPage={invoicesPagination.currentPage}
            totalPages={invoicesPagination.totalPages}
            totalItems={invoicesPagination.totalItems}
            pageSize={invoicesPagination.pageSize}
            startItem={invoicesPagination.startItem}
            endItem={invoicesPagination.endItem}
            onPageChange={invoicesPagination.setCurrentPage}
            onPageSizeChange={invoicesPagination.setPageSize}
            itemLabel="factures d'achat"
          />
        </div>
      </ComponentCard>

      {/* Modal Nouvelle Facture d'Achat */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)}>
        <form
          onSubmit={handleCreateInvoice}
          className="p-5 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto text-xs"
        >
          <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand-600" />
              Enregistrer une Facture Fournisseur
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {suppliers.length === 0 && (
              <div className="sm:col-span-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-900 flex items-center justify-between gap-2 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
                <span>Aucun fournisseur actif trouvé. Créez d&apos;abord votre premier fournisseur.</span>
                <Link
                  href="/achats/fournisseurs"
                  className="shrink-0 font-semibold underline hover:text-amber-700"
                >
                  Créer un fournisseur &rarr;
                </Link>
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                Fournisseur <span className="text-rose-500">*</span>
              </label>
              <Select2 value={supplierId} onValueChange={setSupplierId} searchable placeholder="Choisir un fournisseur...">
                <option value="">Sélectionner un fournisseur...</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} - {s.name} {s.ifu ? `(IFU ${s.ifu})` : "(Sans IFU - AIB 5%)"}
                  </option>
                ))}
              </Select2>
            </div>

            <div>
              <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                Référence Facture Fournisseur <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={supplierInvoiceRef}
                onChange={(e) => setSupplierInvoiceRef(e.target.value)}
                placeholder="Ex: FAC-2026-089"
                className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                Nature de l&apos;achat (AIB CGI Art. 132)
              </label>
              <Select2 value={nature} onValueChange={(v) => setNature(v as PurchaseNature)}>
                <option value="BIENS">Biens / Marchandises (AIB 1% si IFU)</option>
                <option value="SERVICES">Prestations de services (AIB 3% si IFU)</option>
                <option value="TRAVAUX">Travaux (AIB 1% si IFU)</option>
                <option value="FRAIS_GENERAUX">Frais généraux</option>
              </Select2>
            </div>

            <div>
              <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                Date d&apos;émission <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-medium text-gray-700 dark:text-gray-300 mb-1">
                Date d&apos;échéance (auto si vide)
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={tvaDeductible}
                onChange={(e) => setTvaDeductible(e.target.checked)}
                className="rounded border-gray-300 text-brand-600"
              />
              <span>TVA déductible (alimente Fiscalité → TVA)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={applyAib}
                onChange={(e) => setApplyAib(e.target.checked)}
                className="rounded border-gray-300 text-brand-600"
              />
              <span>Appliquer retenue AIB opérée ({previewTotals.aibRate}%)</span>
            </label>
          </div>

          {/* Lignes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-gray-700 dark:text-gray-300">
                Lignes d&apos;achat
              </span>
              <button
                type="button"
                onClick={() =>
                  setLines([
                    ...lines,
                    { description: "", quantity: 1, unitPriceHt: 0, tvaRate: 18, accountNumber: "601100" },
                  ])
                }
                className="text-xs font-semibold text-brand-600 hover:underline"
              >
                + Ajouter une ligne
              </button>
            </div>

            {lines.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  required
                  placeholder="Désignation"
                  value={line.description}
                  onChange={(e) => {
                    const copy = [...lines];
                    copy[idx].description = e.target.value;
                    setLines(copy);
                  }}
                  className="col-span-5 h-9 rounded-lg border border-gray-300 px-2.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={line.quantity}
                  onChange={(e) => {
                    const copy = [...lines];
                    copy[idx].quantity = Number(e.target.value);
                    setLines(copy);
                  }}
                  className="col-span-2 h-9 rounded-lg border border-gray-300 px-2 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  placeholder="Qté"
                />
                <input
                  type="number"
                  min="0"
                  value={line.unitPriceHt}
                  onChange={(e) => {
                    const copy = [...lines];
                    copy[idx].unitPriceHt = Number(e.target.value);
                    setLines(copy);
                  }}
                  className="col-span-3 h-9 rounded-lg border border-gray-300 px-2 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  placeholder="P.U. HT"
                />
                <input
                  type="number"
                  min="0"
                  value={line.tvaRate}
                  onChange={(e) => {
                    const copy = [...lines];
                    copy[idx].tvaRate = Number(e.target.value);
                    setLines(copy);
                  }}
                  className="col-span-1 h-9 rounded-lg border border-gray-300 px-1.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  title="TVA %"
                />
                <button
                  type="button"
                  disabled={lines.length === 1}
                  onClick={() => setLines(lines.filter((_, i) => i !== idx))}
                  className="col-span-1 flex justify-center text-rose-500 disabled:opacity-30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Récapitulatif */}
          <div className="rounded-xl bg-gray-50 p-3.5 dark:bg-gray-800/60 space-y-1 text-xs">
            <div className="flex justify-between">
              <span>Total HT :</span>
              <span className="font-mono font-semibold">{formatXof(previewTotals.ht)}</span>
            </div>
            <div className="flex justify-between">
              <span>TVA ({tvaDeductible ? "Déductible" : "Non déductible"}) :</span>
              <span className="font-mono font-semibold">{formatXof(previewTotals.tva)}</span>
            </div>
            <div className="flex justify-between text-indigo-600 dark:text-indigo-400">
              <span>Retenue AIB opérée ({previewTotals.aibRate}%) :</span>
              <span className="font-mono font-semibold">- {formatXof(previewTotals.aib)}</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-1.5 font-bold text-sm dark:border-gray-700">
              <span>Net à payer au fournisseur :</span>
              <span className="font-mono text-brand-600 dark:text-brand-400">
                {formatXof(previewTotals.netAPayer)}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <Button size="sm" variant="outline" type="button" onClick={() => setShowCreateModal(false)}>
              Annuler
            </Button>
            <Button size="sm" variant="primary" type="submit" disabled={creating}>
              {creating ? "Enregistrement..." : "Enregistrer en brouillon"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Règlement Fournisseur */}
      {payingInvoice && (
        <Modal isOpen={!!payingInvoice} onClose={() => setPayingInvoice(null)}>
          <form onSubmit={handleRecordPayment} className="p-5 sm:p-6 space-y-4 text-xs">
            <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Régler {payingInvoice.internalNumber} - {payingInvoice.supplier?.name}
              </h3>
              <p className="text-gray-500 mt-0.5">
                Solde restant dû :{" "}
                <strong>{formatXof(payingInvoice.netAPayer - payingInvoice.amountPaid)}</strong>
              </p>
            </div>

            {payMethod === "ESPECES" && payAmount >= 100000 && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-rose-700 flex items-start gap-2 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Plafond légal CGI Bénin : un règlement ≥ 100 000 FCFA ne peut pas être effectué en espèces. Choisissez Virement, Chèque ou Mobile Money.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">Date du règlement <span className="text-rose-500">*</span></label>
                <input
                  type="date"
                  required
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Montant (FCFA) <span className="text-rose-500">*</span></label>
                <input
                  type="number"
                  min="1"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Mode de règlement <span className="text-rose-500">*</span></label>
                <Select2
                  value={payMethod}
                  onValueChange={(v) => setPayMethod(v as PurchasePaymentMethod)}
                >
                  <option value="VIREMENT">Virement bancaire</option>
                  <option value="CHEQUE">Chèque</option>
                  <option value="MOBILE_MONEY">Mobile Money</option>
                  <option value="ESPECES">Espèces (&lt; 100 000 FCFA)</option>
                  <option value="CARTE">Carte bancaire</option>
                </Select2>
              </div>
              <div>
                <label className="block font-medium mb-1">Référence bancaire / reçu</label>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="Ex: VIR-BOA-202603"
                  className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <Button size="sm" variant="outline" type="button" onClick={() => setPayingInvoice(null)}>
                Annuler
              </Button>
              <Button
                size="sm"
                variant="primary"
                type="submit"
                disabled={paying || (payMethod === "ESPECES" && payAmount >= 100000)}
              >
                {paying ? "Enregistrement..." : "Confirmer le règlement"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Détail & Historique Règlements */}
      {detailInvoice && (
        <Modal isOpen={!!detailInvoice} onClose={() => setDetailInvoice(null)}>
          <div className="p-5 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto text-xs">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  {detailInvoice.internalNumber} - {detailInvoice.supplier?.name}
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Réf. fournisseur : {detailInvoice.supplierInvoiceRef} • Émise le{" "}
                  {new Date(detailInvoice.issueDate).toLocaleDateString("fr-FR")}
                </p>
              </div>
              <Badge color={STATUS_META[detailInvoice.status]?.color || "light"} variant="light" size="sm">
                {STATUS_META[detailInvoice.status]?.label || detailInvoice.status}
              </Badge>
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold uppercase tracking-wider text-[11px] text-gray-500">
                Lignes de la facture ({detailInvoice.lines?.length || 0})
              </h4>
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800">
                {(detailInvoice.lines || []).map((l) => (
                  <div key={l.id} className="p-3 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-medium text-gray-900 dark:text-white block">
                        {l.description}
                      </span>
                      <span className="text-[11px] text-gray-400 font-mono">
                        Qté {l.quantity} × {formatXof(l.unitPriceHt)} • TVA {l.tvaRate}% • Cpt {l.accountNumber}
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-gray-900 dark:text-white">
                      {formatXof(l.totalTtc)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-gray-50 dark:bg-gray-800/60 p-3.5 space-y-1">
              <div className="flex justify-between">
                <span>Total HT :</span>
                <span className="font-mono font-semibold">{formatXof(detailInvoice.totalHt)}</span>
              </div>
              <div className="flex justify-between">
                <span>TVA ({detailInvoice.tvaDeductible ? "Déductible" : "Non déductible"}) :</span>
                <span className="font-mono font-semibold">{formatXof(detailInvoice.totalTva)}</span>
              </div>
              <div className="flex justify-between text-indigo-600 dark:text-indigo-400">
                <span>AIB opérée ({detailInvoice.aibRate}%) :</span>
                <span className="font-mono font-semibold">- {formatXof(detailInvoice.aibAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-gray-200 dark:border-gray-700 pt-1.5 font-bold text-sm">
                <span>Net à payer / Déjà payé :</span>
                <span className="font-mono">
                  {formatXof(detailInvoice.netAPayer)} / {formatXof(detailInvoice.amountPaid)}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold uppercase tracking-wider text-[11px] text-gray-500">
                Historique des règlements ({detailInvoice.payments?.length || 0})
              </h4>
              {detailInvoice.payments && detailInvoice.payments.length > 0 ? (
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800">
                  {detailInvoice.payments.map((p) => (
                    <div key={p.id} className="p-3 flex items-center justify-between">
                      <div>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {p.method} {p.reference ? `• ${p.reference}` : ""}
                        </span>
                        <span className="block text-[11px] text-gray-400">
                          {new Date(p.paymentDate).toLocaleDateString("fr-FR")}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {formatXof(p.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-3">Aucun règlement enregistré.</p>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-gray-100 dark:border-gray-800">
              <Button size="sm" variant="outline" onClick={() => setDetailInvoice(null)}>
                Fermer
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
