"use client";
import { formatAppCurrency, useActiveCurrency } from "@/shared/utils/currency";

import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LoadingBlock, useActionFeedback, useActionFeedbackStore } from "@/shared/components/feedback";
import { useAuthStore } from "@/modules/auth/store/authStore";
import { TENANT_QUERY_KEYS } from "@/shared/query/tenantQueryKeys";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import type {
  ComptaCompte,
  ComptaCompteAuxiliaire,
  ComptaEcriture,
  ComptaExercice,
  ComptaJournal,
  ComptaModeleSaisie,
  ComptaPeriode,
} from "../types/comptabilite.types";
import {
  PlusIcon,
  TrashIcon,
  EyeIcon,
  PencilSquareIcon,
  PaperAirplaneIcon,
} from "./ComptaIcons";
import { Select2 } from "@/components/ui/Select2";
import {
  formatEcritureLibelle,
  formatPieceRef,
  getEcritureStatutBadge,
  isEcritureExtourne,
} from "../utils/ecritureFormat";
import { formatComptaErrorMessage } from "../utils/comptaErrorGuide";
import { authorizedFetch } from "@/shared/http/authorizedFetch";
import { QuickCreateCompteModal } from "./QuickCreateCompteModal";
import { QuickCreateTiersModal } from "./QuickCreateTiersModal";
import { exportStructuredPdf } from "@/shared/utils/exportGenericPdf";
import {
  resolveDefaultExercice,
  setStoredActiveExerciceId,
} from "../utils/activeExercice";
import { usePagination } from "@/shared/components/table/usePagination";
import { TablePaginationBar } from "@/shared/components/table/TablePaginationBar";

interface NouvelleLigne {
  compteId: string;
  compteNumero: string;
  compteIntitule: string;
  compteAuxiliaireId?: string | null;
  sectionAnalytiqueId?: string | null;
  libelleLigne: string;
  montantDebit: number | string;
  montantCredit: number | string;
}

