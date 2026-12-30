"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { LoadingBlock, useActionFeedback, useActionFeedbackStore } from "@/shared/components/feedback";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import type {
  ComptaClasse,
  ComptaCompte,
  ComptaCompteAuxiliaire,
} from "../types/comptabilite.types";
import {
  PlusIcon,
  EyeIcon,
  PencilSquareIcon,
  UserGroupIcon,
  PowerIcon,
} from "./ComptaIcons";
import { Select2 } from "@/components/ui/Select2";
import { previewAndDownloadFile } from "@/shared/utils/exportPreview";
import { usePagination } from "@/shared/components/table/usePagination";
import { TablePaginationBar } from "@/shared/components/table/TablePaginationBar";
const ImportPlanComptableModal = dynamic(
  () => import("./ImportPlanComptableModal").then((m) => m.ImportPlanComptableModal),
  { ssr: false },
);
import { OnboardingPlanComptableBanner } from "./OnboardingPlanComptableBanner";

const CLASSES_SYSCOHADA = [
  { classe: 1, libelle: "Classe 1 - Ressources Stables & Capitaux" },
  { classe: 2, libelle: "Classe 2 - Actif Immobilisé" },
  { classe: 3, libelle: "Classe 3 - Stocks & En-cours" },
  { classe: 4, libelle: "Classe 4 - Tiers (Créances & Dettes)" },
  { classe: 5, libelle: "Classe 5 - Trésorerie (Banque, Caisse)" },
  { classe: 6, libelle: "Classe 6 - Charges d'Exploitation" },
  { classe: 7, libelle: "Classe 7 - Produits d'Exploitation" },
  { classe: 8, libelle: "Classe 8 - Autres Charges & Produits (HAO)" },
  { classe: 9, libelle: "Classe 9 - Engagements & Analytique" },
];

