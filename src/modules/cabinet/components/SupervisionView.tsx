"use client";

import React, { useEffect, useState } from "react";
import { CheckSquare, ClipboardCheck, Plus } from "lucide-react";
import { useSupervision } from "../hooks/useSupervision";
import { usePortefeuille } from "../hooks/usePortefeuille";
import { useLinkedCompanies } from "../hooks/useLinkedCompanies";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { RequireCabinetAccess } from "./RequireCabinetAccess";
import { CabinetPageHeader } from "./CabinetPageHeader";
import Button from "@/components/ui/button/Button";
import type {
  CabinetModuleSource,
  CabinetNiveauSeverite,
  CabinetStatutPointRevue,
} from "../types/cabinet.types";
import {
  formatTypeMandat,
  formatModuleSource,
  formatObjetMetier,
  formatNiveauSeverite,
  formatStatutPointRevue,
  formatMandatSelectOption,
} from "../utils/cabinetLabels";
import { Select2 } from "@/components/ui/Select2";

const OHADA_REVISION_CYCLES = [
  { value: "cycle_tresorerie", label: "Cycle Trésorerie & Banques (Cl. 5)" },
  { value: "cycle_clients_ventes", label: "Cycle Clients & Ventes (411 / 70)" },
  { value: "cycle_fournisseurs_achats", label: "Cycle Fournisseurs & Achats (401 / 60)" },
  { value: "cycle_stocks", label: "Cycle Stocks & Inventaire (Cl. 3)" },
  { value: "cycle_immobilisations", label: "Cycle Immobilisations & Amortissements (Cl. 2)" },
  { value: "cycle_personnel_paie", label: "Cycle Personnel, Paie & CNSS (42 / 43 / 66)" },
  { value: "cycle_fiscalite_etat", label: "Cycle État, TVA, IS & AIB (44)" },
  { value: "cycle_capitaux_cloture", label: "Cycle Capitaux Propres & Clôture (Cl. 1)" },
  { value: "ecriture_comptable", label: "Écriture comptable spécifique" },
  { value: "liasse_fiscale", label: "Liasse fiscale SYSCOHADA" },
];