export const EcrituresJournalView: React.FC = () => {
  const { symbol: currencySymbol } = useActiveCurrency();
  const { confirm, showResult } = useActionFeedback();
  const tenantId = useAuthStore((s) => s.user?.tenantId) || "anonymous";
  const [ecritures, setEcritures] = useState<ComptaEcriture[]>([]);
  const [journaux, setJournaux] = useState<ComptaJournal[]>([]);
  const [exercices, setExercices] = useState<ComptaExercice[]>([]);
  const [comptes, setComptes] = useState<ComptaCompte[]>([]);
  const [auxiliaires, setAuxiliaires] = useState<ComptaCompteAuxiliaire[]>([]);
  const [quickTiersTarget, setQuickTiersTarget] = useState<{
    mode: "create" | "edit";
    lineIndex: number;
    compte: ComptaCompte;
    tiersType: "CLIENT" | "FOURNISSEUR";
  } | null>(null);
  const sectionsQuery = useQuery<Array<{ id: string; code: string; libelle: string; actif?: boolean }>>({
    queryKey: TENANT_QUERY_KEYS.analytiqueSections(tenantId),
    queryFn: async () => {
      const list = await authorizedFetch<Array<{ id: string; code: string; libelle: string; actif?: boolean }>>(
        "/compta/analytique/sections",
      );
      return Array.isArray(list) ? list.filter((s) => s.actif !== false) : [];
    },
    enabled: tenantId !== "anonymous",
  });
  const sectionsAnalytiques = sectionsQuery.data ?? [];
  const [modelesSaisie, setModelesSaisie] = useState<ComptaModeleSaisie[]>([]);
  const [showJournauxModal, setShowJournauxModal] = useState(false);
  const [quickCompteTarget, setQuickCompteTarget] = useState<{
    mode: "create" | "edit";
    lineIndex: number;
  } | null>(null);
  const [newJournalCode, setNewJournalCode] = useState("");
  const [newJournalLibelle, setNewJournalLibelle] = useState("");
  const [newJournalType, setNewJournalType] = useState<string>("OD");
  const [newJournalCompteId, setNewJournalCompteId] = useState("");
  const [editingJournalId, setEditingJournalId] = useState<string | null>(null);
  const [showModelesModal, setShowModelesModal] = useState(false);
  const [newModeleLibelle, setNewModeleLibelle] = useState("");
  const [newModeleJournalId, setNewModeleJournalId] = useState("");
  const [newModelePeriodicite, setNewModelePeriodicite] = useState<
    "AUCUNE" | "MENSUELLE" | "TRIMESTRIELLE"
  >("AUCUNE");
  const [modeleLignes, setModeleLignes] = useState<
    Array<{
      compteId: string;
      libelleType: string;
      sens: "D" | "C";
      montantFixe: number;
      montantVariable: boolean;
    }>
  >([
    { compteId: "", libelleType: "", sens: "D", montantFixe: 0, montantVariable: false },
    { compteId: "", libelleType: "", sens: "C", montantFixe: 0, montantVariable: false },
  ]);

  const [selectedJournal, setSelectedJournal] = useState<string>("");
  const [selectedExercice, setSelectedExercice] = useState<string>("");
  const [selectedStatut, setSelectedStatut] = useState<string>("");
  const [pendingOtherExercices, setPendingOtherExercices] = useState<{ count: number; annees: number[] }>({
    count: 0,
    annees: [],
  });
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const filteredEcritures = ecritures.filter((e) => {
    if (!selectedStatut) return true;
    if (selectedStatut === "CONTRE_PASSEE") {
      return Boolean(e.estContrePassee || e.contrepassationEnCours);
    }
    if (selectedStatut === "EXTOURNE") {
      return Boolean(e.estExtourne || isEcritureExtourne(e));
    }
    return e.statut === selectedStatut;
  });

  const statutCounts = {
    ALL: ecritures.length,
    BROUILLON: ecritures.filter((e) => e.statut === "BROUILLON").length,
    EN_ATTENTE_VALIDATION: ecritures.filter((e) => e.statut === "EN_ATTENTE_VALIDATION").length,
    VALIDEE: ecritures.filter((e) => e.statut === "VALIDEE").length,
    REJETEE: ecritures.filter((e) => e.statut === "REJETEE").length,
    ANNULEE: ecritures.filter((e) => e.statut === "ANNULEE").length,
  };

  const ecrituresPagination = usePagination(filteredEcritures, 15);

  // Modal Saisie
  const [showModal, setShowModal] = useState(false);
  const [journalId, setJournalId] = useState("");
  const [exerciceId, setExerciceId] = useState("");
  const [periodeId, setPeriodeId] = useState("");
  const [dateEcriture, setDateEcriture] = useState(new Date().toISOString().substring(0, 10));
  const [libelle, setLibelle] = useState("");
  const [pieceRef, setPieceRef] = useState("");
  const [lignes, setLignes] = useState<NouvelleLigne[]>([
    { compteId: "", compteNumero: "", compteIntitule: "", libelleLigne: "", montantDebit: 0, montantCredit: 0 },
    { compteId: "", compteNumero: "", compteIntitule: "", libelleLigne: "", montantDebit: 0, montantCredit: 0 },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal Détail Écriture
  const [detailEcriture, setDetailEcriture] = useState<ComptaEcriture | null>(null);

  // Modal Modifier Écriture (pour statuts BROUILLON et REJETEE)
  const [editEcriture, setEditEcriture] = useState<ComptaEcriture | null>(null);
  const [editDateEcriture, setEditDateEcriture] = useState("");
  const [editLibelle, setEditLibelle] = useState("");
  const [editPieceRef, setEditPieceRef] = useState("");
  const [editLignes, setEditLignes] = useState<NouvelleLigne[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);
  const [processingEcritureId, setProcessingEcritureId] = useState<string | null>(null);

  useEffect(() => {
    initialiser();
  }, []);

  useEffect(() => {
    if (!isInitialized) return;
    chargerEcritures();
  }, [isInitialized, selectedJournal, selectedExercice]);

  const initialiser = async () => {
    setIsLoading(true);
    try {
      const [jRes, eRes, cRes, aRes] = await Promise.allSettled([
        comptabiliteApi.getJournaux(),
        comptabiliteApi.getExercices(),
        comptabiliteApi.getPlanComptable({ actif: true }),
        comptabiliteApi.getComptesAuxiliaires(),
      ]);
      const jList = jRes.status === "fulfilled" ? jRes.value : [];
      const eList = eRes.status === "fulfilled" ? eRes.value : [];
      const cList = cRes.status === "fulfilled" ? cRes.value : [];
      const aList = aRes.status === "fulfilled" ? aRes.value : [];

      setJournaux(jList);
      comptabiliteApi.getModelesSaisie().then(setModelesSaisie).catch(() => { });
      setExercices(eList);
      setComptes(cList);
      setAuxiliaires(aList);

      const exActif = resolveDefaultExercice(eList, tenantId);
      if (exActif) {
        setSelectedExercice(exActif.id);
        setExerciceId(exActif.id);
        if (exActif.periodes && exActif.periodes.length > 0) {
          setPeriodeId(exActif.periodes[0].id);
        }
      }
      if (jList.length > 0) {
        setJournalId(jList[0].id);
      }
    } catch (err: any) {
      const msg = err?.message || "Impossible de charger les référentiels comptables.";
      console.warn("Erreur chargement référentiels écritures:", msg);
      showResult({
        variant: "error",
        title: "Chargement impossible",
        message: msg,
      });
    } finally {
      setIsInitialized(true);
    }
  };

  const chargerEcritures = async (overrideExerciceId?: string) => {
    setIsLoading(true);
    try {
      const targetExId = overrideExerciceId !== undefined ? overrideExerciceId : selectedExercice;
      const [data, allPending] = await Promise.all([
        comptabiliteApi.getEcritures({
          journalId: selectedJournal || undefined,
          exerciceId: targetExId || undefined,
        }),
        targetExId
          ? comptabiliteApi
              .getEcritures({ statut: "EN_ATTENTE_VALIDATION" })
              .catch(() => [])
          : Promise.resolve([]),
      ]);
      setEcritures(data);

      if (targetExId && Array.isArray(allPending)) {
        const others = allPending.filter((item: any) => item.exerciceId && item.exerciceId !== targetExId);
        const years = Array.from(
          new Set(
            others
              .map((item: any) => item.exercice?.annee || (item.dateEcriture ? new Date(item.dateEcriture).getFullYear() : 0))
              .filter((y: number) => y > 1990),
          ),
        ).sort((a, b) => a - b);
        setPendingOtherExercices({ count: others.length, annees: years });
      } else {
        setPendingOtherExercices({ count: 0, annees: [] });
      }
    } catch (err: any) {
      const msg = err?.message || "Impossible de charger le journal des écritures.";
      console.warn("Erreur chargement écritures:", msg);
      showResult({
        variant: "error",
        title: "Chargement impossible",
        message: msg,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Calcul totaux saisie en cours
  const comptesImputables = comptes.filter((c) => !c.estRegroupement && c.estImputable !== false);
  const totDebit = lignes.reduce((sum, l) => sum + (Number(l.montantDebit) || 0), 0);
  const totCredit = lignes.reduce((sum, l) => sum + (Number(l.montantCredit) || 0), 0);
  const ecart = Math.abs(totDebit - totCredit);
  const hasNonZeroAmount = lignes.some(
    (l) => (Number(l.montantDebit) || 0) !== 0 || (Number(l.montantCredit) || 0) !== 0,
  );
  const estEquilibree = ecart < 0.01 && hasNonZeroAmount;

  const getSaisieStatus = (rows: NouvelleLigne[], generalLibelle: string) => {
    const nonVides = rows.filter(
      (l) =>
        (l.compteId && l.compteId.trim().length > 0) ||
        (Number(l.montantDebit) || 0) !== 0 ||
        (Number(l.montantCredit) || 0) !== 0,
    );
    const deb = nonVides.reduce((s, l) => s + (Number(l.montantDebit) || 0), 0);
    const cred = nonVides.reduce((s, l) => s + (Number(l.montantCredit) || 0), 0);
    const diff = Math.abs(deb - cred);
    const anyAmount = nonVides.some(
      (l) => (Number(l.montantDebit) || 0) !== 0 || (Number(l.montantCredit) || 0) !== 0,
    );

    if (!anyAmount) {
      return {
        ready: false,
        label: "En attente de montants (au moins 2 lignes équilibrées)",
        className: "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
      };
    }
    if (diff >= 0.01) {
      return {
        ready: false,
        label: `⚠ Déséquilibre de ${formatCurrency(diff)}`,
        className: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
      };
    }
    if (nonVides.some((l) => !l.compteId?.trim())) {
      return {
        ready: false,
        label: "⚠ Compte manquant sur une ligne",
        className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
      };
    }
    if (nonVides.length < 2) {
      return {
        ready: false,
        label: "⚠ Au moins 2 lignes requises",
        className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
      };
    }
    const hasRegroupement = nonVides.some((l) => {
      const cpt = comptes.find((c) => c.id === l.compteId);
      return cpt && (cpt.estRegroupement || cpt.estImputable === false);
    });
    if (hasRegroupement) {
      return {
        ready: false,
        label: "⚠ Compte de regroupement non imputable",
        className: "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
      };
    }
    const effLib =
      generalLibelle.trim() ||
      nonVides.find((l) => l.libelleLigne?.trim())?.libelleLigne.trim() ||
      nonVides.find((l) => l.compteIntitule?.trim())?.compteIntitule.trim() ||
      "";
    if (!effLib) {
      return {
        ready: false,
        label: "⚠ Libellé d'écriture requis",
        className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
      };
    }
    return {
      ready: true,
      label: "✓ Écriture équilibrée et prête",
      className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
    };
  };

  const handleCompteChange = (index: number, compteId: string) => {
    const c = comptes.find((item) => item.id === compteId);
    const nextLabel = c?.intitule || c?.libelle || "";
    const prevFirstIntitule = lignes[0]?.compteIntitule || "";
    setLignes((prev) => {
      const copy = [...prev];
      const prevLine = copy[index];
      const prevIntitule = prevLine.compteIntitule || "";
      const shouldAutofill =
        !prevLine.libelleLigne?.trim() ||
        prevLine.libelleLigne.trim() === prevIntitule.trim() ||
        (libelle.trim() !== "" && prevLine.libelleLigne.trim() === libelle.trim());
      copy[index] = {
        ...prevLine,
        compteId,
        compteNumero: c?.numero || "",
        compteIntitule: nextLabel,
        libelleLigne: shouldAutofill ? nextLabel : prevLine.libelleLigne,
      };
      return copy;
    });
    if (
      nextLabel &&
      (!libelle.trim() || (index === 0 && libelle.trim() === prevFirstIntitule.trim()))
    ) {
      setLibelle(nextLabel);
    }
  };

  const ajouterLigne = () => {
    setLignes((prev) => [
      ...prev,
      { compteId: "", compteNumero: "", compteIntitule: "", libelleLigne: libelle, montantDebit: 0, montantCredit: 0 },
    ]);
  };

  const supprimerLigne = (index: number) => {
    if (lignes.length <= 2) {
      showResult({
        variant: "error",
        title: "Intégrité comptable",
        message: "Une écriture comptable doit comporter au moins 2 lignes.",
      });
      return;
    }
    setLignes((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (soumettreDirectement = false) => {
    // 1. Filtrer les lignes vides (non renseignées : ni compte ni montant)
    const lignesNonVides = lignes.filter(
      (l) =>
        (l.compteId && l.compteId.trim().length > 0) ||
        (Number(l.montantDebit) || 0) !== 0 ||
        (Number(l.montantCredit) || 0) !== 0
    );

    // 2. Vérifier que chaque ligne renseignée possède un compte sélectionné
    const ligneSansCompte = lignesNonVides.find((l) => !l.compteId || !l.compteId.trim());
    if (ligneSansCompte) {
      showResult({
        variant: "error",
        title: "Compte manquant",
        message: "Veuillez sélectionner un compte pour chaque ligne de l'écriture ayant un montant.",
      });
      return;
    }

    if (lignesNonVides.length < 2) {
      showResult({
        variant: "error",
        title: "Intégrité comptable",
        message: "Une écriture comptable doit comporter au moins 2 lignes renseignées avec un compte valide.",
      });
      return;
    }

    const regroupementUsed = lignesNonVides.find((l) => {
      const cpt = comptes.find((c) => c.id === l.compteId);
      return cpt && (cpt.estRegroupement || cpt.estImputable === false);
    });
    if (regroupementUsed) {
      showResult({
        variant: "error",
        title: "Compte de regroupement interdit",
        message: `On ne passe pas une écriture sur le compte de regroupement « ${regroupementUsed.compteNumero} - ${regroupementUsed.compteIntitule} ». Sélectionnez un sous-compte imputable.`,
      });
      return;
    }

    const totalDeb = lignesNonVides.reduce((sum, l) => sum + (Number(l.montantDebit) || 0), 0);
    const totalCred = lignesNonVides.reduce((sum, l) => sum + (Number(l.montantCredit) || 0), 0);
    const ecart = Math.abs(totalDeb - totalCred);
    const hasAnyAmount = lignesNonVides.some(
      (l) => (Number(l.montantDebit) || 0) !== 0 || (Number(l.montantCredit) || 0) !== 0,
    );

    if (ecart > 0.01 || !hasAnyAmount) {
      showResult({
        variant: "error",
        title: "Écriture non équilibrée",
        message: `L'écriture doit être strictement équilibrée (Total Débit: ${totalDeb.toFixed(2)} = Total Crédit: ${totalCred.toFixed(2)}).`,
      });
      return;
    }

    const effectiveLibelle =
      libelle.trim() ||
      lignesNonVides.find((l) => l.libelleLigne?.trim())?.libelleLigne.trim() ||
      lignesNonVides.find((l) => l.compteIntitule?.trim())?.compteIntitule.trim() ||
      "";

    if (!effectiveLibelle) {
      showResult({
        variant: "error",
        title: "Champ requis",
        message: "Le libellé de l'écriture est obligatoire.",
      });
      return;
    }

    setIsSubmitting(true);
    useActionFeedbackStore
      .getState()
      .startLoading(
        soumettreDirectement
          ? "Enregistrement et soumission de l'écriture..."
          : "Enregistrement du brouillon d'écriture...",
      );
    try {
      const payload = {
        exerciceId: exerciceId || undefined,
        periodeId: periodeId || undefined,
        journalId,
        dateEcriture,
        libelle: effectiveLibelle,
        pieceRef: pieceRef.trim() || undefined,
        refPiece: pieceRef.trim() || undefined,
        datePiece: dateEcriture,
        lignes: lignesNonVides.map((l, idx) => ({
          ordre: idx + 1,
          compteId: l.compteId,
          compteAuxiliaireId: l.compteAuxiliaireId || undefined,
          sectionAnalytiqueId: l.sectionAnalytiqueId || undefined,
          libelleLigne: l.libelleLigne?.trim() || effectiveLibelle,
          montantDebit: Number(l.montantDebit) || 0,
          montantCredit: Number(l.montantCredit) || 0,
        })),
      };

      const res = await comptabiliteApi.createEcriture(payload);

      if (soumettreDirectement) {
        await comptabiliteApi.soumettreValidation(res.id);
      }

      setShowModal(false);
      resetForm();
      // Garantir que l'écriture créée/soumise reste immédiatement visible (y compris en statut EN_ATTENTE_VALIDATION)
      const targetStatus = soumettreDirectement ? "EN_ATTENTE_VALIDATION" : "BROUILLON";
      if (selectedStatut && selectedStatut !== targetStatus) {
        setSelectedStatut("");
      }
      if (selectedJournal && journalId && selectedJournal !== journalId) {
        setSelectedJournal("");
      }
      const createdExId = res?.exerciceId || exerciceId;
      if (createdExId && createdExId !== selectedExercice) {
        setSelectedExercice(createdExId);
        setStoredActiveExerciceId(createdExId, tenantId);
        await chargerEcritures(createdExId);
      } else {
        await chargerEcritures();
      }
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: soumettreDirectement ? "Écriture soumise" : "Brouillon enregistré",
        message: soumettreDirectement
          ? "L'écriture a été enregistrée et transmise au circuit de validation."
          : "L'écriture comptable a été enregistrée avec succès en brouillon.",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur enregistrement",
        message: err.message || "Erreur lors de l'enregistrement de l'écriture.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setLibelle("");
    setPieceRef("");
    setLignes([
      { compteId: "", compteNumero: "", compteIntitule: "", libelleLigne: "", montantDebit: 0, montantCredit: 0 },
      { compteId: "", compteNumero: "", compteIntitule: "", libelleLigne: "", montantDebit: 0, montantCredit: 0 },
    ]);
  };

  const formatCurrency = (val: number) =>
    formatAppCurrency(val || 0);

  const formatAmount = (val: number) =>
    new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 })
      .format(Number(val || 0))
      .replace(/[\u00A0\u202F]/g, " ");

  const openEdit = (e: ComptaEcriture) => {
    setEditEcriture(e);
    setEditDateEcriture(e.dateEcriture ? e.dateEcriture.substring(0, 10) : "");
    setEditLibelle(e.libelle || "");
    setEditPieceRef(e.pieceRef || "");
    setEditLignes(
      (e.lignes || []).map((l) => ({
        compteId: l.compteId,
        compteNumero: l.compte?.numero || (l as any).compteNumero || "",
        compteIntitule: l.compte?.intitule || (l as any).compteIntitule || "",
        compteAuxiliaireId: l.compteAuxiliaireId,
        libelleLigne: l.libelleLigne || e.libelle,
        montantDebit: Number(l.montantDebit) || 0,
        montantCredit: Number(l.montantCredit) || 0,
      }))
    );
  };

  const handleCompteChangeEdit = (index: number, compteId: string) => {
    const c = comptes.find((item) => item.id === compteId);
    const nextLabel = c?.intitule || c?.libelle || "";
    const prevFirstIntitule = editLignes[0]?.compteIntitule || "";
    setEditLignes((prev) => {
      const copy = [...prev];
      const prevLine = copy[index];
      const prevIntitule = prevLine.compteIntitule || "";
      const shouldAutofill =
        !prevLine.libelleLigne?.trim() ||
        prevLine.libelleLigne.trim() === prevIntitule.trim() ||
        (editLibelle.trim() !== "" && prevLine.libelleLigne.trim() === editLibelle.trim());
      copy[index] = {
        ...prevLine,
        compteId,
        compteNumero: c?.numero || "",
        compteIntitule: nextLabel,
        libelleLigne: shouldAutofill ? nextLabel : prevLine.libelleLigne,
      };
      return copy;
    });
    if (
      nextLabel &&
      (!editLibelle.trim() || (index === 0 && editLibelle.trim() === prevFirstIntitule.trim()))
    ) {
      setEditLibelle(nextLabel);
    }
  };

  const ajouterLigneEdit = () => {
    setEditLignes((prev) => [
      ...prev,
      { compteId: "", compteNumero: "", compteIntitule: "", libelleLigne: editLibelle, montantDebit: 0, montantCredit: 0 },
    ]);
  };

  const supprimerLigneEdit = (index: number) => {
    if (editLignes.length <= 2) {
      showResult({
        variant: "error",
        title: "Intégrité comptable",
        message: "Une écriture comptable doit comporter au moins 2 lignes.",
      });
      return;
    }
    setEditLignes((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateEcriture = async (soumettreDirectement = false) => {
    if (!editEcriture) return;

    // 1. Filtrer les lignes vides (non renseignées : ni compte ni montant)
    const lignesNonVides = editLignes.filter(
      (l) =>
        (l.compteId && l.compteId.trim().length > 0) ||
        (Number(l.montantDebit) || 0) !== 0 ||
        (Number(l.montantCredit) || 0) !== 0
    );

    // 2. Vérifier que chaque ligne renseignée possède un compte sélectionné
    const ligneSansCompte = lignesNonVides.find((l) => !l.compteId || !l.compteId.trim());
    if (ligneSansCompte) {
      showResult({
        variant: "error",
        title: "Compte manquant",
        message: "Veuillez sélectionner un compte pour chaque ligne de l'écriture ayant un montant.",
      });
      return;
    }

    if (lignesNonVides.length < 2) {
      showResult({
        variant: "error",
        title: "Intégrité comptable",
        message: "Une écriture comptable doit comporter au moins 2 lignes renseignées avec un compte valide.",
      });
      return;
    }

    const regroupementUsed = lignesNonVides.find((l) => {
      const cpt = comptes.find((c) => c.id === l.compteId);
      return cpt && (cpt.estRegroupement || cpt.estImputable === false);
    });
    if (regroupementUsed) {
      showResult({
        variant: "error",
        title: "Compte de regroupement interdit",
        message: `On ne passe pas une écriture sur le compte de regroupement « ${regroupementUsed.compteNumero} - ${regroupementUsed.compteIntitule} ». Sélectionnez un sous-compte imputable.`,
      });
      return;
    }

    const totDeb = lignesNonVides.reduce((s, l) => s + (Number(l.montantDebit) || 0), 0);
    const totCred = lignesNonVides.reduce((s, l) => s + (Number(l.montantCredit) || 0), 0);
    const ecart = Math.abs(totDeb - totCred);
    const hasAnyAmount = lignesNonVides.some(
      (l) => (Number(l.montantDebit) || 0) !== 0 || (Number(l.montantCredit) || 0) !== 0,
    );

    if (ecart > 0.01 || !hasAnyAmount) {
      showResult({
        variant: "error",
        title: "Écriture non équilibrée",
        message: `L'écriture doit être équilibrée (Total Débit: ${totDeb.toFixed(2)} = Total Crédit: ${totCred.toFixed(2)}).`,
      });
      return;
    }

    const effectiveEditLibelle =
      editLibelle.trim() ||
      lignesNonVides.find((l) => l.libelleLigne?.trim())?.libelleLigne.trim() ||
      lignesNonVides.find((l) => l.compteIntitule?.trim())?.compteIntitule.trim() ||
      "";

    if (!effectiveEditLibelle) {
      showResult({
        variant: "error",
        title: "Champ requis",
        message: "Le libellé de l'écriture est obligatoire.",
      });
      return;
    }

    setIsUpdating(true);
    useActionFeedbackStore
      .getState()
      .startLoading(
        soumettreDirectement
          ? "Mise à jour et soumission de l'écriture..."
          : "Mise à jour de l'écriture comptable...",
      );
    try {
      await comptabiliteApi.updateEcriture(editEcriture.id, {
        dateEcriture: editDateEcriture,
        libelle: effectiveEditLibelle,
        pieceRef: editPieceRef.trim() || undefined,
        refPiece: editPieceRef.trim() || undefined,
        lignes: lignesNonVides.map((l, idx) => ({
          ordre: idx + 1,
          compteId: l.compteId,
          compteAuxiliaireId: l.compteAuxiliaireId || undefined,
          libelleLigne: l.libelleLigne?.trim() || effectiveEditLibelle,
          montantDebit: Number(l.montantDebit) || 0,
          montantCredit: Number(l.montantCredit) || 0,
        })),
      });

      if (soumettreDirectement) {
        await comptabiliteApi.soumettreValidation(editEcriture.id);
      }

      setEditEcriture(null);
      if (soumettreDirectement && selectedStatut && selectedStatut !== "EN_ATTENTE_VALIDATION") {
        setSelectedStatut("");
      }
      await chargerEcritures();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Écriture mise à jour",
        message: soumettreDirectement
          ? "L'écriture a été modifiée et soumise au workflow de validation."
          : "L'écriture comptable a été mise à jour avec succès.",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur modification",
        message: err.message || "Erreur lors de la modification de l'écriture.",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleContrepasser = async (e: ComptaEcriture) => {
    const confirmed = await confirm({
      title: "Contre-passer l'écriture (Extourne EF-015)",
      message: `Générer une écriture miroir inversée pour annuler comptablement "${e.numEcriture || formatEcritureLibelle(e.libelle)}" ?`,
      confirmLabel: "Contre-passer",
      cancelLabel: "Annuler",
      variant: "warning",
    });
    if (!confirmed) return;

    setProcessingEcritureId(e.id);
    useActionFeedbackStore
      .getState()
      .startLoading("Génération de l'écriture de contre-passation...");
    try {
      await comptabiliteApi.contrepasserEcriture(e.id, { motif: `Contre-passation de ${e.numEcriture || formatEcritureLibelle(e.libelle)}` });
      await chargerEcritures();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Extourne générée",
        message: "L'écriture de contre-passation a été créée et soumise en validation.",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur contre-passation",
        message: err.message || "Impossible de contre-passer cette écriture.",
      });
    } finally {
      setProcessingEcritureId(null);
    }
  };

  const handleSaveJournal = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!newJournalLibelle.trim() || !newJournalCode.trim()) return;
    useActionFeedbackStore
      .getState()
      .startLoading("Enregistrement du journal comptable...");
    try {
      if (editingJournalId) {
        await comptabiliteApi.updateJournal(editingJournalId, {
          codeJournal: newJournalCode.trim().toUpperCase(),
          libelle: newJournalLibelle.trim(),
          typeJournal: newJournalType,
          compteTresorerieId: newJournalCompteId || "",
        });
      } else {
        await comptabiliteApi.createJournal({
          codeJournal: newJournalCode.trim().toUpperCase(),
          libelle: newJournalLibelle.trim(),
          typeJournal: newJournalType as any,
          compteTresorerieId: newJournalCompteId || undefined,
        });
      }
      setEditingJournalId(null);
      setNewJournalCode("");
      setNewJournalLibelle("");
      setNewJournalType("OD");
      setNewJournalCompteId("");
      const jList = await comptabiliteApi.getJournaux();
      setJournaux(jList);
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Journal enregistré",
        message: "Le paramétrage du journal comptable a été sauvegardé.",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur journal",
        message: err.message || "Erreur lors de l'enregistrement du journal.",
      });
    }
  };

  const handleAppliquerModele = (m: ComptaModeleSaisie) => {
    if (m.journalDefautId) setJournalId(m.journalDefautId);
    setLibelle(m.libelle);
    setLignes(
      m.lignes.map((l) => ({
        compteId: l.compteId,
        compteNumero: l.compte?.numero || l.compte?.numeroCompte || "",
        compteIntitule: l.compte?.intitule || l.compte?.libelle || "",
        libelleLigne: l.libelleType || m.libelle,
        montantDebit: l.sens === "D" ? Number(l.montantFixe || 0) : 0,
        montantCredit: l.sens === "C" ? Number(l.montantFixe || 0) : 0,
      })),
    );
    setShowModelesModal(false);
    setShowModal(true);
  };

  const handleChargerSaisieDansModele = () => {
    const valides = lignes.filter(
      (l) => l.compteId && (Number(l.montantDebit) > 0 || Number(l.montantCredit) > 0),
    );
    if (valides.length < 2) {
      showResult({
        variant: "error",
        title: "Saisie en cours vide ou incomplète",
        message: formatComptaErrorMessage(
          "La saisie en cours contient moins de 2 lignes renseignées. Remplissez directement les lignes du formulaire ci-dessous ou saisissez d'abord votre écriture dans « Nouvelle Écriture ».",
        ),
      });
      return;
    }
    if (!newModeleLibelle.trim() && libelle.trim()) {
      setNewModeleLibelle(libelle.trim());
    }
    if (!newModeleJournalId && journalId) {
      setNewModeleJournalId(journalId);
    }
    setModeleLignes(
      valides.map((l) => ({
        compteId: l.compteId,
        libelleType: l.libelleLigne || libelle.trim(),
        sens: Number(l.montantDebit) > 0 ? "D" : "C",
        montantFixe:
          Number(l.montantDebit) > 0 ? Number(l.montantDebit) : Number(l.montantCredit),
        montantVariable: false,
      })),
    );
  };

  const handleSaveCurrentAsModele = async () => {
    if (!newModeleLibelle.trim()) {
      showResult({
        variant: "error",
        title: "Nom du modèle requis",
        message:
          "Veuillez renseigner un nom pour ce modèle.\n\nQue faire : Saisissez un intitulé clair dans le champ « Nom du modèle » (ex. Loyer mensuel, Frais bancaires).",
      });
      return;
    }

    const sourceLignes = modeleLignes.filter(
      (l) => l.compteId && (l.montantVariable || Number(l.montantFixe) > 0),
    );
    const fallbackSaisie = lignes.filter(
      (l) => l.compteId && (Number(l.montantDebit) > 0 || Number(l.montantCredit) > 0),
    );

    const lignesFinales =
      sourceLignes.length >= 2
        ? sourceLignes
        : fallbackSaisie.map((l) => ({
          compteId: l.compteId,
          libelleType: l.libelleLigne || newModeleLibelle.trim(),
          sens: (Number(l.montantDebit) > 0 ? "D" : "C") as "D" | "C",
          montantFixe:
            Number(l.montantDebit) > 0 ? Number(l.montantDebit) : Number(l.montantCredit),
          montantVariable: false,
        }));

    if (lignesFinales.length < 2) {
      showResult({
        variant: "error",
        title: "Au moins 2 lignes requises",
        message:
          "Un modèle de saisie doit contenir au moins 2 lignes avec un compte imputable.\n\nQue faire : Sélectionnez au moins 2 comptes ci-dessous (un au Débit et un au Crédit) avec un montant > 0, ou cochez « Variable » si le montant change à chaque saisie.",
      });
      return;
    }

    const hasVariable = lignesFinales.some((l) => l.montantVariable);
    if (!hasVariable) {
      const totD = lignesFinales
        .filter((l) => l.sens === "D")
        .reduce((s, l) => s + Number(l.montantFixe || 0), 0);
      const totC = lignesFinales
        .filter((l) => l.sens === "C")
        .reduce((s, l) => s + Number(l.montantFixe || 0), 0);
      if (Math.abs(totD - totC) > 0.01 || totD <= 0) {
        showResult({
          variant: "error",
          title: "Modèle déséquilibré (EF-018)",
          message: `Le modèle à montants fixes est déséquilibré (Débit : ${totD.toFixed(0)} FCFA ≠ Crédit : ${totC.toFixed(0)} FCFA).\n\nQue faire : Égalisez Total Débit et Total Crédit, ou cochez « Variable » sur les lignes dont le montant varie à chaque utilisation.`,
        });
        return;
      }
    }

    useActionFeedbackStore
      .getState()
      .startLoading("Enregistrement du modèle de saisie...");
    try {
      await comptabiliteApi.createModeleSaisie({
        libelle: newModeleLibelle.trim(),
        journalDefautId: newModeleJournalId || journalId || undefined,
        periodicite: newModelePeriodicite,
        lignes: lignesFinales.map((l, idx) => ({
          ordre: idx + 1,
          compteId: l.compteId,
          libelleType: l.libelleType || newModeleLibelle.trim(),
          sens: l.sens,
          montantFixe: l.montantVariable ? undefined : Number(l.montantFixe),
          montantVariable: l.montantVariable,
        })),
      });
      setNewModeleLibelle("");
      setModeleLignes([
        { compteId: "", libelleType: "", sens: "D", montantFixe: 0, montantVariable: false },
        { compteId: "", libelleType: "", sens: "C", montantFixe: 0, montantVariable: false },
      ]);
      const mList = await comptabiliteApi.getModelesSaisie();
      setModelesSaisie(mList);
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Modèle de saisie créé",
        message: "Le modèle a été enregistré et est prêt à être réutilisé (UC-05).",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur modèle",
        message: formatComptaErrorMessage(err, "Erreur lors de la création du modèle."),
      });
    }
  };

  const handleDeleteEcriture = async (e: ComptaEcriture) => {
    const confirmed = await confirm({
      title: "Supprimer l'écriture",
      message: `Confirmez-vous la suppression définitive de cette écriture "${e.pieceRef || e.libelle}" (${e.statut}) ? Cette action est irréversible.`,
      confirmLabel: "Supprimer définitivement",
      cancelLabel: "Annuler",
      variant: "danger",
    });
    if (!confirmed) return;

    setProcessingEcritureId(e.id);
    useActionFeedbackStore
      .getState()
      .startLoading("Suppression de l'écriture brouillon...");
    try {
      await comptabiliteApi.deleteEcriture(e.id);
      await chargerEcritures();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Écriture supprimée",
        message: "L'écriture a été supprimée avec succès.",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur suppression",
        message: err.message || "Erreur lors de la suppression de l'écriture.",
      });
    } finally {
      setProcessingEcritureId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Journaux & Saisie d'Écritures
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Saisie manuelle multi-lignes, contrôle strict d'équilibre Débit/Crédit et traçabilité par journal.
          </p>
        </div>
        <button
          onClick={() => {
            // Aligner automatiquement l'exercice et la date de saisie sur l'exercice sélectionné
            const exSel = exercices.find((ex) => ex.id === selectedExercice);
            if (exSel) {
              setExerciceId(exSel.id);
              const todayStr = new Date().toISOString().substring(0, 10);
              const dStart = exSel.dateDebut ? new Date(exSel.dateDebut).toISOString().substring(0, 10) : `${exSel.annee}-01-01`;
              const dEnd = exSel.dateFin ? new Date(exSel.dateFin).toISOString().substring(0, 10) : `${exSel.annee}-12-31`;
              if (todayStr < dStart || todayStr > dEnd) {
                setDateEcriture(dStart);
              }
            }
            setShowModal(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 transition justify-center"
        >
          <PlusIcon className="w-4 h-4" />
          Saisir une Écriture
        </button>
      </div>

      {/* Barre d'outils Journaux (UC-03) & Modèles de Saisie (UC-05) */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setShowJournauxModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 transition justify-center"
        >
          Gérer les Journaux ({journaux.length})
        </button>
        <button
          type="button"
          onClick={() => setShowModelesModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300 transition justify-center"
        >
          Modèles de Saisie ({modelesSaisie.length})
        </button>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
            Journal
          </label>
          <Select2
            value={selectedJournal}
            onChange={(e) => setSelectedJournal(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="">Tous les journaux</option>
            {journaux.map((j) => (
              <option key={j.id} value={j.id}>
                {j.codeJournal} - {j.libelle}
              </option>
            ))}
          </Select2>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
            Exercice
          </label>
          <Select2
            value={selectedExercice}
            onChange={(e) => {
              const nextId = e.target.value;
              setSelectedExercice(nextId);
              if (nextId) setStoredActiveExerciceId(nextId, tenantId);
            }}
            className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="">Tous les exercices</option>
            {exercices.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.annee} ({ex.statut})
              </option>
            ))}
          </Select2>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
            Statut
          </label>
          <Select2
            value={selectedStatut}
            onChange={(e) => setSelectedStatut(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="">Tous les statuts</option>
            <option value="BROUILLON">Brouillon</option>
            <option value="EN_ATTENTE_VALIDATION">En attente de validation</option>
            <option value="VALIDEE">Validée</option>
            <option value="CONTRE_PASSEE">Contre-passée</option>
            <option value="EXTOURNE">Contre-passation (Extourne)</option>
            <option value="REJETEE">Rejetée</option>
            <option value="ANNULEE">Annulée</option>
          </Select2>
        </div>

        <div className="flex items-end">
          <button
            onClick={() => chargerEcritures()}
            className="inline-flex items-center justify-center gap-2 w-full rounded-lg bg-gray-100 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 transition"
          >
            Actualiser
          </button>
        </div>
      </div>

      {/* Bandeau rapide de tous les statuts d'écritures (y compris En attente de validation) */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "", label: "Toutes", count: statutCounts.ALL, activeCls: "bg-gray-900 text-white dark:bg-white dark:text-gray-900" },
          { key: "BROUILLON", label: "Brouillons", count: statutCounts.BROUILLON, activeCls: "bg-slate-700 text-white" },
          { key: "EN_ATTENTE_VALIDATION", label: "En attente de validation", count: statutCounts.EN_ATTENTE_VALIDATION, activeCls: "bg-amber-600 text-white" },
          { key: "VALIDEE", label: "Validées", count: statutCounts.VALIDEE, activeCls: "bg-emerald-600 text-white" },
          { key: "REJETEE", label: "Rejetées", count: statutCounts.REJETEE, activeCls: "bg-rose-600 text-white" },
          { key: "ANNULEE", label: "Annulées", count: statutCounts.ANNULEE, activeCls: "bg-slate-500 text-white" },
        ].map((pill) => {
          const isActive = selectedStatut === pill.key;
          return (
            <button
              key={pill.key || "ALL"}
              type="button"
              onClick={() => setSelectedStatut(pill.key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition border ${
                isActive
                  ? `${pill.activeCls} border-transparent shadow-xs`
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
              }`}
            >
              <span>{pill.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono ${
                  isActive
                    ? "bg-white/20 text-current"
                    : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                }`}
              >
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Alerte si des écritures en attente existent sur un autre exercice */}
      {selectedExercice && pendingOtherExercices.count > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <div>
            <strong>{pendingOtherExercices.count} écriture(s) en attente de validation</strong>{" "}
            se trouvent sur un autre exercice
            {pendingOtherExercices.annees.length > 0
              ? ` (${pendingOtherExercices.annees.join(", ")})`
              : ""}
            . C&apos;est pourquoi elles apparaissent dans la File de validation mais pas sur l&apos;exercice filtré ci-dessus.
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedExercice("");
              setSelectedStatut("EN_ATTENTE_VALIDATION");
            }}
            className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 transition"
          >
            Afficher ces écritures en attente
          </button>
        </div>
      )}

      {/* Entries Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50/75 font-semibold uppercase tracking-wider text-gray-600 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">N° Écriture</th>
              <th className="py-3 px-4">Journal</th>
              <th className="py-3 px-4">Pièce Réf</th>
              <th className="py-3 px-4">Libellé</th>
              <th className="py-3 px-4 text-right">Débit ({currencySymbol})</th>
              <th className="py-3 px-4 text-right">Crédit ({currencySymbol})</th>
              <th className="py-3 px-4 text-center">Statut</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
            {isLoading ? (
              <tr>
                <td colSpan={9} className="py-6 text-center">
                  <LoadingBlock bare size="md" label="Chargement en cours" />
                </td>
              </tr>
            ) : filteredEcritures.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-gray-400">
                  Aucune écriture trouvée pour ces critères.
                </td>
              </tr>
            ) : (
              ecrituresPagination.paginatedItems.map((e) => {
                const totalDeb = e.lignes.reduce((s, l) => s + Number(l.montantDebit || 0), 0);
                const totalCred = e.lignes.reduce((s, l) => s + Number(l.montantCredit || 0), 0);

                return (
                  <tr key={e.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40">
                    <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                      {new Date(e.dateEcriture).toLocaleDateString("fr-FR")}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                      {e.numEcriture ||
                        (e.statut === "EN_ATTENTE_VALIDATION"
                          ? "EN ATTENTE"
                          : e.statut === "REJETEE"
                            ? "REJETÉE"
                            : "BROUILLON")}
                    </td>
                    <td className="py-3 px-4">
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        {e.journal?.codeJournal || "OD"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-300 font-mono" title={e.pieceRef || ""}>
                      {e.pieceRef}
                    </td>
                    <td className="py-3 px-4 font-medium text-gray-800 dark:text-gray-200 max-w-xs truncate" title={formatEcritureLibelle(e.libelle)}>
                      {e.libelle}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-gray-900 dark:text-white">
                      {formatAmount(totalDeb)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-gray-900 dark:text-white">
                      {formatAmount(totalCred)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {(() => {
                        const badge = getEcritureStatutBadge(e);
                        return (
                          <span
                            title={badge.title}
                            className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailEcriture(e)}
                          title="Consulter le détail de l'écriture"
                          aria-label="Détails"
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition shadow-theme-xs"
                        >
                          <EyeIcon className="w-3.5 h-3.5" />
                          <span>Détails</span>
                        </button>
                        {e.statut === "VALIDEE" &&
                          !e.estContrePassee &&
                          !e.contrepassationEnCours &&
                          !isEcritureExtourne(e) && (
                            <button
                              type="button"
                              disabled={processingEcritureId === e.id}
                              onClick={() => handleContrepasser(e)}
                              title="Contre-passer (Extourne EF-015)"
                              aria-label="Contre-passer"
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20 transition shadow-theme-xs whitespace-nowrap"
                            >
                              Extourner
                            </button>
                          )}
                        {e.statut !== "VALIDEE" && e.statut !== "ANNULEE" && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(e)}
                              title="Modifier cette écriture tant qu'elle n'est pas validée"
                              aria-label="Modifier"
                              className="inline-flex items-center justify-center gap-1 rounded-lg border border-brand-200 bg-brand-50/70 px-2.5 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20 transition shadow-theme-xs"
                            >
                              <PencilSquareIcon className="w-3.5 h-3.5" />
                              <span>Modifier</span>
                            </button>
                            {(e.statut === "BROUILLON" || e.statut === "REJETEE") && (
                              <button
                                type="button"
                                disabled={processingEcritureId === e.id}
                                onClick={async () => {
                                  setProcessingEcritureId(e.id);
                                  useActionFeedbackStore
                                    .getState()
                                    .startLoading("Soumission de l'écriture au circuit de validation...");
                                  try {
                                    await comptabiliteApi.soumettreValidation(e.id);
                                    if (selectedStatut && selectedStatut !== "EN_ATTENTE_VALIDATION") {
                                      setSelectedStatut("");
                                    }
                                    await chargerEcritures();
                                    useActionFeedbackStore.getState().stopLoading();
                                    showResult({
                                      variant: "success",
                                      title: "Écriture soumise",
                                      message: "L'écriture a été soumise au circuit de validation.",
                                    });
                                  } catch (err: any) {
                                    useActionFeedbackStore.getState().stopLoading();
                                    showResult({
                                      variant: "error",
                                      title: "Erreur soumission",
                                      message: err.message || "Erreur lors de la transmission.",
                                    });
                                  } finally {
                                    setProcessingEcritureId(null);
                                  }
                                }}
                                title="Soumettre au circuit de validation"
                                aria-label="Soumettre"
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20 transition shadow-theme-xs"
                              >
                                <PaperAirplaneIcon className="w-3.5 h-3.5" />
                                <span>Soumettre</span>
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={processingEcritureId === e.id}
                              onClick={() => handleDeleteEcriture(e)}
                              title="Supprimer définitivement cette écriture non validée"
                              aria-label="Supprimer"
                              className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50/70 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 transition shadow-theme-xs"
                            >
                              <TrashIcon className="w-3.5 h-3.5" />
                              <span>Supprimer</span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        <TablePaginationBar
          currentPage={ecrituresPagination.currentPage}
          totalPages={ecrituresPagination.totalPages}
          totalItems={ecrituresPagination.totalItems}
          pageSize={ecrituresPagination.pageSize}
          startItem={ecrituresPagination.startItem}
          endItem={ecrituresPagination.endItem}
          onPageChange={ecrituresPagination.setCurrentPage}
          onPageSizeChange={ecrituresPagination.setPageSize}
          itemLabel="écritures"
        />
      </div>

      {/* Modal Gestion des Journaux (UC-03) */}
      {showJournauxModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3 dark:border-gray-800">
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  Gestion des Journaux Comptables (UC-03)
                </h2>
                <p className="text-xs text-gray-500">
                  Créez des journaux et rattachez un compte de trésorerie (classe 5) aux journaux de Banque / Caisse.
                </p>
              </div>
              <button type="button" onClick={() => setShowJournauxModal(false)} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100">✕</button>
            </div>

            <form onSubmit={handleSaveJournal} className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-gray-50/70 p-4 dark:border-gray-800 dark:bg-gray-800/40 sm:grid-cols-4">
              <input
                type="text"
                placeholder="Code (ex: BQ2)"
                maxLength={5}
                required
                value={newJournalCode}
                onChange={(e) => setNewJournalCode(e.target.value.toUpperCase())}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 font-mono uppercase"
              />
              <input
                type="text"
                placeholder="Libellé du journal"
                required
                value={newJournalLibelle}
                onChange={(e) => setNewJournalLibelle(e.target.value)}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
              <Select2
                value={newJournalType}
                onChange={(e) => setNewJournalType(e.target.value)}
                className="rounded border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                <option value="VENTES">VENTES</option>
                <option value="ACHATS">ACHATS</option>
                <option value="BANQUE">BANQUE</option>
                <option value="CAISSE">CAISSE</option>
                <option value="OD">OPÉRATIONS DIVERSES (OD)</option>
                <option value="PAIE">PAIE</option>
                <option value="A_NOUVEAUX">À NOUVEAUX</option>
              </Select2>
              <Select2
                value={newJournalCompteId}
                onChange={(e) => setNewJournalCompteId(e.target.value)}
                className="rounded border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                <option value="">Compte trésorerie (optionnel)</option>
                {comptesImputables.filter((c) => c.classe === 5).map((c) => (
                  <option key={c.id} value={c.id}>{c.numero} - {c.intitule}</option>
                ))}
              </Select2>
              <div className="sm:col-span-4 flex justify-end gap-2">
                {editingJournalId && (
                  <button
                    type="button"
                    onClick={() => { setEditingJournalId(null); setNewJournalCode(""); setNewJournalLibelle(""); setNewJournalType("OD"); setNewJournalCompteId(""); }}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-600 font-medium transition shadow-theme-xs dark:text-gray-300"
                  >
                    Annuler édition
                  </button>
                )}
                <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-1.5 text-xs font-medium text-white hover:bg-brand-600 transition shadow-theme-xs">
                  {editingJournalId ? "Mettre à jour" : "Créer le Journal"}
                </button>
              </div>
            </form>

            <div className="mt-4 flex-1 overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                  <tr>
                    <th className="px-3 py-2">Code</th>
                    <th className="px-3 py-2">Libellé</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Compte Trésorerie</th>
                    <th className="px-3 py-2 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {journaux.map((j) => (
                    <tr key={j.id}>
                      <td className="px-3 py-2 font-mono font-bold">{j.codeJournal}</td>
                      <td className="px-3 py-2">{j.libelle}</td>
                      <td className="px-3 py-2">{j.typeJournal}</td>
                      <td className="px-3 py-2 font-mono">
                        {j.compteTresorerie?.numero || (j.compteTresorerie as any)?.numeroCompte || "-"}
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingJournalId(j.id);
                            setNewJournalCode(j.codeJournal);
                            setNewJournalLibelle(j.libelle);
                            setNewJournalType(j.typeJournal);
                            setNewJournalCompteId(j.compteTresorerieId || "");
                          }}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20 transition shadow-theme-xs whitespace-nowrap"
                        >
                          Configurer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Modèles de Saisie (UC-05) */}
      {showModelesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3 dark:border-gray-800">
              <div>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  Modèles de Saisie Récurrents (UC-05)
                </h2>
                <p className="text-xs text-gray-500">
                  Appliquez un modèle existant pour pré-remplir votre écriture (brouillon EF-017).
                </p>
              </div>
              <button type="button" onClick={() => setShowModelesModal(false)} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100">✕</button>
            </div>

            <div className="mt-4 space-y-3 rounded-xl border border-gray-200 bg-gray-50/60 p-4 dark:border-gray-800 dark:bg-gray-800/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-300">
                  Créer un nouveau modèle
                </h3>
                <button
                  type="button"
                  onClick={handleChargerSaisieDansModele}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300 transition"
                >
                  Importer la saisie en cours
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  placeholder="Nom du modèle (ex: Loyer mensuel)..."
                  value={newModeleLibelle}
                  onChange={(e) => setNewModeleLibelle(e.target.value)}
                  className="h-11 rounded-lg border border-gray-300 bg-white px-3 text-xs text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                />
                <Select2
                  value={newModeleJournalId || journalId}
                  onChange={(e) => setNewModeleJournalId(e.target.value)}
                  className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  <option value="">Journal par défaut (optionnel)</option>
                  {journaux.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.codeJournal} - {j.libelle}
                    </option>
                  ))}
                </Select2>
                <Select2
                  value={newModelePeriodicite}
                  onChange={(e) => setNewModelePeriodicite(e.target.value as any)}
                  className="h-10 rounded-lg border border-gray-300 bg-white px-3 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  <option value="AUCUNE">Périodicité : Libre</option>
                  <option value="MENSUELLE">Mensuelle</option>
                  <option value="TRIMESTRIELLE">Trimestrielle</option>
                </Select2>
              </div>

              <div className="space-y-2">
                {modeleLignes.map((ml, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center text-xs">
                    <div className="col-span-5">
                      <Select2
                        value={ml.compteId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setModeleLignes((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, compteId: val } : item)),
                          );
                        }}
                        className="w-full rounded border border-gray-300 p-1.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      >
                        <option value="">Compte imputable...</option>
                        {comptesImputables.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.numero} - {c.intitule}
                          </option>
                        ))}
                      </Select2>
                    </div>
                    <div className="col-span-2">
                      <Select2
                        value={ml.sens}
                        onChange={(e) => {
                          const val = e.target.value as "D" | "C";
                          setModeleLignes((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, sens: val } : item)),
                          );
                        }}
                        className="w-full rounded border border-gray-300 p-1.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      >
                        <option value="D">Débit</option>
                        <option value="C">Crédit</option>
                      </Select2>
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min={0}
                        disabled={ml.montantVariable}
                        placeholder="Montant"
                        value={ml.montantVariable ? "" : ml.montantFixe || ""}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setModeleLignes((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, montantFixe: val } : item)),
                          );
                        }}
                        className="w-full h-11 rounded border border-gray-300 bg-white px-2 text-right font-mono text-xs disabled:opacity-40 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                      />
                    </div>
                    <label className="col-span-2 flex items-center gap-1 text-[11px] text-gray-600 dark:text-gray-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ml.montantVariable}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setModeleLignes((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, montantVariable: checked } : item,
                            ),
                          );
                        }}
                      />
                      Variable
                    </label>
                    <div className="col-span-1 text-right">
                      {modeleLignes.length > 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setModeleLignes((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-gray-400 hover:text-rose-500"
                          title="Supprimer la ligne"
                        >
                          <TrashIcon className="w-4 h-4 mx-auto" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setModeleLignes((prev) => [
                      ...prev,
                      { compteId: "", libelleType: "", sens: "C", montantFixe: 0, montantVariable: false },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white  px-4 py-2.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                  Ajouter une ligne
                </button>
                <button
                  type="button"
                  onClick={handleSaveCurrentAsModele}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600  px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 transition shadow-theme-xs"
                >
                  Enregistrer le modèle
                </button>
              </div>
            </div>

            <div className="mt-4 flex-1 space-y-2 overflow-y-auto">
              {modelesSaisie.length === 0 ? (
                <p className="py-8 text-center text-xs text-gray-400">
                  Aucun modèle enregistré. Remplissez d&apos;abord une écriture puis enregistrez-la comme modèle.
                </p>
              ) : (
                modelesSaisie.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-3 text-xs dark:border-gray-800">
                    <div>
                      <p className="font-bold text-gray-900 dark:text-white">{m.libelle}</p>
                      <p className="text-[11px] text-gray-500">
                        {m.lignes?.length || 0} lignes • Journal : {m.journalDefaut?.codeJournal || "Au choix"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleAppliquerModele(m)}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 font-medium text-white hover:bg-brand-600 transition shadow-theme-xs"
                      >
                        Utiliser
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await comptabiliteApi.deleteModeleSaisie(m.id);
                          setModelesSaisie(await comptabiliteApi.getModelesSaisie());
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 px-4 py-2.5 text-rose-600 hover:bg-rose-50 font-medium transition"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Saisie d'Écriture */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-4xl rounded-2xl bg-white p-6 shadow-2xl overflow-y-auto max-h-[90vh] dark:bg-gray-900">
            <div className="flex items-center justify-between pb-4 border-b border-gray-200 dark:border-gray-800">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  Nouvelle Saisie d'Écriture Comptable
                </h2>
                <p className="text-xs text-gray-500">
                  L'écriture doit être strictement équilibrée et comporter au moins 2 lignes.
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 text-lg"
              >
                ✕
              </button>
            </div>

            {/* En-tête de pièce */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  Journal
                </label>
                <Select2
                  value={journalId}
                  onChange={(e) => setJournalId(e.target.value)}
                  className="mt-1 w-full rounded border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                >
                  {journaux.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.codeJournal} - {j.libelle}
                    </option>
                  ))}
                </Select2>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  Date d'écriture <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={dateEcriture}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    setDateEcriture(nextDate);
                    if (nextDate && nextDate.length >= 7) {
                      const ym = nextDate.slice(0, 7);
                      const matchedEx = exercices.find(
                        (ex) =>
                          nextDate >= String(ex.dateDebut || "").slice(0, 10) &&
                          nextDate <= String(ex.dateFin || "").slice(0, 10),
                      );
                      if (matchedEx) {
                        setExerciceId(matchedEx.id);
                        const matchedPer = matchedEx.periodes?.find(
                          (p) =>
                            String(p.dateDebut || "").slice(0, 7) === ym ||
                            String((p as any).anneeMois || "") === ym,
                        );
                        if (matchedPer) setPeriodeId(matchedPer.id);
                      }
                    }
                  }}
                  className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  Réf. Pièce (Facture, Chèque...)
                </label>
                <input
                  type="text"
                  placeholder="Ex: FAC-2026-0042"
                  value={pieceRef}
                  onChange={(e) => setPieceRef(e.target.value)}
                  className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  Période (automatique)
                </label>
                {(() => {
                  const ym = dateEcriture ? dateEcriture.slice(0, 7) : "";
                  const matchedEx = exercices.find(
                    (ex) =>
                      dateEcriture &&
                      dateEcriture >= String(ex.dateDebut || "").slice(0, 10) &&
                      dateEcriture <= String(ex.dateFin || "").slice(0, 10),
                  );
                  const matchedPer = matchedEx?.periodes?.find(
                    (p) =>
                      String(p.dateDebut || "").slice(0, 7) === ym ||
                      String((p as any).anneeMois || "") === ym,
                  );
                  const isClosed = matchedPer?.statut === "CLOTUREE";
                  return (
                    <div
                      className={`mt-1 flex h-11 items-center justify-between rounded-lg border px-3 text-xs font-medium ${
                        !matchedPer
                          ? "border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                          : isClosed
                            ? "border-rose-200 bg-rose-50/70 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                            : "border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-800/60 dark:text-gray-200"
                      }`}
                    >
                      <span className="truncate">
                        {matchedPer ? matchedPer.libelle : "Aucun exercice pour cette date"}
                      </span>
                      {matchedPer && (
                        <span className="ml-2 shrink-0 text-[10px] font-bold uppercase">
                          {matchedPer.statut}
                        </span>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="mt-3">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                Libellé général de l'écriture <span className="text-rose-500">*</span>{" "}
                <span className="font-normal text-gray-400">
                  (pré-rempli depuis le 1er compte sélectionné, modifiable)
                </span>
              </label>
              <input
                type="text"
                placeholder="Ex: Règlement facture fournisseur matériel informatique"
                value={libelle}
                onChange={(e) => setLibelle(e.target.value)}
                className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>

            {/* Tableau des lignes */}
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                <span className="text-xs font-bold text-gray-800 dark:text-gray-200">
                  Lignes d'Écriture ({lignes.length})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const emptyIdx = lignes.findIndex((l) => !l.compteId);
                      setQuickCompteTarget({
                        mode: "create",
                        lineIndex: emptyIdx >= 0 ? emptyIdx : 0,
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 justify-center transition"
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                    Créer un compte
                  </button>
                  <button
                    type="button"
                    onClick={ajouterLigne}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300 justify-center transition"
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                    Ajouter Ligne
                  </button>
                </div>
              </div>

              <div className="space-y-2 mt-2">
                {lignes.map((ligne, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center rounded-lg border border-gray-200 bg-gray-50/50 p-2.5 dark:border-gray-800 dark:bg-gray-800/40"
                  >
                    <div className="col-span-4">
                      <Select2
                        value={ligne.compteId}
                        onChange={(e) => handleCompteChange(idx, e.target.value)}
                        className="w-full rounded border border-gray-300 p-1.5 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                      >
                        <option value="">Sélectionner un compte...</option>
                        {comptesImputables.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.numero} - {c.intitule}
                          </option>
                        ))}
                      </Select2>
                      {sectionsAnalytiques.length > 0 && (
                        <div className="mt-1.5">
                          <Select2
                            value={ligne.sectionAnalytiqueId || ""}
                            onChange={(e) => {
                              const val = e.target.value || null;
                              setLignes((prev) => {
                                const copy = [...prev];
                                copy[idx].sectionAnalytiqueId = val;
                                return copy;
                              });
                            }}
                            className="w-full rounded border border-gray-200 p-1 text-[11px] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                          >
                            <option value="">Section analytique (optionnelle)</option>
                            {sectionsAnalytiques.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.code} - {s.libelle}
                              </option>
                            ))}
                          </Select2>
                        </div>
                      )}
                    </div>

                    <div className="col-span-4">
                      <input
                        type="text"
                        placeholder="Libellé ligne"
                        value={ligne.libelleLigne}
                        onChange={(e) => {
                          const val = e.target.value;
                          setLignes((prev) => {
                            const copy = [...prev];
                            copy[idx].libelleLigne = val;
                            return copy;
                          });
                        }}
                        className="w-full h-9 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                      />
                    </div>

                    <div className="col-span-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="Débit"
                        value={ligne.montantDebit === 0 ? "" : String(ligne.montantDebit)}
                        onChange={(e) => {
                          const raw = e.target.value.replace(",", ".");
                          if (raw !== "" && !/^-?\d*\.?\d*$/.test(raw)) return;
                          const numVal = parseFloat(raw);
                          setLignes((prev) => {
                            const copy = [...prev];
                            copy[idx].montantDebit =
                              raw === "" ? 0 : raw === "-" || raw.endsWith(".") ? raw : Number.isFinite(numVal) ? numVal : raw;
                            if (Number.isFinite(numVal) && numVal !== 0) copy[idx].montantCredit = 0;
                            return copy;
                          });
                        }}
                        className="w-full h-9 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 text-right font-mono dark:text-blue-400 text-blue-600"
                      />
                    </div>

                    <div className="col-span-1">
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="Crédit"
                        value={ligne.montantCredit === 0 ? "" : String(ligne.montantCredit)}
                        onChange={(e) => {
                          const raw = e.target.value.replace(",", ".");
                          if (raw !== "" && !/^-?\d*\.?\d*$/.test(raw)) return;
                          const numVal = parseFloat(raw);
                          setLignes((prev) => {
                            const copy = [...prev];
                            copy[idx].montantCredit =
                              raw === "" ? 0 : raw === "-" || raw.endsWith(".") ? raw : Number.isFinite(numVal) ? numVal : raw;
                            if (Number.isFinite(numVal) && numVal !== 0) copy[idx].montantDebit = 0;
                            return copy;
                          });
                        }}
                        className="w-full h-9 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 text-right font-mono text-purple-600 dark:text-purple-400"
                      />
                    </div>

                    <div className="col-span-1 text-center">
                      <button
                        type="button"
                        onClick={() => supprimerLigne(idx)}
                        className="text-gray-400 hover:text-rose-500"
                      >
                        <TrashIcon className="w-4 h-4 mx-auto" />
                      </button>
                    </div>

                    {(() => {
                      const cptObj = comptes.find((c) => c.id === ligne.compteId);
                      const num = String(cptObj?.numero || cptObj?.numeroCompte || "");
                      const tType: "CLIENT" | "FOURNISSEUR" | null = num.startsWith("411")
                        ? "CLIENT"
                        : num.startsWith("401")
                        ? "FOURNISSEUR"
                        : null;
                      if (!tType || !cptObj) return null;
                      const filteredAux = auxiliaires.filter((a) => a.typeTiers === tType);
                      return (
                        <div className="col-span-12 mt-1 flex flex-wrap items-center gap-2 border-t border-gray-200/80 pt-2 dark:border-gray-700/70">
                          <span className="shrink-0 text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                            {tType === "CLIENT" ? "Tiers Client (411) :" : "Tiers Fournisseur (401) :"}
                          </span>
                          <div className="min-w-[220px] flex-1">
                            <Select2
                              value={ligne.compteAuxiliaireId || ""}
                              onChange={(e) => {
                                const val = e.target.value || null;
                                const picked = filteredAux.find((a) => a.id === val);
                                setLignes((prev) => {
                                  const copy = [...prev];
                                  copy[idx].compteAuxiliaireId = val;
                                  if (
                                    picked &&
                                    (!copy[idx].libelleLigne?.trim() ||
                                      copy[idx].libelleLigne === cptObj.intitule)
                                  ) {
                                    copy[idx].libelleLigne = `${tType === "CLIENT" ? "Client" : "Fournisseur"} ${picked.intitule}`;
                                  }
                                  return copy;
                                });
                              }}
                              className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-xs text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                            >
                              <option value="">
                                {tType === "CLIENT"
                                  ? "Sélectionner un client existant (optionnel)..."
                                  : "Sélectionner un fournisseur existant (optionnel)..."}
                              </option>
                              {filteredAux.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.codeAuxiliaire} - {a.intitule}
                                </option>
                              ))}
                            </Select2>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setQuickTiersTarget({
                                mode: "create",
                                lineIndex: idx,
                                compte: cptObj,
                                tiersType: tType,
                              })
                            }
                            className="inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                          >
                            <PlusIcon className="h-3.5 w-3.5" />
                            {tType === "CLIENT" ? "Nouveau client" : "Nouveau fournisseur"}
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                ))}
              </div>
            </div>

            {/* Total et Équilibre */}
            <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-gray-200 bg-gray-100/70 p-4 dark:border-gray-800 dark:bg-gray-800/60 sm:flex-row sm:items-center">
              <div>
                <span className="text-xs text-gray-500">Statut de la saisie :</span>
                <div className="mt-1 flex items-center gap-2">
                  {(() => {
                    const st = getSaisieStatus(lignes, libelle);
                    return (
                      <span className={`rounded px-2 py-0.5 text-xs font-bold ${st.className}`}>
                        {st.label}
                      </span>
                    );
                  })()}
                </div>
              </div>

              <div className="flex items-center gap-6 font-mono text-sm">
                <div>
                  <span className="text-xs text-gray-500">Total Débit : </span>
                  <span className="font-bold text-blue-600 dark:text-blue-400">
                    {formatCurrency(totDebit)}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Total Crédit : </span>
                  <span className="font-bold text-purple-600 dark:text-purple-400">
                    {formatCurrency(totCredit)}
                  </span>
                </div>
              </div>
            </div>

            {/* Boutons d'action */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={isSubmitting || !estEquilibree}
                onClick={() => {
                  handleChargerSaisieDansModele();
                  setShowModal(false);
                  setShowModelesModal(true);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-indigo-300 transition"
              >
                Enregistrer comme modèle
              </button>
              <div className="flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={isSubmitting || !estEquilibree}
                  onClick={() => handleSubmit(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-brand-500 px-4 py-2.5 text-sm font-medium text-brand-600 hover:bg-brand-50 dark:border-brand-400 dark:text-brand-400 transition"
                >
                  Sauvegarder Brouillon
                </button>
                <button
                  type="button"
                  disabled={isSubmitting || !estEquilibree}
                  onClick={() => handleSubmit(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 disabled:opacity-50 transition"
                >
                  {isSubmitting ? "Traitement..." : "Sauvegarder & Soumettre"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Détail Pièce Comptable */}
      {detailEcriture && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl rounded-xl bg-white p-6 shadow-2xl overflow-y-auto max-h-[90vh] dark:bg-gray-900">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4 dark:border-gray-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400">
                    {detailEcriture.numEcriture || "ÉCRITURE BROUILLON"}
                  </span>
                  {(() => {
                    const badge = getEcritureStatutBadge(detailEcriture);
                    return (
                      <span
                        title={badge.title}
                        className={`rounded px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    );
                  })()}
                </div>
                <h2 className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                  {formatEcritureLibelle(detailEcriture.libelle)}
                </h2>
              </div>
              <button
                onClick={() => setDetailEcriture(null)}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                ✕
              </button>
            </div>

            {/* Métadonnées de la pièce */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-800/60">
                <span className="text-gray-500 dark:text-gray-400">Date d'opération</span>
                <p className="mt-0.5 font-semibold text-gray-900 dark:text-white">
                  {new Date(detailEcriture.dateEcriture).toLocaleDateString("fr-FR")}
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-800/60">
                <span className="text-gray-500 dark:text-gray-400">Journal</span>
                <p className="mt-0.5 font-semibold text-gray-900 dark:text-white">
                  {detailEcriture.journal?.codeJournal || "OD"} - {detailEcriture.journal?.libelle || "Journal"}
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-800/60">
                <span className="text-gray-500 dark:text-gray-400">Pièce Réf.</span>
                <p className="mt-0.5 font-mono font-semibold text-gray-900 dark:text-white">
                  {formatPieceRef(detailEcriture.pieceRef)}
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-800/60">
                <span className="text-gray-500 dark:text-gray-400">Date Pièce</span>
                <p className="mt-0.5 font-semibold text-gray-900 dark:text-white">
                  {detailEcriture.datePiece ? new Date(detailEcriture.datePiece).toLocaleDateString("fr-FR") : "-"}
                </p>
              </div>
            </div>

            {/* Motif de rejet si existant */}
            {detailEcriture.statut === "REJETEE" && detailEcriture.motifRejet && (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
                <span className="font-bold">Motif du rejet : </span>
                <span>{detailEcriture.motifRejet}</span>
              </div>
            )}

            {/* Tableau des lignes */}
            <div className="mt-4 overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/75 font-semibold text-gray-600 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                    <th className="py-2.5 px-3">N° Compte</th>
                    <th className="py-2.5 px-3">Intitulé</th>
                    <th className="py-2.5 px-3">Libellé Ligne</th>
                    <th className="py-2.5 px-3 text-right">Débit</th>
                    <th className="py-2.5 px-3 text-right">Crédit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {detailEcriture.lignes?.map((l, idx) => (
                    <tr key={l.id || idx} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30">
                      <td className="py-2.5 px-3 font-mono font-bold text-gray-900 dark:text-white">
                        {l.compte?.numero || (l as any).compteNumero || "-"}
                      </td>
                      <td className="py-2.5 px-3 text-gray-700 dark:text-gray-300">
                        {l.compte?.intitule || (l as any).compteIntitule || "-"}
                        {l.compteAuxiliaire && (
                          <span className="ml-1 text-[11px] text-indigo-600 dark:text-indigo-400">
                            ({l.compteAuxiliaire.codeAuxiliaire})
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-gray-600 dark:text-gray-400">
                        {formatEcritureLibelle(l.libelleLigne || detailEcriture.libelle)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-900 dark:text-white">
                        {Number(l.montantDebit) !== 0 ? formatAmount(Number(l.montantDebit)) : "-"}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-900 dark:text-white">
                        {Number(l.montantCredit) !== 0 ? formatAmount(Number(l.montantCredit)) : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-gray-300 bg-gray-50 font-mono font-bold text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                    <td colSpan={3} className="py-2.5 px-3 text-right">
                      Totaux :
                    </td>
                    <td className="py-2.5 px-3 text-right text-blue-600 dark:text-blue-400">
                      {formatAmount(
                        detailEcriture.lignes?.reduce((s, l) => s + (Number(l.montantDebit) || 0), 0) || 0,
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right text-purple-600 dark:text-purple-400">
                      {formatAmount(
                        detailEcriture.lignes?.reduce((s, l) => s + (Number(l.montantCredit) || 0), 0) || 0,
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Footer modal */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void exportStructuredPdf({
                      fileName: `Piece_${detailEcriture.numEcriture || detailEcriture.id.slice(0, 8)}.pdf`,
                      title: `Pièce Comptable - ${detailEcriture.numEcriture || "BROUILLON"}`,
                      subtitle: formatEcritureLibelle(detailEcriture.libelle),
                      badge: detailEcriture.statut,
                      meta: [
                        { label: "Date d'écriture", value: new Date(detailEcriture.dateEcriture).toLocaleDateString("fr-FR") },
                        { label: "Référence pièce", value: formatPieceRef(detailEcriture.pieceRef) || "-" },
                      ],
                      sections: [
                        {
                          type: "table",
                          headers: ["Compte", "Libellé ligne", "Débit", "Crédit"],
                          rightAlignCols: [2, 3],
                          rows: (detailEcriture.lignes || []).map((l: any) => [
                            `${l.compte?.numero || l.compteNumero || ""} ${l.compte?.intitule || l.compteIntitule || ""}`.trim(),
                            l.libelleLigne || detailEcriture.libelle,
                            formatAmount(l.montantDebit || 0),
                            formatAmount(l.montantCredit || 0),
                          ]),
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 transition shadow-theme-xs"
                >
                  Exporter PDF
                </button>
                {detailEcriture.statut !== "VALIDEE" && detailEcriture.statut !== "ANNULEE" && (
                  <button
                    onClick={() => {
                      const e = detailEcriture;
                      setDetailEcriture(null);
                      openEdit(e);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:border-blue-500/40 dark:text-blue-400 justify-center transition"
                  >
                    <PencilSquareIcon className="w-3.5 h-3.5" />
                    Modifier
                  </button>
                )}
                {(detailEcriture.statut === "BROUILLON" || detailEcriture.statut === "REJETEE") && (
                  <button
                    disabled={processingEcritureId === detailEcriture.id}
                    onClick={async () => {
                      const targetId = detailEcriture.id;
                      setProcessingEcritureId(targetId);
                      useActionFeedbackStore
                        .getState()
                        .startLoading("Soumission de l'écriture au circuit de validation...");
                      try {
                        await comptabiliteApi.soumettreValidation(targetId);
                        setDetailEcriture(null);
                        if (selectedStatut && selectedStatut !== "EN_ATTENTE_VALIDATION") {
                          setSelectedStatut("");
                        }
                        await chargerEcritures();
                        useActionFeedbackStore.getState().stopLoading();
                        showResult({
                          variant: "success",
                          title: "Écriture soumise",
                          message: "L'écriture a été soumise au circuit de validation.",
                        });
                      } catch (err: any) {
                        useActionFeedbackStore.getState().stopLoading();
                        showResult({
                          variant: "error",
                          title: "Erreur soumission",
                          message: err.message || "Erreur lors de la transmission.",
                        });
                      } finally {
                        setProcessingEcritureId(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 justify-center transition"
                  >
                    <PaperAirplaneIcon className="w-3.5 h-3.5" />
                    Soumettre
                  </button>
                )}
                {detailEcriture.statut !== "VALIDEE" && detailEcriture.statut !== "ANNULEE" && (
                  <button
                    type="button"
                    disabled={processingEcritureId === detailEcriture.id}
                    onClick={() => {
                      const target = detailEcriture;
                      setDetailEcriture(null);
                      void handleDeleteEcriture(target);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300 justify-center transition"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                    Supprimer
                  </button>
                )}
              </div>
              <button
                onClick={() => setDetailEcriture(null)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-100 px-4 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 transition"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Modifier Écriture */}
      {editEcriture && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-4xl rounded-xl bg-white p-6 shadow-2xl overflow-y-auto max-h-[90vh] dark:bg-gray-900">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Modifier l'Écriture : {editEcriture.pieceRef || editEcriture.numEcriture || "BROUILLON"}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Ajustement des imputations comptables et contrôle du principe de la partie double.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleUpdateEcriture(false);
              }}
              className="mt-4 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Date d'opération
                  </label>
                  <input
                    type="date"
                    required
                    value={editDateEcriture}
                    onChange={(e) => setEditDateEcriture(e.target.value)}
                    className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Pièce Réf.
                  </label>
                  <input
                    type="text"
                    value={editPieceRef}
                    onChange={(e) => setEditPieceRef(e.target.value)}
                    placeholder="Ex: FA-2026-001"
                    className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Libellé général <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={editLibelle}
                    onChange={(e) => setEditLibelle(e.target.value)}
                    placeholder="Pré-rempli depuis le 1er compte"
                    className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                </div>
              </div>

              {/* Lignes d'imputation */}
              <div className="mt-4">
                <div className="flex items-center justify-between pb-2">
                  <h3 className="text-xs font-bold text-gray-900 dark:text-white">
                    Lignes d'imputation ({editLignes.length})
                  </h3>
                  <button
                    type="button"
                    onClick={ajouterLigneEdit}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300 justify-center transition"
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                    Ajouter Ligne
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const emptyIdx = editLignes.findIndex((l) => !l.compteId);
                      setQuickCompteTarget({
                        mode: "edit",
                        lineIndex: emptyIdx >= 0 ? emptyIdx : 0,
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 justify-center transition"
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                    Créer un compte
                  </button>
                </div>

                <div className="space-y-2">
                  {editLignes.map((ligne, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-12 gap-2 items-center rounded-lg border border-gray-200 bg-gray-50/50 p-2 dark:border-gray-800 dark:bg-gray-800/40 text-xs"
                    >
                      <div className="col-span-4">
                        <Select2
                          required
                          value={ligne.compteId}
                          onChange={(e) => handleCompteChangeEdit(index, e.target.value)}
                          className="w-full rounded border border-gray-300 p-1.5 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        >
                          <option value="">Sélectionner un compte...</option>
                          {comptesImputables.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.numero} - {c.intitule}
                            </option>
                          ))}
                        </Select2>
                      </div>
                      <div className="col-span-4">
                        <input
                          type="text"
                          value={ligne.libelleLigne}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditLignes((prev) => {
                              const copy = [...prev];
                              copy[index].libelleLigne = val;
                              return copy;
                            });
                          }}
                          placeholder="Libellé de la ligne"
                          className="w-full h-11 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                        />
                      </div>
                      <div className="col-span-2">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={ligne.montantDebit === 0 ? "" : String(ligne.montantDebit)}
                          onChange={(e) => {
                            const raw = e.target.value.replace(",", ".");
                            if (raw !== "" && !/^-?\d*\.?\d*$/.test(raw)) return;
                            const numVal = parseFloat(raw);
                            setEditLignes((prev) => {
                              const copy = [...prev];
                              copy[index].montantDebit =
                                raw === "" ? 0 : raw === "-" || raw.endsWith(".") ? raw : Number.isFinite(numVal) ? numVal : raw;
                              if (Number.isFinite(numVal) && numVal !== 0) copy[index].montantCredit = 0;
                              return copy;
                            });
                          }}
                          placeholder="Débit"
                          className="w-full h-9 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 text-right font-mono"
                        />
                      </div>
                      <div className="col-span-2 flex items-center gap-1">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={ligne.montantCredit === 0 ? "" : String(ligne.montantCredit)}
                          onChange={(e) => {
                            const raw = e.target.value.replace(",", ".");
                            if (raw !== "" && !/^-?\d*\.?\d*$/.test(raw)) return;
                            const numVal = parseFloat(raw);
                            setEditLignes((prev) => {
                              const copy = [...prev];
                              copy[index].montantCredit =
                                raw === "" ? 0 : raw === "-" || raw.endsWith(".") ? raw : Number.isFinite(numVal) ? numVal : raw;
                              if (Number.isFinite(numVal) && numVal !== 0) copy[index].montantDebit = 0;
                              return copy;
                            });
                          }}
                          placeholder="Crédit"
                          className="w-full h-9 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 text-right font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => supprimerLigneEdit(index)}
                          className="rounded p-1 text-gray-400 hover:text-rose-600"
                        >
                          ✕
                        </button>
                      </div>

                      {(() => {
                        const cptObj = comptes.find((c) => c.id === ligne.compteId);
                        const num = String(cptObj?.numero || cptObj?.numeroCompte || "");
                        const tType: "CLIENT" | "FOURNISSEUR" | null = num.startsWith("411")
                          ? "CLIENT"
                          : num.startsWith("401")
                          ? "FOURNISSEUR"
                          : null;
                        if (!tType || !cptObj) return null;
                        const filteredAux = auxiliaires.filter((a) => a.typeTiers === tType);
                        return (
                          <div className="col-span-12 mt-1 flex flex-wrap items-center gap-2 border-t border-gray-200/80 pt-2 dark:border-gray-700/70">
                            <span className="shrink-0 text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                              {tType === "CLIENT" ? "Tiers Client (411) :" : "Tiers Fournisseur (401) :"}
                            </span>
                            <div className="min-w-[220px] flex-1">
                              <Select2
                                value={ligne.compteAuxiliaireId || ""}
                                onChange={(e) => {
                                  const val = e.target.value || null;
                                  setEditLignes((prev) => {
                                    const copy = [...prev];
                                    copy[index].compteAuxiliaireId = val;
                                    return copy;
                                  });
                                }}
                                className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-xs text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                              >
                                <option value="">
                                  {tType === "CLIENT"
                                    ? "Sélectionner un client existant (optionnel)..."
                                    : "Sélectionner un fournisseur existant (optionnel)..."}
                                </option>
                                {filteredAux.map((a) => (
                                  <option key={a.id} value={a.id}>
                                    {a.codeAuxiliaire} - {a.intitule}
                                  </option>
                                ))}
                              </Select2>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setQuickTiersTarget({
                                  mode: "edit",
                                  lineIndex: index,
                                  compte: cptObj,
                                  tiersType: tType,
                                })
                              }
                              className="inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                            >
                              <PlusIcon className="h-3.5 w-3.5" />
                              {tType === "CLIENT" ? "Nouveau client" : "Nouveau fournisseur"}
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  ))}
                </div>
              </div>

              {/* Barre de contrôle d'équilibre en édition */}
              {(() => {
                const deb = editLignes.reduce((s, l) => s + (Number(l.montantDebit) || 0), 0);
                const cred = editLignes.reduce((s, l) => s + (Number(l.montantCredit) || 0), 0);
                const st = getSaisieStatus(editLignes, editLibelle);
                return (
                  <div className="flex flex-col sm:flex-row items-center justify-between rounded-lg bg-gray-100 p-3 dark:bg-gray-800 text-xs">
                    <div>
                      <span className={`rounded px-2 py-0.5 font-bold ${st.className}`}>
                        {st.label}
                      </span>
                    </div>
                    <div className="flex gap-4 font-mono">
                      <span>Total Débit : <strong>{formatCurrency(deb)}</strong></span>
                      <span>Total Crédit : <strong>{formatCurrency(cred)}</strong></span>
                    </div>
                  </div>
                );
              })()}

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditEcriture(null)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleUpdateEcriture(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-brand-500 px-4 py-2.5 text-sm font-medium text-brand-600 hover:bg-brand-50 dark:border-brand-400 dark:text-brand-400 transition"
                >
                  {isUpdating ? "Enregistrement..." : "Sauvegarder les modifications"}
                </button>
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleUpdateEcriture(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 disabled:opacity-50 transition"
                >
                  {isUpdating ? "Traitement..." : "Sauvegarder & Soumettre"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Création Rapide de Compte SYSCOHADA depuis la saisie */}
      <QuickCreateCompteModal
        isOpen={Boolean(quickCompteTarget)}
        existingComptes={comptes}
        onClose={() => setQuickCompteTarget(null)}
        onCreatedOrSelected={(created) => {
          setComptes((prev) => {
            if (prev.some((c) => c.id === created.id)) return prev;
            return [...prev, created].sort((a, b) =>
              (a.numero || "").localeCompare(b.numero || ""),
            );
          });
          if (!quickCompteTarget) return;
          if (quickCompteTarget.mode === "create") {
            const nextLabel = created.intitule || created.libelle || "";
            setLignes((prev) => {
              const copy = [...prev];
              if (copy[quickCompteTarget.lineIndex]) {
                copy[quickCompteTarget.lineIndex] = {
                  ...copy[quickCompteTarget.lineIndex],
                  compteId: created.id,
                  compteNumero: created.numero || created.numeroCompte || "",
                  compteIntitule: nextLabel,
                  libelleLigne: copy[quickCompteTarget.lineIndex].libelleLigne?.trim()
                    ? copy[quickCompteTarget.lineIndex].libelleLigne
                    : nextLabel,
                };
              }
              return copy;
            });
            if (nextLabel && !libelle.trim()) {
              setLibelle(nextLabel);
            }
          } else {
            const nextLabel = created.intitule || created.libelle || "";
            setEditLignes((prev) => {
              const copy = [...prev];
              if (copy[quickCompteTarget.lineIndex]) {
                copy[quickCompteTarget.lineIndex] = {
                  ...copy[quickCompteTarget.lineIndex],
                  compteId: created.id,
                  compteNumero: created.numero || created.numeroCompte || "",
                  compteIntitule: nextLabel,
                  libelleLigne: copy[quickCompteTarget.lineIndex].libelleLigne?.trim()
                    ? copy[quickCompteTarget.lineIndex].libelleLigne
                    : nextLabel,
                };
              }
              return copy;
            });
            if (nextLabel && !editLibelle.trim()) {
              setEditLibelle(nextLabel);
            }
          }
        }}
      />
      {/* Modal Création Rapide de Client (411) ou Fournisseur (401) + Auxiliaire */}
      <QuickCreateTiersModal
        isOpen={Boolean(quickTiersTarget)}
        tiersType={quickTiersTarget?.tiersType || "CLIENT"}
        compteCollectif={quickTiersTarget?.compte || null}
        onClose={() => setQuickTiersTarget(null)}
        onCreated={(aux) => {
          setAuxiliaires((prev) => {
            if (prev.some((a) => a.id === aux.id)) return prev;
            return [...prev, aux].sort((a, b) =>
              (a.codeAuxiliaire || "").localeCompare(b.codeAuxiliaire || ""),
            );
          });
          if (!quickTiersTarget) return;
          const prefixLabel =
            quickTiersTarget.tiersType === "CLIENT" ? "Client" : "Fournisseur";
          const suggestedLineLabel = `${prefixLabel} ${aux.intitule}`;
          if (quickTiersTarget.mode === "create") {
            setLignes((prev) => {
              const copy = [...prev];
              const cur = copy[quickTiersTarget.lineIndex];
              if (cur) {
                copy[quickTiersTarget.lineIndex] = {
                  ...cur,
                  compteAuxiliaireId: aux.id,
                  libelleLigne:
                    !cur.libelleLigne?.trim() ||
                    cur.libelleLigne === quickTiersTarget.compte.intitule
                      ? suggestedLineLabel
                      : cur.libelleLigne,
                };
              }
              return copy;
            });
          } else {
            setEditLignes((prev) => {
              const copy = [...prev];
              const cur = copy[quickTiersTarget.lineIndex];
              if (cur) {
                copy[quickTiersTarget.lineIndex] = {
                  ...cur,
                  compteAuxiliaireId: aux.id,
                  libelleLigne:
                    !cur.libelleLigne?.trim() ||
                    cur.libelleLigne === quickTiersTarget.compte.intitule
                      ? suggestedLineLabel
                      : cur.libelleLigne,
                };
              }
              return copy;
            });
          }
          showResult({
            variant: "success",
            title:
              quickTiersTarget.tiersType === "CLIENT"
                ? "Client & auxiliaire créés"
                : "Fournisseur & auxiliaire créés",
            message: `${aux.codeAuxiliaire} - ${aux.intitule} a été ajouté et sélectionné sur la ligne.`,
          });
        }}
      />
    </div>
  );
};