export const PlanComptableView: React.FC = () => {
  const { confirm, showResult } = useActionFeedback();
  const [comptes, setComptes] = useState<ComptaCompte[]>([]);
  const [classeActive, setClasseActive] = useState<number>(0); // 0 = Tous
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Modal Nouveau Compte
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showModelesModal, setShowModelesModal] = useState(false);
  const [modeles, setModeles] = useState<any[]>([]);
  const [modeleSearch, setModeleSearch] = useState("");
  const [isLoadingModeles, setIsLoadingModeles] = useState(false);
  const [newNumero, setNewNumero] = useState("");
  const [newIntitule, setNewIntitule] = useState("");
  const [newSens, setNewSens] = useState<"DEBITEUR" | "CREDITEUR" | "INDETERMINE">("DEBITEUR");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal Détail Compte
  const [detailCompte, setDetailCompte] = useState<ComptaCompte | null>(null);

  // Modal Modifier Compte
  const [editCompte, setEditCompte] = useState<ComptaCompte | null>(null);
  const [editIntitule, setEditIntitule] = useState("");
  const [editSens, setEditSens] = useState<"DEBITEUR" | "CREDITEUR" | "INDETERMINE">("DEBITEUR");
  const [isEditing, setIsEditing] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [isSubmittingAux, setIsSubmittingAux] = useState(false);
  const [activatingModeleNum, setActivatingModeleNum] = useState<string | null>(null);
  const [isPlanEmpty, setIsPlanEmpty] = useState(false);

  // Drawer Auxiliaires
  const [selectedCompte, setSelectedCompte] = useState<ComptaCompte | null>(null);
  const [auxiliaires, setAuxiliaires] = useState<ComptaCompteAuxiliaire[]>([]);
  const [showAuxModal, setShowAuxModal] = useState(false);
  const [newAuxCode, setNewAuxCode] = useState("");
  const [newAuxIntitule, setNewAuxIntitule] = useState("");
  const [newAuxType, setNewAuxType] = useState<"CLIENT" | "FOURNISSEUR" | "SALARIE" | "AUTRE">("CLIENT");

  useEffect(() => {
    chargerComptes();
  }, [classeActive]);

  const chargerComptes = async () => {
    setIsLoading(true);
    try {
      const data = await comptabiliteApi.getPlanComptable({
        classe: classeActive > 0 ? classeActive : undefined,
      });
      setComptes(data);
      if (classeActive === 0) {
        setIsPlanEmpty(data.length === 0);
      } else if (data.length > 0) {
        setIsPlanEmpty(false);
      }
    } catch (err: any) {
      const msg = err?.message || "Impossible de charger le plan comptable.";
      console.warn("Erreur chargement plan comptable:", msg);
      showResult({
        variant: "error",
        title: "Chargement impossible",
        message: msg,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filtrerComptes = () => {
    return comptes.filter((c) => {
      const matchSearch =
        c.numero.toLowerCase().includes(search.toLowerCase()) ||
        c.intitule.toLowerCase().includes(search.toLowerCase());
      return matchSearch;
    });
  };

  const handleToggleActif = async (c: ComptaCompte) => {
    const actionLabel = c.actif ? "désactiver" : "activer";
    const confirmed = await confirm({
      title: `${c.actif ? "Désactiver" : "Activer"} le compte`,
      message: `Voulez-vous vraiment ${actionLabel} le compte ${c.numero} - ${c.intitule} ?`,
      confirmLabel: c.actif ? "Désactiver" : "Activer",
      cancelLabel: "Annuler",
      variant: c.actif ? "warning" : "default",
    });
    if (!confirmed) return;

    setTogglingId(c.id);
    useActionFeedbackStore
      .getState()
      .startLoading(`${c.actif ? "Désactivation" : "Activation"} du compte ${c.numero}...`);
    try {
      await comptabiliteApi.toggleActifCompte(c.id);
      setComptes((prev) =>
        prev.map((item) => (item.id === c.id ? { ...item, actif: !item.actif } : item)),
      );
      setDetailCompte((prev) =>
        prev && prev.id === c.id ? { ...prev, actif: !c.actif } : prev,
      );
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Statut mis à jour",
        message: `Le compte ${c.numero} est désormais ${!c.actif ? "actif" : "inactif"}.`,
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur modification statut",
        message: err.message || "Erreur lors du basculement d'activation.",
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreateCompte = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNum = newNumero.trim().replace(/[\s.-]/g, "");
    const cleanInt = newIntitule.trim();
    if (!cleanNum || !cleanInt) return;

    const firstChar = parseInt(cleanNum.charAt(0), 10);
    const classe = (!isNaN(firstChar) && firstChar >= 1 && firstChar <= 9 ? firstChar : 1) as ComptaClasse;

    if (classe !== 4 && !/^\d+$/.test(cleanNum)) {
      showResult({
        variant: "error",
        title: "Règle de codification SYSCOHADA",
        message: `Seuls les comptes de classe 4 (Tiers) peuvent comporter des lettres. Pour la classe ${classe}, utilisez uniquement des chiffres (ex: ${classe}01...).`,
      });
      return;
    }

    setIsSubmitting(true);
    useActionFeedbackStore
      .getState()
      .startLoading(`Création du compte ${cleanNum} en cours...`);
    try {
      await comptabiliteApi.createCompte({
        numero: cleanNum,
        intitule: cleanInt,
        classe,
        sensAttendu: newSens,
        actif: true,
      });
      setShowAddModal(false);
      const numCree = cleanNum;
      const intCree = cleanInt;
      setNewNumero("");
      setNewIntitule("");
      setSearch("");
      if (classeActive !== 0 && classeActive !== classe) {
        setClasseActive(classe);
      } else {
        await chargerComptes();
      }
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Compte créé",
        message: `Le compte ${numCree} - ${intCree} a été créé avec succès.`,
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur création compte",
        message: err.message || "Erreur lors de la création du compte.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (c: ComptaCompte) => {
    setEditCompte(c);
    setEditIntitule(c.intitule);
    setEditSens(c.sensAttendu);
  };

  const handleUpdateCompte = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCompte || !editIntitule.trim()) return;
    setIsEditing(true);
    useActionFeedbackStore
      .getState()
      .startLoading(`Enregistrement des modifications du compte ${editCompte.numero}...`);
    try {
      await comptabiliteApi.updateCompte(editCompte.id, {
        intitule: editIntitule.trim(),
        sensAttendu: editSens,
      });
      setEditCompte(null);
      await chargerComptes();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Compte modifié",
        message: "Les modifications du compte comptable ont été enregistrées.",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur modification compte",
        message: err.message || "Erreur lors de la modification du compte.",
      });
    } finally {
      setIsEditing(false);
    }
  };

  const openAuxiliaires = async (compte: ComptaCompte) => {
    setSelectedCompte(compte);
    try {
      const auxs = await comptabiliteApi.getComptesAuxiliaires(compte.id);
      setAuxiliaires(auxs);
    } catch (err: any) {
      const msg = err?.message || "Impossible de charger les comptes auxiliaires.";
      console.warn("Erreur chargement auxiliaires:", msg);
      showResult({
        variant: "error",
        title: "Chargement impossible",
        message: msg,
      });
    }
  };

  const handleCreateAuxiliaire = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompte || !newAuxCode || !newAuxIntitule) return;
    setIsSubmittingAux(true);
    useActionFeedbackStore
      .getState()
      .startLoading("Création du compte tiers auxiliaire...");
    try {
      await comptabiliteApi.createCompteAuxiliaire({
        compteCollectifId: selectedCompte.id,
        codeAuxiliaire: newAuxCode.toUpperCase(),
        intitule: newAuxIntitule,
        typeTiers: newAuxType,
      });
      setShowAuxModal(false);
      const code = newAuxCode.toUpperCase();
      setNewAuxCode("");
      setNewAuxIntitule("");
      await openAuxiliaires(selectedCompte);
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Tiers auxiliaire créé",
        message: `Le compte auxiliaire ${code} a été rattaché avec succès.`,
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur création tiers",
        message: err.message || "Erreur lors de la création du compte auxiliaire.",
      });
    } finally {
      setIsSubmittingAux(false);
    }
  };

  const openModelesModal = async () => {
    setShowModelesModal(true);
    if (modeles.length === 0) {
      setIsLoadingModeles(true);
      try {
        const res = await comptabiliteApi.getPlanComptableModeles({ paysCode: "BJ" });
        setModeles(res);
      } catch (err: any) {
        const msg = err?.message || "Impossible de charger les modèles SYSCOHADA.";
        console.warn("Erreur chargement modèles SYSCOHADA:", msg);
        showResult({
          variant: "error",
          title: "Chargement impossible",
          message: msg,
        });
      } finally {
        setIsLoadingModeles(false);
      }
    }
  };

  const handleActivateModele = async (m: any) => {
    setActivatingModeleNum(m.numeroCompte);
    useActionFeedbackStore
      .getState()
      .startLoading(`Activation du compte SYSCOHADA ${m.numeroCompte}...`);
    try {
      await comptabiliteApi.createCompte({
        numero: m.numeroCompte,
        intitule: m.libelle,
        classe: m.classe,
        sensAttendu: m.natureSens === "CREDIT" ? "CREDITEUR" : "DEBITEUR",
        actif: true,
      });
      await chargerComptes();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Compte SYSCOHADA activé",
        message: `Le compte ${m.numeroCompte} - ${m.libelle} a été ajouté/activé dans votre plan.`,
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur activation",
        message: err.message || "Impossible d'activer ce compte modèle.",
      });
    } finally {
      setActivatingModeleNum(null);
    }
  };

  const handleExportPlan = async (format: "xlsx" | "csv") => {
    const XLSX = await import("xlsx");
    const dataToExport = comptesFiltres.map((c) => ({
      "Numéro de Compte": c.numero,
      "Intitulé du Compte": c.intitule,
      "Classe": c.classe,
      "Sens Attendu": c.sensAttendu,
      "Statut": c.actif ? "ACTIF" : "DESACTIVE",
      "Mouvementé": c.mouvemente ? "OUI" : "NON",
    }));

    const headers = [
      "Numéro de Compte",
      "Intitulé du Compte",
      "Classe",
      "Sens Attendu",
      "Statut",
      "Mouvementé",
    ];
    const previewRows = dataToExport.map((r) => [
      String(r["Numéro de Compte"] ?? ""),
      String(r["Intitulé du Compte"] ?? ""),
      String(r["Classe"] ?? ""),
      String(r["Sens Attendu"] ?? ""),
      String(r["Statut"] ?? ""),
      String(r["Mouvementé"] ?? ""),
    ]);

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Plan_Comptable");

    const fileName = `plan_comptable_syscohada.${format}`;
    if (format === "csv") {
      const csvText = "\uFEFF" + XLSX.utils.sheet_to_csv(ws, { FS: ";" });
      await previewAndDownloadFile(csvText, fileName, {
        title: "Plan Comptable SYSCOHADA (CSV)",
        summary: [
          { label: "Comptes exportés", value: String(dataToExport.length) },
          { label: "Format", value: "CSV (UTF-8, séparateur ;)" },
        ],
      });
    } else {
      const wbOut = XLSX.write(wb, { bookType: "xlsx", type: "array" });
      const blob = new Blob([wbOut], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      await previewAndDownloadFile(blob, fileName, {
        title: "Plan Comptable SYSCOHADA (Excel)",
        summary: [
          { label: "Comptes exportés", value: String(dataToExport.length) },
          { label: "Format", value: "Excel (.xlsx)" },
        ],
        previewTable: {
          headers,
          rows: previewRows,
          totalRows: dataToExport.length,
        },
      });
    }
  };

  const comptesFiltres = filtrerComptes();

  const comptesPagination = usePagination(comptesFiltres, 25);

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Plan Comptable SYSCOHADA
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Nomenclature officielle OHADA révisée - 9 classes de comptes et comptes auxiliaires tiers (classe 4).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={openModelesModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300 transition justify-center"
          >
            Référentiel SYSCOHADA
          </button>
          <button
            type="button"
            onClick={() => handleExportPlan("xlsx")}
            disabled={comptesFiltres.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition justify-center"
          >
            <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Exporter Excel
          </button>
          <button
            type="button"
            onClick={() => handleExportPlan("csv")}
            disabled={comptesFiltres.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition justify-center"
          >
            CSV
          </button>
          <button
            onClick={() => setShowImportModal(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition justify-center"
          >
            <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Importer Excel / CSV
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 transition justify-center"
          >
            <PlusIcon className="w-4 h-4" />
            Créer un Compte
          </button>
        </div>
      </div>

      {/* Onboarding nouvelle entreprise si le plan comptable est vide */}
      {!isLoading && isPlanEmpty && (
        <OnboardingPlanComptableBanner
          onCompleted={chargerComptes}
          onOpenImportModal={() => setShowImportModal(true)}
        />
      )}

      {/* Classes Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setClasseActive(0)}
          className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            classeActive === 0
              ? "bg-blue-600 text-white shadow"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
          }`}
        >
          Tous ({comptes.length})
        </button>
        {CLASSES_SYSCOHADA.map((cl) => (
          <button
            key={cl.classe}
            onClick={() => setClasseActive(cl.classe)}
            className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              classeActive === cl.classe
                ? "bg-blue-600 text-white shadow"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
            }`}
          >
            Cl. {cl.classe}
          </button>
        ))}
      </div>

      {/* Search Input */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="relative">
          <input
            type="text"
            placeholder="Rechercher par numéro de compte ou intitulé (ex: 411, Fournisseurs, Banque, 701)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
          />
        </div>
      </div>

      {/* Accounts Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50/75 text-xs font-semibold uppercase tracking-wider text-gray-600 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
              <th className="py-3 px-4">Numéro</th>
              <th className="py-3 px-4">Intitulé SYSCOHADA</th>
              <th className="py-3 px-4">Classe</th>
              <th className="py-3 px-4">Sens Attendu</th>
              <th className="py-3 px-4">Auxiliaires</th>
              <th className="py-3 px-4 text-center">Mouvementé</th>
              <th className="py-3 px-4 text-center">Statut</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="py-6 text-center">
                  <LoadingBlock bare size="md" label="Chargement en cours" />
                </td>
              </tr>
            ) : comptesFiltres.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-gray-500">
                  Aucun compte ne correspond à votre recherche.
                </td>
              </tr>
            ) : (
              comptesPagination.paginatedItems.map((c) => (
                <tr
                  key={c.id}
                  className="hover:bg-gray-50/75 transition dark:hover:bg-gray-800/50"
                >
                  <td className="py-3 px-4 font-mono font-bold text-gray-900 dark:text-white">
                    <div className="flex items-center gap-2">
                      <span>{c.numero}</span>
                      {c.estRegroupement && (
                        <span
                          title="Compte de regroupement : on ne passe pas d'écriture directe dessus"
                          className="rounded bg-amber-100 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        >
                          Regroupement
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-medium text-gray-800 dark:text-gray-200">
                    {c.intitule}
                  </td>
                  <td className="py-3 px-4">
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      Classe {c.classe}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span
                      className={`font-semibold ${
                        c.sensAttendu === "DEBITEUR"
                          ? "text-blue-600 dark:text-blue-400"
                          : c.sensAttendu === "CREDITEUR"
                          ? "text-purple-600 dark:text-purple-400"
                          : "text-gray-500"
                      }`}
                    >
                      {c.sensAttendu}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-right">
                    {c.classe === 4 ? (
                      <button
                        onClick={() => openAuxiliaires(c)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20 transition shadow-theme-xs whitespace-nowrap"
                      >
                        Gérer tiers
                      </button>
                    ) : (
                      <span className="text-xs text-gray-400">-</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {c.mouvemente ? (
                      <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" title="Compte avec écritures" />
                    ) : (
                      <span className="inline-block h-2 w-2 rounded-full bg-gray-300 dark:bg-gray-700" title="Non mouvementé" />
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        c.actif
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                      }`}
                    >
                      {c.actif ? "Actif" : "Inactif"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDetailCompte(c)}
                        title="Consulter le détail du compte"
                        aria-label="Détail"
                        className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 hover:text-gray-900 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition shadow-theme-xs"
                      ><EyeIcon className="w-3.5 h-3.5" /> <span>Détails</span></button>
                      <button
                        type="button"
                        onClick={() => openEditModal(c)}
                        title="Modifier l'intitulé du compte"
                        aria-label="Modifier"
                        className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-brand-200 bg-brand-50/70 text-brand-600 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 transition shadow-theme-xs"
                      ><PencilSquareIcon className="w-3.5 h-3.5" /> <span>Modifier</span></button>
                      {c.classe === 4 && (
                        <button
                          type="button"
                          onClick={() => openAuxiliaires(c)}
                          title="Gérer les comptes tiers auxiliaires"
                          aria-label="Tiers"
                          className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-brand-200 bg-brand-50/70 text-brand-600 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 transition shadow-theme-xs"
                        ><UserGroupIcon className="w-3.5 h-3.5" /> <span>Tiers</span></button>
                      )}
                      <button
                        type="button"
                        disabled={togglingId === c.id}
                        onClick={() => handleToggleActif(c)}
                        title={c.actif ? "Désactiver ce compte" : "Activer ce compte"}
                        aria-label={c.actif ? "Désactiver" : "Activer"}
                        className={`inline-flex items-center justify-center rounded-lg border p-1.5 transition shadow-xs ${
                          c.actif
                            ? "border-amber-200 text-amber-600 hover:bg-amber-50 hover:border-amber-300 dark:border-amber-800/60 dark:text-amber-400 dark:hover:bg-amber-950/40"
                            : "border-emerald-200 text-emerald-600 hover:bg-emerald-50 hover:border-emerald-300 dark:border-emerald-800/60 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                        }`}
                      >
                        <PowerIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <TablePaginationBar
          currentPage={comptesPagination.currentPage}
          totalPages={comptesPagination.totalPages}
          totalItems={comptesPagination.totalItems}
          pageSize={comptesPagination.pageSize}
          startItem={comptesPagination.startItem}
          endItem={comptesPagination.endItem}
          onPageChange={comptesPagination.setCurrentPage}
          onPageSizeChange={comptesPagination.setPageSize}
          itemLabel="comptes"
        />
      </div>

      {/* Modal Créer un Compte */}
      {showAddModal && (() => {
        const cleanNum = newNumero.trim().replace(/[\s.-]/g, "");
        const firstDigit = parseInt(cleanNum.charAt(0), 10);
        const detectedClasse =
          !isNaN(firstDigit) && firstDigit >= 1 && firstDigit <= 9 ? firstDigit : null;
        const detectedClasseLabel = detectedClasse
          ? CLASSES_SYSCOHADA.find((c) => c.classe === detectedClasse)?.libelle
          : null;
        const isDuplicateNumero =
          cleanNum.length >= 2 && comptes.some((c) => c.numero === cleanNum);
        const hasEF002Violation =
          detectedClasse !== null && detectedClasse !== 4 && !/^\d*$/.test(cleanNum);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl dark:bg-gray-900">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Ajouter un Compte Personnalisé
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Conformément à l&apos;AUDCIF, le compte doit respecter la racine de sa classe.
              </p>

              <form onSubmit={handleCreateCompte} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Numéro de compte (ex: 411100, 601100)
                  </label>
                  <input
                    type="text"
                    required
                    value={newNumero}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewNumero(val);
                      const c = parseInt(val.trim().charAt(0), 10);
                      if (c === 1 || c === 7) setNewSens("CREDITEUR");
                      else if (c === 2 || c === 3 || c === 5 || c === 6) setNewSens("DEBITEUR");
                    }}
                    placeholder="Ex: 411100"
                    className={`mt-1 w-full rounded-lg border p-2.5 text-sm dark:bg-gray-800 dark:text-white ${
                      hasEF002Violation || isDuplicateNumero
                        ? "border-amber-500 focus:border-amber-500"
                        : "border-gray-300 dark:border-gray-700"
                    }`}
                  />
                  {detectedClasseLabel && (
                    <p className="mt-1 text-xs font-medium text-blue-600 dark:text-blue-400">
                      📂 {detectedClasseLabel}
                    </p>
                  )}
                  {hasEF002Violation && (
                    <p className="mt-1 rounded bg-amber-50 p-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                      ⚠️ <strong>Norme SYSCOHADA :</strong> Seule la classe 4 (Tiers) autorise des lettres (ex: 411CLI01). Les autres classes (1, 2, 3, 5, 6, 7, 8, 9) doivent comporter des chiffres uniquement.
                    </p>
                  )}
                  {isDuplicateNumero && (
                    <p className="mt-1 rounded bg-blue-50 p-2 text-xs text-blue-800 dark:bg-blue-950/40 dark:text-blue-300">
                      ℹ️ Le compte <strong>{cleanNum}</strong> existe déjà dans votre plan comptable. S&apos;il a été désactivé, l&apos;enregistrement le réactivera.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Intitulé du compte
                  </label>
                  <input
                    type="text"
                    required
                    value={newIntitule}
                    onChange={(e) => setNewIntitule(e.target.value)}
                    placeholder="Ex: Clients zone UEMOA"
                    className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Sens attendu
                  </label>
                  <Select2
                    value={newSens}
                    onChange={(e: any) => setNewSens(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-300 p-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="DEBITEUR">Débiteur (Actif / Charges)</option>
                    <option value="CREDITEUR">Créditeur (Passif / Produits)</option>
                    <option value="INDETERMINE">Indéterminé (Mixte)</option>
                  </Select2>
                </div>

                <div className="rounded-lg bg-gray-50 p-2.5 text-xs text-gray-600 dark:bg-gray-800/60 dark:text-gray-400">
                  <p className="font-semibold text-gray-700 dark:text-gray-300">💡 Guide SYSCOHADA :</p>
                  <ul className="mt-1 list-inside list-disc space-y-0.5 text-[11px]">
                    <li>Les 443 comptes standards (101, 212, 401, 411, 521...) sont déjà inclus.</li>
                    <li>Pour un client ou fournisseur individuel, créez plutôt un <strong>Compte Auxiliaire</strong> rattaché à 411 ou 401 via l&apos;icône 👥.</li>
                  </ul>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || hasEF002Violation}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50 transition"
                  >
                    {isSubmitting ? "Création..." : "Enregistrer"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Modal Détail Compte */}
      {detailCompte && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4 dark:border-gray-800">
              <div>
                <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                  COMPTE {detailCompte.numero}
                </span>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {detailCompte.intitule}
                </h2>
              </div>
              <button
                onClick={() => setDetailCompte(null)}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
              <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                <span className="text-gray-500 dark:text-gray-400">Classe Comptable</span>
                <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                  Classe {detailCompte.classe}
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                <span className="text-gray-500 dark:text-gray-400">Sens Attendu</span>
                <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                  {detailCompte.sensAttendu}
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                <span className="text-gray-500 dark:text-gray-400">Statut du Compte</span>
                <p className="mt-1 font-semibold">
                  <span
                    className={`inline-block rounded px-2 py-0.5 text-[11px] ${
                      detailCompte.actif
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300"
                    }`}
                  >
                    {detailCompte.actif ? "Actif" : "Inactif"}
                  </span>
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                <span className="text-gray-500 dark:text-gray-400">Mouvements Enregistrés</span>
                <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                  {detailCompte.mouvemente ? "Oui (écritures existantes)" : "Aucune écriture"}
                </p>
              </div>
              <div className="col-span-2 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                <span className="text-gray-500 dark:text-gray-400">Conformité AUDCIF / SYSCOHADA</span>
                <p className="mt-1 text-gray-700 dark:text-gray-300">
                  {detailCompte.estRacineSyscohada
                    ? "Compte officiel racine du plan comptable général OHADA révisé."
                    : "Sous-compte divisionnaire personnalisé créé pour les besoins de l'entreprise."}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const c = detailCompte;
                    setDetailCompte(null);
                    openEditModal(c);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:border-blue-500/40 dark:text-blue-400 justify-center transition"
                >
                  <PencilSquareIcon className="w-3.5 h-3.5" />
                  Modifier
                </button>
                {detailCompte.classe === 4 && (
                  <button
                    type="button"
                    onClick={() => {
                      const c = detailCompte;
                      setDetailCompte(null);
                      openAuxiliaires(c);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-400 justify-center transition"
                  >
                    <UserGroupIcon className="w-3.5 h-3.5" />
                    Gérer Tiers
                  </button>
                )}
                <button
                  type="button"
                  disabled={togglingId === detailCompte.id}
                  onClick={() => handleToggleActif(detailCompte)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 justify-center transition shadow-theme-xs"
                >
                  <PowerIcon className="w-3.5 h-3.5" />
                  {detailCompte.actif ? "Désactiver" : "Activer"}
                </button>
              </div>
              <button
                onClick={() => setDetailCompte(null)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-100 px-4 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 transition"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Modifier Compte */}
      {editCompte && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Modifier le Compte : {editCompte.numero}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Mise à jour de l'intitulé et des règles de fonctionnement SYSCOHADA.
            </p>

            <form onSubmit={handleUpdateCompte} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Numéro de compte (Non modifiable)
                </label>
                <input
                  type="text"
                  disabled
                  value={editCompte.numero}
                  className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 bg-gray-100 font-mono text-gray-600 dark:text-gray-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Intitulé du compte {Boolean(editCompte.estRacineSyscohada || (editCompte as any).modeleId) && "(Figé SYSCOHADA EF-001)"}
                </label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editCompte.estRacineSyscohada || (editCompte as any).modeleId)}
                  value={editIntitule}
                  onChange={(e) => setEditIntitule(e.target.value)}
                  className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Sens attendu
                </label>
                <Select2
                  value={editSens}
                  onChange={(e: any) => setEditSens(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 p-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                >
                  <option value="DEBITEUR">Débiteur (Actif / Charges)</option>
                  <option value="CREDITEUR">Créditeur (Passif / Produits)</option>
                  <option value="INDETERMINE">Indéterminé (Mixte)</option>
                </Select2>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditCompte(null)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isEditing}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 transition"
                >
                  {isEditing ? "Enregistrement..." : "Enregistrer les modifications"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Drawer / Modal Comptes Auxiliaires (Tiers) */}
      {selectedCompte && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/40 backdrop-blur-xs">
          <div className="h-full w-full max-w-lg bg-white p-6 shadow-2xl overflow-y-auto dark:bg-gray-900">
            <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-800">
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  Comptes Auxiliaires : {selectedCompte.numero}
                </h2>
                <p className="text-xs text-gray-500">{selectedCompte.intitule}</p>
              </div>
              <button
                onClick={() => setSelectedCompte(null)}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                {auxiliaires.length} tiers rattachés
              </span>
              <button
                onClick={() => setShowAuxModal(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600 justify-center transition shadow-theme-xs"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                Nouveau Tiers
              </button>
            </div>

            {/* Formulaire ajout rapide tiers */}
            {showAuxModal && (
              <form onSubmit={handleCreateAuxiliaire} className="mt-4 rounded-lg border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
                <h3 className="text-xs font-bold text-blue-950 dark:text-blue-300">
                  Ajouter un compte auxiliaire (alphanumérique jusqu'à 13 car.)
                </h3>
                <div className="mt-3 space-y-3">
                  <div>
                    <label className="text-[11px] font-medium text-gray-700 dark:text-gray-300">
                      Code Auxiliaire (ex: CL001, FO-TOTAL)
                    </label>
                    <input
                      type="text"
                      required
                      value={newAuxCode}
                      onChange={(e) => setNewAuxCode(e.target.value)}
                      className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 uppercase"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-gray-700 dark:text-gray-300">
                      Raison Sociale / Nom
                    </label>
                    <input
                      type="text"
                      required
                      value={newAuxIntitule}
                      onChange={(e) => setNewAuxIntitule(e.target.value)}
                      className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-gray-700 dark:text-gray-300">
                      Type de tiers
                    </label>
                    <Select2
                      value={newAuxType}
                      onChange={(e: any) => setNewAuxType(e.target.value)}
                      className="mt-1 w-full rounded border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    >
                      <option value="CLIENT">Client</option>
                      <option value="FOURNISSEUR">Fournisseur</option>
                      <option value="SALARIE">Salarié</option>
                      <option value="AUTRE">Autre</option>
                    </Select2>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAuxModal(false)}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100 dark:text-gray-300 font-medium transition"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingAux}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition shadow-theme-xs"
                    >
                      {isSubmittingAux ? "Ajout..." : "Ajouter"}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Liste des auxiliaires */}
            <div className="mt-4 space-y-2">
              {auxiliaires.length === 0 ? (
                <p className="py-8 text-center text-xs text-gray-400">
                  Aucun compte auxiliaire pour le moment.
                </p>
              ) : (
                auxiliaires.map((aux) => (
                  <div
                    key={aux.id}
                    className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50/50 p-3 dark:border-gray-800 dark:bg-gray-800/40"
                  >
                    <div>
                      <span className="font-mono text-xs font-bold text-gray-900 dark:text-white">
                        {aux.codeAuxiliaire}
                      </span>
                      <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
                        {aux.intitule}
                      </p>
                    </div>
                    <span className="rounded bg-gray-200 px-2 py-0.5 text-[10px] font-semibold text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                      {aux.typeTiers}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {/* Modal Référentiel Modèle SYSCOHADA (UC-01) */}
      {showModelesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3 dark:border-gray-800">
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  Référentiel Modèle SYSCOHADA (UC-01)
                </h2>
                <p className="text-xs text-gray-500">
                  Consultez la nomenclature officielle et activez directement les comptes manquants.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModelesModal(false)}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                ✕
              </button>
            </div>
            <input
              type="text"
              placeholder="Filtrer par numéro ou libellé (ex: 601, Clients, TVA)..."
              value={modeleSearch}
              onChange={(e) => setModeleSearch(e.target.value)}
              className="mt-3 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
            />
            <div className="mt-3 flex-1 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-800">
              {isLoadingModeles ? (
                <div className="py-10 text-center text-xs text-gray-400">Chargement du référentiel...</div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-gray-50 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                    <tr>
                      <th className="px-3 py-2">Numéro</th>
                      <th className="px-3 py-2">Libellé officiel</th>
                      <th className="px-3 py-2">Classe</th>
                      <th className="px-3 py-2 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {modeles
                      .filter(
                        (m) =>
                          !modeleSearch.trim() ||
                          String(m.numeroCompte).toLowerCase().includes(modeleSearch.toLowerCase()) ||
                          String(m.libelle).toLowerCase().includes(modeleSearch.toLowerCase()),
                      )
                      .slice(0, 120)
                      .map((m) => {
                        const dejaPresent = comptes.some((c) => c.numero === m.numeroCompte);
                        return (
                          <tr key={m.id}>
                            <td className="px-3 py-2 font-mono font-bold text-gray-900 dark:text-white">{m.numeroCompte}</td>
                            <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{m.libelle}</td>
                            <td className="px-3 py-2">Cl. {m.classe}</td>
                            <td className="px-3 py-2 text-right whitespace-nowrap">
                              {dejaPresent ? (
                                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                  Déjà activé
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={activatingModeleNum === m.numeroCompte}
                                  onClick={() => handleActivateModele(m)}
                                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20 transition shadow-theme-xs whitespace-nowrap"
                                >
                                  {activatingModeleNum === m.numeroCompte ? "Activation..." : "Activer"}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Import Excel / CSV */}
      <ImportPlanComptableModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onSuccess={chargerComptes}
              />
    </div>
  );
};