export function SupervisionView() {
  const [filterModule, setFilterModule] = useState("");
  const [filterNiveau, setFilterNiveau] = useState("");
  const [filterStatut, setFilterStatut] = useState("");
  const [filterMandat, setFilterMandat] = useState("");

  const {
    pointsRevueQuery,
    checklistsQuery,
    createPointRevueMutation,
    updatePointRevueMutation,
  } = useSupervision({
    mandatId: filterMandat || undefined,
    moduleSource: filterModule || undefined,
    niveau: filterNiveau || undefined,
    statut: filterStatut || undefined,
  });

  const { mandatsQuery } = usePortefeuille();
  const { companiesQuery } = useLinkedCompanies();

  const getClientName = (tenantId?: string | null) =>
    companiesQuery.data?.find((c) => c.id === tenantId)?.name;

  const { showResult } = useActionFeedback();
  const [activeTab, setActiveTab] = useState<"points" | "checklists">("points");
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [isPointModalOpen, setIsPointModalOpen] = useState(false);
  const [mandatId, setMandatId] = useState("");
  const [moduleSource, setModuleSource] = useState<CabinetModuleSource>("M3_COMPTABILITE");
  const [objetType, setObjetType] = useState("cycle_tresorerie");
  const [texte, setTexte] = useState("");
  const [niveau, setNiveau] = useState<CabinetNiveauSeverite>("A_CORRIGER");

  const checklistStorageKey = `nexera_cabinet_checklist_${filterMandat || "global"}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(checklistStorageKey);
      setCheckedItems(saved ? JSON.parse(saved) : {});
    } catch {
      setCheckedItems({});
    }
  }, [checklistStorageKey]);

  const toggleChecklistItem = (itemId: string) => {
    setCheckedItems((prev) => {
      const next = { ...prev, [itemId]: !prev[itemId] };
      try {
        localStorage.setItem(checklistStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const points = pointsRevueQuery.data ?? [];
  const checklists = checklistsQuery.data ?? [];
  const mandats = mandatsQuery.data ?? [];

  const handleCreatePoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mandatId || !texte) return;

    const generatedObjetId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-0000-4000-8000-000000000000`.slice(0, 36);

    try {
      await createPointRevueMutation.mutateAsync({
        cabinetClientMandatId: mandatId,
        moduleSource,
        objetType,
        objetId: generatedObjetId,
        texte,
        niveau,
      });

      setIsPointModalOpen(false);
      setTexte("");
      await showResult({
        variant: "success",
        title: "Point de revue enregistré",
        message: "L'observation de contrôle qualité a été ajoutée au dossier client.",
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Enregistrement impossible",
        message: err?.message || "Impossible de créer ce point de revue.",
      });
    }
  };

  const handleStatusChange = async (id: string, statut: CabinetStatutPointRevue) => {
    await updatePointRevueMutation.mutateAsync({
      id,
      payload: { statut },
    });
  };

  return (
    <RequireCabinetAccess>
      <div className="space-y-6">
        <CabinetPageHeader
          pageTitle="Supervision & Revue"
          heading="Supervision, Cycles OHADA & Checklists de Contrôle"
          description="Contrôle qualité transverse sur les dossiers clients : points de revue par cycle SYSCOHADA et diligences normalisées."
          guidance="Sélectionnez un dossier client pour pointer vos checklists de révision et qualifier toute anomalie bloquante avant le passage en circuit de Visa."
          icon={<ClipboardCheck className="w-5 h-5" />}
          actions={
            <Button
              size="sm"
              variant="primary"
              onClick={() => setIsPointModalOpen(true)}
              startIcon={<Plus className="w-3.5 h-3.5" />}
            >
              Poser une Observation
            </Button>
          }
        />

        {/* ONGLETS SUPERVISION */}
        <div className="flex border-b border-gray-200 dark:border-gray-800">
          <button
            type="button"
            onClick={() => setActiveTab("points")}
            className={`border-b-2 px-4 py-2 text-sm font-semibold ${
              activeTab === "points"
                ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Points de Revue ({points.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("checklists")}
            className={`border-b-2 px-4 py-2 text-sm font-semibold inline-flex items-center gap-1.5 ${
              activeTab === "checklists"
                ? "border-indigo-500 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            Checklists Qualité ({checklists.length})
          </button>
        </div>

        {/* FILTRES PAR MODULE & NIVEAU */}
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="w-full sm:w-56">
            <Select2
              value={filterModule}
              onChange={(e) => setFilterModule(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="">Tous les modules sources</option>
              <option value="M1_STOCK">Stocks & Achats</option>
              <option value="M2_GESTION_COMMERCIALE">Facturation & Ventes</option>
              <option value="M3_COMPTABILITE">Comptabilité Générale</option>
              <option value="M4_RH_PAIE">Ressources Humaines & Paie</option>
              <option value="M5_NOTES_FRAIS">Notes de Frais</option>
              <option value="M7_FISCALITE">Fiscalité & Déclarations</option>
            </Select2>
          </div>

          <div className="w-full sm:w-48">
            <Select2
              value={filterNiveau}
              onChange={(e) => setFilterNiveau(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="">Toutes les sévérités</option>
              <option value="BLOQUANT">Bloquant (Interdit la clôture)</option>
              <option value="A_CORRIGER">À corriger (Action requise)</option>
              <option value="INFORMATION">Informationnelle (Pour avis)</option>
            </Select2>
          </div>

          <div className="w-full sm:w-48">
            <Select2
              value={filterStatut}
              onChange={(e) => setFilterStatut(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="">Tous les statuts de revue</option>
              <option value="OUVERT">Ouvert (En attente)</option>
              <option value="EN_TRAITEMENT">En cours de traitement</option>
              <option value="RESOLU">Résolu (Validé)</option>
              <option value="ECARTE">Écarté (Non retenu)</option>
            </Select2>
          </div>

          <div className="w-full sm:w-64">
            <Select2
              value={filterMandat}
              onChange={(e) => setFilterMandat(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="">Tous les dossiers clients</option>
              {mandats.map((m) => (
                <option key={m.id} value={m.id}>
                  {formatMandatSelectOption(m, getClientName(m.clientTenantId))}
                </option>
              ))}
            </Select2>
          </div>
        </div>

        {pointsRevueQuery.isLoading ? (
          <LoadingBlock label="Chargement des points de revue..." />
        ) : pointsRevueQuery.isError ? (
          <ErrorState
            title="Erreur de chargement"
            message="Impossible de récupérer les points de revue."
          />
        ) : points.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
            <p className="text-sm text-gray-500">
              Aucun point de revue trouvé pour ces critères de recherche.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {points.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center dark:border-gray-800 dark:bg-gray-900"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                        p.niveau === "BLOQUANT"
                          ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                          : p.niveau === "A_CORRIGER"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                      }`}
                    >
                      {formatNiveauSeverite(p.niveau)}
                    </span>
                    <span className="rounded-md bg-purple-50 px-2 py-0.5 text-xs font-medium text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                      {formatModuleSource(p.moduleSource)} • {formatObjetMetier(p.objetType)}
                    </span>
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {formatMandatSelectOption(p.mandat, getClientName(p.mandat?.clientTenantId))}
                    </span>
                  </div>

                  <p className="text-sm text-gray-900 dark:text-white">
                    {p.texte}
                  </p>

                  <p className="text-xs text-gray-500">
                    Auteur :{" "}
                    <strong className="text-gray-700 dark:text-gray-300">
                      {p.auteur?.nomPrenoms || "Collaborateur Cabinet"}
                    </strong>{" "}
                    — Le {new Date(p.dateCreation).toLocaleDateString("fr-FR")}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Select2
                    value={p.statut}
                    onChange={(e) =>
                      handleStatusChange(p.id, e.target.value as CabinetStatutPointRevue)
                    }
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold focus:outline-none ${
                      p.statut === "RESOLU"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                        : p.statut === "ECARTE"
                          ? "border-gray-200 bg-gray-50 text-gray-600 dark:border-gray-800 dark:bg-gray-800 dark:text-gray-300"
                          : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300"
                    }`}
                  >
                    <option value="OUVERT">Ouvert</option>
                    <option value="EN_TRAITEMENT">En traitement</option>
                    <option value="RESOLU">Résolu ✓</option>
                    <option value="ECARTE">Écarté</option>
                  </Select2>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* MODÈLES DE CHECKLISTS QUALITÉ DU CABINET (INTERACTIVES PAR DOSSIER) */}
        {activeTab === "checklists" && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                Checklists de Contrôle Qualité Référencées
              </h2>
              <p className="text-xs text-gray-500">
                Cochez chaque diligence vérifiée pour le dossier sélectionné dans les filtres ci-dessus.
              </p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
              {Object.values(checkedItems).filter(Boolean).length} contrôle(s) pointé(s)
            </span>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {checklists.length === 0 ? (
              <p className="text-xs text-gray-500 sm:col-span-2 py-6 text-center">
                Aucune checklist configurée pour le moment.
              </p>
            ) : checklists.map((c) => {
              const doneCount = c.items.filter((it) => checkedItems[it.id]).length;
              return (
                <div
                  key={c.id}
                  className="rounded-lg border border-gray-100 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-gray-800/30"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                      {c.libelle}
                    </h4>
                    <span className="text-xs font-mono text-indigo-600 dark:text-indigo-400">
                      {doneCount}/{c.items.length} • v{c.version}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-brand-600 dark:text-brand-400">
                    Cible : {formatTypeMandat(c.typeMissionCible)}
                  </p>
                  <ul className="mt-3 space-y-2 text-xs text-gray-600 dark:text-gray-300">
                    {c.items.map((item) => {
                      const isChecked = Boolean(checkedItems[item.id]);
                      return (
                        <li key={item.id}>
                          <label className="flex items-start gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleChecklistItem(item.id)}
                              className="mt-0.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span className={isChecked ? "line-through text-gray-400" : ""}>
                              {item.libelle}
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
        )}

        {/* MODAL NOUVEAU POINT DE REVUE */}
        {isPointModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Poser une observation / Point de revue
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Annotation non destructive attachée à un objet métier client pour revue.
              </p>

              <form onSubmit={handleCreatePoint} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Dossier Client <span className="text-rose-500">*</span>
                  </label>
                  <Select2
                    value={mandatId}
                    onChange={(e) => setMandatId(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="">Sélectionnez un dossier client...</option>
                    {mandats.map((m) => (
                      <option key={m.id} value={m.id}>
                        {formatMandatSelectOption(m, getClientName(m.clientTenantId))}
                      </option>
                    ))}
                  </Select2>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Module Source <span className="text-rose-500">*</span>
                    </label>
                    <Select2
                      value={moduleSource}
                      onChange={(e) => setModuleSource(e.target.value as CabinetModuleSource)}
                      className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    >
                      <option value="M3_COMPTABILITE">Comptabilité SYSCOHADA</option>
                      <option value="M4_RH_PAIE">RH & Paie</option>
                      <option value="M5_NOTES_FRAIS">Notes de Frais</option>
                      <option value="M7_FISCALITE">Fiscalité & Liasses</option>
                      <option value="M1_STOCK">Stocks & Achats</option>
                      <option value="M2_GESTION_COMMERCIALE">Ventes & Facturation</option>
                    </Select2>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Degré de sévérité <span className="text-rose-500">*</span>
                    </label>
                    <Select2
                      value={niveau}
                      onChange={(e) => setNiveau(e.target.value as CabinetNiveauSeverite)}
                      className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    >
                      <option value="A_CORRIGER">À Corriger (Action requise)</option>
                      <option value="BLOQUANT">Bloquant (Interdit la validation)</option>
                      <option value="INFORMATION">Information (Pour observation)</option>
                    </Select2>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Cycle de révision OHADA / Objet métier <span className="text-rose-500">*</span>
                  </label>
                  <Select2
                    value={objetType}
                    onChange={(e) => setObjetType(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    {OHADA_REVISION_CYCLES.map((cycle) => (
                      <option key={cycle.value} value={cycle.value}>
                        {cycle.label}
                      </option>
                    ))}
                  </Select2>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Commentaire / Anomalie constatée <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    value={texte}
                    onChange={(e) => setTexte(e.target.value)}
                    rows={3}
                    placeholder="Détaillez le problème détecté et la correction attendue..."
                    required
                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                  />
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsPointModalOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={createPointRevueMutation.isPending}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition shadow-theme-xs"
                  >
                    {createPointRevueMutation.isPending ? "Enregistrement..." : "Enregistrer l'Observation"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </RequireCabinetAccess>
  );
}
