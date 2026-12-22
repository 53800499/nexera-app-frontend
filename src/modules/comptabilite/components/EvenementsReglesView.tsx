"use client";

import React, { useEffect, useMemo, useState } from "react";
import { LoadingBlock, useActionFeedback, useActionFeedbackStore } from "@/shared/components/feedback";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import type {
  ComptaEvenementSource,
  ComptaJournal,
  ComptaRegleComptabilisation,
} from "../types/comptabilite.types";
import {
  CogFlowIcon,
  PlusIcon,
  ArrowPathIcon,
  EyeIcon,
  PencilSquareIcon,
  TrashIcon,
  PowerIcon,
} from "./ComptaIcons";
import { Select2 } from "@/components/ui/Select2";
import {
  formatEcritureLibelle,
  formatEventCodeLabel,
  formatPieceRef,
  getEventTriggerDescription,
} from "../utils/ecritureFormat";

const MODULE_LABELS: Record<string, string> = {
  M1: "Facturation & Ventes",
  M2: "Stocks & Inventaires",
  M4: "RH & Paie",
  M5: "Notes de frais",
  M7: "Fiscalité & Trésorerie",
};

const STATUT_EVT_BADGES: Record<string, { label: string; className: string }> = {
  TRAITE: {
    label: "Traité",
    className:
      "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  },
  ANOMALIE: {
    label: "En anomalie",
    className:
      "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
  },
  RECU: {
    label: "Reçu (en attente)",
    className:
      "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
};

function formatPayloadSummary(payload: any): Array<{ label: string; value: string }> {
  if (!payload || typeof payload !== "object") return [];
  const labelMap: Record<string, string> = {
    number: "Numéro de pièce",
    invoiceNumber: "Numéro de facture",
    paymentNumber: "Numéro de règlement",
    reference: "Référence",
    clientName: "Client",
    customerName: "Client",
    tiersNom: "Tiers",
    montantTotal: "Montant total",
    montantTtc: "Montant TTC",
    montantHt: "Montant HT",
    montant: "Montant",
    tauxTva: "Taux de TVA",
    modePaiement: "Mode de paiement",
    categorieArticle: "Catégorie",
    libelle: "Libellé",
    dateEcriture: "Date d'opération",
    issueDate: "Date d'émission",
    codeJournal: "Journal cible",
  };

  const items: Array<{ label: string; value: string }> = [];
  for (const [k, rawVal] of Object.entries(payload)) {
    if (rawVal === null || rawVal === undefined || rawVal === "" || typeof rawVal === "object") {
      continue;
    }
    const label = labelMap[k];
    if (!label) continue;
    let value = String(rawVal);
    if (k.toLowerCase().includes("montant")) {
      const n = Number(rawVal);
      if (!Number.isNaN(n)) {
        value = `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(n)} FCFA`;
      }
    } else if (k === "tauxTva") {
      value = `${value} %`;
    } else if (k === "dateEcriture" || k === "issueDate") {
      const d = new Date(value);
      if (!Number.isNaN(d.getTime())) value = d.toLocaleDateString("fr-FR");
    }
    items.push({ label, value });
  }
  return items;
}

export const EvenementsReglesView: React.FC = () => {
  const { confirm, showResult } = useActionFeedback();
  const [activeTab, setActiveTab] = useState<"EVENEMENTS" | "REGLES">("EVENEMENTS");
  const [evenements, setEvenements] = useState<ComptaEvenementSource[]>([]);
  const [regles, setRegles] = useState<ComptaRegleComptabilisation[]>([]);
  const [journaux, setJournaux] = useState<ComptaJournal[]>([]);
  const [comptes, setComptes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [retraitementId, setRetraitementId] = useState<string | null>(null);
  const [processingRegleId, setProcessingRegleId] = useState<string | null>(null);
  const [isSavingRegle, setIsSavingRegle] = useState(false);

  // Filtres Onglet Événements
  const [filterModule, setFilterModule] = useState("");
  const [filterStatutEvt, setFilterStatutEvt] = useState("");
  const [searchEvt, setSearchEvt] = useState("");
  const [detailEvt, setDetailEvt] = useState<ComptaEvenementSource | null>(null);

  // Filtres Onglet Règles
  const [searchRegle, setSearchRegle] = useState("");
  const [filterStatutRegle, setFilterStatutRegle] = useState<"" | "ACTIVES" | "INACTIVES">("");

  // Modal Création / Édition Règle
  const [showModal, setShowModal] = useState(false);
  const [editingRegleId, setEditingRegleId] = useState<string | null>(null);
  const [typeEvenement, setTypeEvenement] = useState("invoice.issued");
  const [critereCategorie, setCritereCategorie] = useState("");
  const [critereTva, setCritereTva] = useState<number | undefined>(18);
  const [compteDebitId, setCompteDebitId] = useState("");
  const [compteCreditId, setCompteCreditId] = useState("");
  const [journalCibleId, setJournalCibleId] = useState("");

  useEffect(() => {
    chargerDonnees();
  }, []);

  const chargerDonnees = async () => {
    setIsLoading(true);
    try {
      const [evs, rgs, jx, cp] = await Promise.all([
        comptabiliteApi.getEvenements(),
        comptabiliteApi.getRegles(),
        comptabiliteApi.getJournaux(),
        comptabiliteApi.getPlanComptable({ actif: true }),
      ]);
      setEvenements(evs);
      setRegles(rgs);
      setJournaux(jx);
      setComptes(cp);
      if (jx.length > 0 && !journalCibleId) setJournalCibleId(jx[0].id);
    } catch (err: any) {
      const msg = err?.message || "Impossible de charger les flux et règles comptables.";
      console.warn("Erreur chargement moteur de comptabilisation:", msg);
      showResult({
        variant: "error",
        title: "Chargement impossible",
        message: msg,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingRegleId(null);
    setTypeEvenement("invoice.issued");
    setCritereCategorie("");
    setCritereTva(18);
    setCompteDebitId("");
    setCompteCreditId("");
    setJournalCibleId(journaux[0]?.id || "");
    setShowModal(true);
  };

  const openEditModal = (r: ComptaRegleComptabilisation) => {
    setEditingRegleId(r.id);
    setTypeEvenement(r.typeEvenement);
    setCritereCategorie(r.critereCategorieArticle || "");
    setCritereTva(
      r.critereTauxTva !== null && r.critereTauxTva !== undefined
        ? Number(r.critereTauxTva)
        : undefined,
    );
    setCompteDebitId(r.compteDebitId || "");
    setCompteCreditId(r.compteCreditId || "");
    setJournalCibleId(r.journalCibleId || journaux[0]?.id || "");
    setShowModal(true);
  };

  const handleRetraiter = async (id: string) => {
    setRetraitementId(id);
    useActionFeedbackStore
      .getState()
      .startLoading("Retraitement comptable de l'événement en cours...");
    try {
      await comptabiliteApi.retraiterEvenement(id);
      await chargerDonnees();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Événement retraité",
        message: "L'écriture comptable correspondante a été générée en brouillon avec succès.",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur retraitement",
        message: err.message || "Erreur lors du retraitement de l'événement.",
      });
    } finally {
      setRetraitementId(null);
    }
  };

  const handleSaveRegle = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingRegle(true);
    useActionFeedbackStore
      .getState()
      .startLoading(
        editingRegleId
          ? "Mise à jour de la règle de comptabilisation..."
          : "Création de la règle de comptabilisation...",
      );
    try {
      const payload = {
        typeEvenement,
        critereCategorieArticle: critereCategorie.trim() || null,
        critereTauxTva:
          critereTva !== undefined && !Number.isNaN(critereTva) ? Number(critereTva) : null,
        compteDebitId: compteDebitId || null,
        compteCreditId: compteCreditId || null,
        journalCibleId,
      };

      if (editingRegleId) {
        await comptabiliteApi.updateRegle(editingRegleId, payload);
      } else {
        await comptabiliteApi.createRegle({ ...payload, actif: true });
      }
      setShowModal(false);
      setEditingRegleId(null);
      await chargerDonnees();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: editingRegleId ? "Règle modifiée" : "Règle créée",
        message: editingRegleId
          ? "La règle de comptabilisation a été mise à jour avec succès."
          : "La règle de comptabilisation a été créée avec succès.",
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: editingRegleId ? "Erreur modification règle" : "Erreur création règle",
        message: err.message || "Impossible d'enregistrer la règle de comptabilisation.",
      });
    } finally {
      setIsSavingRegle(false);
    }
  };

  const handleToggleRegle = async (r: ComptaRegleComptabilisation) => {
    const labelEvt = formatEventCodeLabel(r.typeEvenement);
    const confirmed = await confirm({
      title: r.actif ? "Désactiver la règle ?" : "Activer la règle ?",
      message: `Voulez-vous ${r.actif ? "désactiver" : "activer"} la règle automatique « ${labelEvt} » ?`,
      confirmLabel: r.actif ? "Désactiver" : "Activer",
      cancelLabel: "Annuler",
      variant: r.actif ? "warning" : "default",
    });
    if (!confirmed) return;

    setProcessingRegleId(r.id);
    useActionFeedbackStore
      .getState()
      .startLoading(`${r.actif ? "Désactivation" : "Activation"} de la règle en cours...`);
    try {
      await comptabiliteApi.updateRegle(r.id, { actif: !r.actif });
      await chargerDonnees();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Statut mis à jour",
        message: `La règle « ${labelEvt} » est désormais ${!r.actif ? "active" : "inactive"}.`,
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur modification statut",
        message: err.message || "Impossible de modifier le statut de la règle.",
      });
    } finally {
      setProcessingRegleId(null);
    }
  };

  const handleDeleteRegle = async (r: ComptaRegleComptabilisation) => {
    const labelEvt = formatEventCodeLabel(r.typeEvenement);
    const confirmed = await confirm({
      title: "Supprimer cette règle ?",
      message: `Confirmez-vous la suppression définitive de la règle « ${labelEvt} » ? Les futurs événements utiliseront le schéma SYSCOHADA par défaut ou une règle moins spécifique.`,
      confirmLabel: "Supprimer",
      cancelLabel: "Annuler",
      variant: "danger",
    });
    if (!confirmed) return;

    setProcessingRegleId(r.id);
    useActionFeedbackStore
      .getState()
      .startLoading("Suppression de la règle de comptabilisation...");
    try {
      await comptabiliteApi.deleteRegle(r.id);
      await chargerDonnees();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Règle supprimée",
        message: `La règle « ${labelEvt} » a été supprimée avec succès.`,
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur suppression règle",
        message: err.message || "Impossible de supprimer cette règle.",
      });
    } finally {
      setProcessingRegleId(null);
    }
  };

  const filteredEvenements = useMemo(() => {
    const q = searchEvt.trim().toLowerCase();
    return evenements.filter((ev) => {
      if (filterModule && ev.moduleSource !== filterModule) return false;
      if (filterStatutEvt && ev.statutTraitement !== filterStatutEvt) return false;
      if (!q) return true;
      const text = [
        MODULE_LABELS[ev.moduleSource] || ev.moduleSource,
        formatEventCodeLabel(ev.typeEvenement),
        ev.referenceExterne,
        formatPieceRef(ev.referenceExterne),
        ev.motifAnomalie || "",
      ]
        .join(" ")
        .toLowerCase();
      return text.includes(q);
    });
  }, [evenements, filterModule, filterStatutEvt, searchEvt]);

  const filteredRegles = useMemo(() => {
    const q = searchRegle.trim().toLowerCase();
    return regles.filter((r) => {
      if (filterStatutRegle === "ACTIVES" && !r.actif) return false;
      if (filterStatutRegle === "INACTIVES" && r.actif) return false;
      if (!q) return true;
      const text = [
        formatEventCodeLabel(r.typeEvenement),
        getEventTriggerDescription(r.typeEvenement),
        r.critereCategorieArticle || "",
        r.compteDebit?.numero || r.compteDebit?.numeroCompte || "",
        r.compteDebit?.intitule || r.compteDebit?.libelle || "",
        r.compteCredit?.numero || r.compteCredit?.numeroCompte || "",
        r.compteCredit?.intitule || r.compteCredit?.libelle || "",
        r.journalCible?.codeJournal || "",
        r.journalCible?.libelle || "",
      ]
        .join(" ")
        .toLowerCase();
      return text.includes(q);
    });
  }, [regles, filterStatutRegle, searchRegle]);

  const inputClass =
    "h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800";

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Moteur de Comptabilisation &amp; Flux Amont
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Suivi des opérations reçues des autres modules et paramétrage des règles de comptabilisation automatique selon le SYSCOHADA.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={chargerDonnees}
            disabled={isLoading}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition justify-center"
          >
            <ArrowPathIcon className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
            Actualiser
          </button>
          {activeTab === "REGLES" && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 transition justify-center"
            >
              <PlusIcon className="w-4 h-4" />
              Nouvelle Règle
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-800">
        <nav className="flex space-x-6">
          <button
            type="button"
            onClick={() => setActiveTab("EVENEMENTS")}
            className={`border-b-2 py-3 text-sm font-semibold transition ${
              activeTab === "EVENEMENTS"
                ? "border-brand-500 text-brand-600 dark:text-brand-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
          >
            Flux d&apos;Événements Reçus ({evenements.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("REGLES")}
            className={`border-b-2 py-3 text-sm font-semibold transition ${
              activeTab === "REGLES"
                ? "border-brand-500 text-brand-600 dark:text-brand-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
          >
            Règles de Comptabilisation ({regles.length})
          </button>
        </nav>
      </div>

      {/* Tab 1: Flux d'Événements Amont */}
      {activeTab === "EVENEMENTS" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-600 dark:text-gray-400">
                Module d&apos;origine
              </label>
              <Select2
                value={filterModule}
                onChange={(e) => setFilterModule(e.target.value)}
              >
                <option value="">Tous les modules</option>
                {Object.entries(MODULE_LABELS).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label} ({code})
                  </option>
                ))}
              </Select2>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-600 dark:text-gray-400">
                Statut de traitement
              </label>
              <Select2
                value={filterStatutEvt}
                onChange={(e) => setFilterStatutEvt(e.target.value)}
              >
                <option value="">Tous les statuts</option>
                <option value="TRAITE">Traité</option>
                <option value="ANOMALIE">En anomalie</option>
                <option value="RECU">Reçu (en attente)</option>
              </Select2>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-600 dark:text-gray-400">
                Rechercher un événement
              </label>
              <input
                type="text"
                value={searchEvt}
                onChange={(e) => setSearchEvt(e.target.value)}
                placeholder="Opération, référence, anomalie..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/75 font-semibold uppercase tracking-wider text-gray-600 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                  <th className="py-3 px-4">Date &amp; heure</th>
                  <th className="py-3 px-4">Module source</th>
                  <th className="py-3 px-4">Opération déclenchée</th>
                  <th className="py-3 px-4">Référence pièce</th>
                  <th className="py-3 px-4">Statut</th>
                  <th className="py-3 px-4">Écriture générée</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center">
                      <LoadingBlock bare size="md" label="Chargement en cours" />
                    </td>
                  </tr>
                ) : filteredEvenements.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-gray-400">
                      Aucun événement reçu ne correspond à ces critères.
                    </td>
                  </tr>
                ) : (
                  filteredEvenements.map((ev) => {
                    const statutBadge = STATUT_EVT_BADGES[ev.statutTraitement] ?? {
                      label: ev.statutTraitement,
                      className:
                        "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
                    };
                    const ecritureGen = ev.ecrituresGenerees?.[0];
                    const canReprocess =
                      ev.statutTraitement === "ANOMALIE" ||
                      (ev.statutTraitement === "RECU" && !ecritureGen);

                    return (
                      <tr key={ev.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30">
                        <td className="py-3 px-4 text-gray-800 dark:text-gray-200 whitespace-nowrap">
                          {new Date(ev.recuLe).toLocaleString("fr-FR")}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                            {MODULE_LABELS[ev.moduleSource] || ev.moduleSource}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-gray-900 dark:text-white">
                            {formatEventCodeLabel(ev.typeEvenement)}
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            {getEventTriggerDescription(ev.typeEvenement)}
                          </div>
                        </td>
                        <td
                          className="py-3 px-4 font-mono text-gray-600 dark:text-gray-400"
                          title={ev.referenceExterne}
                        >
                          {formatPieceRef(ev.referenceExterne)}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold ${statutBadge.className}`}
                          >
                            {statutBadge.label}
                          </span>
                          {ev.motifAnomalie && (
                            <p className="mt-1 max-w-xs text-[11px] text-rose-600 dark:text-rose-400">
                              {ev.motifAnomalie}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {ecritureGen ? (
                            <div>
                              <span className="font-mono font-semibold text-brand-600 dark:text-brand-400">
                                {ecritureGen.numEcriture || "Brouillon"}
                              </span>
                              {ecritureGen.libelle && (
                                <p className="max-w-xs truncate text-[11px] text-gray-500">
                                  {formatEcritureLibelle(ecritureGen.libelle)}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailEvt(ev)}
                              title="Consulter les détails de l'événement"
                              aria-label="Consulter les détails"
                              className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 hover:text-gray-900 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition shadow-theme-xs"
                            ><EyeIcon className="w-3.5 h-3.5" /> <span>Détails</span></button>
                            {canReprocess && (
                              <button
                                type="button"
                                disabled={retraitementId === ev.id}
                                onClick={() => handleRetraiter(ev.id)}
                                title="Relancer la comptabilisation de cet événement"
                                aria-label="Retraiter"
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 transition shadow-theme-xs whitespace-nowrap"
                              >
                                <ArrowPathIcon
                                  className={`w-3.5 h-3.5 ${
                                    retraitementId === ev.id ? "animate-spin" : ""
                                  }`}
                                />
                                <span>
                                  {retraitementId === ev.id ? "Traitement..." : "Retraiter"}
                                </span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Règles de Comptabilisation */}
      {activeTab === "REGLES" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-600 dark:text-gray-400">
                Rechercher une règle
              </label>
              <input
                type="text"
                value={searchRegle}
                onChange={(e) => setSearchRegle(e.target.value)}
                placeholder="Événement déclencheur, compte, journal..."
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-600 dark:text-gray-400">
                Statut des règles
              </label>
              <Select2
                value={filterStatutRegle}
                onChange={(e) => setFilterStatutRegle(e.target.value as any)}
              >
                <option value="">Toutes les règles</option>
                <option value="ACTIVES">Règles actives uniquement</option>
                <option value="INACTIVES">Règles inactives uniquement</option>
              </Select2>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/75 font-semibold uppercase tracking-wider text-gray-600 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
                  <th className="py-3 px-4">Événement Source</th>
                  <th className="py-3 px-4">Critères d&apos;application</th>
                  <th className="py-3 px-4">Compte Débit</th>
                  <th className="py-3 px-4">Compte Crédit</th>
                  <th className="py-3 px-4">Journal Cible</th>
                  <th className="py-3 px-4 text-center">Priorité</th>
                  <th className="py-3 px-4 text-center">Statut</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filteredRegles.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-400">
                      Aucune règle de comptabilisation trouvée.
                    </td>
                  </tr>
                ) : (
                  filteredRegles.map((r) => (
                    <tr key={r.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30">
                      <td className="py-3 px-4">
                        <div className="flex items-start gap-2">
                          <CogFlowIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                          <div>
                            <div className="font-semibold text-gray-900 dark:text-white">
                              {formatEventCodeLabel(r.typeEvenement)}
                            </div>
                            <div className="text-[11px] text-gray-500 dark:text-gray-400">
                              {getEventTriggerDescription(r.typeEvenement)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                        {r.critereCategorieArticle
                          ? `Catégorie : ${r.critereCategorieArticle}`
                          : "Toutes catégories"}
                        {r.critereTauxTva !== null && r.critereTauxTva !== undefined
                          ? ` • TVA : ${r.critereTauxTva}%`
                          : ""}
                      </td>
                      <td className="py-3 px-4 font-semibold text-brand-600 dark:text-brand-400">
                        <span className="font-mono">
                          {r.compteDebit?.numero || r.compteDebit?.numeroCompte || "Défaut"}
                        </span>{" "}
                        —{" "}
                        {r.compteDebit?.intitule ||
                          r.compteDebit?.libelle ||
                          "Selon schéma SYSCOHADA"}
                      </td>
                      <td className="py-3 px-4 font-semibold text-purple-600 dark:text-purple-400">
                        <span className="font-mono">
                          {r.compteCredit?.numero || r.compteCredit?.numeroCompte || "Défaut"}
                        </span>{" "}
                        —{" "}
                        {r.compteCredit?.intitule ||
                          r.compteCredit?.libelle ||
                          "Selon schéma SYSCOHADA"}
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-700 dark:text-gray-300">
                        {r.journalCible?.codeJournal} ({r.journalCible?.libelle})
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[10px] font-bold text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                          Niveau {r.niveauSpecificite}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                            r.actif
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                          }`}
                        >
                          {r.actif ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={processingRegleId === r.id}
                            onClick={() => openEditModal(r)}
                            title="Modifier cette règle"
                            aria-label="Modifier"
                            className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-brand-200 bg-brand-50/70 text-brand-600 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 transition shadow-theme-xs"
                          ><PencilSquareIcon className="w-3.5 h-3.5" /> <span>Retraiter</span></button>
                          <button
                            type="button"
                            disabled={processingRegleId === r.id}
                            onClick={() => handleToggleRegle(r)}
                            title={r.actif ? "Désactiver cette règle" : "Activer cette règle"}
                            aria-label={r.actif ? "Désactiver" : "Activer"}
                            className={`inline-flex items-center justify-center rounded-lg border p-1.5 disabled:opacity-50 transition ${
                              r.actif
                                ? "border-amber-200 text-amber-600 hover:bg-amber-50 dark:border-amber-800/60 dark:text-amber-400 dark:hover:bg-amber-950/40"
                                : "border-emerald-200 text-emerald-600 hover:bg-emerald-50 dark:border-emerald-800/60 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                            }`}
                          >
                            <PowerIcon className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={processingRegleId === r.id}
                            onClick={() => handleDeleteRegle(r)}
                            title="Supprimer cette règle"
                            aria-label="Supprimer"
                            className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20 transition shadow-theme-xs"
                          ><TrashIcon className="w-3.5 h-3.5" /> <span>Supprimer</span></button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Détail Événement Amont */}
      {detailEvt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
              <div>
                <span className="inline-block rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {MODULE_LABELS[detailEvt.moduleSource] || detailEvt.moduleSource}
                </span>
                <h2 className="mt-1.5 text-base font-bold text-gray-900 dark:text-white">
                  {formatEventCodeLabel(detailEvt.typeEvenement)}
                </h2>
                <p className="text-xs text-gray-500">
                  {getEventTriggerDescription(detailEvt.typeEvenement)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailEvt(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                  <span className="text-gray-500 dark:text-gray-400">Reçu le</span>
                  <p className="mt-0.5 font-semibold text-gray-900 dark:text-white">
                    {new Date(detailEvt.recuLe).toLocaleString("fr-FR")}
                  </p>
                </div>
                <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                  <span className="text-gray-500 dark:text-gray-400">Référence pièce</span>
                  <p className="mt-0.5 font-mono font-semibold text-gray-900 dark:text-white">
                    {formatPieceRef(detailEvt.referenceExterne)}
                  </p>
                </div>
              </div>

              {detailEvt.motifAnomalie && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
                  <p className="font-semibold">Motif de l&apos;anomalie :</p>
                  <p className="mt-0.5">{detailEvt.motifAnomalie}</p>
                </div>
              )}

              {formatPayloadSummary((detailEvt as any).payload).length > 0 && (
                <div className="rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                  <p className="mb-2 font-semibold text-gray-800 dark:text-gray-200">
                    Données métier transmises
                  </p>
                  <div className="space-y-1.5">
                    {formatPayloadSummary((detailEvt as any).payload).map((item, idx) => (
                      <div key={idx} className="flex justify-between gap-4">
                        <span className="text-gray-500 dark:text-gray-400">{item.label} :</span>
                        <span className="font-medium text-gray-900 dark:text-white text-right">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
              {(detailEvt.statutTraitement === "ANOMALIE" ||
                (detailEvt.statutTraitement === "RECU" && !detailEvt.ecrituresGenerees?.length)) && (
                <button
                  type="button"
                  disabled={retraitementId === detailEvt.id}
                  onClick={() => {
                    const id = detailEvt.id;
                    setDetailEvt(null);
                    handleRetraiter(id);
                  }}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 disabled:opacity-50 justify-center transition"
                >
                  <ArrowPathIcon className="w-4 h-4" />
                  Relancer la comptabilisation
                </button>
              )}
              <button
                type="button"
                onClick={() => setDetailEvt(null)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition shadow-theme-xs"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Création / Modification Règle */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              {editingRegleId
                ? "Modifier la Règle de Comptabilisation"
                : "Créer une Règle de Comptabilisation Automatique"}
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Priorité d&apos;application : la règle la plus spécifique est automatiquement sélectionnée lors de la réception d&apos;une opération.
            </p>

            <form onSubmit={handleSaveRegle} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Événement déclencheur (Source)
                </label>
                <Select2
                  value={typeEvenement}
                  onChange={(e) => setTypeEvenement(e.target.value)}
                >
                  <optgroup label="Facturation &amp; Ventes">
                    <option value="invoice.issued">Facture client émise (Ventes)</option>
                    <option value="credit_note.issued">Avoir client émis (Régularisation vente)</option>
                    <option value="invoice.cancelled">Annulation de facture client</option>
                  </optgroup>
                  <optgroup label="Règlements &amp; Trésorerie">
                    <option value="payment.recorded">Encaissement règlement client (Enregistré)</option>
                    <option value="payment.received">Paiement client encaissé (Reçu)</option>
                    <option value="payment.cancelled">Annulation d&apos;un règlement client</option>
                  </optgroup>
                  <optgroup label="Stocks &amp; Valorisation">
                    <option value="stock.inventory_closed">Clôture d&apos;un inventaire de stock</option>
                    <option value="stock.valuation_updated">Mise à jour de valorisation des stocks</option>
                  </optgroup>
                  <optgroup label="Ressources Humaines &amp; Paie">
                    <option value="rh.payroll.cycle_validated">Validation d&apos;un cycle de paie mensuel</option>
                  </optgroup>
                  <optgroup label="Notes de Frais">
                    <option value="ndf.expense_approved">Note de frais approuvée</option>
                    <option value="ndf.report_approved">Rapport de frais validé</option>
                  </optgroup>
                  <optgroup label="Fiscalité &amp; Déclarations">
                    <option value="fiscalite.tva.liquidee">Liquidation de déclaration de TVA</option>
                    <option value="fiscalite.tva.payee">Règlement de TVA à la DGI</option>
                    <option value="fiscalite.is.valide">Validation du calcul annuel d&apos;IS</option>
                    <option value="fiscalite.is.acompte_paye">Paiement d&apos;un acompte d&apos;IS</option>
                  </optgroup>
                </Select2>
                <p className="mt-1 text-[11px] text-gray-500">
                  {getEventTriggerDescription(typeEvenement)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Catégorie d&apos;article (optionnel)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Marchandise, Service"
                    value={critereCategorie}
                    onChange={(e) => setCritereCategorie(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Taux de TVA (%)
                  </label>
                  <input
                    type="number"
                    value={critereTva ?? ""}
                    onChange={(e) =>
                      setCritereTva(e.target.value !== "" ? parseFloat(e.target.value) : undefined)
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Compte Débit
                  </label>
                  <Select2
                    value={compteDebitId}
                    onChange={(e) => setCompteDebitId(e.target.value)}
                  >
                    <option value="">Selon schéma SYSCOHADA</option>
                    {comptes
                      .filter((c) => !c.estRegroupement && c.estImputable !== false)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.numero} — {c.intitule}
                        </option>
                      ))}
                  </Select2>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Compte Crédit
                  </label>
                  <Select2
                    value={compteCreditId}
                    onChange={(e) => setCompteCreditId(e.target.value)}
                  >
                    <option value="">Selon schéma SYSCOHADA</option>
                    {comptes
                      .filter((c) => !c.estRegroupement && c.estImputable !== false)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.numero} — {c.intitule}
                        </option>
                      ))}
                  </Select2>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-gray-700 dark:text-gray-300">
                  Journal Cible
                </label>
                <Select2
                  value={journalCibleId}
                  onChange={(e) => setJournalCibleId(e.target.value)}
                >
                  {journaux.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.codeJournal} — {j.libelle}
                    </option>
                  ))}
                </Select2>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingRegleId(null);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition shadow-theme-xs"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSavingRegle}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 disabled:opacity-50 transition"
                >
                  {isSavingRegle
                    ? "Enregistrement..."
                    : editingRegleId
                      ? "Enregistrer les modifications"
                      : "Créer la Règle"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
