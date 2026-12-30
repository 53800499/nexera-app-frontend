"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { rhApi } from "../services/rhApi.service";
import type {
  RhCyclePaie,
  RhEmploye,
  RhNoteFraisPaieItem,
  RhRubriquePaie,
} from "../types/rh.types";
import { BulletinPaieDetailModal } from "./BulletinPaieDetailModal";
import { Modal } from "@/components/ui/modal";
import { useActionFeedback, useToast, ErrorState, LoadingBlock, Spinner } from "@/shared/components/feedback";
import { BoltIcon, LockIcon, FileIcon, DocsIcon, DownloadIcon, EyeIcon, CheckCircleIcon, CloseIcon } from "@/icons";
import { useBulletinPdf } from "../pdf/useBulletinPdf";
import { getPayrollCycleStatusBadge } from "../utils/rhFormatters";
import { useRhAccess } from "../hooks/useRhAccess";
import { Select2 } from "@/components/ui/Select2";

interface Props {
  cycleId: string;
}

export const CyclePaieDetailView: React.FC<Props> = ({ cycleId }) => {
  const { runAction } = useActionFeedback();
  const toast = useToast();
  const {
    canCalculatePayroll,
    canValidatePayroll,
    canExportAccounting,
    canManageDeclarations,
  } = useRhAccess();
  const { downloadPdf, isExporting: isExportingPdf } = useBulletinPdf();
  const [cycle, setCycle] = useState<RhCyclePaie | null>(null);
  const [rubriques, setRubriques] = useState<RhRubriquePaie[]>([]);
  const [employes, setEmployes] = useState<RhEmploye[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [selectedBulletinId, setSelectedBulletinId] = useState<string | null>(null);
  const [isBulletinModalOpen, setIsBulletinModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"bulletins" | "variables" | "quotient" | "od">("bulletins");

  // Modal Variable
  const [isVarModalOpen, setIsVarModalOpen] = useState(false);
  const [varForm, setVarForm] = useState({
    employeId: "",
    rubriquePaieId: "",
    montant: 50000,
    commentaire: "",
  });

  // Saisie en lot variables + Notes de frais (SFD §16.4)
  const varImportRef = React.useRef<HTMLInputElement>(null);
  const [isBatchVarOpen, setIsBatchVarOpen] = useState(false);
  const [batchRubriqueId, setBatchRubriqueId] = useState("");
  const [batchRows, setBatchRows] = useState<
    Record<string, { montant: number; commentaire: string }>
  >({});
  const [notesFraisPending, setNotesFraisPending] = useState<RhNoteFraisPaieItem[]>([]);
  const [isNdfModalOpen, setIsNdfModalOpen] = useState(false);

  // Modal 13e Mois / Rémunération Exceptionnelle
  const [isExcepModalOpen, setIsExcepModalOpen] = useState(false);
  const [excepForm, setExcepForm] = useState({
    employeId: "",
    typeRemuneration: "TREIZIEME_MOIS",
    montantBrut: 350000,
    anneeConcernee: 2026,
    periodeAcquisitionMois: 12,
    tauxAbattementApplique: 25,
  });

  const loadCycle = async () => {
    try {
      setLoading(true);
      setError(null);
      const [res, rubs, empsRes, ndfRes] = await Promise.all([
        rhApi.getCycleById(cycleId),
        rhApi.listRubriques("BJ").catch(() => []),
        rhApi.listEmployes({ statut: "ACTIF" }).catch(() => []),
        rhApi.listNotesFraisCycle(cycleId).catch(() => []),
      ]);
      const rubsList = Array.isArray(rubs) ? rubs : ((rubs as any)?.data || []);
      const allEmps = Array.isArray(empsRes) ? empsRes : ((empsRes as any)?.data || []);
      setCycle(res);
      setRubriques(rubsList);
      setNotesFraisPending(Array.isArray(ndfRes) ? ndfRes : []);
      const emps = allEmps.length > 0 ? allEmps : res?.bulletinsPaie?.map((b: any) => b.employe).filter(Boolean) || [];
      setEmployes(emps);
      if (emps.length > 0) {
        setVarForm((prev) => ({ ...prev, employeId: prev.employeId || emps[0].id }));
        setExcepForm((prev) => ({ ...prev, employeId: prev.employeId || emps[0].id }));
      }
      if (res?.annee) {
        setExcepForm((prev) => ({ ...prev, anneeConcernee: res.annee }));
      }
      if (rubsList.length > 0) {
        setVarForm((prev) => ({ ...prev, rubriquePaieId: prev.rubriquePaieId || rubsList[0].id }));
        setBatchRubriqueId((prev) => prev || rubsList[0].id);
      }
    } catch (err: any) {
      console.warn("Erreur chargement cycle:", err?.message || err);
      setError(
        err?.message ||
          "Serveur ou réseau indisponible. Vérifiez la connexion au serveur API et réessayez.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCycle();
  }, [cycleId]);

  const handleCalculate = async () => {
    await runAction({
      confirm: {
        title: "Calculer la paie du cycle ?",
        message: "Cette opération recalcule tous les salaires bruts, retenues ITS/CNSS et charges patronales pour l'ensemble des collaborateurs éligibles.",
        confirmLabel: "Lancer le calcul (1-Clic)",
        variant: "default",
      },
      loadingMessage: "Calcul du moteur de paie en cours...",
      success: {
        title: "Calcul de paie terminé",
        message: "Tous les bulletins de salaire ont été actualisés avec succès.",
      },
      error: {
        title: "Erreur de calcul",
        message: "Le calcul de paie n'a pas pu aboutir. Vérifiez les paramètres et contrats.",
      },
      action: async () => {
        setCalculating(true);
        try {
          await rhApi.calculateCycle(cycleId);
          await loadCycle();
        } finally {
          setCalculating(false);
        }
      },
    });
  };

  const [isOperating, setIsOperating] = useState(false);

  const handleValidate = async () => {
    setIsOperating(true);
    try {
      await runAction({
        confirm: {
          title: "Valider et clôturer ce cycle de paie ?",
          message: "Cette action verrouille définitivement la période et fige les bulletins de salaire. Aucune modification ultérieure ne sera possible.",
          confirmLabel: "Clôturer le cycle",
          variant: "warning",
        },
        loadingMessage: "Clôture du cycle en cours...",
        success: {
          title: "Cycle de paie clôturé",
          message: `Le cycle ${cycle?.codeCycle || ""} a été validé et verrouillé avec succès.`,
        },
        error: {
          title: "Erreur de clôture",
          message: "Impossible de valider le cycle. Vérifiez que la paie a bien été calculée au préalable.",
        },
        action: async () => {
          await rhApi.validateCycle(cycleId);
          await loadCycle();
        },
      });
    } finally {
      setIsOperating(false);
    }
  };

  const handleGenerateOd = async () => {
    setIsOperating(true);
    try {
      await runAction({
        confirm: {
          title: "Générer la pièce d'OD de paie ?",
          message: "Génère l'écriture comptable d'Opérations Diverses équilibrée (SYSCOHADA classe 6 / 42 / 43 / 44).",
          confirmLabel: "Générer l'OD",
          variant: "default",
        },
        loadingMessage: "Génération de la pièce comptable...",
        success: {
          title: "Écriture comptable générée",
          message: "La pièce d'OD de paie a été générée et équilibrée avec succès.",
        },
        error: {
          title: "Erreur de génération",
          message: "Impossible de générer l'écriture comptable d'OD.",
        },
        action: async () => {
          await rhApi.generateOdPaie(cycleId);
          await loadCycle();
          setActiveTab("od");
        },
      });
    } finally {
      setIsOperating(false);
    }
  };

  const handleGenerateDeclarations = async () => {
    setIsOperating(true);
    try {
      await runAction({
        confirm: {
          title: "Générer les déclarations fiscales et sociales officielles ?",
          message: "Compile les bordereaux déclaratifs mensuels ITS, VPS (DGI - échéance le 10) et cotisations CNSS (échéance le 15) pour ce cycle.",
          confirmLabel: "Générer les déclarations",
          variant: "default",
        },
        loadingMessage: "Compilation des bordereaux fiscaux et sociaux...",
        success: {
          title: "Déclarations générées",
          message: "Les bordereaux ITS, VPS et CNSS sont prêts pour la télé-déclaration.",
        },
        error: {
          title: "Erreur de génération",
          message: "Impossible de générer les déclarations fiscales et sociales.",
        },
        action: async () => {
          await rhApi.generateDeclarations(cycleId);
          await loadCycle();
        },
      });
    } finally {
      setIsOperating(false);
    }
  };

  const handleExportOrdreVirement = async () => {
    setIsOperating(true);
    try {
      const ordre = await rhApi.getOrdreVirement(cycleId);
      const rows = (ordre?.beneficiaires || []).map((b: any) => ({
        Matricule: b.matricule,
        Beneficiaire: b.nomComplet,
        ModePaiement: b.modePaiement,
        Banque: b.banqueNom || "",
        RIB_IBAN_MobileMoney: b.ibanOuRib || "NON RENSEIGNE",
        NetAPayer: b.netAPayer,
        Statut: b.statutBulletin,
      }));
      if (rows.length === 0) {
        toast.warning("Aucun bénéficiaire", "Calculez d'abord les bulletins de ce cycle.");
        return;
      }
      const XLSX = await import("xlsx");
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Ordre_Virement");
      const fileName = `Ordre_Virement_${ordre.codeCycle || cycle?.codeCycle || "Paie"}.xlsx`;
      XLSX.writeFile(wb, fileName);
      if (ordre.nombreSansCoordonnees > 0) {
        toast.warning(
          "Ordre de virement exporté (RIB manquants)",
          `${ordre.nombreSansCoordonnees} salarié(s) n'ont pas encore de coordonnées bancaires / Mobile Money renseignées.`,
        );
      } else {
        toast.success(
          "Ordre de virement exporté",
          `${rows.length} bénéficiaire(s) - Total : ${formatCurrency(ordre.totalNetAPayer)}.`,
        );
      }
    } catch (err: any) {
      toast.error("Erreur export virement", err?.message || "Impossible de générer l'ordre de virement.");
    } finally {
      setIsOperating(false);
    }
  };

  const handleIntegrerAvances = async () => {
    setIsOperating(true);
    try {
      await runAction({
        confirm: {
          title: "Intégrer les retenues d'avances / prêts du mois ?",
          message: `Toutes les échéances d'avances, acomptes et prêts dues pour ce cycle seront ajoutées automatiquement en retenue sur les variables de paie (compte 421).`,
          confirmLabel: "Intégrer les échéances",
          variant: "default",
        },
        loadingMessage: "Intégration des échéances d'avances et prêts...",
        success: {
          title: "Échéances intégrées",
          message: "Les retenues d'avances/prêts du mois ont été intégrées dans le cycle.",
        },
        error: {
          title: "Erreur d'intégration",
          message: "Impossible d'intégrer les avances et prêts.",
        },
        action: async () => {
          const res = await rhApi.integrerAvancesCycle(cycleId);
          if (res?.count > 0) {
            toast.success(
              "Avances / Prêts intégrés",
              `${res.count} échéance(s) retenue(s) pour un total de ${formatCurrency(res.totalMontant)}.`,
            );
          } else {
            toast.info("Aucune échéance due", "Aucune échéance d'avance ou de prêt n'est due sur cette période.");
          }
          await loadCycle();
        },
      });
    } finally {
      setIsOperating(false);
    }
  };

  const handleEnvoyerBulletinsEmail = async () => {
    setIsOperating(true);
    try {
      await runAction({
        confirm: {
          title: "Envoyer les bulletins de paie par email ?",
          message: `Chaque salarié disposant d'une adresse email recevra le récapitulatif de son bulletin pour le cycle ${cycle?.codeCycle || ""}.`,
          confirmLabel: "Envoyer les emails",
          variant: "default",
        },
        loadingMessage: "Envoi des bulletins par email en cours...",
        success: {
          title: "Diffusion terminée",
          message: "La diffusion des bulletins par email a été exécutée.",
        },
        error: {
          title: "Erreur d'envoi",
          message: "Impossible d'envoyer les bulletins par email.",
        },
        action: async () => {
          const res = await rhApi.envoyerBulletinsCycleEmail(cycleId);
          if (res?.envoyes > 0) {
            toast.success(
              "Bulletins diffusés",
              `${res.envoyes}/${res.total} envoyé(s)${res.sansEmail ? ` • ${res.sansEmail} sans email` : ""}${res.echecs ? ` • ${res.echecs} échec(s)` : ""}.`,
            );
          } else {
            toast.warning(
              "Aucun email envoyé",
              `${res?.sansEmail || 0} salarié(s) sans email, ${res?.echecs || 0} non envoyé(s) (vérifiez la configuration SMTP dans Paramètres).`,
            );
          }
        },
      });
    } finally {
      setIsOperating(false);
    }
  };

  const handlePayerSalaires = async () => {
    setIsOperating(true);
    try {
      await runAction({
        confirm: {
          title: "Confirmer le paiement des salaires du cycle ?",
          message: `Montant total net à payer : ${formatCurrency(totalNet)}. Cette action marque tous les bulletins PAYE, clôture le cycle et comptabilise le règlement en Trésorerie (Débit 422 / Crédit 5211).`,
          confirmLabel: "Confirmer le paiement",
          variant: "warning",
        },
        loadingMessage: "Enregistrement du paiement des salaires et écriture de trésorerie...",
        success: {
          title: "Salaires payés et comptabilisés",
          message: "Tous les bulletins ont été marqués PAYE et le décaissement (422 -> 5211) a été enregistré en Comptabilité.",
        },
        error: {
          title: "Erreur de paiement",
          message: "Impossible d'enregistrer le paiement des salaires.",
        },
        action: async () => {
          await rhApi.payerSalairesCycle(cycleId, { modePaiement: "VIREMENT_BANCAIRE" });
          await loadCycle();
        },
      });
    } finally {
      setIsOperating(false);
    }
  };

  const handleSaveVariable = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsOperating(true);
    try {
      await runAction({
        loadingMessage: "Enregistrement de l'élément variable...",
        success: {
          title: "Élément variable enregistré",
          message: "L'élément variable a été affecté au salarié pour ce cycle de paie.",
        },
        error: {
          title: "Erreur d'enregistrement",
          message: "Impossible d'enregistrer l'élément variable.",
        },
        action: async () => {
          await rhApi.saveVariable(cycleId, varForm);
          setIsVarModalOpen(false);
          await loadCycle();
        },
      });
    } finally {
      setIsOperating(false);
    }
  };

  const handleSaveExceptionnelle = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsOperating(true);
    try {
      await runAction({
        loadingMessage: "Calcul du quotient fiscal (Art. 126 CGI) et enregistrement...",
        success: {
          title: "Rémunération exceptionnelle enregistrée",
          message: "L'impôt lissé par la méthode du quotient (Art. 126 CGI) a été calculé.",
        },
        error: {
          title: "Erreur d'enregistrement",
          message: "Impossible d'enregistrer la rémunération exceptionnelle.",
        },
        action: async () => {
          await rhApi.createRemunerationExceptionnelle(cycleId, excepForm);
          setIsExcepModalOpen(false);
          setActiveTab("quotient");
          await loadCycle();
        },
      });
    } finally {
      setIsOperating(false);
    }
  };

  const handleSaveBatchVariables = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchRubriqueId) {
      toast.warning("Rubrique requise", "Sélectionnez une rubrique de paie.");
      return;
    }
    const elements = Object.entries(batchRows)
      .filter(([, val]) => Number(val.montant) > 0)
      .map(([employeId, val]) => ({
        employeId,
        rubriquePaieId: batchRubriqueId,
        montant: Number(val.montant),
        commentaire: val.commentaire || undefined,
      }));

    if (elements.length === 0) {
      toast.warning("Aucun montant saisi", "Renseignez au moins un montant supérieur à 0.");
      return;
    }

    setIsOperating(true);
    try {
      await runAction({
        loadingMessage: `Enregistrement de ${elements.length} élément(s) variable(s)...`,
        success: {
          title: "Saisie en lot enregistrée",
          message: `${elements.length} élément(s) variable(s) affectés au cycle.`,
        },
        error: {
          title: "Erreur d'enregistrement",
          message: "Impossible d'enregistrer les variables en lot.",
        },
        action: async () => {
          await rhApi.batchSaveVariables(cycleId, { elements });
          setIsBatchVarOpen(false);
          setBatchRows({});
          await loadCycle();
        },
      });
    } finally {
      setIsOperating(false);
    }
  };

  const handleImportVariablesFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const buffer = await file.arrayBuffer();
    const XLSX = await import("xlsx");
    const wb = XLSX.read(buffer, { type: "array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(ws);

    const empByMat = new Map(
      employes.map((emp) => [String(emp.matricule || "").trim().toUpperCase(), emp.id]),
    );
    const rubByCode = new Map(
      rubriques.map((r) => [String(r.code || "").trim().toUpperCase(), r.id]),
    );

    const elements = rawRows
      .map((r) => {
        const mat = String(r.Matricule || r.matricule || "").trim().toUpperCase();
        const codeRub = String(r.CodeRubrique || r.codeRubrique || r.Rubrique || "").trim().toUpperCase();
        const employeId = r.employeId || empByMat.get(mat);
        const rubriquePaieId = r.rubriquePaieId || rubByCode.get(codeRub) || batchRubriqueId;
        const montant = Number(r.Montant ?? r.montant ?? 0);
        if (!employeId || !rubriquePaieId || montant <= 0) return null;
        return {
          employeId,
          rubriquePaieId,
          montant,
          commentaire: String(r.Commentaire || r.commentaire || "").trim() || undefined,
        };
      })
      .filter(Boolean);

    if (elements.length === 0) {
      toast.warning(
        "Aucune ligne valide",
        "Vérifiez les colonnes Matricule, CodeRubrique et Montant dans votre fichier.",
      );
      return;
    }

    setIsOperating(true);
    try {
      await runAction({
        loadingMessage: `Importation de ${elements.length} variable(s) de paie...`,
        success: {
          title: "Variables importées",
          message: `${elements.length} élément(s) variable(s) importés sur le cycle.`,
        },
        error: {
          title: "Erreur d'importation",
          message: "Impossible d'importer le lot de variables.",
        },
        action: async () => {
          await rhApi.batchSaveVariables(cycleId, { elements: elements as any[] });
          await loadCycle();
        },
      });
    } finally {
      setIsOperating(false);
    }
  };

  const handleIntegrerNotesFrais = async () => {
    setIsOperating(true);
    try {
      await runAction({
        loadingMessage: "Intégration des remboursements Notes de Frais validés...",
        success: {
          title: "Notes de Frais intégrées",
          message: "Les remboursements exonérés ont été ajoutés aux variables du cycle.",
        },
        error: {
          title: "Erreur d'intégration",
          message: "Impossible d'intégrer les notes de frais.",
        },
        action: async () => {
          await rhApi.integrerNotesFraisCycle(cycleId);
          setIsNdfModalOpen(false);
          await loadCycle();
        },
      });
    } finally {
      setIsOperating(false);
    }
  };

  const formatCurrency = (val?: number) =>
    new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "XOF",
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }).format(val || 0);

  const formatNumber = (val?: number | null) =>
    new Intl.NumberFormat("fr-FR", {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }).format(Number(val) || 0);

  if (loading && !cycle) {
    return <LoadingBlock label="Chargement en cours" minHeight="min-h-[256px]" />;
  }

  if (error && !cycle) {
    return (
      <div className="py-8">
        <ErrorState
          title="Serveur ou réseau indisponible"
          message={error}
          onRetry={loadCycle}
        />
      </div>
    );
  }

  if (!cycle) {
    return (
      <div className="py-8">
        <ErrorState
          title="Cycle de paie introuvable"
          message="Impossible d'accéder aux informations de ce cycle de paie."
          onRetry={loadCycle}
        />
      </div>
    );
  }

  // Agréger les totaux des bulletins
  const totalBrut = cycle.bulletinsPaie?.reduce((s, b) => s + b.totalSalaireBrut, 0) || 0;
  const totalNet = cycle.bulletinsPaie?.reduce((s, b) => s + b.netAPayer, 0) || 0;
  const totalIts = cycle.bulletinsPaie?.reduce((s, b) => s + b.montantImpotSalaire, 0) || 0;
  const totalCnss = cycle.bulletinsPaie?.reduce((s, b) => s + b.montantCnssSalariale + b.montantCnssPatronale, 0) || 0;
  const totalVps = cycle.bulletinsPaie?.reduce((s, b) => s + b.montantVpsPatronale, 0) || 0;

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-warning-200 bg-warning-50 p-4 text-sm text-warning-800 dark:border-warning-900/50 dark:bg-warning-950/50 dark:text-warning-300">
          <span>{error}</span>
          <button
            onClick={loadCycle}
            className="ml-4 font-semibold text-brand-600 dark:text-brand-400 hover:underline"
          >
            Réactualiser
          </button>
        </div>
      )}
      {/* Header & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/rh/paie" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">
              ← Retour aux cycles de paie
            </Link>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            Cycle de Paie • {cycle.codeCycle}
            {(() => {
              const st = getPayrollCycleStatusBadge(cycle.statut);
              return (
                <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${st.badgeClass}`}>
                  {st.label}
                </span>
              );
            })()}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {cycle.etablissement?.raisonSociale} • Période du{" "}
            {cycle.dateDebut ? new Date(cycle.dateDebut).toLocaleDateString("fr-FR") : "-"} au{" "}
            {cycle.dateFin ? new Date(cycle.dateFin).toLocaleDateString("fr-FR") : "-"}
          </p>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {canCalculatePayroll && (
            <button
              onClick={handleCalculate}
              disabled={calculating || isOperating || cycle.statut === "VALIDE"}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 focus:outline-hidden disabled:opacity-50 transition-all active:scale-[0.98] justify-center"
            >
              {calculating ? (
                <Spinner size="xs" variant="white" />
              ) : (
                <BoltIcon className="h-6 w-6 shrink-0" />
              )}
              <span>{calculating ? "Calcul en cours..." : "Calculer la Paie (1-Clic)"}</span>
            </button>
          )}

          {canCalculatePayroll && !["VALIDE", "COMPTABILISE", "CLOTURE"].includes(cycle.statut) && (
            <button
              type="button"
              onClick={handleIntegrerAvances}
              disabled={calculating || isOperating}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-sm font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 transition-colors shadow-theme-xs justify-center"
            >
              <span>Intégrer Avances/Prêts (421)</span>
            </button>
          )}

          {canValidatePayroll && (
            <button
              onClick={handleValidate}
              disabled={calculating || isOperating || cycle.statut !== "CALCULE"}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-emerald-700 disabled:opacity-50 transition-all active:scale-[0.98] justify-center"
            >
              {isOperating ? (
                <Spinner size="xs" variant="white" />
              ) : (
                <LockIcon className="h-6 w-6 shrink-0" />
              )}
              <span>Valider & Clôturer</span>
            </button>
          )}

          {canExportAccounting && (
            <button
              onClick={handleGenerateOd}
              disabled={calculating || isOperating}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-750 transition-colors shadow-theme-xs justify-center"
            >
              <FileIcon className="h-6 w-6 shrink-0" />
              <span>Générer OD Paie</span>
            </button>
          )}

          {canManageDeclarations && (
            <button
              onClick={handleGenerateDeclarations}
              disabled={calculating || isOperating}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-750 transition-colors shadow-theme-xs justify-center"
            >
              <DocsIcon className="h-6 w-6 shrink-0" />
              <span>Déclarations fiscales & sociales</span>
            </button>
          )}

          {(cycle.bulletinsPaie?.length || 0) > 0 && (
            <button
              type="button"
              onClick={handleExportOrdreVirement}
              disabled={calculating || isOperating}
              className="inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50/70 px-4 py-2.5 text-sm font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 transition-colors shadow-theme-xs justify-center"
            >
              <DownloadIcon className="h-5 w-5 shrink-0" />
              <span>Ordre de virement</span>
            </button>
          )}

          {canValidatePayroll &&
            ["VALIDE", "COMPTABILISE", "CLOTURE"].includes(cycle.statut) &&
            (cycle.bulletinsPaie?.length || 0) > 0 && (
              <button
                type="button"
                onClick={handleEnvoyerBulletinsEmail}
                disabled={calculating || isOperating}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 transition-colors shadow-theme-xs justify-center"
              >
                <span>Diffuser par email</span>
              </button>
            )}

          {canValidatePayroll &&
            ["VALIDE", "COMPTABILISE"].includes(cycle.statut) &&
            (cycle.bulletinsPaie || []).some((b) => b.statut !== "PAYE") && (
              <button
                type="button"
                onClick={handlePayerSalaires}
                disabled={calculating || isOperating}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-indigo-700 disabled:opacity-50 transition-all active:scale-[0.98] justify-center"
              >
                <span>Payer les salaires</span>
              </button>
            )}
        </div>
      </div>

      {/* Cartes KPI du Cycle */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <span className="text-xs text-gray-500">Masse Brute</span>
          <div className="text-lg font-bold text-gray-900 dark:text-white mt-1">
            {formatCurrency(totalBrut)}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <span className="text-xs text-emerald-600 font-semibold">Net à Payer</span>
          <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {formatCurrency(totalNet)}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <span className="text-xs text-gray-500">ITS Bénin 2026</span>
          <div className="text-lg font-bold text-gray-900 dark:text-white mt-1">
            {formatCurrency(totalIts)}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <span className="text-xs text-gray-500">CNSS (3.6% + 17.4%)</span>
          <div className="text-lg font-bold text-gray-900 dark:text-white mt-1">
            {formatCurrency(totalCnss)}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <span className="text-xs text-gray-500">VPS (4 %)</span>
          <div className="text-lg font-bold text-gray-900 dark:text-white mt-1">
            {formatCurrency(totalVps)}
          </div>
        </div>
      </div>

      {/* Onglets Sous-sections */}
      <div className="flex border-b border-gray-200 dark:border-gray-800">
        {[
          { id: "bulletins", label: `Bulletins de Paie (${cycle.bulletinsPaie?.length || 0})` },
          { id: "variables", label: `Variables du Mois (${cycle.elementsVariables?.length || 0})` },
          { id: "quotient", label: `Primes Exceptionnelles & 13e Mois (${cycle.remunerationsExceptionnelles?.length || 0})` },
          { id: "od", label: "Écriture Comptable OD (SYSCOHADA)" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`border-b-2 px-5 py-3 text-sm font-medium transition-colors ${activeTab === tab.id
              ? "border-brand-500 text-brand-600 dark:border-brand-400 dark:text-brand-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Contenu Tab 1 : Bulletins */}
      {activeTab === "bulletins" && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
            <thead className="border-b border-gray-100 bg-gray-50/50 text-xs font-semibold uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50">
              <tr>
                <th className="px-6 py-4">Salarié</th>
                <th className="px-6 py-4">N° Bulletin</th>
                <th className="px-6 py-4 text-right">Salaire Brut</th>
                <th className="px-6 py-4 text-right">CNSS Salariale (3.6%)</th>
                <th className="px-6 py-4 text-right">ITS Bénin 2026</th>
                <th className="px-6 py-4 text-right">Net à Payer</th>
                <th className="px-6 py-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {cycle.bulletinsPaie && cycle.bulletinsPaie.length > 0 ? (
                cycle.bulletinsPaie.map((b) => (
                  <tr key={b.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900 dark:text-white">
                        {b.employe?.nom} {b.employe?.prenoms}
                      </div>
                      <div className="text-xs text-gray-500">{b.employe?.matricule}</div>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs font-medium text-gray-900 dark:text-white">
                      {b.numeroBulletin}
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-gray-900 dark:text-white">
                      {formatCurrency(b.totalSalaireBrut)}
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-red-600">
                      {formatCurrency(b.montantCnssSalariale)}
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-red-600">
                      {formatCurrency(b.montantImpotSalaire)}
                    </td>
                    <td className="px-6 py-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(b.netAPayer)}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBulletinId(b.id);
                            setIsBulletinModalOpen(true);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20 transition shadow-theme-xs whitespace-nowrap"
                        >
                          <EyeIcon className="h-3.5 w-3.5" />
                          <span>Voir</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadPdf({ ...b, cyclePaie: cycle })}
                          disabled={isExportingPdf}
                          title="Télécharger le bulletin PDF"
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition shadow-theme-xs whitespace-nowrap"
                        >
                          <DownloadIcon className="h-3.5 w-3.5 text-brand-600" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-500">
                    Aucun bulletin calculé. Cliquez sur <strong>"Calculer la Paie (1-Clic)"</strong> pour générer tous les bulletins du cycle.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Contenu Tab 2 : Variables */}
      {activeTab === "variables" && (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-end gap-2.5">
            {canCalculatePayroll && (
              <>
                <input
                  ref={varImportRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={handleImportVariablesFile}
                />
                <button
                  type="button"
                  onClick={() => setIsNdfModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 transition shadow-theme-xs"
                >
                  <span>Notes de Frais à intégrer ({notesFraisPending.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => varImportRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 transition shadow-theme-xs"
                >
                  <span>Importer Excel/CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsBatchVarOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-brand-200 bg-brand-50/70 px-3.5 py-2 text-sm font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 transition shadow-theme-xs"
                >
                  <span>Saisie en Lot (Grille)</span>
                </button>
                <button
                  onClick={() => setIsVarModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 transition"
                >
                  + Ajouter une Prime / Retenue Variable
                </button>
              </>
            )}
          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
            <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
              <thead className="border-b border-gray-100 bg-gray-50/50 text-xs font-semibold uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50">
                <tr>
                  <th className="px-6 py-4">Salarié</th>
                  <th className="px-6 py-4">Rubrique</th>
                  <th className="px-6 py-4">Montant</th>
                  <th className="px-6 py-4">Commentaire</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {cycle.elementsVariables && cycle.elementsVariables.length > 0 ? (
                  cycle.elementsVariables.map((v) => (
                    <tr key={v.id}>
                      <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                        {v.employe?.nom} {v.employe?.prenoms} ({v.employe?.matricule})
                      </td>
                      <td className="px-6 py-4 font-semibold text-gray-800 dark:text-gray-200">
                        {v.rubriquePaie?.code} - {v.rubriquePaie?.libelle}
                      </td>
                      <td className="px-6 py-4 font-mono font-bold text-gray-900 dark:text-white">
                        {formatCurrency(v.montant)}
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-500">{v.commentaire || "-"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-500">
                      Aucun élément variable saisi pour ce cycle.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Contenu Tab 3 : Rémunérations Exceptionnelles (Quotient Art. 126 CGI) */}
      {activeTab === "quotient" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setIsExcepModalOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 transition"
            >
              + Ajouter 13e Mois / Prime Exceptionnelle (Art. 126 CGI)
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
            <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
              <thead className="border-b border-gray-100 bg-gray-50/50 text-xs font-semibold uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50">
                <tr>
                  <th className="px-6 py-4">Salarié</th>
                  <th className="px-6 py-4">Nature</th>
                  <th className="px-6 py-4 text-right">Réf. 12 mois</th>
                  <th className="px-6 py-4 text-right">Montant Brut</th>
                  <th className="px-6 py-4 text-right">Abattement</th>
                  <th className="px-6 py-4 text-right">Base Imposable</th>
                  <th className="px-6 py-4 text-right">Quotient</th>
                  <th className="px-6 py-4 text-right">ITS Quotient</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {cycle.remunerationsExceptionnelles && cycle.remunerationsExceptionnelles.length > 0 ? (
                  cycle.remunerationsExceptionnelles.map((rx) => (
                    <tr key={rx.id}>
                      <td className="px-6 py-4 font-medium text-gray-900 dark:text-white">
                        {rx.employe?.nom} {rx.employe?.prenoms} ({rx.employe?.matricule})
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold">
                        {rx.typeRemuneration} ({rx.anneeConcernee} • {rx.periodeAcquisitionMois} mois)
                      </td>
                      <td className="px-6 py-4 text-right font-mono text-xs">
                        {formatCurrency(rx.salaireMoyenReference12m)}
                      </td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-gray-900 dark:text-white">
                        {formatCurrency(rx.montantBrut)}
                      </td>
                      <td className="px-6 py-4 text-right font-mono">{rx.tauxAbattementApplique} %</td>
                      <td className="px-6 py-4 text-right font-mono">{formatCurrency(rx.baseApresAbattement)}</td>
                      <td className="px-6 py-4 text-right font-mono text-xs">×{rx.rapportQuotient}</td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-brand-600 dark:text-brand-400">
                        {formatCurrency(rx.impotCalculeQuotient)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-gray-500">
                      Aucune gratification ou 13e mois enregistré sur ce cycle.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Contenu Tab 4 : Écriture Comptable OD */}
      {activeTab === "od" && (
        <div className="space-y-4">
          {cycle.ecrituresComptables && cycle.ecrituresComptables.length > 0 ? (
            cycle.ecrituresComptables.map((ecr) => (
              <div
                key={ecr.id}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900 space-y-4"
              >
                <div className="flex items-center justify-between border-b pb-3 dark:border-gray-800">
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white text-base">
                      {ecr.libellePiece}
                    </h3>
                    <div className="text-xs text-gray-500">
                      Journal {ecr.journalCode} • Date : {new Date(ecr.dateEcriture).toLocaleDateString("fr-FR")}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-bold ${ecr.estEquilibree
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                      : "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300"
                      }`}
                  >
                    {ecr.estEquilibree ? (
                      <>
                        <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>Équilibrée (Débit = Crédit)</span>
                      </>
                    ) : (
                      <>
                        <CloseIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>Déséquilibrée</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b bg-gray-50 dark:bg-gray-800">
                      <tr>
                        <th className="py-2.5 px-3">Compte (SYSCOHADA)</th>
                        <th className="py-2.5 px-3">Libellé</th>
                        <th className="py-2.5 px-3 text-right">Débit (FCFA)</th>
                        <th className="py-2.5 px-3 text-right">Crédit (FCFA)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y dark:divide-gray-800">
                      {ecr.lignes?.map((l) => (
                        <tr key={l.id}>
                          <td className="py-2 px-3 font-mono font-bold">{l.compteNumero}</td>
                          <td className="py-2 px-3">{l.libelle}</td>
                          <td className="py-2 px-3 text-right font-mono font-semibold">
                            {l.montantDebit > 0 ? formatCurrency(l.montantDebit) : ""}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-semibold text-purple-600">
                            {l.montantCredit > 0 ? formatCurrency(l.montantCredit) : ""}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t font-bold">
                      <tr>
                        <td colSpan={2} className="py-3 px-3 text-right">TOTAUX :</td>
                        <td className="py-3 px-3 text-right font-mono">{formatCurrency(ecr.montantTotalDebit)}</td>
                        <td className="py-3 px-3 text-right font-mono text-purple-600">{formatCurrency(ecr.montantTotalCredit)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-gray-500 dark:border-gray-800 dark:bg-gray-900">
              <p>Aucune écriture comptable générée pour ce cycle.</p>
              <button
                onClick={handleGenerateOd}
                className="inline-flex items-center justify-center gap-2 mt-3 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 transition shadow-theme-xs"
              >
                Générer l'OD de Paie SYSCOHADA
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modal Visualisation Bulletin OHADA */}
      <BulletinPaieDetailModal
        bulletinId={selectedBulletinId}
        isOpen={isBulletinModalOpen}
        onClose={() => {
          setIsBulletinModalOpen(false);
          setSelectedBulletinId(null);
        }}
      />

      {/* Modal Saisie Variable */}
      <Modal isOpen={isVarModalOpen} onClose={() => setIsVarModalOpen(false)} className="max-w-md p-6">
        <form onSubmit={handleSaveVariable} className="space-y-4">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white border-b pb-3 dark:border-gray-800">
            Ajouter un Élément Variable
          </h2>
          <div>
            <label className="block text-xs font-medium mb-1">Salarié <span className="text-rose-500">*</span></label>
            <Select2
              required
              value={varForm.employeId}
              onChange={(e) => setVarForm({ ...varForm, employeId: e.target.value })}
              className="w-full rounded-lg border border-gray-300 p-2 text-sm dark:bg-gray-800 dark:border-gray-700"
            >
              <option value="">-- Choisir salarié --</option>
              {employes.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.matricule} - {emp.nom} {emp.prenoms}
                </option>
              ))}
            </Select2>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Rubrique de Paie <span className="text-rose-500">*</span></label>
            <Select2
              required
              value={varForm.rubriquePaieId}
              onChange={(e) => setVarForm({ ...varForm, rubriquePaieId: e.target.value })}
              className="w-full rounded-lg border border-gray-300 p-2 text-sm dark:bg-gray-800 dark:border-gray-700"
            >
              <option value="">-- Choisir la rubrique --</option>
              {rubriques.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} - {r.libelle} ({r.typeRubrique})
                </option>
              ))}
            </Select2>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Montant (FCFA) <span className="text-rose-500">*</span></label>
            <input
              type="number"
              min={0}
              required
              value={varForm.montant}
              onChange={(e) => setVarForm({ ...varForm, montant: parseFloat(e.target.value) || 0 })}
              className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Commentaire</label>
            <input
              type="text"
              value={varForm.commentaire}
              onChange={(e) => setVarForm({ ...varForm, commentaire: e.target.value })}
              className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              placeholder="Ex: Prime de performance projet"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-800">
            <button
              type="button"
              disabled={isOperating}
              onClick={() => setIsVarModalOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors shadow-theme-xs"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isOperating}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 shadow-theme-xs disabled:opacity-50 transition-all active:scale-[0.98] justify-center"
            >
              {isOperating && (
                <Spinner size="xs" variant="white" />
              )}
              <span>{isOperating ? "Enregistrement..." : "Enregistrer"}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Rémunération Exceptionnelle (Art. 126 CGI) */}
      <Modal isOpen={isExcepModalOpen} onClose={() => setIsExcepModalOpen(false)} className="max-w-md p-6">
        <form onSubmit={handleSaveExceptionnelle} className="space-y-4">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white border-b pb-3 dark:border-gray-800">
            Rémunération Exceptionnelle (Art. 126 CGI)
          </h2>
          <div>
            <label className="block text-xs font-medium mb-1">Salarié <span className="text-rose-500">*</span></label>
            <Select2
              required
              value={excepForm.employeId}
              onChange={(e) => setExcepForm({ ...excepForm, employeId: e.target.value })}
              className="w-full rounded-lg border border-gray-300 p-2 text-sm dark:bg-gray-800 dark:border-gray-700"
            >
              <option value="">-- Choisir salarié --</option>
              {employes.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.matricule} - {emp.nom} {emp.prenoms}
                </option>
              ))}
            </Select2>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Type de rémunération <span className="text-rose-500">*</span></label>
            <Select2
              value={excepForm.typeRemuneration}
              onChange={(e) => setExcepForm({ ...excepForm, typeRemuneration: e.target.value })}
              className="w-full rounded-lg border border-gray-300 p-2 text-sm dark:bg-gray-800 dark:border-gray-700"
            >
              <option value="TREIZIEME_MOIS">13e mois</option>
              <option value="PRIME_BILAN">Prime de bilan</option>
              <option value="GRATIFICATION_EXCEPTIONNELLE">Gratification exceptionnelle</option>
              <option value="RAPPEL_SALAIRE_ANTERIEUR">Rappel de salaire antérieur</option>
              <option value="AUTRE">Autre</option>
            </Select2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Montant Brut (FCFA) <span className="text-rose-500">*</span></label>
              <input
                type="number"
                min={0}
                required
                value={excepForm.montantBrut}
                onChange={(e) => setExcepForm({ ...excepForm, montantBrut: parseFloat(e.target.value) || 0 })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Abattement (%) <span className="text-rose-500">*</span></label>
              <input
                type="number"
                min={0}
                max={100}
                required
                value={excepForm.tauxAbattementApplique}
                onChange={(e) => setExcepForm({ ...excepForm, tauxAbattementApplique: parseFloat(e.target.value) || 0 })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 font-bold"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Année concernée <span className="text-rose-500">*</span></label>
              <input
                type="number"
                min={2020}
                max={2035}
                required
                value={excepForm.anneeConcernee}
                onChange={(e) => setExcepForm({ ...excepForm, anneeConcernee: parseInt(e.target.value, 10) || 2026 })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Période d&apos;acquisition (mois)</label>
              <input
                type="number"
                min={1}
                max={24}
                required
                value={excepForm.periodeAcquisitionMois}
                onChange={(e) => setExcepForm({ ...excepForm, periodeAcquisitionMois: parseInt(e.target.value, 10) || 12 })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 font-mono"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-800">
            <button
              type="button"
              disabled={isOperating}
              onClick={() => setIsExcepModalOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors shadow-theme-xs"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isOperating}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 shadow-theme-xs disabled:opacity-50 transition-all active:scale-[0.98] justify-center"
            >
              {isOperating && <Spinner size="xs" variant="white" />}
              <span>{isOperating ? "Calcul en cours..." : "Calculer & Enregistrer"}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Saisie en Lot Variables de Paie */}
      <Modal isOpen={isBatchVarOpen} onClose={() => setIsBatchVarOpen(false)} className="max-w-3xl p-6">
        <form onSubmit={handleSaveBatchVariables} className="space-y-4">
          <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Saisie en Lot - Éléments Variables
            </h2>
            <p className="text-xs text-gray-500">
              Attribuez rapidement une même rubrique (prime, indemnité, retenue) à plusieurs salariés.
            </p>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Rubrique de Paie appliquée <span className="text-rose-500">*</span></label>
            <Select2
              required
              value={batchRubriqueId}
              onChange={(e) => setBatchRubriqueId(e.target.value)}
              className="w-full rounded-lg border border-gray-300 p-2 text-sm dark:bg-gray-800 dark:border-gray-700"
            >
              <option value="">-- Choisir la rubrique --</option>
              {rubriques.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} - {r.libelle} ({r.typeRubrique})
                </option>
              ))}
            </Select2>
          </div>
          <div className="max-h-72 overflow-auto rounded-xl border border-gray-200 dark:border-gray-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 uppercase text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                <tr>
                  <th className="px-4 py-2.5">Salarié</th>
                  <th className="px-4 py-2.5 w-40">Montant (FCFA)</th>
                  <th className="px-4 py-2.5">Commentaire</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {employes.map((emp) => {
                  const rowVal = batchRows[emp.id] || { montant: 0, commentaire: "" };
                  return (
                    <tr key={emp.id}>
                      <td className="px-4 py-2 font-medium text-gray-900 dark:text-white">
                        {emp.matricule} - {emp.nom} {emp.prenoms}
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          min={0}
                          value={rowVal.montant || ""}
                          placeholder="0"
                          onChange={(e) =>
                            setBatchRows((prev) => ({
                              ...prev,
                              [emp.id]: {
                                montant: parseFloat(e.target.value) || 0,
                                commentaire: prev[emp.id]?.commentaire || "",
                              },
                            }))
                          }
                          className="w-full h-9 rounded-lg border border-gray-300 bg-white px-2.5 text-xs font-mono dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={rowVal.commentaire}
                          placeholder="Optionnel..."
                          onChange={(e) =>
                            setBatchRows((prev) => ({
                              ...prev,
                              [emp.id]: {
                                montant: prev[emp.id]?.montant || 0,
                                commentaire: e.target.value,
                              },
                            }))
                          }
                          className="w-full h-9 rounded-lg border border-gray-300 bg-white px-2.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t dark:border-gray-800">
            <button
              type="button"
              disabled={isOperating}
              onClick={() => setIsBatchVarOpen(false)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isOperating}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50"
            >
              {isOperating && <Spinner size="xs" variant="white" />}
              <span>Enregistrer le Lot</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Intégration Notes de Frais -> Paie (SFD §16.4) */}
      <Modal isOpen={isNdfModalOpen} onClose={() => setIsNdfModalOpen(false)} className="max-w-2xl p-6">
        <div className="space-y-4">
          <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Connecteur Notes de Frais → Paie (SFD §16.4)
            </h2>
            <p className="text-xs text-gray-500">
              Remboursements validés basculés sur bulletin de paie (rubrique non soumise à cotisation).
            </p>
          </div>
          <div className="max-h-64 overflow-auto rounded-xl border border-gray-200 dark:border-gray-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 uppercase text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                <tr>
                  <th className="px-4 py-2.5">Rapport</th>
                  <th className="px-4 py-2.5">Salarié</th>
                  <th className="px-4 py-2.5">Période cible</th>
                  <th className="px-4 py-2.5 text-right">Montant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {notesFraisPending.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-400">
                      Aucune note de frais en attente d&apos;intégration sur bulletin de paie.
                    </td>
                  </tr>
                ) : (
                  notesFraisPending.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-2.5 font-medium text-gray-900 dark:text-white">
                        <div>{item.numeroRapport || item.rapportId}</div>
                        <div className="text-[11px] text-gray-400">{item.objet}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        {item.employe ? `${item.employe.matricule} - ${item.employe.nom} ${item.employe.prenoms}` : item.employeId}
                      </td>
                      <td className="px-4 py-2.5 font-mono">{item.periodePaieCible}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(item.montant)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t dark:border-gray-800">
            <button
              type="button"
              disabled={isOperating}
              onClick={() => setIsNdfModalOpen(false)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
            >
              Fermer
            </button>
            <button
              type="button"
              disabled={isOperating || notesFraisPending.length === 0}
              onClick={handleIntegrerNotesFrais}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {isOperating && <Spinner size="xs" variant="white" />}
              <span>Intégrer ({notesFraisPending.length}) dans ce cycle</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
