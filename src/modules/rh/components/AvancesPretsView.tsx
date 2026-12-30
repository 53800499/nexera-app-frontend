"use client";

import React, { useEffect, useState } from "react";
import { rhApi } from "../services/rhApi.service";
import type { RhEmploye } from "../types/rh.types";
import { formatAppCurrency, useActiveCurrency } from "@/shared/utils/currency";
import {
  ErrorState,
  LoadingBlock,
  useActionFeedback,
  useToast,
} from "@/shared/components/feedback";
import { Modal } from "@/components/ui/modal";
import { Select2 } from "@/components/ui/Select2";
import { PlusIcon, EyeIcon } from "@/icons";

export const AvancesPretsView: React.FC = () => {
  const { runAction } = useActionFeedback();
  const toast = useToast();
  const { symbol: currencySymbol } = useActiveCurrency();

  const [items, setItems] = useState<any[]>([]);
  const [employes, setEmployes] = useState<RhEmploye[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatut, setFilterStatut] = useState<string>("");
  const [filterType, setFilterType] = useState<string>("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any | null>(null);

  const now = new Date();
  const [form, setForm] = useState({
    employeId: "",
    type: "AVANCE" as "AVANCE" | "ACOMPTE" | "PRET",
    montantTotal: 100000,
    nombreMensualites: 1,
    anneeDebut: now.getFullYear(),
    moisDebut: now.getMonth() + 1,
    modeVersement: "VIREMENT_BANCAIRE" as
      | "VIREMENT_BANCAIRE"
      | "ESPECES"
      | "CHEQUE"
      | "MOBILE_MONEY",
    motif: "",
  });

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [list, emps] = await Promise.all([
        rhApi.listAvancesPrets({
          statut: filterStatut || undefined,
          type: filterType || undefined,
        }),
        rhApi.listEmployes({ statutEmploi: "ACTIF" }).catch(() => []),
      ]);
      setItems(Array.isArray(list) ? list : []);
      setEmployes(Array.isArray(emps) ? emps : []);
    } catch (err: any) {
      setError(err?.message || "Impossible de charger les avances et prêts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterStatut, filterType]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employeId) {
      toast.warning("Salarié requis", "Sélectionnez un collaborateur.");
      return;
    }
    if (form.montantTotal <= 0) {
      toast.warning("Montant invalide", "Le montant doit être supérieur à 0.");
      return;
    }
    await runAction({
      loadingMessage: "Enregistrement de l'avance/prêt et comptabilisation (421)...",
      success: {
        title: "Avance / Prêt enregistré",
        message:
          "L'échéancier mensuel a été généré et l'écriture de versement (421 -> 5211/5711) a été transmise en Comptabilité.",
      },
      error: {
        title: "Erreur d'enregistrement",
        message: "Impossible de créer cette avance ou ce prêt.",
      },
      action: async () => {
        await rhApi.createAvancePret(form);
        setShowCreateModal(false);
        setForm({
          ...form,
          employeId: "",
          montantTotal: 100000,
          nombreMensualites: 1,
          motif: "",
        });
        await loadData();
      },
    });
  };

  const handleAnnuler = async (item: any) => {
    await runAction({
      confirm: {
        title: `Annuler ${item.reference} ?`,
        message:
          "Seules les avances/prêts sans aucune mensualité déjà retenue en paie peuvent être annulés.",
        confirmLabel: "Annuler le dossier",
        variant: "danger",
      },
      loadingMessage: "Annulation en cours...",
      success: {
        title: "Dossier annulé",
        message: `Le dossier ${item.reference} a été annulé.`,
      },
      error: {
        title: "Annulation impossible",
        message: "Impossible d'annuler ce dossier.",
      },
      action: async () => {
        await rhApi.annulerAvancePret(item.id);
        await loadData();
      },
    });
  };

  const actifs = items.filter((i) => i.statut !== "ANNULE");
  const totalOctroye = actifs.reduce((s, i) => s + Number(i.montantTotal || 0), 0);
  const totalRembourse = actifs.reduce((s, i) => s + Number(i.montantRembourse || 0), 0);
  const encours421 = actifs.reduce((s, i) => s + Number(i.soldeRestant || 0), 0);
  const nbEnCours = items.filter((i) => i.statut === "EN_COURS").length;

  const mensualitePreview =
    form.nombreMensualites > 0
      ? Math.round((form.montantTotal / form.nombreMensualites) * 100) / 100
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Avances, Acomptes &amp; Prêts au Personnel
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Suivi des échéanciers mensuels retenus sur bulletins de paie et liaison comptable automatique sur le compte 421.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-500 transition shadow-theme-xs"
        >
          <PlusIcon className="h-4 w-4 shrink-0" />
          <span>Nouvelle avance / prêt</span>
        </button>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="text-xs font-semibold uppercase text-gray-500">Total octroyé</div>
          <div className="mt-1 text-xl font-bold font-mono text-gray-900 dark:text-white">
            {formatAppCurrency(totalOctroye)}
          </div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="text-xs font-semibold uppercase text-gray-500">Total remboursé (Paie)</div>
          <div className="mt-1 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
            {formatAppCurrency(totalRembourse)}
          </div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="text-xs font-semibold uppercase text-gray-500">Encours restant (Compte 421)</div>
          <div className="mt-1 text-xl font-bold font-mono text-amber-600 dark:text-amber-400">
            {formatAppCurrency(encours421)}
          </div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="text-xs font-semibold uppercase text-gray-500">Dossiers en cours</div>
          <div className="mt-1 text-xl font-bold font-mono text-brand-600 dark:text-brand-400">
            {nbEnCours}
          </div>
        </div>
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <Select2
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold dark:border-gray-700 dark:bg-gray-800"
        >
          <option value="">Tous les types</option>
          <option value="AVANCE">Avance sur salaire</option>
          <option value="ACOMPTE">Acompte</option>
          <option value="PRET">Prêt au personnel</option>
        </Select2>
        <Select2
          value={filterStatut}
          onChange={(e) => setFilterStatut(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold dark:border-gray-700 dark:bg-gray-800"
        >
          <option value="">Tous les statuts</option>
          <option value="EN_COURS">En cours</option>
          <option value="SOLDE">Soldé</option>
          <option value="ANNULE">Annulé</option>
        </Select2>
      </div>

      {/* Tableau */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-gray-100 bg-gray-50/75 uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
              <tr>
                <th className="px-4 py-3.5">Référence</th>
                <th className="px-4 py-3.5">Salarié</th>
                <th className="px-4 py-3.5">Type</th>
                <th className="px-4 py-3.5 text-right">Montant ({currencySymbol})</th>
                <th className="px-4 py-3.5 text-center">Échéances</th>
                <th className="px-4 py-3.5 text-right">Remboursé ({currencySymbol})</th>
                <th className="px-4 py-3.5 text-right">Restant ({currencySymbol})</th>
                <th className="px-4 py-3.5 text-center">Statut</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center">
                    <LoadingBlock bare size="md" label="Chargement des avances et prêts..." />
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={9} className="p-6">
                    <ErrorState title="Erreur de chargement" message={error} onRetry={loadData} />
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-gray-400">
                    Aucune avance, acompte ou prêt enregistré. Cliquez sur « Nouvelle avance / prêt » pour démarrer.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const nbRetenues = (item.echeances || []).filter((e: any) => e.statut === "RETENUE").length;
                  return (
                    <tr key={item.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40">
                      <td className="px-4 py-3 font-mono font-bold text-gray-900 dark:text-white">
                        {item.reference}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {item.employe?.nom} {item.employe?.prenoms}
                        </div>
                        <div className="text-[11px] text-gray-500 font-mono">
                          {item.employe?.matricule}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-700 dark:text-gray-300">
                        {item.type}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-gray-900 dark:text-white">
                        {Math.round(item.montantTotal || 0).toLocaleString("fr-FR")}
                      </td>
                      <td className="px-4 py-3 text-center font-mono">
                        {nbRetenues} / {item.nombreMensualites}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                        {Math.round(item.montantRembourse || 0).toLocaleString("fr-FR")}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-amber-600 dark:text-amber-400">
                        {Math.round(item.soldeRestant || 0).toLocaleString("fr-FR")}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            item.statut === "SOLDE"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                              : item.statut === "ANNULE"
                                ? "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                          }`}
                        >
                          {item.statut}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedItem(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                          >
                            <EyeIcon className="h-3.5 w-3.5" />
                            <span>Échéancier</span>
                          </button>
                          {item.statut === "EN_COURS" && Number(item.montantRembourse || 0) === 0 && (
                            <button
                              type="button"
                              onClick={() => handleAnnuler(item)}
                              className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                            >
                              Annuler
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

      {/* Modal Création */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)}>
        <form onSubmit={handleCreate} className="p-5 sm:p-6 space-y-4 text-xs">
          <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Octroyer une avance, un acompte ou un prêt
            </h3>
            <p className="text-gray-500 mt-1">
              L&apos;écriture comptable (Débit 421 / Crédit 5211 ou 5711) est générée automatiquement et les mensualités seront retenues dans les cycles de paie.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1">Salarié *</label>
              <Select2
                value={form.employeId}
                onChange={(e) => setForm({ ...form, employeId: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              >
                <option value="">Sélectionner un salarié...</option>
                {employes.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.matricule} - {emp.nom} {emp.prenoms}
                  </option>
                ))}
              </Select2>
            </div>

            <div>
              <label className="block font-semibold mb-1">Type *</label>
              <Select2
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as any })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              >
                <option value="AVANCE">Avance sur salaire</option>
                <option value="ACOMPTE">Acompte</option>
                <option value="PRET">Prêt au personnel</option>
              </Select2>
            </div>

            <div>
              <label className="block font-semibold mb-1">Mode de versement</label>
              <Select2
                value={form.modeVersement}
                onChange={(e) => setForm({ ...form, modeVersement: e.target.value as any })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              >
                <option value="VIREMENT_BANCAIRE">Virement bancaire (5211)</option>
                <option value="ESPECES">Espèces / Caisse (5711)</option>
                <option value="CHEQUE">Chèque (5211)</option>
                <option value="MOBILE_MONEY">Mobile Money (5211)</option>
              </Select2>
            </div>

            <div>
              <label className="block font-semibold mb-1">Montant total ({currencySymbol}) *</label>
              <input
                type="number"
                min={1}
                required
                value={form.montantTotal}
                onChange={(e) => setForm({ ...form, montantTotal: Number(e.target.value) })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Nombre de mensualités *</label>
              <input
                type="number"
                min={1}
                max={60}
                required
                value={form.nombreMensualites}
                onChange={(e) => setForm({ ...form, nombreMensualites: Number(e.target.value) })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Mois de 1ère retenue</label>
              <input
                type="number"
                min={1}
                max={12}
                required
                value={form.moisDebut}
                onChange={(e) => setForm({ ...form, moisDebut: Number(e.target.value) })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Année de 1ère retenue</label>
              <input
                type="number"
                min={2024}
                max={2035}
                required
                value={form.anneeDebut}
                onChange={(e) => setForm({ ...form, anneeDebut: Number(e.target.value) })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1">Motif</label>
              <input
                type="text"
                placeholder="Ex: Avance exceptionnelle, prêt équipement..."
                value={form.motif}
                onChange={(e) => setForm({ ...form, motif: e.target.value })}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
              />
            </div>
          </div>

          <div className="rounded-lg border border-brand-200 bg-brand-50/60 px-3 py-2 text-xs text-brand-800 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-200">
            Mensualité estimée : <strong>{formatAppCurrency(mensualitePreview)}</strong> / mois sur{" "}
            <strong>{form.nombreMensualites} mois</strong> à partir de{" "}
            <strong>{String(form.moisDebut).padStart(2, "0")}/{form.anneeDebut}</strong>.
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-500"
            >
              Enregistrer et comptabiliser (421)
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Échéancier */}
      <Modal isOpen={Boolean(selectedItem)} onClose={() => setSelectedItem(null)}>
        {selectedItem && (
          <div className="p-5 sm:p-6 space-y-4 text-xs">
            <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Échéancier - {selectedItem.reference} ({selectedItem.employe?.nom} {selectedItem.employe?.prenoms})
              </h3>
              <p className="text-gray-500 mt-1">
                {selectedItem.type} • Compte {selectedItem.compteComptable || "421"} • Total :{" "}
                <strong>{formatAppCurrency(selectedItem.montantTotal)}</strong>
              </p>
            </div>
            <div className="max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gray-200 text-gray-500 uppercase dark:border-gray-700">
                  <tr>
                    <th className="py-2">#</th>
                    <th className="py-2">Période</th>
                    <th className="py-2 text-right">Montant ({currencySymbol})</th>
                    <th className="py-2 text-center">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {(selectedItem.echeances || []).map((e: any) => (
                    <tr key={e.id}>
                      <td className="py-2 font-mono">{e.numeroEcheance}</td>
                      <td className="py-2 font-mono">
                        {String(e.mois).padStart(2, "0")}/{e.annee}
                      </td>
                      <td className="py-2 text-right font-mono font-semibold">
                        {Math.round(e.montant || 0).toLocaleString("fr-FR")}
                      </td>
                      <td className="py-2 text-center">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            e.statut === "RETENUE"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                              : e.statut === "ANNULEE"
                                ? "bg-gray-100 text-gray-500"
                                : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                          }`}
                        >
                          {e.statut}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end pt-2 border-t border-gray-100 dark:border-gray-800">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                Fermer
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
