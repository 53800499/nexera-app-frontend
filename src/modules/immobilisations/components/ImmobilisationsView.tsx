"use client";

import { usePagination } from "@/shared/components/table/usePagination";
import { previewAndDownloadFile } from "@/shared/utils/exportPreview";
import { TablePaginationBar } from "@/shared/components/table/TablePaginationBar";

import React, { useEffect, useState } from "react";
import {
  Archive,
  Calculator,
  CircleHelp,
  Download,
  Eye,
  Info,
  Landmark,
  Pencil,
  Plus,
  RefreshCw,
  Search,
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
import { comptabiliteApi } from "@/modules/comptabilite/services/comptabiliteApi.service";
import type { ComptaCompte } from "@/modules/comptabilite/types/comptabilite.types";
import { immobilisationsApi } from "../services/immobilisationsApi.service";
import type {
  DepreciationMethod,
  FixedAssetCategory,
  FixedAssetItem,
  ImmobilisationsSummary,
} from "../types/immobilisations.types";

const formatXof = (val?: number | null) =>
  `${Math.round(Number(val || 0)).toLocaleString("fr-FR")} FCFA`;

const CATEGORY_LABELS: Record<FixedAssetCategory, string> = {
  INCORPORELLE: "Incorporelle (Logiciels / Brevets)",
  TERRAIN: "Terrain (Non amortissable)",
  BATIMENT: "Bâtiment & Constructions",
  MATERIEL_OUTILLAGE: "Matériel & Outillage",
  MATERIEL_BUREAU_INFO: "Matériel Bureau & Informatique",
  MATERIEL_TRANSPORT: "Matériel de Transport",
  FINANCIERE: "Immobilisation Financière",
};

const DEFAULT_CATEGORY_ACCOUNTS: Record<
  FixedAssetCategory,
  { asset: string; amort: string; expense: string; life: number; method: DepreciationMethod }
> = {
  INCORPORELLE: { asset: "213", amort: "2813", expense: "6812", life: 3, method: "LINEAIRE" },
  TERRAIN: { asset: "222", amort: "282", expense: "6813", life: 1, method: "NON_AMORTISSABLE" },
  BATIMENT: { asset: "231", amort: "2831", expense: "6813", life: 20, method: "LINEAIRE" },
  MATERIEL_OUTILLAGE: { asset: "241", amort: "2841", expense: "6813", life: 5, method: "LINEAIRE" },
  MATERIEL_BUREAU_INFO: { asset: "2442", amort: "2844", expense: "6813", life: 4, method: "LINEAIRE" },
  MATERIEL_TRANSPORT: { asset: "245", amort: "2845", expense: "6813", life: 5, method: "LINEAIRE" },
  FINANCIERE: { asset: "261", amort: "296", expense: "687", life: 1, method: "NON_AMORTISSABLE" },
};

const METHOD_LABELS: Record<DepreciationMethod, string> = {
  LINEAIRE: "Linéaire",
  DEGRESSIF: "Dégressif",
  NON_AMORTISSABLE: "Non amortissable",
};

const INPUT_CLASS =
  "w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800";

export function ImmobilisationsView() {
  const { confirm, showResult } = useActionFeedback();
  const { openHelp } = useHelpDrawer();
  const [summary, setSummary] = useState<ImmobilisationsSummary | null>(null);
  const [assets, setAssets] = useState<FixedAssetItem[]>([]);
  const assetsPagination = usePagination(assets, 15);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedYear, setSelectedYear] = useState<number | undefined>(undefined);
  const [postingYear, setPostingYear] = useState(false);

  // Create Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<FixedAssetCategory>("MATERIEL_BUREAU_INFO");
  const [acquisitionDate, setAcquisitionDate] = useState(new Date().toISOString().slice(0, 10));
  const [acquisitionValue, setAcquisitionValue] = useState(1000000);
  const [residualValue, setResidualValue] = useState(0);
  const [usefulLifeYears, setUsefulLifeYears] = useState(5);
  const [depreciationMethod, setDepreciationMethod] = useState<DepreciationMethod>("LINEAIRE");
  const [location, setLocation] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [assetAccount, setAssetAccount] = useState("2442");
  const [depreciationAccount, setDepreciationAccount] = useState("2844");
  const [expenseAccount, setExpenseAccount] = useState("6813");
  const [counterpartAccount, setCounterpartAccount] = useState("404");
  const [tvaRate, setTvaRate] = useState(0);
  const [tvaDeductible, setTvaDeductible] = useState(true);
  const [generateAcquisitionEntry, setGenerateAcquisitionEntry] = useState(true);

  // Plan comptable pour les sélecteurs SYSCOHADA
  const [planComptes, setPlanComptes] = useState<ComptaCompte[]>([]);

  useEffect(() => {
    comptabiliteApi
      .getPlanComptable()
      .then((list) => {
        const active = (list || []).filter((c) => c.actif !== false);
        setPlanComptes(active);
      })
      .catch(() => setPlanComptes([]));
  }, []);

  const findBestAccount = (prefix: string, pool: ComptaCompte[]): string => {
    if (!prefix) return "";
    const exact = pool.find((c) => c.numero === prefix);
    if (exact) return exact.numero;
    const starts = pool.find((c) => c.numero.startsWith(prefix));
    if (starts) return starts.numero;
    const short = pool.find((c) => c.numero.startsWith(prefix.slice(0, 3)));
    return short ? short.numero : prefix;
  };

  const assetAccountsPool = planComptes.filter(
    (c) => c.numero.startsWith("2") && !c.numero.startsWith("28") && !c.numero.startsWith("29"),
  );
  const amortAccountsPool = planComptes.filter(
    (c) => c.numero.startsWith("28") || c.numero.startsWith("29"),
  );
  const expenseAccountsPool = planComptes.filter((c) => c.numero.startsWith("68"));
  const counterpartAccountsPool = planComptes.filter(
    (c) =>
      c.numero.startsWith("404") ||
      c.numero.startsWith("401") ||
      c.numero.startsWith("52") ||
      c.numero.startsWith("53") ||
      c.numero.startsWith("57"),
  );

  const handleCategoryChange = (cat: FixedAssetCategory) => {
    setCategory(cat);
    const def = DEFAULT_CATEGORY_ACCOUNTS[cat];
    if (!def) return;
    setUsefulLifeYears(def.life);
    setDepreciationMethod(def.method);
    setAssetAccount(findBestAccount(def.asset, assetAccountsPool));
    setDepreciationAccount(findBestAccount(def.amort, amortAccountsPool));
    setExpenseAccount(findBestAccount(def.expense, expenseAccountsPool));
  };

  const handleAssetAccountChange = (num: string) => {
    setAssetAccount(num);
    if (num.startsWith("2") && num.length >= 3 && !num.startsWith("28") && !num.startsWith("29")) {
      const derivedAmort = `28${num.slice(1, 4)}`;
      setDepreciationAccount(findBestAccount(derivedAmort, amortAccountsPool));
      const derivedExp = num.startsWith("21") ? "6812" : "6813";
      setExpenseAccount(findBestAccount(derivedExp, expenseAccountsPool));
    }
  };

  // Schedule Detail Modal
  const [selectedAsset, setSelectedAsset] = useState<FixedAssetItem | null>(null);

  // Disposal Modal
  const [disposingAsset, setDisposingAsset] = useState<FixedAssetItem | null>(null);
  const [disposalDate, setDisposalDate] = useState(new Date().toISOString().slice(0, 10));
  const [disposalAmount, setDisposalAmount] = useState(0);
  const [disposalTvaRate, setDisposalTvaRate] = useState(0);
  const [disposalEncaissementImmediat, setDisposalEncaissementImmediat] = useState(false);
  const [disposalMode, setDisposalMode] = useState<"DISPOSED" | "SCRAPPED">("DISPOSED");
  const [disposing, setDisposing] = useState(false);

  // Edit Modal
  const [editingAsset, setEditingAsset] = useState<FixedAssetItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editSerialNumber, setEditSerialNumber] = useState("");
  const [editSupplierName, setEditSupplierName] = useState("");
  const [editAssetAccount, setEditAssetAccount] = useState("");
  const [editDepreciationAccount, setEditDepreciationAccount] = useState("");
  const [editExpenseAccount, setEditExpenseAccount] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const openEditModal = (a: FixedAssetItem) => {
    setEditingAsset(a);
    setEditName(a.name || "");
    setEditLocation(a.location || "");
    setEditSerialNumber(a.serialNumber || "");
    setEditSupplierName(a.supplierName || "");
    setEditAssetAccount(a.assetAccount || "");
    setEditDepreciationAccount(a.depreciationAccount || "");
    setEditExpenseAccount(a.expenseAccount || "");
    setEditNotes(a.notes || "");
  };

  const handleUpdateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAsset || !editName.trim()) return;
    setSavingEdit(true);
    try {
      const res = await immobilisationsApi.updateAsset(editingAsset.id, {
        name: editName.trim(),
        location: editLocation.trim(),
        serialNumber: editSerialNumber.trim(),
        supplierName: editSupplierName.trim(),
        assetAccount: editAssetAccount.trim() || undefined,
        depreciationAccount: editDepreciationAccount.trim() || undefined,
        expenseAccount: editExpenseAccount.trim() || undefined,
        notes: editNotes.trim(),
      });
      setEditingAsset(null);
      await loadAll();
      await showResult({
        variant: "success",
        title: "Fiche mise à jour",
        message: res.message,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Modification impossible",
        message: err?.message || "Erreur lors de la mise à jour de l'immobilisation.",
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const loadAll = async () => {
    const targetYear = selectedYear;
    try {
      setLoading(true);
      setError(null);
      const [sumRes, listRes] = await Promise.all([
        immobilisationsApi.getSummary(targetYear),
        immobilisationsApi.listAssets({
          search: search.trim() || undefined,
          category: categoryFilter !== "ALL" ? categoryFilter : undefined,
          status: statusFilter !== "ALL" ? statusFilter : undefined,
        }),
      ]);
      setSummary(sumRes);
      if (targetYear === undefined && sumRes?.currentYear) {
        setSelectedYear(sumRes.currentYear);
      }
      setAssets(listRes);
    } catch (err: any) {
      setError(err?.message || "Impossible de charger le registre des immobilisations.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryFilter, statusFilter, selectedYear]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || acquisitionValue <= 0) return;

    try {
      setCreating(true);
      const created = await immobilisationsApi.createAsset({
        name: name.trim(),
        category,
        acquisitionDate,
        acquisitionValue: Number(acquisitionValue),
        residualValue: Number(residualValue || 0),
        usefulLifeYears: Number(usefulLifeYears),
        depreciationMethod,
        assetAccount: assetAccount.trim() || undefined,
        depreciationAccount: depreciationAccount.trim() || undefined,
        expenseAccount: expenseAccount.trim() || undefined,
        counterpartAccount: generateAcquisitionEntry ? counterpartAccount.trim() || undefined : undefined,
        tvaRate: generateAcquisitionEntry && Number(tvaRate) > 0 ? Number(tvaRate) : 0,
        tvaDeductible: generateAcquisitionEntry ? tvaDeductible : false,
        generateAcquisitionEntry,
        location: location.trim() || undefined,
        serialNumber: serialNumber.trim() || undefined,
        supplierName: supplierName.trim() || undefined,
      });
      setShowCreateModal(false);
      setName("");
      setLocation("");
      setSerialNumber("");
      setSupplierName("");
      setTvaRate(0);
      setTvaDeductible(true);
      await loadAll();
      await showResult({
        variant: "success",
        title: "Immobilisation enregistrée",
        message: `Le bien « ${created.name} » (${created.code}) a été créé avec son plan d'amortissement sur ${created.depreciations.length} exercice(s).${created.accountingNote ? ` ${created.accountingNote}` : ""}`,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Enregistrement impossible",
        message: err?.message || "Impossible de créer cette immobilisation.",
      });
    } finally {
      setCreating(false);
    }
  };

  const handlePostAnnual = async () => {
    const year = selectedYear || summary?.currentYear || new Date().getFullYear();
    const ok = await confirm({
      title: `Comptabiliser les dotations ${year} ?`,
      message: `Cette action génère l'écriture d'amortissement OD (Débit 681 / Crédit 28x) pour toutes les immobilisations actives en attente sur l'exercice ${year}.`,
      confirmLabel: `Comptabiliser ${year}`,
    });
    if (!ok) return;

    try {
      setPostingYear(true);
      const res = await immobilisationsApi.postAnnualDepreciations(year);
      await loadAll();
      await showResult({
        variant: "success",
        title: "Dotations comptabilisées",
        message: res.message,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Comptabilisation impossible",
        message: err?.message || "Aucune dotation en attente pour cet exercice.",
      });
    } finally {
      setPostingYear(false);
    }
  };

  const handleDispose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!disposingAsset) return;
    try {
      setDisposing(true);
      const res = await immobilisationsApi.disposeAsset(disposingAsset.id, {
        disposalDate,
        disposalAmount: disposalMode === "SCRAPPED" ? 0 : Number(disposalAmount),
        tvaRate: disposalMode === "DISPOSED" && Number(disposalTvaRate) > 0 ? Number(disposalTvaRate) : 0,
        encaissementImmediat: disposalMode === "DISPOSED" ? disposalEncaissementImmediat : false,
        mode: disposalMode,
      });
      setDisposingAsset(null);
      await loadAll();
      await showResult({
        variant: "success",
        title: "Sortie d'actif enregistrée",
        message: res.message,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Sortie impossible",
        message: err?.message || "Impossible d'enregistrer cette sortie.",
      });
    } finally {
      setDisposing(false);
    }
  };

  const handleExportCsv = async () => {
    if (assets.length === 0) return;
    const rows = [
      "Code;Designation;Categorie;Compte Actif;Date Acquisition;Valeur Brute;Amortissements Cumules;VNC;Methode;Duree (ans);Statut",
      ...assets.map((a) =>
        [
          a.code,
          a.name.replace(/;/g, ","),
          CATEGORY_LABELS[a.category] || a.category,
          a.assetAccount,
          new Date(a.acquisitionDate).toISOString().slice(0, 10),
          a.acquisitionValue,
          a.cumulatedPosted,
          a.currentVnc,
          METHOD_LABELS[a.depreciationMethod] || a.depreciationMethod,
          a.usefulLifeYears,
          a.status,
        ].join(";"),
      ),
    ];
    await previewAndDownloadFile(
      "\uFEFF" + rows.join("\r\n"),
      `nexera-registre-immobilisations-${new Date().toISOString().slice(0, 10)}.csv`,
      {
        title: "Registre des Immobilisations & Amortissements",
        summary: [{ label: "Immobilisations", value: `${assets.length} bien(s)` }],
        onDownloaded: () => {
          void showResult({
            variant: "success",
            title: "Registre exporté",
            message: `${assets.length} immobilisation(s) exportée(s) au format CSV.`,
          });
        },
      },
    );
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Immobilisations & Amortissements" />

      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900/70 space-y-3">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                Registre des Immobilisations &amp; Amortissements (Classe 2)
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Suivez votre patrimoine immobilisé, calculez les plans linéaire/dégressif et générez automatiquement vos dotations OD (681 / 28x).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedYear ?? summary?.currentYear ?? new Date().getFullYear()}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              aria-label="Exercice fiscal des amortissements"
              className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold text-gray-800 shadow-theme-xs focus:border-brand-400 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              {(summary?.availableYears?.length
                ? summary.availableYears
                : [summary?.currentYear || new Date().getFullYear()]
              ).map((yr) => (
                <option key={yr} value={yr}>
                  Exercice {yr}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportCsv}
              disabled={assets.length === 0}
              startIcon={<Download className="w-3.5 h-3.5" />}
            >
              Export CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handlePostAnnual}
              disabled={postingYear || !summary?.dotationsEnAttenteCount}
              startIcon={<Calculator className="w-3.5 h-3.5 text-emerald-600" />}
            >
              {postingYear
                ? "Comptabilisation..."
                : `Dotations ${selectedYear ?? summary?.currentYear ?? new Date().getFullYear()} (${summary?.dotationsEnAttenteCount ?? 0})`}
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={() => setShowCreateModal(true)}
              startIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Nouvelle Immobilisation
            </Button>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-brand-200/70 bg-brand-50/50 px-3.5 py-2.5 text-xs text-brand-800 dark:border-brand-500/25 dark:bg-brand-500/10 dark:text-brand-200">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-brand-600 dark:text-brand-400" />
          <span>
            Le tableau d&apos;amortissement est calculé automatiquement au prorata temporis dès la création. En fin d&apos;exercice, cliquez sur « Dotations » pour transmettre l&apos;écriture 681/28x en Comptabilité et alimenter vos Notes 3A–3D SYSCOHADA.
          </span>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs font-medium text-gray-500">Valeur Brute Active</p>
          <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
            {formatXof(summary?.valeurBruteActive)}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">
            {summary?.actifsCount ?? 0} actif(s) • {summary?.cedesCount ?? 0} sorti(s)
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs font-medium text-gray-500">Amortissements Cumulés (28x)</p>
          <p className="mt-1 text-xl font-bold text-amber-600 dark:text-amber-400">
            {formatXof(summary?.amortissementsCumules)}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">Dotations comptabilisées</p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs font-medium text-gray-500">Valeur Nette Comptable (VNC)</p>
          <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatXof(summary?.vncTotale)}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">Poste Actif Immobilisé Net</p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs font-medium text-gray-500">
            Dotation Exercice {summary?.currentYear || new Date().getFullYear()}
          </p>
          <p className="mt-1 text-xl font-bold text-indigo-600 dark:text-indigo-400">
            {formatXof(summary?.dotationAnneeEnCours)}
          </p>
          <p className="mt-1 text-[11px] text-gray-400">
            {summary?.dotationsEnAttenteCount ?? 0} bien(s) à comptabiliser
          </p>
        </div>
      </div>

      {error && <ErrorState title="Erreur Immobilisations" message={error} onRetry={loadAll} />}

      <ComponentCard
        title="Inventaire des Immobilisations"
        desc="Cliquez sur « Plan » pour consulter le tableau d'amortissement détaillé année par année"
      >
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadAll();
            }}
            className="flex items-center gap-2 w-full lg:w-80"
          >
            <div className="relative w-full">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nom, code, n° série, localisation..."
                className={`${INPUT_CLASS} pl-9`}
              />
            </div>
            <Button size="sm" variant="outline" type="submit">
              Filtrer
            </Button>
          </form>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div className="w-full sm:w-56">
              <Select2 value={categoryFilter} onValueChange={setCategoryFilter}>
                <option value="ALL">Toutes catégories</option>
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select2>
            </div>
            <div className="w-full sm:w-44">
              <Select2 value={statusFilter} onValueChange={setStatusFilter}>
                <option value="ALL">Tous statuts</option>
                <option value="ACTIVE">En service</option>
                <option value="DISPOSED">Cédées</option>
                <option value="SCRAPPED">Mises au rebut</option>
              </Select2>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={loadAll}
              disabled={loading}
              startIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />}
            >
              Actualiser
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="border-b border-gray-100 dark:border-gray-800 text-xs font-semibold text-gray-500">
              <TableRow>
                <TableCell isHeader className="py-3 px-3">Code / Désignation</TableCell>
                <TableCell isHeader className="py-3 px-3">Catégorie / Compte</TableCell>
                <TableCell isHeader className="py-3 px-3">Acquisition</TableCell>
                <TableCell isHeader className="py-3 px-3 text-right">Valeur Brute</TableCell>
                <TableCell isHeader className="py-3 px-3 text-right">Amort. Cumulés</TableCell>
                <TableCell isHeader className="py-3 px-3 text-right">VNC</TableCell>
                <TableCell isHeader className="py-3 px-3">Statut</TableCell>
                <TableCell isHeader className="py-3 px-3 text-right">Actions</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
              {loading ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center">
                    <LoadingBlock bare size="md" label="Chargement des immobilisations..." />
                  </TableCell>
                </TableRow>
              ) : assets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-gray-500">
                    Aucune immobilisation enregistrée. Ajoutez vos équipements, véhicules ou logiciels pour calculer automatiquement les amortissements.
                  </TableCell>
                </TableRow>
              ) : (
                assetsPagination.paginatedItems.map((a) => (
                  <TableRow key={a.id} className="hover:bg-gray-50/50 dark:hover:bg-white/[0.02]">
                    <TableCell className="py-3 px-3">
                      <span className="font-semibold text-gray-900 dark:text-white block">
                        {a.name}
                      </span>
                      <span className="text-[11px] font-mono text-gray-400">
                        {a.code}
                        {a.location ? ` • ${a.location}` : ""}
                      </span>
                    </TableCell>
                    <TableCell className="py-3 px-3">
                      <span className="block text-gray-700 dark:text-gray-300">
                        {CATEGORY_LABELS[a.category] || a.category}
                      </span>
                      <span className="text-[11px] font-mono text-gray-400">
                        Cpt {a.assetAccount} • {METHOD_LABELS[a.depreciationMethod]} ({a.usefulLifeYears} ans)
                      </span>
                    </TableCell>
                    <TableCell className="py-3 px-3 text-gray-600 dark:text-gray-300">
                      {new Date(a.acquisitionDate).toLocaleDateString("fr-FR")}
                    </TableCell>
                    <TableCell className="py-3 px-3 text-right font-mono font-semibold text-gray-900 dark:text-white">
                      {formatXof(a.acquisitionValue)}
                    </TableCell>
                    <TableCell className="py-3 px-3 text-right font-mono text-amber-600 dark:text-amber-400">
                      {formatXof(a.cumulatedPosted)}
                    </TableCell>
                    <TableCell className="py-3 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {formatXof(a.currentVnc)}
                    </TableCell>
                    <TableCell className="py-3 px-3">
                      <Badge
                        color={a.status === "ACTIVE" ? "success" : "light"}
                        variant="light"
                        size="sm"
                      >
                        {a.status === "ACTIVE"
                          ? "En service"
                          : a.status === "DISPOSED"
                            ? "Cédée"
                            : "Mise au rebut"}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedAsset(a)}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Plan
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(a)}
                          className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Modifier
                        </button>
                        {a.status === "ACTIVE" && (
                          <button
                            type="button"
                            onClick={() => {
                              setDisposingAsset(a);
                              setDisposalAmount(a.currentVnc);
                              setDisposalTvaRate(0);
                              setDisposalEncaissementImmediat(false);
                              setDisposalMode("DISPOSED");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                          >
                            <Archive className="w-3.5 h-3.5" />
                            Sortir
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
            currentPage={assetsPagination.currentPage}
            totalPages={assetsPagination.totalPages}
            totalItems={assetsPagination.totalItems}
            pageSize={assetsPagination.pageSize}
            startItem={assetsPagination.startItem}
            endItem={assetsPagination.endItem}
            onPageChange={assetsPagination.setCurrentPage}
            onPageSizeChange={assetsPagination.setPageSize}
            itemLabel="immobilisations"
          />
        </div>
      </ComponentCard>

      {/* Modal Nouvelle Immobilisation */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)}>
        <form
          onSubmit={handleCreate}
          className="p-5 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto text-xs"
        >
          <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Nouvelle Immobilisation (SYSCOHADA Classe 2)
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-medium mb-1">Désignation du bien <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Véhicule Toyota Hilux, Serveur Dell..."
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Catégorie SYSCOHADA</label>
              <Select2 value={category} onValueChange={(v) => handleCategoryChange(v as FixedAssetCategory)}>
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select2>
            </div>

            <div>
              <label className="block font-medium mb-1">Date d&apos;acquisition <span className="text-rose-500">*</span></label>
              <input
                type="date"
                required
                value={acquisitionDate}
                onChange={(e) => setAcquisitionDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Valeur d&apos;acquisition HT (FCFA) <span className="text-rose-500">*</span></label>
              <input
                type="number"
                min="1"
                required
                value={acquisitionValue}
                onChange={(e) => setAcquisitionValue(Number(e.target.value))}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Valeur résiduelle (FCFA)</label>
              <input
                type="number"
                min="0"
                value={residualValue}
                onChange={(e) => setResidualValue(Number(e.target.value))}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Méthode d&apos;amortissement</label>
              <Select2
                value={depreciationMethod}
                onValueChange={(v) => setDepreciationMethod(v as DepreciationMethod)}
              >
                <option value="LINEAIRE">Linéaire (Standard SYSCOHADA)</option>
                <option value="DEGRESSIF">Dégressif (CGI)</option>
                <option value="NON_AMORTISSABLE">Non amortissable (Terrain / Financière)</option>
              </Select2>
            </div>

            <div>
              <label className="block font-medium mb-1">Durée d&apos;utilité (années)</label>
              <input
                type="number"
                min="1"
                max="50"
                value={usefulLifeYears}
                onChange={(e) => setUsefulLifeYears(Number(e.target.value))}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">Localisation / Site</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ex: Siège Cotonou"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block font-medium mb-1">N° de série / Immatriculation</label>
              <input
                type="text"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="sm:col-span-2 rounded-xl border border-indigo-200/70 bg-indigo-50/40 p-3 dark:border-indigo-500/20 dark:bg-indigo-500/5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-indigo-800 dark:text-indigo-300">
                  Imputation comptable SYSCOHADA
                </span>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={generateAcquisitionEntry}
                    onChange={(e) => setGenerateAcquisitionEntry(e.target.checked)}
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Générer l&apos;écriture d&apos;acquisition (2x / contrepartie)
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Compte d&apos;immobilisation (Classe 2)</label>
                  {assetAccountsPool.length > 0 ? (
                    <Select2 value={assetAccount} onValueChange={handleAssetAccountChange}>
                      {!assetAccountsPool.some((c) => c.numero === assetAccount) && assetAccount && (
                        <option value={assetAccount}>{assetAccount} (par défaut)</option>
                      )}
                      {assetAccountsPool.map((c) => (
                        <option key={c.id} value={c.numero}>
                          {c.numero} - {c.libelle}
                        </option>
                      ))}
                    </Select2>
                  ) : (
                    <input
                      type="text"
                      value={assetAccount}
                      onChange={(e) => handleAssetAccountChange(e.target.value)}
                      placeholder="Ex: 2442, 245, 231"
                      className={INPUT_CLASS}
                    />
                  )}
                </div>

                <div>
                  <label className="block font-medium mb-1">Compte d&apos;amortissement (28x / 29x)</label>
                  {amortAccountsPool.length > 0 ? (
                    <Select2 value={depreciationAccount} onValueChange={setDepreciationAccount}>
                      {!amortAccountsPool.some((c) => c.numero === depreciationAccount) && depreciationAccount && (
                        <option value={depreciationAccount}>{depreciationAccount} (par défaut)</option>
                      )}
                      {amortAccountsPool.map((c) => (
                        <option key={c.id} value={c.numero}>
                          {c.numero} - {c.libelle}
                        </option>
                      ))}
                    </Select2>
                  ) : (
                    <input
                      type="text"
                      value={depreciationAccount}
                      onChange={(e) => setDepreciationAccount(e.target.value)}
                      placeholder="Ex: 2844, 2845"
                      className={INPUT_CLASS}
                    />
                  )}
                </div>

                <div>
                  <label className="block font-medium mb-1">Compte de dotation (681x)</label>
                  {expenseAccountsPool.length > 0 ? (
                    <Select2 value={expenseAccount} onValueChange={setExpenseAccount}>
                      {!expenseAccountsPool.some((c) => c.numero === expenseAccount) && expenseAccount && (
                        <option value={expenseAccount}>{expenseAccount} (par défaut)</option>
                      )}
                      {expenseAccountsPool.map((c) => (
                        <option key={c.id} value={c.numero}>
                          {c.numero} - {c.libelle}
                        </option>
                      ))}
                    </Select2>
                  ) : (
                    <input
                      type="text"
                      value={expenseAccount}
                      onChange={(e) => setExpenseAccount(e.target.value)}
                      placeholder="Ex: 6813"
                      className={INPUT_CLASS}
                    />
                  )}
                </div>

                {generateAcquisitionEntry && (
                  <>
                    <div>
                      <label className="block font-medium mb-1">Contrepartie acquisition (404 / 521 / 571)</label>
                      {counterpartAccountsPool.length > 0 ? (
                        <Select2 value={counterpartAccount} onValueChange={setCounterpartAccount}>
                          {!counterpartAccountsPool.some((c) => c.numero === counterpartAccount) && counterpartAccount && (
                            <option value={counterpartAccount}>{counterpartAccount} (par défaut)</option>
                          )}
                          {counterpartAccountsPool.map((c) => (
                            <option key={c.id} value={c.numero}>
                              {c.numero} - {c.libelle}
                            </option>
                          ))}
                        </Select2>
                      ) : (
                        <input
                          type="text"
                          value={counterpartAccount}
                          onChange={(e) => setCounterpartAccount(e.target.value)}
                          placeholder="Ex: 404, 521, 571"
                          className={INPUT_CLASS}
                        />
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block font-medium">TVA sur immobilisation % (4451)</label>
                        <div className="inline-flex items-center gap-1">
                          {[0, 18].map((rate) => (
                            <button
                              key={rate}
                              type="button"
                              onClick={() => setTvaRate(rate)}
                              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold border transition ${
                                Number(tvaRate) === rate
                                  ? "border-indigo-500 bg-indigo-600 text-white"
                                  : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                              }`}
                            >
                              {rate}%
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={tvaRate}
                        onChange={(e) => setTvaRate(Number(e.target.value))}
                        placeholder="0 ou 18"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="flex flex-col justify-end pb-1">
                      <label
                        className={`inline-flex items-center gap-2 text-[11px] font-medium ${
                          tvaRate > 0
                            ? "text-gray-700 dark:text-gray-300 cursor-pointer"
                            : "text-gray-400 dark:text-gray-500 cursor-not-allowed"
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={tvaRate <= 0}
                          checked={tvaRate > 0 && tvaDeductible}
                          onChange={(e) => setTvaDeductible(e.target.checked)}
                          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 disabled:opacity-50"
                        />
                        TVA récupérable (Débit 4451)
                      </label>
                      {tvaRate > 0 ? (
                        <span className="text-[11px] text-indigo-700 dark:text-indigo-300 mt-1">
                          TVA : {formatXof(Math.round((Number(acquisitionValue || 0) * Number(tvaRate)) / 100))} - TTC :{" "}
                          {formatXof(Math.round(Number(acquisitionValue || 0) * (1 + Number(tvaRate) / 100)))}
                        </span>
                      ) : (
                        <span className="text-[11px] text-gray-400 mt-1">
                          Activez un taux (ex. 18%) pour imputer la TVA 4451
                        </span>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <Button size="sm" variant="outline" type="button" onClick={() => setShowCreateModal(false)}>
              Annuler
            </Button>
            <Button size="sm" variant="primary" type="submit" disabled={creating}>
              {creating ? "Calcul du plan..." : "Créer & Calculer le plan"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Tableau d'Amortissement */}
      {selectedAsset && (
        <Modal isOpen={!!selectedAsset} onClose={() => setSelectedAsset(null)}>
          <div className="p-5 sm:p-6 space-y-4 max-h-[85vh] overflow-y-auto text-xs">
            <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Plan d&apos;Amortissement - {selectedAsset.name} ({selectedAsset.code})
              </h3>
              <p className="text-[11px] text-gray-500 mt-0.5">
                {METHOD_LABELS[selectedAsset.depreciationMethod]} sur {selectedAsset.usefulLifeYears} ans •
                Comptes {selectedAsset.assetAccount} / {selectedAsset.depreciationAccount} / {selectedAsset.expenseAccount}
              </p>
            </div>

            {selectedAsset.depreciations.length === 0 ? (
              <p className="py-6 text-center text-gray-500">
                Immobilisation non amortissable (aucun tableau généré).
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-gray-500">
                    <tr>
                      <th className="py-2.5 px-3">Exercice</th>
                      <th className="py-2.5 px-3 text-right">VNC Début</th>
                      <th className="py-2.5 px-3 text-right">Dotation</th>
                      <th className="py-2.5 px-3 text-right">Cumul</th>
                      <th className="py-2.5 px-3 text-right">VNC Fin</th>
                      <th className="py-2.5 px-3">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                    {selectedAsset.depreciations.map((d) => (
                      <tr key={d.id}>
                        <td className="py-2 px-3 font-bold">{d.fiscalYear}</td>
                        <td className="py-2 px-3 text-right">{formatXof(d.openingVnc)}</td>
                        <td className="py-2 px-3 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                          {formatXof(d.annualAmount)}
                        </td>
                        <td className="py-2 px-3 text-right">{formatXof(d.cumulatedAmount)}</td>
                        <td className="py-2 px-3 text-right font-bold">{formatXof(d.closingVnc)}</td>
                        <td className="py-2 px-3 font-sans">
                          <Badge color={d.status === "POSTED" ? "success" : "light"} variant="light" size="sm">
                            {d.status === "POSTED" ? "Comptabilisée" : "Planifiée"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-gray-100 dark:border-gray-800">
              <Button size="sm" variant="outline" onClick={() => setSelectedAsset(null)}>
                Fermer
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Sortie / Cession */}
      {disposingAsset && (
        <Modal isOpen={!!disposingAsset} onClose={() => setDisposingAsset(null)}>
          <form onSubmit={handleDispose} className="p-5 sm:p-6 space-y-4 text-xs">
            <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
              <h3 className="text-base font-bold text-rose-600 dark:text-rose-400">
                Sortir de l&apos;actif - {disposingAsset.name}
              </h3>
              <p className="text-gray-500 mt-0.5">
                VNC actuelle : <strong>{formatXof(disposingAsset.currentVnc)}</strong>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">Type de sortie</label>
                <Select2
                  value={disposalMode}
                  onValueChange={(v) => setDisposalMode(v as "DISPOSED" | "SCRAPPED")}
                >
                  <option value="DISPOSED">Cession / Vente</option>
                  <option value="SCRAPPED">Mise au rebut (0 FCFA)</option>
                </Select2>
              </div>
              <div>
                <label className="block font-medium mb-1">Date de sortie <span className="text-rose-500">*</span></label>
                <input
                  type="date"
                  required
                  value={disposalDate}
                  onChange={(e) => setDisposalDate(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              {disposalMode === "DISPOSED" && (
                <>
                  <div>
                    <label className="block font-medium mb-1">Prix de cession HT (FCFA) <span className="text-rose-500">*</span></label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={disposalAmount}
                      onChange={(e) => setDisposalAmount(Number(e.target.value))}
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block font-medium">TVA collectée % (4431)</label>
                      <div className="inline-flex items-center gap-1">
                        {[0, 18].map((rate) => (
                          <button
                            key={rate}
                            type="button"
                            onClick={() => setDisposalTvaRate(rate)}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold border transition ${
                              Number(disposalTvaRate) === rate
                                ? "border-rose-500 bg-rose-600 text-white"
                                : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                            }`}
                          >
                            {rate}%
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={disposalTvaRate}
                      onChange={(e) => setDisposalTvaRate(Number(e.target.value))}
                      placeholder="0 ou 18"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="sm:col-span-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-800/40 p-2.5 space-y-1.5">
                    <label className="inline-flex items-center gap-2 text-[11px] font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={disposalEncaissementImmediat}
                        onChange={(e) => setDisposalEncaissementImmediat(e.target.checked)}
                        className="rounded border-gray-300 text-rose-600 focus:ring-rose-500"
                      />
                      Encaissement immédiat en banque (Débit 521 au lieu de Créance 485)
                    </label>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-200/70 dark:border-gray-700/70 text-[11px]">
                      {(() => {
                        const pv = Number(disposalAmount || 0) - Number(disposingAsset.currentVnc || 0);
                        return (
                          <span className={pv >= 0 ? "text-emerald-700 dark:text-emerald-400 font-semibold" : "text-rose-700 dark:text-rose-400 font-semibold"}>
                            {pv >= 0 ? "Plus-value estimée" : "Moins-value estimée"} : {pv >= 0 ? "+" : ""}
                            {formatXof(pv)}
                          </span>
                        );
                      })()}
                      {disposalTvaRate > 0 && (
                        <span className="text-gray-600 dark:text-gray-400">
                          TVA 4431 : <strong>{formatXof(Math.round((Number(disposalAmount || 0) * Number(disposalTvaRate)) / 100))}</strong> - TTC :{" "}
                          <strong>{formatXof(Math.round(Number(disposalAmount || 0) * (1 + Number(disposalTvaRate) / 100)))}</strong>
                        </span>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <Button size="sm" variant="outline" type="button" onClick={() => setDisposingAsset(null)}>
                Annuler
              </Button>
              <Button size="sm" variant="primary" type="submit" disabled={disposing} className="bg-rose-600 hover:bg-rose-700">
                {disposing ? "Enregistrement..." : "Confirmer la sortie"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Modification Fiche Immobilisation */}
      {editingAsset && (
        <Modal isOpen={!!editingAsset} onClose={() => setEditingAsset(null)}>
          <form onSubmit={handleUpdateAsset} className="p-5 sm:p-6 space-y-4 text-xs">
            <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Modifier l&apos;immobilisation - {editingAsset.code}
              </h3>
              <p className="text-gray-500 mt-0.5">
                Mettez à jour la désignation, la localisation, le numéro de série ou le fournisseur.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Désignation <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Localisation / Site</label>
                <input
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  placeholder="Ex : Siège Cotonou - Bureau 2"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Numéro de série / Immatriculation</label>
                <input
                  type="text"
                  value={editSerialNumber}
                  onChange={(e) => setEditSerialNumber(e.target.value)}
                  placeholder="Ex : SN-2026-001"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Fournisseur</label>
                <input
                  type="text"
                  value={editSupplierName}
                  onChange={(e) => setEditSupplierName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Compte d&apos;actif (2x)</label>
                <input
                  type="text"
                  value={editAssetAccount}
                  onChange={(e) => setEditAssetAccount(e.target.value)}
                  placeholder="Ex: 2442"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Compte d&apos;amortissement (28x)</label>
                <input
                  type="text"
                  value={editDepreciationAccount}
                  onChange={(e) => setEditDepreciationAccount(e.target.value)}
                  placeholder="Ex: 2844"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Compte de dotation (681x)</label>
                <input
                  type="text"
                  value={editExpenseAccount}
                  onChange={(e) => setEditExpenseAccount(e.target.value)}
                  placeholder="Ex: 6813"
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Notes internes</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <Button size="sm" variant="outline" type="button" onClick={() => setEditingAsset(null)}>
                Annuler
              </Button>
              <Button size="sm" variant="primary" type="submit" disabled={savingEdit}>
                {savingEdit ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
