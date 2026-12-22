"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Select2 } from "@/components/ui/Select2";
import { LoadingBlock, Spinner, useActionFeedback } from "@/shared/components/feedback";
import { PlusIcon, TrashBinIcon } from "@/icons";
import { rhApi } from "../services/rhApi.service";
import { useRhAccess } from "../hooks/useRhAccess";
import type { RhConventionCollective, RhJourFerie, RhTypeAbsenceRef } from "../types/rh.types";

export const ReferentielsRhPanel: React.FC = () => {
  const { runAction } = useActionFeedback();
  const { canManageRh } = useRhAccess();

  const [paysCode, setPaysCode] = useState("BJ");
  const [annee, setAnnee] = useState(2026);
  const [loading, setLoading] = useState(true);
  const [holidays, setHolidays] = useState<RhJourFerie[]>([]);
  const [absenceTypes, setAbsenceTypes] = useState<RhTypeAbsenceRef[]>([]);
  const [conventions, setConventions] = useState<RhConventionCollective[]>([]);

  // Modal Jour Férié
  const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false);
  const [holidayForm, setHolidayForm] = useState({
    dateJour: `${new Date().getFullYear()}-08-01`,
    libelle: "",
    estChomePaye: true,
  });

  // Modal Type d'absence
  const [isAbsTypeModalOpen, setIsAbsTypeModalOpen] = useState(false);
  const [absTypeForm, setAbsTypeForm] = useState({
    code: "",
    libelle: "",
    categorieAbsence: "CONGE_PAYE",
    deduitSoldeConge: true,
    estRemunere: true,
    tauxMaintienSalaire: 100,
  });

  // Modal Convention
  const [isConvModalOpen, setIsConvModalOpen] = useState(false);
  const [convForm, setConvForm] = useState({
    code: "",
    libelle: "",
    secteurActivite: "",
  });

  // Modal Catégorie + Grille salariale
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [selectedConvId, setSelectedConvId] = useState<string>("");
  const [catForm, setCatForm] = useState({
    code: "",
    libelle: "",
    niveauEchelon: "",
    dureeHebdoLegale: 40,
    dureeEssaiMaxMois: 1,
    salaireMinimumMensuel: 52000,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadReferentiels = async () => {
    try {
      setLoading(true);
      const [hRes, tRes, cRes] = await Promise.all([
        rhApi.listHolidays(paysCode, annee).catch(() => []),
        rhApi.listAbsenceTypes(paysCode).catch(() => []),
        rhApi.listCollectiveAgreements(paysCode).catch(() => []),
      ]);
      setHolidays(Array.isArray(hRes) ? hRes : []);
      setAbsenceTypes(Array.isArray(tRes) ? tRes : []);
      setConventions(Array.isArray(cRes) ? cRes : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReferentiels();
  }, [paysCode, annee]);

  const handleCreateHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await runAction({
        loadingMessage: "Enregistrement du jour férié...",
        success: { title: "Jour férié ajouté", message: "Le calendrier légal a été mis à jour." },
        error: { title: "Erreur", message: "Impossible d'ajouter ce jour férié." },
        action: async () => {
          await rhApi.createHoliday({ ...holidayForm, paysCode, annee });
          setIsHolidayModalOpen(false);
          setHolidayForm((prev) => ({ ...prev, libelle: "" }));
          await loadReferentiels();
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteHoliday = async (h: RhJourFerie) => {
    await runAction({
      confirm: {
        title: "Supprimer ce jour férié ?",
        message: `${h.libelle} (${new Date(h.dateJour).toLocaleDateString("fr-FR")})`,
        confirmLabel: "Supprimer",
        variant: "danger",
      },
      loadingMessage: "Suppression en cours...",
      success: { title: "Supprimé", message: "Le jour férié a été retiré." },
      error: { title: "Erreur", message: "Impossible de supprimer ce jour férié." },
      action: async () => {
        await rhApi.deleteHoliday(h.id);
        await loadReferentiels();
      },
    });
  };

  const handleCreateAbsType = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await runAction({
        loadingMessage: "Enregistrement du type d'absence...",
        success: { title: "Type créé", message: "Le type d'absence est désormais disponible." },
        error: { title: "Erreur", message: "Impossible de créer ce type d'absence." },
        action: async () => {
          await rhApi.createAbsenceType({ ...absTypeForm, paysCode });
          setIsAbsTypeModalOpen(false);
          setAbsTypeForm((prev) => ({ ...prev, code: "", libelle: "" }));
          await loadReferentiels();
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAbsType = async (t: RhTypeAbsenceRef) => {
    await runAction({
      confirm: {
        title: "Désactiver ce type d'absence ?",
        message: `${t.code} — ${t.libelle}`,
        confirmLabel: "Désactiver",
        variant: "danger",
      },
      loadingMessage: "Désactivation en cours...",
      success: { title: "Désactivé", message: "Le type d'absence a été désactivé." },
      error: { title: "Erreur", message: "Impossible de désactiver ce type d'absence." },
      action: async () => {
        await rhApi.deleteAbsenceType(t.id);
        await loadReferentiels();
      },
    });
  };

  const handleCreateConv = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await runAction({
        loadingMessage: "Création de la convention collective...",
        success: { title: "Convention créée", message: "La convention collective a été ajoutée." },
        error: { title: "Erreur", message: "Impossible de créer cette convention." },
        action: async () => {
          await rhApi.createCollectiveAgreement({ ...convForm, paysCode });
          setIsConvModalOpen(false);
          setConvForm({ code: "", libelle: "", secteurActivite: "" });
          await loadReferentiels();
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConvId) return;
    setIsSubmitting(true);
    try {
      await runAction({
        loadingMessage: "Ajout de la catégorie et grille salariale...",
        success: { title: "Catégorie ajoutée", message: "La grille salariale minimale a été enregistrée." },
        error: { title: "Erreur", message: "Impossible d'ajouter cette catégorie." },
        action: async () => {
          await rhApi.createCategoryWithGrid(selectedConvId, catForm);
          setIsCatModalOpen(false);
          setCatForm({
            code: "",
            libelle: "",
            niveauEchelon: "",
            dureeHebdoLegale: 40,
            dureeEssaiMaxMois: 1,
            salaireMinimumMensuel: 52000,
          });
          await loadReferentiels();
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingBlock label="Chargement en cours" minHeight="min-h-[240px]" />;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <div>
            <span className="text-xs font-semibold text-gray-500 mr-2">Pays :</span>
            <Select2
              value={paysCode}
              onChange={(e) => setPaysCode(e.target.value)}
              className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-sm dark:bg-gray-800 dark:border-gray-700"
            >
              <option value="BJ">Bénin (BJ)</option>
              <option value="CI">Côte d&apos;Ivoire (CI)</option>
              <option value="SN">Sénégal (SN)</option>
              <option value="TG">Togo (TG)</option>
            </Select2>
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-500 mr-2">Année Fériés :</span>
            <Select2
              value={annee}
              onChange={(e) => setAnnee(Number(e.target.value))}
              className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-sm dark:bg-gray-800 dark:border-gray-700"
            >
              <option value={2025}>2025</option>
              <option value={2026}>2026</option>
              <option value={2027}>2027</option>
            </Select2>
          </div>
        </div>
      </div>

      {/* 1. JOURS FÉRIÉS */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Jours Fériés Légaux ({annee})</h3>
            <p className="text-xs text-gray-500">Utilisés pour le décompte des jours ouvrables et majorations d&apos;heures</p>
          </div>
          {canManageRh && (
            <button
              type="button"
              onClick={() => setIsHolidayModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-2 text-xs font-medium text-white hover:bg-brand-600 shadow-theme-xs"
            >
              <PlusIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Ajouter un Jour Férié</span>
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
            <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50">
              <tr>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Libellé</th>
                <th className="px-6 py-3">Régime</th>
                {canManageRh && <th className="px-6 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {holidays.length === 0 ? (
                <tr>
                  <td colSpan={canManageRh ? 4 : 3} className="py-8 text-center text-gray-400">
                    Aucun jour férié paramétré pour {paysCode} ({annee}).
                  </td>
                </tr>
              ) : (
                holidays.map((h) => (
                  <tr key={h.id}>
                    <td className="px-6 py-3 font-mono font-semibold text-gray-900 dark:text-white">
                      {new Date(h.dateJour).toLocaleDateString("fr-FR")}
                    </td>
                    <td className="px-6 py-3">{h.libelle}</td>
                    <td className="px-6 py-3 text-xs">{h.estChomePaye ? "Chômé & Payé" : "Non payé"}</td>
                    {canManageRh && (
                      <td className="px-6 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteHoliday(h)}
                          className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400"
                          title="Supprimer"
                        ><TrashBinIcon className="h-4 w-4" /> <span>Supprimer</span></button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. TYPES D'ABSENCE */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Types d&apos;Absences &amp; Congés</h3>
            <p className="text-xs text-gray-500">Déductibilité du solde de congés et maintien de salaire</p>
          </div>
          {canManageRh && (
            <button
              type="button"
              onClick={() => setIsAbsTypeModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-2 text-xs font-medium text-white hover:bg-brand-600 shadow-theme-xs"
            >
              <PlusIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Nouveau Type d&apos;Absence</span>
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
            <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50">
              <tr>
                <th className="px-6 py-3">Code</th>
                <th className="px-6 py-3">Libellé</th>
                <th className="px-6 py-3">Déduit Congé</th>
                <th className="px-6 py-3">Maintien Salaire</th>
                {canManageRh && <th className="px-6 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {absenceTypes.length === 0 ? (
                <tr>
                  <td colSpan={canManageRh ? 5 : 4} className="py-8 text-center text-gray-400">
                    Aucun type d&apos;absence paramétré.
                  </td>
                </tr>
              ) : (
                absenceTypes.map((t) => (
                  <tr key={t.id}>
                    <td className="px-6 py-3 font-mono font-bold text-gray-900 dark:text-white">{t.code}</td>
                    <td className="px-6 py-3">{t.libelle}</td>
                    <td className="px-6 py-3 text-xs">{t.deduitSoldeConge ? "Oui" : "Non"}</td>
                    <td className="px-6 py-3 text-xs font-mono">
                      {t.estRemunere ? `${t.tauxMaintienSalaire}%` : "Non rémunéré (0%)"}
                    </td>
                    {canManageRh && (
                      <td className="px-6 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteAbsType(t)}
                          className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400"
                          title="Désactiver"
                        ><TrashBinIcon className="h-4 w-4" /> <span>Désactiver</span></button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. CONVENTIONS COLLECTIVES & GRILLES SALARIALES */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Conventions Collectives &amp; Grilles Salariales</h3>
            <p className="text-xs text-gray-500">Catégories professionnelles et salaires minima conventionnels</p>
          </div>
          {canManageRh && (
            <button
              type="button"
              onClick={() => setIsConvModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-2 text-xs font-medium text-white hover:bg-brand-600 shadow-theme-xs"
            >
              <PlusIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Nouvelle Convention</span>
            </button>
          )}
        </div>
        <div className="p-6 space-y-4">
          {conventions.length === 0 ? (
            <p className="text-center text-sm text-gray-400 py-6">
              Aucune convention collective configurée pour {paysCode}.
            </p>
          ) : (
            conventions.map((conv) => (
              <div key={conv.id} className="rounded-xl border border-gray-200 p-4 dark:border-gray-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-400 mr-2">{conv.code}</span>
                    <span className="font-bold text-gray-900 dark:text-white">{conv.libelle}</span>
                    {conv.secteurActivite && (
                      <span className="ml-2 text-xs text-gray-500">• {conv.secteurActivite}</span>
                    )}
                  </div>
                  {canManageRh && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedConvId(conv.id);
                        setIsCatModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300"
                    >
                      <PlusIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>Ajouter Catégorie / Grille</span>
                    </button>
                  )}
                </div>

                {conv.categories && conv.categories.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {conv.categories.map((cat) => {
                      const minSalaire = cat.grillesSalariales?.[0]?.salaireMinimumMensuel;
                      return (
                        <div key={cat.id} className="rounded-lg bg-gray-50 p-3 text-xs dark:bg-gray-800/60">
                          <div className="font-bold text-gray-900 dark:text-white">{cat.code} — {cat.libelle}</div>
                          <div className="text-gray-500 mt-1">
                            Essai max : {cat.dureeEssaiMaxMois} mois • {cat.dureeHebdoLegale}h/sem
                          </div>
                          {minSalaire !== undefined && (
                            <div className="mt-1 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                              Min : {new Intl.NumberFormat("fr-FR").format(minSalaire)} FCFA
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">Aucune catégorie professionnelle rattachée.</p>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal Jour Férié */}
      <Modal isOpen={isHolidayModalOpen} onClose={() => setIsHolidayModalOpen(false)} className="max-w-md p-6">
        <form onSubmit={handleCreateHoliday} className="space-y-4">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Nouveau Jour Férié</h3>
          <div>
            <label className="block text-xs font-semibold mb-1">Date <span className="text-rose-500">*</span></label>
            <input
              type="date"
              required
              value={holidayForm.dateJour}
              onChange={(e) => setHolidayForm({ ...holidayForm, dateJour: e.target.value })}
              className="w-full h-11 rounded-lg border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Libellé <span className="text-rose-500">*</span></label>
            <input
              type="text"
              required
              value={holidayForm.libelle}
              onChange={(e) => setHolidayForm({ ...holidayForm, libelle: e.target.value })}
              placeholder="Ex: Fête Nationale"
              className="w-full h-11 rounded-lg border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={holidayForm.estChomePaye}
              onChange={(e) => setHolidayForm({ ...holidayForm, estChomePaye: e.target.checked })}
            />
            <span>Jour chômé et payé</span>
          </label>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setIsHolidayModalOpen(false)} className="rounded-lg border px-4 py-2 text-xs">Annuler</button>
            <button type="submit" disabled={isSubmitting} className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-xs font-medium text-white">
              {isSubmitting && <Spinner size="xs" variant="white" />}
              <span>Enregistrer</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Type d'Absence */}
      <Modal isOpen={isAbsTypeModalOpen} onClose={() => setIsAbsTypeModalOpen(false)} className="max-w-md p-6">
        <form onSubmit={handleCreateAbsType} className="space-y-4">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Nouveau Type d&apos;Absence</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Code <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                placeholder="EX: CONGE_ANNUEL"
                value={absTypeForm.code}
                onChange={(e) => setAbsTypeForm({ ...absTypeForm, code: e.target.value })}
                className="w-full h-11 rounded-lg border border-gray-300 px-3 text-sm font-mono dark:border-gray-700 dark:bg-gray-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Maintien Salaire (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={absTypeForm.tauxMaintienSalaire}
                onChange={(e) => setAbsTypeForm({ ...absTypeForm, tauxMaintienSalaire: Number(e.target.value) })}
                className="w-full h-11 rounded-lg border border-gray-300 px-3 text-sm font-mono dark:border-gray-700 dark:bg-gray-900"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Libellé <span className="text-rose-500">*</span></label>
            <input
              type="text"
              required
              value={absTypeForm.libelle}
              onChange={(e) => setAbsTypeForm({ ...absTypeForm, libelle: e.target.value })}
              placeholder="Ex: Congés annuels payés"
              className="w-full h-11 rounded-lg border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={absTypeForm.deduitSoldeConge}
                onChange={(e) => setAbsTypeForm({ ...absTypeForm, deduitSoldeConge: e.target.checked })}
              />
              <span>Déduit du solde de congés</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={absTypeForm.estRemunere}
                onChange={(e) => setAbsTypeForm({ ...absTypeForm, estRemunere: e.target.checked })}
              />
              <span>Rémunéré</span>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setIsAbsTypeModalOpen(false)} className="rounded-lg border px-4 py-2 text-xs">Annuler</button>
            <button type="submit" disabled={isSubmitting} className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-xs font-medium text-white">
              {isSubmitting && <Spinner size="xs" variant="white" />}
              <span>Enregistrer</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Convention Collective */}
      <Modal isOpen={isConvModalOpen} onClose={() => setIsConvModalOpen(false)} className="max-w-md p-6">
        <form onSubmit={handleCreateConv} className="space-y-4">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Nouvelle Convention Collective</h3>
          <div>
            <label className="block text-xs font-semibold mb-1">Code <span className="text-rose-500">*</span></label>
            <input
              type="text"
              required
              placeholder="Ex: CCGT-BJ"
              value={convForm.code}
              onChange={(e) => setConvForm({ ...convForm, code: e.target.value })}
              className="w-full h-11 rounded-lg border border-gray-300 px-3 text-sm font-mono dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Libellé <span className="text-rose-500">*</span></label>
            <input
              type="text"
              required
              placeholder="Convention Collective Générale du Travail"
              value={convForm.libelle}
              onChange={(e) => setConvForm({ ...convForm, libelle: e.target.value })}
              className="w-full h-11 rounded-lg border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Secteur d&apos;activité</label>
            <input
              type="text"
              placeholder="Tous secteurs"
              value={convForm.secteurActivite}
              onChange={(e) => setConvForm({ ...convForm, secteurActivite: e.target.value })}
              className="w-full h-11 rounded-lg border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setIsConvModalOpen(false)} className="rounded-lg border px-4 py-2 text-xs">Annuler</button>
            <button type="submit" disabled={isSubmitting} className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-xs font-medium text-white">
              {isSubmitting && <Spinner size="xs" variant="white" />}
              <span>Créer</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Catégorie + Grille */}
      <Modal isOpen={isCatModalOpen} onClose={() => setIsCatModalOpen(false)} className="max-w-md p-6">
        <form onSubmit={handleCreateCategory} className="space-y-4">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Ajouter une Catégorie &amp; Grille</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Code <span className="text-rose-500">*</span></label>
              <input
                type="text"
                required
                placeholder="CADRE-1"
                value={catForm.code}
                onChange={(e) => setCatForm({ ...catForm, code: e.target.value })}
                className="w-full h-11 rounded-lg border border-gray-300 px-3 text-sm font-mono dark:border-gray-700 dark:bg-gray-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Échelon</label>
              <input
                type="text"
                placeholder="A1"
                value={catForm.niveauEchelon}
                onChange={(e) => setCatForm({ ...catForm, niveauEchelon: e.target.value })}
                className="w-full h-11 rounded-lg border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Libellé <span className="text-rose-500">*</span></label>
            <input
              type="text"
              required
              placeholder="Cadre de direction"
              value={catForm.libelle}
              onChange={(e) => setCatForm({ ...catForm, libelle: e.target.value })}
              className="w-full h-11 rounded-lg border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Salaire Min Mensuel (FCFA) <span className="text-rose-500">*</span></label>
              <input
                type="number"
                min={0}
                required
                value={catForm.salaireMinimumMensuel}
                onChange={(e) => setCatForm({ ...catForm, salaireMinimumMensuel: Number(e.target.value) })}
                className="w-full h-11 rounded-lg border border-gray-300 px-3 text-sm font-mono dark:border-gray-700 dark:bg-gray-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Essai Max (mois)</label>
              <input
                type="number"
                min={1}
                max={12}
                value={catForm.dureeEssaiMaxMois}
                onChange={(e) => setCatForm({ ...catForm, dureeEssaiMaxMois: Number(e.target.value) })}
                className="w-full h-11 rounded-lg border border-gray-300 px-3 text-sm font-mono dark:border-gray-700 dark:bg-gray-900"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button type="button" onClick={() => setIsCatModalOpen(false)} className="rounded-lg border px-4 py-2 text-xs">Annuler</button>
            <button type="submit" disabled={isSubmitting} className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-xs font-medium text-white">
              {isSubmitting && <Spinner size="xs" variant="white" />}
              <span>Enregistrer</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
