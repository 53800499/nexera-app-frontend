"use client";

import { RefreshCw } from "lucide-react";
import React, { useEffect, useState, useMemo, useRef } from "react";
import { rhApi } from "../services/rhApi.service";
import { useRhAccess } from "../hooks/useRhAccess";
import type { RhAbsence, RhEmploye, RhEtablissement, RhPlanningHoraire, RhReleveTemps, RhSoldeConge } from "../types/rh.types";
import { Modal } from "@/components/ui/modal";
import { LoadingBlock, Spinner, useActionFeedback, useToast } from "@/shared/components/feedback";
import { TimeIcon, CalenderIcon, PieChartIcon, PlusIcon, CheckCircleIcon, CloseIcon, PencilIcon } from "@/icons";
import { AjusterSoldeCongeModal } from "./AjusterSoldeCongeModal";
import { formatTimeRecordStatus, getAbsenceStatusBadge } from "../utils/rhFormatters";
import { Select2 } from "@/components/ui/Select2";

export const TempsAbsencesView: React.FC = () => {
  const { runAction } = useActionFeedback();
  const toast = useToast();
  const { canManageTimesheets, canRequestLeaves, canValidateLeaves } = useRhAccess();
  const timesheetImportRef = useRef<HTMLInputElement>(null);
  const [activeTab, setActiveTab] = useState<"releves" | "absences" | "soldes" | "plannings">("releves");
  const [employes, setEmployes] = useState<RhEmploye[]>([]);
  const [etablissements, setEtablissements] = useState<RhEtablissement[]>([]);
  const [plannings, setPlannings] = useState<RhPlanningHoraire[]>([]);
  const [releves, setReleves] = useState<RhReleveTemps[]>([]);
  const [absences, setAbsences] = useState<RhAbsence[]>([]);
  const [soldes, setSoldes] = useState<RhSoldeConge[]>([]);
  const [absenceTypes, setAbsenceTypes] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);

  // Soldes de congés state
  const [selectedAnnee, setSelectedAnnee] = useState<number>(2026);
  const [searchSoldes, setSearchSoldes] = useState("");
  const [isAjusterModalOpen, setIsAjusterModalOpen] = useState(false);
  const [soldeToAdjust, setSoldeToAdjust] = useState<RhSoldeConge | null>(null);
  const [isRecalculating, setIsRecalculating] = useState(false);

  // Modals
  const [isReleveModalOpen, setIsReleveModalOpen] = useState(false);
  const [isAbsenceModalOpen, setIsAbsenceModalOpen] = useState(false);
  const [isPlanningModalOpen, setIsPlanningModalOpen] = useState(false);
  const [editingPlanningId, setEditingPlanningId] = useState<string | null>(null);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [planningToAssign, setPlanningToAssign] = useState<RhPlanningHoraire | null>(null);
  const [assignForm, setAssignForm] = useState({
    employeIds: [] as string[],
    dateDebut: new Date().toISOString().split("T")[0],
    dateFin: "",
  });

  // Form planning horaire
  const [planningForm, setPlanningForm] = useState({
    etablissementId: "",
    code: "",
    libelle: "",
    typeAmenagement: "HEBDOMADAIRE_STANDARD" as "HEBDOMADAIRE_STANDARD" | "CYCLIQUE" | "ROULEMENT" | "FORFAIT_JOURS" | "FORFAIT_HEURES",
    heuresHebdomadairesStandard: 40,
  });

  // Form relevé
  const [releveForm, setReleveForm] = useState({
    employeId: "",
    dateJour: new Date().toISOString().split("T")[0],
    heureArriveeReelle: "08:00",
    heureDepartReelle: "17:00",
    pauseMinutes: 60,
    heuresNormales: 8,
    heuresSup15: 0,
    heuresSup50: 0,
    heuresSupNuit: 0,
    heuresSupDimancheFerie: 0,
  });

  // Form absence
  const [absenceForm, setAbsenceForm] = useState({
    employeId: "",
    typeAbsenceId: "",
    dateDebut: new Date().toISOString().split("T")[0],
    dateFin: new Date().toISOString().split("T")[0],
    nombreJoursOuvrables: 1,
    motif: "",
  });

  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [empResSettled, absTypesSettled, etabResSettled] = await Promise.allSettled([
        rhApi.listEmployes(),
        rhApi.listTypesAbsence().catch(() => rhApi.listAbsenceTypes("BJ")),
        rhApi.listEtablissements().catch(() => []),
      ]);
      const empRes = empResSettled.status === "fulfilled" ? empResSettled.value : [];
      const absTypes = absTypesSettled.status === "fulfilled" ? absTypesSettled.value : [];
      const etabRes = etabResSettled.status === "fulfilled" ? etabResSettled.value : [];
      const safeEtabs = Array.isArray(etabRes) ? etabRes : ((etabRes as any)?.data || []);
      setEtablissements(safeEtabs);
      if (safeEtabs.length > 0) {
        setPlanningForm((prev) => ({ ...prev, etablissementId: prev.etablissementId || safeEtabs[0].id }));
      }

      if (empResSettled.status === "rejected") {
        const msg = empResSettled.reason?.message || "Serveur ou réseau indisponible";
        console.warn("Avertissement salariés temps/absences:", msg);
        setError(
          msg.includes("indisponible") || msg.includes("fetch")
            ? "Serveur ou réseau indisponible. Impossible de récupérer les données complètes."
            : msg,
        );
      }

      const safeEmps = Array.isArray(empRes) ? empRes : ((empRes as any)?.data || []);
      const safeAbsTypes = Array.isArray(absTypes) ? absTypes : ((absTypes as any)?.data || []);
      setEmployes(safeEmps);
      setAbsenceTypes(safeAbsTypes);

      if (safeEmps.length > 0) {
        setReleveForm((prev) => ({ ...prev, employeId: prev.employeId || safeEmps[0].id }));
        setAbsenceForm((prev) => ({ ...prev, employeId: prev.employeId || safeEmps[0].id }));
      }
      if (safeAbsTypes.length > 0) {
        setAbsenceForm((prev) => ({ ...prev, typeAbsenceId: prev.typeAbsenceId || safeAbsTypes[0].id }));
      }

      if (activeTab === "releves") {
        const relRes = await rhApi.listRelevesTemps().catch(() => []);
        setReleves(Array.isArray(relRes) ? relRes : ((relRes as any)?.data || []));
      } else if (activeTab === "absences") {
        const absRes = await rhApi.listAbsences().catch(() => []);
        setAbsences(Array.isArray(absRes) ? absRes : ((absRes as any)?.data || []));
      } else if (activeTab === "soldes") {
        const sldRes = await rhApi.listSoldesConges(selectedAnnee).catch(() => []);
        setSoldes(Array.isArray(sldRes) ? sldRes : ((sldRes as any)?.data || []));
      } else if (activeTab === "plannings") {
        const planRes = await rhApi.listPlannings().catch(() => []);
        setPlannings(Array.isArray(planRes) ? planRes : ((planRes as any)?.data || []));
      }
    } catch (err: any) {
      console.warn("Erreur chargement données temps/absences:", err?.message || err);
      setError(err?.message || "Serveur ou réseau indisponible.");
      setEmployes([]);
      setAbsenceTypes([]);
      setReleves([]);
      setAbsences([]);
      setSoldes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTab, isReleveModalOpen, isAbsenceModalOpen, isPlanningModalOpen, selectedAnnee]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSaveReleve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!releveForm.employeId) {
      toast.warning("Sélection requise", "Veuillez choisir un salarié.");
      return;
    }
    setIsSubmitting(true);
    try {
      await runAction({
        loadingMessage: "Enregistrement du relevé d'heures...",
        success: {
          title: "Relevé enregistré",
          message: "Les heures normales et supplémentaires ont été comptabilisées.",
        },
        error: {
          title: "Erreur d'enregistrement",
          message: "Impossible d'enregistrer le relevé d'heures.",
        },
        action: async () => {
          await rhApi.saveReleveTemps(releveForm);
          setIsReleveModalOpen(false);
          await loadData();
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveAbsence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!absenceForm.employeId) {
      toast.warning("Sélection requise", "Veuillez choisir un salarié.");
      return;
    }
    setIsSubmitting(true);
    try {
      await runAction({
        loadingMessage: "Enregistrement de la demande d'absence...",
        success: {
          title: "Demande enregistrée",
          message: "La demande d'absence ou congé a été soumise au workflow de validation RH.",
        },
        error: {
          title: "Erreur d'enregistrement",
          message: "Impossible de créer la demande d'absence.",
        },
        action: async () => {
          await rhApi.createAbsence(absenceForm);
          setIsAbsenceModalOpen(false);
          await loadData();
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleValidateAbsence = async (id: string, statut: "VALIDE_RH" | "REJETE") => {
    await runAction({
      confirm: {
        title: statut === "VALIDE_RH" ? "Valider cette demande d'absence ?" : "Rejeter cette demande d'absence ?",
        message: statut === "VALIDE_RH"
          ? "Cette action approuve définitivement le congé et déduit automatiquement les jours ouvrables du solde du collaborateur."
          : "Cette action rejette la demande d'absence déposée par le collaborateur.",
        confirmLabel: statut === "VALIDE_RH" ? "Approuver le congé" : "Rejeter la demande",
        variant: statut === "VALIDE_RH" ? "default" : "danger",
      },
      loadingMessage: statut === "VALIDE_RH" ? "Validation de la demande..." : "Rejet de la demande...",
      success: {
        title: statut === "VALIDE_RH" ? "Absence approuvée" : "Absence rejetée",
        message: `La demande a été ${statut === "VALIDE_RH" ? "validée" : "rejetée"} avec succès.`,
      },
      error: {
        title: "Erreur de traitement",
        message: "Impossible de modifier le statut de l'absence.",
      },
      action: async () => {
        await rhApi.validateAbsence(id, { statut });
        await loadData();
      },
    });
  };

  const handleValidateReleve = async (id: string, statutValidation: "VALIDE_RH" | "REJETE") => {
    await runAction({
      confirm: {
        title: statutValidation === "VALIDE_RH" ? "Valider ce relevé d'heures ?" : "Rejeter ce relevé d'heures ?",
        message: statutValidation === "VALIDE_RH"
          ? "Les heures normales et supplémentaires seront intégrées dans le prochain calcul de paie."
          : "Ce relevé sera marqué comme rejeté et exclu du calcul de paie.",
        confirmLabel: statutValidation === "VALIDE_RH" ? "Valider le relevé" : "Rejeter",
        variant: statutValidation === "VALIDE_RH" ? "default" : "danger",
      },
      loadingMessage: statutValidation === "VALIDE_RH" ? "Validation du relevé..." : "Rejet du relevé...",
      success: {
        title: statutValidation === "VALIDE_RH" ? "Relevé validé" : "Relevé rejeté",
        message: "Le statut du relevé d'heures a été mis à jour.",
      },
      error: {
        title: "Erreur de traitement",
        message: "Impossible de modifier le statut du relevé.",
      },
      action: async () => {
        await rhApi.validateReleveTemps(id, statutValidation);
        await loadData();
      },
    });
  };

  const handleOpenEditPlanning = (p: RhPlanningHoraire) => {
    setEditingPlanningId(p.id);
    setPlanningForm({
      etablissementId: p.etablissementId,
      code: p.code,
      libelle: p.libelle,
      typeAmenagement: p.typeAmenagement,
      heuresHebdomadairesStandard: p.heuresHebdomadairesStandard,
    });
    setIsPlanningModalOpen(true);
  };

  const handleTogglePlanningActif = async (p: RhPlanningHoraire) => {
    await runAction({
      confirm: {
        title: p.actif ? `Désactiver ${p.libelle} ?` : `Réactiver ${p.libelle} ?`,
        message: p.actif
          ? "Ce planning ne pourra plus recevoir de nouvelles affectations tant qu'il reste inactif."
          : "Ce planning redeviendra actif pour l'établissement.",
        confirmLabel: p.actif ? "Désactiver" : "Activer",
        variant: p.actif ? "warning" : "default",
      },
      loadingMessage: "Mise à jour du planning...",
      success: {
        title: p.actif ? "Planning désactivé" : "Planning activé",
        message: `Le planning ${p.code} a été mis à jour.`,
      },
      error: {
        title: "Erreur",
        message: "Impossible de modifier le statut du planning.",
      },
      action: async () => {
        await rhApi.updatePlanning(p.id, { actif: !p.actif });
        await loadData();
      },
    });
  };

  const handleOpenAssignPlanning = (p: RhPlanningHoraire) => {
    setPlanningToAssign(p);
    setAssignForm({
      employeIds: (p.affectationsHoraires || []).map((a) => a.employeId),
      dateDebut: new Date().toISOString().split("T")[0],
      dateFin: "",
    });
    setIsAssignModalOpen(true);
  };

  const handleAssignPlanning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planningToAssign || assignForm.employeIds.length === 0) {
      toast.warning("Sélection requise", "Sélectionnez au moins un salarié à affecter.");
      return;
    }
    setIsSubmitting(true);
    try {
      await runAction({
        loadingMessage: `Affectation de ${assignForm.employeIds.length} salarié(s)...`,
        success: {
          title: "Salariés affectés",
          message: `Le planning ${planningToAssign.code} a été affecté avec succès.`,
        },
        error: {
          title: "Erreur d'affectation",
          message: "Impossible d'affecter ce planning horaire.",
        },
        action: async () => {
          await rhApi.assignPlanning(planningToAssign.id, {
            employeIds: assignForm.employeIds,
            dateDebut: assignForm.dateDebut,
            dateFin: assignForm.dateFin || undefined,
          });
          setIsAssignModalOpen(false);
          setPlanningToAssign(null);
          await loadData();
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSavePlanning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planningForm.etablissementId || !planningForm.code.trim() || !planningForm.libelle.trim()) {
      toast.warning("Champs requis", "Veuillez renseigner l'établissement, le code et le libellé du planning.");
      return;
    }
    setIsSubmitting(true);
    try {
      await runAction({
        loadingMessage: editingPlanningId
          ? "Mise à jour du planning horaire..."
          : "Enregistrement du planning horaire...",
        success: {
          title: editingPlanningId ? "Planning modifié" : "Planning enregistré",
          message: editingPlanningId
            ? "Le planning horaire a été mis à jour."
            : "Le planning horaire a été créé avec succès.",
        },
        error: {
          title: "Erreur d'enregistrement",
          message: "Impossible d'enregistrer le planning horaire.",
        },
        action: async () => {
          if (editingPlanningId) {
            await rhApi.updatePlanning(editingPlanningId, {
              code: planningForm.code,
              libelle: planningForm.libelle,
              typeAmenagement: planningForm.typeAmenagement,
              heuresHebdomadairesStandard: planningForm.heuresHebdomadairesStandard,
            });
          } else {
            await rhApi.createPlanning(planningForm);
          }
          setIsPlanningModalOpen(false);
          setEditingPlanningId(null);
          setPlanningForm((prev) => ({ ...prev, code: "", libelle: "" }));
          await loadData();
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImportTimesheetsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const buffer = await file.arrayBuffer();
    const XLSX = await import("xlsx");
    const wb = XLSX.read(buffer, { type: "array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(ws);

    const byMatricule = new Map(
      safeEmployes.map((emp) => [String(emp.matricule || "").trim().toUpperCase(), emp.id]),
    );
    const relevesPayload = rawRows
      .map((r) => {
        const mat = String(r.Matricule || r.matricule || "").trim().toUpperCase();
        const empId = r.employeId || byMatricule.get(mat);
        if (!empId) return null;
        return {
          employeId: empId,
          dateJour: String(r.Date || r.dateJour || new Date().toISOString().split("T")[0]),
          heuresNormales: Number(r.HeuresNormales ?? r.heuresNormales ?? 8),
          heuresSup15: Number(r.HS15 ?? r.heuresSup15 ?? 0),
          heuresSup50: Number(r.HS50 ?? r.heuresSup50 ?? 0),
          heuresSupNuit: Number(r.HSNuit ?? r.heuresSupNuit ?? 0),
          heuresSupDimancheFerie: Number(r.HSFerie ?? r.heuresSupDimancheFerie ?? 0),
        };
      })
      .filter(Boolean);

    if (relevesPayload.length === 0) {
      toast.warning("Aucune ligne valide", "Vérifiez la colonne Matricule (ou employeId) dans votre fichier.");
      return;
    }

    await runAction({
      loadingMessage: `Importation de ${relevesPayload.length} relevé(s) d'heures...`,
      success: {
        title: "Pointages importés",
        message: `${relevesPayload.length} relevé(s) enregistrés avec succès.`,
      },
      error: {
        title: "Erreur d'importation",
        message: "Impossible d'importer le lot de pointages.",
      },
      action: async () => {
        await rhApi.batchSaveRelevesTemps({ releves: relevesPayload as any[] });
        await loadData();
      },
    });
  };

  const safeEmployes = Array.isArray(employes) ? employes : [];
  const safeReleves = Array.isArray(releves) ? releves : [];
  const safeAbsences = Array.isArray(absences) ? absences : [];
  const safeSoldes = Array.isArray(soldes) ? soldes : [];

  const handleReporterSoldesAnnee = async () => {
    const anneeCible = selectedAnnee + 1;
    await runAction({
      confirm: {
        title: `Reporter les soldes de congés ${selectedAnnee} -> ${anneeCible} ?`,
        message: `Les jours restants de tous les salariés actifs sur ${selectedAnnee} seront reportés comme solde d'ouverture de ${anneeCible}.`,
        confirmLabel: `Reporter vers ${anneeCible}`,
        variant: "default",
      },
      loadingMessage: `Report des soldes de congés vers ${anneeCible}...`,
      success: {
        title: "Report annuel effectué",
        message: `Les soldes de congés ${selectedAnnee} ont été reportés vers ${anneeCible}.`,
      },
      error: {
        title: "Erreur de report",
        message: "Impossible de reporter les soldes de congés.",
      },
      action: async () => {
        const res = await rhApi.reporterSoldesCongesAnnee(selectedAnnee);
        toast.success(
          `Report ${selectedAnnee} -> ${anneeCible} terminé`,
          `${res?.salariesReportes || 0} salarié(s) • ${res?.totalJoursReportes || 0} jour(s) reporté(s).`,
        );
        setSelectedAnnee(anneeCible);
      },
    });
  };

  const handleRecalculerSoldes = async () => {
    try {
      setIsRecalculating(true);
      const res = await rhApi.recalculerSoldesConges(selectedAnnee);
      const safeList = Array.isArray(res) ? res : ((res as any)?.data || []);
      setSoldes(safeList);
      toast.success(
        "Compteurs actualisés",
        `Les droits et soldes de congés pour l'année ${selectedAnnee} ont été recalculés selon les règles légales (Art. 68 CCGT).`
      );
    } catch (err: any) {
      console.warn("Erreur recalcul soldes conges:", err);
      toast.error("Erreur", err.message || "Échec du recalcul des compteurs de congés.");
    } finally {
      setIsRecalculating(false);
    }
  };

  const handleOpenAjuster = (solde: RhSoldeConge) => {
    setSoldeToAdjust(solde);
    setIsAjusterModalOpen(true);
  };

  const filteredSoldes = useMemo(() => {
    const list = Array.isArray(soldes) ? soldes : [];
    if (!searchSoldes.trim()) return list;
    const q = searchSoldes.toLowerCase();
    return list.filter((s) => {
      const nom = (s.employe?.nom || "").toLowerCase();
      const prenoms = (s.employe?.prenoms || "").toLowerCase();
      const mat = (s.employe?.matricule || "").toLowerCase();
      return nom.includes(q) || prenoms.includes(q) || mat.includes(q);
    });
  }, [soldes, searchSoldes]);

  const soldesKpis = useMemo(() => {
    const list = Array.isArray(soldes) ? soldes : [];
    const totalSalaries = list.length;
    const totalAcquis = list.reduce((acc, s) => acc + (s.droitsAcquis ?? s.droitsAcquisJours ?? 0), 0);
    const totalConsommes = list.reduce((acc, s) => acc + (s.joursConsommes ?? s.joursPris ?? 0), 0);
    const totalRestants = list.reduce((acc, s) => acc + (s.joursRestants ?? 0), 0);
    return { totalSalaries, totalAcquis, totalConsommes, totalRestants };
  }, [soldes]);
  const safeAbsenceTypes = Array.isArray(absenceTypes) ? absenceTypes : [];

  const formatNumber = (val?: number | null) =>
    new Intl.NumberFormat("fr-FR", {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }).format(Number(val) || 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Temps de Travail, Heures Sup & Congés
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Pointages quotidiens, majorations d'heures sup (15%, 50%, Nuit, Férié) et compteurs de congés
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {canManageTimesheets && (
            <>
              <input
                ref={timesheetImportRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleImportTimesheetsFile}
              />
              <button
                type="button"
                onClick={() => timesheetImportRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50/70 px-4 py-2.5 text-sm font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 transition-colors justify-center shadow-theme-xs"
              >
                <PlusIcon className="h-4 w-4 shrink-0" />
                <span>Importer Pointages</span>
              </button>
              <button
                onClick={() => {
                  setEditingPlanningId(null);
                  setPlanningForm((prev) => ({
                    ...prev,
                    code: "",
                    libelle: "",
                    heuresHebdomadairesStandard: 40,
                    typeAmenagement: "HEBDOMADAIRE_STANDARD",
                  }));
                  setIsPlanningModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 transition-colors justify-center shadow-theme-xs"
              >
                <PlusIcon className="h-4 w-4 shrink-0" />
                <span>Nouveau Planning</span>
              </button>
              <button
                onClick={() => setIsReleveModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 transition-colors justify-center shadow-theme-xs"
              >
                <TimeIcon className="h-5 w-5 shrink-0" />
                <span>Saisir Relevé d&apos;Heures</span>
              </button>
            </>
          )}
          {(canRequestLeaves || canValidateLeaves) && (
            <button
              onClick={() => setIsAbsenceModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 transition-colors justify-center"
            >
              <CalenderIcon className="h-5 w-5 shrink-0" />
              <span>Poser un Congé</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-warning-200 bg-warning-50 p-4 text-sm text-warning-800 dark:border-warning-900/50 dark:bg-warning-950/50 dark:text-warning-300">
          <span>{error}</span>
          <button
            onClick={loadData}
            className="ml-4 font-semibold text-brand-600 dark:text-brand-400 hover:underline"
          >
            Réactualiser
          </button>
        </div>
      )}

      {/* Onglets */}
      <div className="flex flex-wrap border-b border-gray-200 dark:border-gray-800">
        {[
          { id: "releves", label: "Relevés d'Heures & Heures Sup" },
          { id: "absences", label: "Demandes de Congés & Absences" },
          { id: "soldes", label: `Compteurs Soldes de Congés (${selectedAnnee})` },
          { id: "plannings", label: `Plannings Horaires (${plannings.length})` },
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

      {/* Contenu de l'onglet actif */}
      {activeTab === "releves" && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
              <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                <tr>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Salarié</th>
                  <th className="px-6 py-4">Heures Normales</th>
                  <th className="px-6 py-4">HS 15 %</th>
                  <th className="px-6 py-4">HS 50 %</th>
                  <th className="px-6 py-4">HS Nuit / Férié</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-gray-500">
                      <LoadingBlock bare size="md" label="Chargement en cours" />
                    </td>
                  </tr>
                ) : safeReleves.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-500">
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
                        <TimeIcon className="h-6 w-6 shrink-0 text-gray-400" />
                      </div>
                      <p className="font-semibold text-gray-700 dark:text-gray-300">Aucun relevé d'heures enregistré</p>
                      <p className="mt-1 text-xs text-gray-400">Saisissez les pointages et heures supplémentaires des collaborateurs.</p>
                      <button
                        onClick={() => setIsReleveModalOpen(true)}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-600 shadow-theme-xs justify-center transition"
                      >
                        <PlusIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>Saisir un Relevé</span>
                      </button>
                    </td>
                  </tr>
                ) : (
                  safeReleves.map((r) => (
                    <tr key={r.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-6 py-4 font-mono font-medium">
                        {r.dateJour ? new Date(r.dateJour).toLocaleDateString("fr-FR") : "-"}
                      </td>
                      <td className="px-6 py-4 font-semibold text-gray-900 dark:text-white">
                        {r.employe?.nom} {r.employe?.prenoms}
                      </td>
                      <td className="px-6 py-4 font-mono">{formatNumber(r.heuresNormales)} h</td>
                      <td className="px-6 py-4 font-mono text-amber-600 font-bold">{formatNumber(r.heuresSup15)} h</td>
                      <td className="px-6 py-4 font-mono text-orange-600 font-bold">{formatNumber(r.heuresSup50)} h</td>
                      <td className="px-6 py-4 font-mono text-purple-600 font-bold">
                        {formatNumber((r.heuresSupNuit || 0) + (r.heuresSupDimancheFerie || 0))} h
                      </td>
                      <td className="px-6 py-4">
                        {(() => {
                          const st = formatTimeRecordStatus(r.statutValidation);
                          return (
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.badgeClass}`}>
                              {st.label}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        {r.statutValidation === "SAISI" || r.statutValidation === "VALIDE_MANAGER" ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleValidateReleve(r.id, "VALIDE_RH")}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20 transition shadow-theme-xs whitespace-nowrap"
                            >
                              <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" />
                              <span>Valider</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleValidateReleve(r.id, "REJETE")}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 transition shadow-theme-xs whitespace-nowrap"
                            >
                              <CloseIcon className="h-3.5 w-3.5 shrink-0" />
                              <span>Rejeter</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">Traité</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "absences" && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
              <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                <tr>
                  <th className="px-6 py-4">Salarié</th>
                  <th className="px-6 py-4">Type de Congé</th>
                  <th className="px-6 py-4">Période</th>
                  <th className="px-6 py-4">Jours Ouvrables</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-gray-500">
                      <LoadingBlock bare size="md" label="Chargement en cours" />
                    </td>
                  </tr>
                ) : safeAbsences.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gray-500">
                      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
                        <CalenderIcon className="h-6 w-6 shrink-0 text-gray-400" />
                      </div>
                      <p className="font-semibold text-gray-700 dark:text-gray-300">Aucune demande de congé enregistrée</p>
                      <p className="mt-1 text-xs text-gray-400">Posez une demande pour validation hiérarchique et RH.</p>
                      <button
                        onClick={() => setIsAbsenceModalOpen(true)}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-600 shadow-theme-xs justify-center transition"
                      >
                        <PlusIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>Poser un Congé</span>
                      </button>
                    </td>
                  </tr>
                ) : (
                  safeAbsences.map((a) => (
                    <tr key={a.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {a.employe?.nom} {a.employe?.prenoms}
                        </div>
                        <div className="text-xs text-gray-500 font-mono">{a.employe?.matricule}</div>
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-800 dark:text-gray-200">
                        {a.typeAbsence?.libelle || "Congé"}
                      </td>
                      <td className="px-6 py-4 text-xs">
                        Du {a.dateDebut ? new Date(a.dateDebut).toLocaleDateString("fr-FR") : "-"} au {a.dateFin ? new Date(a.dateFin).toLocaleDateString("fr-FR") : "-"}
                      </td>
                      <td className="px-6 py-4 font-bold text-gray-900 dark:text-white font-mono">
                        {a.nombreJoursOuvrables} j
                      </td>
                      <td className="px-6 py-4">
                        {(() => {
                          const absSt = getAbsenceStatusBadge(a.statut);
                          return (
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${absSt.badgeClass}`}>
                              {absSt.label}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        {a.statut === "SOUMIS" ? (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleValidateAbsence(a.id, "VALIDE_RH")}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20 transition shadow-theme-xs whitespace-nowrap"
                            >
                              <CheckCircleIcon className="h-3.5 w-3.5 shrink-0" />
                              <span>Approuver</span>
                            </button>
                            <button
                              onClick={() => handleValidateAbsence(a.id, "REJETE")}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 transition shadow-theme-xs whitespace-nowrap"
                            >
                              <CloseIcon className="h-3.5 w-3.5 shrink-0" />
                              <span>Rejeter</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">Traité</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "soldes" && (
        <div className="space-y-4">
          {/* Barre d'outils et sélecteur d'année */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">
                  Exercice / Année
                </span>
                <Select2
                  value={selectedAnnee}
                  onChange={(e) => setSelectedAnnee(Number(e.target.value))}
                  className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-900 dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:ring-2 focus:ring-brand-500 outline-hidden"
                >
                  <option value={2024}>2024</option>
                  <option value={2025}>2025</option>
                  <option value={2026}>2026 (En cours)</option>
                  <option value={2027}>2027</option>
                </Select2>
              </div>

              <div className="flex-1 sm:w-64">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">
                  Rechercher un salarié
                </span>
                <input
                  type="text"
                  placeholder="Nom, prénom, matricule..."
                  value={searchSoldes}
                  onChange={(e) => setSearchSoldes(e.target.value)}
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRecalculerSoldes}
                disabled={isRecalculating || loading}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-50 px-4 py-2.5 text-sm font-bold text-brand-700 hover:bg-brand-100 dark:bg-brand-950/60 dark:text-brand-300 dark:hover:bg-brand-900/80 transition-colors disabled:opacity-50 justify-center"
              >
                {isRecalculating ? (
                  <Spinner size="xs" variant="primary" />
                ) : (
                  <RefreshCw className="h-4 w-4 shrink-0 text-brand-600 dark:text-brand-400" strokeWidth={2} aria-hidden="true" />
                )}
                <span>Recalculer les droits légaux</span>
              </button>
              <button
                type="button"
                onClick={handleReporterSoldesAnnee}
                disabled={isRecalculating || loading}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 transition-colors disabled:opacity-50 justify-center"
              >
                <span>Reporter vers {selectedAnnee + 1}</span>
              </button>
            </div>
          </div>

          {/* Cartes KPI */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Salariés Suivis</span>
              <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">{soldesKpis.totalSalaries}</p>
              <span className="text-[11px] text-gray-400">Collaborateurs actifs</span>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Droits Acquis Cumulés</span>
              <p className="mt-1 text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {formatNumber(soldesKpis.totalAcquis)} j
              </p>
              <span className="text-[11px] text-gray-400">Base 2j / mois + majorations</span>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Jours Consommés</span>
              <p className="mt-1 text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                {formatNumber(soldesKpis.totalConsommes)} j
              </p>
              <span className="text-[11px] text-gray-400">Absences validées en {selectedAnnee}</span>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">Solde Restant Disponible</span>
              <p className="mt-1 text-2xl font-bold font-mono text-brand-600 dark:text-brand-400">
                {formatNumber(soldesKpis.totalRestants)} jours
              </p>
              <span className="text-[11px] text-gray-400">Prêts à être posés</span>
            </div>
          </div>

          {/* Tableau des compteurs */}
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
                <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                  <tr>
                    <th className="px-6 py-4">Salarié</th>
                    <th className="px-6 py-4 text-center">Année</th>
                    <th className="px-6 py-4 text-center">Droits Acquis (2j/mois)</th>
                    <th className="px-6 py-4 text-center">Droits Suppl.</th>
                    <th className="px-6 py-4 text-center">Report N-1</th>
                    <th className="px-6 py-4 text-center">Consommés</th>
                    <th className="px-6 py-4 text-center">Solde Restant Net</th>
                    <th className="px-6 py-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-6 text-center text-gray-500">
                        <LoadingBlock bare size="md" label="Chargement en cours" />
                      </td>
                    </tr>
                  ) : filteredSoldes.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-500">
                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
                          <PieChartIcon className="h-6 w-6 shrink-0 text-gray-400" />
                        </div>
                        <p className="font-semibold text-gray-700 dark:text-gray-300">
                          Aucun compteur trouvé pour l'exercice {selectedAnnee}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          Cliquez sur "Recalculer les droits légaux" pour générer les compteurs des salariés actifs.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredSoldes.map((s) => {
                      const acquis = s.droitsAcquis ?? s.droitsAcquisJours ?? 0;
                      const sup = (s.droitsSupplementairesAnciennete || 0) + (s.droitsSupplementairesEnfants || 0);
                      const report = s.soldeReporte ?? 0;
                      const consommes = s.joursConsommes ?? s.joursPris ?? 0;
                      const restants = s.joursRestants ?? Math.max(0, acquis + sup + report - consommes);

                      return (
                        <tr key={s.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-semibold text-gray-900 dark:text-white">
                              {s.employe?.nom} {s.employe?.prenoms}
                            </div>
                            <div className="text-xs text-gray-400 font-mono">
                              {s.employe?.matricule}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center font-mono font-medium">{s.anneeReference}</td>
                          <td className="px-6 py-4 text-center font-medium text-emerald-600 font-mono">
                            {formatNumber(acquis)} j
                          </td>
                          <td className="px-6 py-4 text-center font-mono">
                            {sup > 0 ? (
                              <span className="rounded-md bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-700 dark:bg-purple-950/40 dark:text-purple-300">
                                +{formatNumber(sup)} j
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-center font-mono">
                            {report > 0 ? (
                              <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                                +{formatNumber(report)} j
                              </span>
                            ) : (
                              <span className="text-gray-400">0 j</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-center font-medium text-amber-600 font-mono">
                            {formatNumber(consommes)} j
                          </td>
                          <td className="px-6 py-4 text-center">
                            <span className={`inline-block rounded-lg px-3 py-1 text-sm font-bold font-mono ${
                              restants > 0
                                ? "bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300"
                                : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                            }`}>
                              {formatNumber(restants)} jours
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleOpenAjuster(s)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition shadow-theme-xs whitespace-nowrap"
                              title="Ajuster ou régulariser ce solde"
                            >
                              <PencilIcon className="h-3.5 w-3.5 text-gray-500" />
                              <span>Ajuster</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Relevé d'Heures */}
      <Modal isOpen={isReleveModalOpen} onClose={() => setIsReleveModalOpen(false)} className="max-w-lg p-6">
        <form onSubmit={handleSaveReleve} className="space-y-4">
          <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Saisie du Relevé d'Heures
            </h2>
            <p className="text-xs text-gray-500">
              Pointages et heures supplémentaires avec majorations légales Bénin
            </p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Salarié <span className="text-rose-500">*</span></label>
            <Select2
              required
              value={releveForm.employeId}
              onChange={(e) => setReleveForm({ ...releveForm, employeId: e.target.value })}
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:ring-2 focus:ring-brand-500 outline-hidden"
            >
              <option value="">-- Sélectionner un salarié --</option>
              {safeEmployes.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.matricule} - {e.nom} {e.prenoms}
                </option>
              ))}
            </Select2>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Date <span className="text-rose-500">*</span></label>
            <input
              type="date"
              required
              value={releveForm.dateJour}
              onChange={(e) => setReleveForm({ ...releveForm, dateJour: e.target.value })}
              className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium mb-1 text-gray-700 dark:text-gray-300">Heures Normales</label>
              <input
                type="number"
                min={0}
                max={24}
                value={releveForm.heuresNormales}
                onChange={(e) => setReleveForm({ ...releveForm, heuresNormales: parseFloat(e.target.value) || 0 })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 font-mono font-semibold"
              />
            </div>
            <div>
              <label className="block font-medium mb-1 text-gray-700 dark:text-gray-300">HS 15 % (Jour)</label>
              <input
                type="number"
                min={0}
                value={releveForm.heuresSup15}
                onChange={(e) => setReleveForm({ ...releveForm, heuresSup15: parseFloat(e.target.value) || 0 })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 font-mono font-semibold"
              />
            </div>
            <div>
              <label className="block font-medium mb-1 text-gray-700 dark:text-gray-300">HS 50 %</label>
              <input
                type="number"
                min={0}
                value={releveForm.heuresSup50}
                onChange={(e) => setReleveForm({ ...releveForm, heuresSup50: parseFloat(e.target.value) || 0 })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 font-mono font-semibold"
              />
            </div>
            <div>
              <label className="block font-medium mb-1 text-gray-700 dark:text-gray-300">HS Nuit (50 %)</label>
              <input
                type="number"
                min={0}
                value={releveForm.heuresSupNuit}
                onChange={(e) => setReleveForm({ ...releveForm, heuresSupNuit: parseFloat(e.target.value) || 0 })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 font-mono font-semibold"
              />
            </div>
            <div>
              <label className="block font-medium mb-1 text-gray-700 dark:text-gray-300">HS Dimanche / Férié</label>
              <input
                type="number"
                min={0}
                value={releveForm.heuresSupDimancheFerie}
                onChange={(e) => setReleveForm({ ...releveForm, heuresSupDimancheFerie: parseFloat(e.target.value) || 0 })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 font-mono font-semibold"
              />
            </div>
            <div>
              <label className="block font-medium mb-1 text-gray-700 dark:text-gray-300">Arrivée réelle</label>
              <input
                type="time"
                value={releveForm.heureArriveeReelle}
                onChange={(e) => setReleveForm({ ...releveForm, heureArriveeReelle: e.target.value })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block font-medium mb-1 text-gray-700 dark:text-gray-300">Départ réel</label>
              <input
                type="time"
                value={releveForm.heureDepartReelle}
                onChange={(e) => setReleveForm({ ...releveForm, heureDepartReelle: e.target.value })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-800">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsReleveModalOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors shadow-theme-xs"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 shadow-theme-xs disabled:opacity-50 transition-all active:scale-[0.98] justify-center"
            >
              {isSubmitting && (
                <Spinner size="xs" variant="white" />
              )}
              <span>{isSubmitting ? "Enregistrement..." : "Enregistrer Relevé"}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Poser Congé */}
      <Modal isOpen={isAbsenceModalOpen} onClose={() => setIsAbsenceModalOpen(false)} className="max-w-lg p-6">
        <form onSubmit={handleSaveAbsence} className="space-y-4">
          <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Demande de Congé / Déclaration d'Absence
            </h2>
            <p className="text-xs text-gray-500">
              Soumission d'une absence pour calcul des indemnités et décompte de congés
            </p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Salarié <span className="text-rose-500">*</span></label>
            <Select2
              required
              value={absenceForm.employeId}
              onChange={(e) => setAbsenceForm({ ...absenceForm, employeId: e.target.value })}
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:ring-2 focus:ring-brand-500 outline-hidden"
            >
              <option value="">-- Sélectionner un salarié --</option>
              {safeEmployes.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.matricule} - {e.nom} {e.prenoms}
                </option>
              ))}
            </Select2>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Type d'Absence <span className="text-rose-500">*</span></label>
            <Select2
              required
              value={absenceForm.typeAbsenceId}
              onChange={(e) => setAbsenceForm({ ...absenceForm, typeAbsenceId: e.target.value })}
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm dark:bg-gray-800 dark:border-gray-700 dark:text-white focus:ring-2 focus:ring-brand-500 outline-hidden"
            >
              <option value="">-- Choisir le type --</option>
              {safeAbsenceTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.libelle} {t.estPaye ? "(Rémunéré)" : "(Non rémunéré)"}
                </option>
              ))}
            </Select2>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium mb-1 text-gray-700 dark:text-gray-300">Date de début <span className="text-rose-500">*</span></label>
              <input
                type="date"
                required
                value={absenceForm.dateDebut}
                onChange={(e) => setAbsenceForm({ ...absenceForm, dateDebut: e.target.value })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>
            <div>
              <label className="block font-medium mb-1 text-gray-700 dark:text-gray-300">Date de fin <span className="text-rose-500">*</span></label>
              <input
                type="date"
                required
                value={absenceForm.dateFin}
                onChange={(e) => setAbsenceForm({ ...absenceForm, dateFin: e.target.value })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Nombre de jours ouvrables <span className="text-rose-500">*</span></label>
            <input
              type="number"
              min={0.5}
              step={0.5}
              required
              value={absenceForm.nombreJoursOuvrables}
              onChange={(e) => setAbsenceForm({ ...absenceForm, nombreJoursOuvrables: parseFloat(e.target.value) || 0 })}
              className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 font-mono font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Motif / Commentaire</label>
            <textarea
              value={absenceForm.motif}
              onChange={(e) => setAbsenceForm({ ...absenceForm, motif: e.target.value })}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
              rows={2}
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-800">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsAbsenceModalOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors shadow-theme-xs"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 shadow-theme-xs disabled:opacity-50 transition-all active:scale-[0.98] justify-center"
            >
              {isSubmitting && (
                <Spinner size="xs" variant="white" />
              )}
              <span>{isSubmitting ? "Soumission..." : "Soumettre la Demande"}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modale d'ajustement du solde de congés */}
      <AjusterSoldeCongeModal
        isOpen={isAjusterModalOpen}
        onClose={() => {
          setIsAjusterModalOpen(false);
          setSoldeToAdjust(null);
        }}
        solde={soldeToAdjust}
        onSuccess={() => {
          loadData();
        }}
      />

      {activeTab === "plannings" && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
              <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                <tr>
                  <th className="px-6 py-4">Code</th>
                  <th className="px-6 py-4">Libellé du Planning</th>
                  <th className="px-6 py-4">Établissement</th>
                  <th className="px-6 py-4">Type d&apos;Aménagement</th>
                  <th className="px-6 py-4 text-right">Heures / Semaine</th>
                  <th className="px-6 py-4 text-center">Affectations</th>
                  <th className="px-6 py-4">Statut</th>
                  {canManageTimesheets && (
                    <th className="px-6 py-4 text-right whitespace-nowrap">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan={canManageTimesheets ? 8 : 7} className="py-6 text-center text-gray-500">
                      <LoadingBlock bare size="md" label="Chargement en cours" />
                    </td>
                  </tr>
                ) : plannings.length === 0 ? (
                  <tr>
                    <td colSpan={canManageTimesheets ? 8 : 7} className="py-12 text-center text-gray-500">
                      <p className="font-semibold text-gray-700 dark:text-gray-300">Aucun planning horaire configuré</p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPlanningId(null);
                          setIsPlanningModalOpen(true);
                        }}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-600 shadow-theme-xs justify-center transition"
                      >
                        <PlusIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>Créer un Planning</span>
                      </button>
                    </td>
                  </tr>
                ) : (
                  plannings.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-6 py-4 font-mono font-bold text-gray-900 dark:text-white">{p.code}</td>
                      <td className="px-6 py-4 font-medium text-gray-800 dark:text-gray-200">{p.libelle}</td>
                      <td className="px-6 py-4 text-xs">{p.etablissement?.raisonSociale || "-"}</td>
                      <td className="px-6 py-4 text-xs">{p.typeAmenagement}</td>
                      <td className="px-6 py-4 text-right font-mono font-semibold">{p.heuresHebdomadairesStandard} h</td>
                      <td className="px-6 py-4 text-center font-mono">
                        <span>{p._count?.affectationsHoraires ?? 0}</span>
                        {p.affectationsHoraires && p.affectationsHoraires.length > 0 && (
                          <div className="text-[11px] font-sans text-gray-400 truncate max-w-[140px] mx-auto">
                            {p.affectationsHoraires
                              .map((a) => `${a.employe?.nom || ""}`.trim())
                              .filter(Boolean)
                              .slice(0, 2)
                              .join(", ")}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.actif ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300" : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"}`}>
                          {p.actif ? "Actif" : "Inactif"}
                        </span>
                      </td>
                      {canManageTimesheets && (
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenAssignPlanning(p)}
                              className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50/70 px-2.5 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 transition shadow-theme-xs"
                            >
                              Affecter
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEditPlanning(p)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 transition shadow-theme-xs"
                              title="Modifier le planning"
                            >
                              <PencilIcon className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTogglePlanningActif(p)}
                              className={`inline-flex items-center rounded-lg border px-2.5 py-1.5 text-xs font-medium transition shadow-theme-xs ${
                                p.actif
                                  ? "border-amber-200 bg-amber-50/70 text-amber-700 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                                  : "border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                              }`}
                            >
                              {p.actif ? "Désactiver" : "Activer"}
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Nouveau / Modifier Planning Horaire */}
      <Modal
        isOpen={isPlanningModalOpen}
        onClose={() => {
          setIsPlanningModalOpen(false);
          setEditingPlanningId(null);
        }}
        className="max-w-lg p-6"
      >
        <form onSubmit={handleSavePlanning} className="space-y-4">
          <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {editingPlanningId ? "Modifier le Planning Horaire" : "Nouveau Planning Horaire"}
            </h2>
            <p className="text-xs text-gray-500">Définition des horaires collectifs de référence par établissement</p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Établissement <span className="text-rose-500">*</span></label>
            <Select2
              required
              value={planningForm.etablissementId}
              onChange={(e) => setPlanningForm({ ...planningForm, etablissementId: e.target.value })}
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm dark:bg-gray-800 dark:border-gray-700 dark:text-white"
            >
              <option value="">-- Sélectionner un établissement --</option>
              {etablissements.map((et) => (
                <option key={et.id} value={et.id}>{et.code} - {et.raisonSociale}</option>
              ))}
            </Select2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Code <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                placeholder="Ex: HOR-40H-STD"
                value={planningForm.code}
                onChange={(e) => setPlanningForm({ ...planningForm, code: e.target.value })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Heures / semaine <span className="text-rose-500">*</span></label>
              <input
                type="number"
                min={1}
                max={80}
                required
                value={planningForm.heuresHebdomadairesStandard}
                onChange={(e) => setPlanningForm({ ...planningForm, heuresHebdomadairesStandard: parseFloat(e.target.value) || 40 })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Libellé <span className="text-rose-500">*</span></label>
            <input
              type="text"
              required
              placeholder="Ex: Horaire Standard 40h (Lun-Ven)"
              value={planningForm.libelle}
              onChange={(e) => setPlanningForm({ ...planningForm, libelle: e.target.value })}
              className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Type d&apos;aménagement</label>
            <Select2
              value={planningForm.typeAmenagement}
              onChange={(e) => setPlanningForm({ ...planningForm, typeAmenagement: e.target.value as any })}
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm dark:bg-gray-800 dark:border-gray-700 dark:text-white"
            >
              <option value="HEBDOMADAIRE_STANDARD">Hebdomadaire standard</option>
              <option value="CYCLIQUE">Cyclique</option>
              <option value="ROULEMENT">Par roulement</option>
              <option value="FORFAIT_JOURS">Forfait jours</option>
              <option value="FORFAIT_HEURES">Forfait heures</option>
            </Select2>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-800">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsPlanningModalOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors shadow-theme-xs"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 shadow-theme-xs disabled:opacity-50 transition-all active:scale-[0.98] justify-center"
            >
              {isSubmitting && <Spinner size="xs" variant="white" />}
              <span>
                {isSubmitting
                  ? "Enregistrement..."
                  : editingPlanningId
                  ? "Enregistrer les modifications"
                  : "Créer le Planning"}
              </span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Affectation Planning Horaire aux Salariés */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => {
          setIsAssignModalOpen(false);
          setPlanningToAssign(null);
        }}
        className="max-w-lg p-6"
      >
        <form onSubmit={handleAssignPlanning} className="space-y-4">
          <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              Affecter le planning {planningToAssign?.code}
            </h2>
            <p className="text-xs text-gray-500">
              {planningToAssign?.libelle} ({planningToAssign?.heuresHebdomadairesStandard} h/sem)
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Date d&apos;effet <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={assignForm.dateDebut}
                onChange={(e) => setAssignForm({ ...assignForm, dateDebut: e.target.value })}
                className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Date de fin (optionnel)
              </label>
              <input
                type="date"
                value={assignForm.dateFin}
                onChange={(e) => setAssignForm({ ...assignForm, dateFin: e.target.value })}
                className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
              Salariés concernés ({assignForm.employeIds.length} sélectionné(s))
            </label>
            <div className="max-h-56 overflow-y-auto divide-y divide-gray-100 rounded-xl border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
              {safeEmployes.map((emp) => {
                const checked = assignForm.employeIds.includes(emp.id);
                return (
                  <label
                    key={emp.id}
                    className="flex items-center gap-3 px-3 py-2 text-xs cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        setAssignForm((prev) => ({
                          ...prev,
                          employeIds: e.target.checked
                            ? [...prev.employeIds, emp.id]
                            : prev.employeIds.filter((id) => id !== emp.id),
                        }));
                      }}
                      className="rounded border-gray-300 text-brand-500"
                    />
                    <span className="font-mono text-gray-500">{emp.matricule}</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {emp.nom} {emp.prenoms}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t dark:border-gray-800">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsAssignModalOpen(false)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50"
            >
              {isSubmitting && <Spinner size="xs" variant="white" />}
              <span>Affecter le planning</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

