"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Select2 } from "@/components/ui/Select2";
import { ErrorState, LoadingBlock, Spinner, useActionFeedback, useToast } from "@/shared/components/feedback";
import { CalenderIcon, DocsIcon, DownloadIcon, EyeIcon, PlusIcon, UserCircleIcon } from "@/icons";
import { rhApi } from "../services/rhApi.service";
import type { RhEspaceCollaborateurResponse } from "../types/rh.types";
import { formatPayslipStatus, getAbsenceStatusBadge } from "../utils/rhFormatters";
import { BulletinPaieDetailModal } from "./BulletinPaieDetailModal";
import { useBulletinPdf } from "../pdf/useBulletinPdf";

export const EspaceCollaborateurView: React.FC = () => {
  const { runAction } = useActionFeedback();
  const toast = useToast();
  const { downloadPdf, isExporting: isExportingPdf } = useBulletinPdf();

  const [data, setData] = useState<RhEspaceCollaborateurResponse | null>(null);
  const [absenceTypes, setAbsenceTypes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBulletinId, setSelectedBulletinId] = useState<string | null>(null);
  const [isBulletinOpen, setIsBulletinOpen] = useState(false);

  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    typeAbsenceId: "",
    dateDebut: new Date().toISOString().split("T")[0],
    dateFin: new Date().toISOString().split("T")[0],
    nombreJoursOuvrables: 1,
    motif: "",
  });

  const loadCollaboratorSpace = async () => {
    try {
      setLoading(true);
      setError(null);
      const [spaceRes, typesRes] = await Promise.all([
        rhApi.getMonEspaceCollaborateur(),
        rhApi.listTypesAbsence().catch(() => rhApi.listAbsenceTypes("BJ").catch(() => [])),
      ]);
      setData(spaceRes);
      const safeTypes = Array.isArray(typesRes) ? typesRes : ((typesRes as any)?.data || []);
      setAbsenceTypes(safeTypes);
      if (safeTypes.length > 0) {
        setLeaveForm((prev) => ({ ...prev, typeAbsenceId: prev.typeAbsenceId || safeTypes[0].id }));
      }
    } catch (err: any) {
      setError(err?.message || "Impossible de charger votre espace collaborateur.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCollaboratorSpace();
  }, []);

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const empId = data?.employe?.id;
    if (!empId) return;
    if (!leaveForm.typeAbsenceId) {
      toast.warning("Type requis", "Veuillez sélectionner un type d'absence.");
      return;
    }
    setIsSubmitting(true);
    try {
      await runAction({
        loadingMessage: "Envoi de votre demande de congé...",
        success: {
          title: "Demande envoyée",
          message: "Votre demande d'absence a été soumise pour validation.",
        },
        error: {
          title: "Erreur d'envoi",
          message: "Impossible d'enregistrer votre demande d'absence.",
        },
        action: async () => {
          await rhApi.createAbsence({ ...leaveForm, employeId: empId });
          setIsLeaveModalOpen(false);
          await loadCollaboratorSpace();
        },
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (val?: number) =>
    new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "XOF",
      maximumFractionDigits: 0,
    }).format(val || 0);

  if (loading) {
    return <LoadingBlock label="Chargement en cours" minHeight="min-h-[260px]" />;
  }

  if (error) {
    return (
      <div className="py-8">
        <ErrorState
          title="Espace collaborateur indisponible"
          message={error}
          onRetry={loadCollaboratorSpace}
        />
      </div>
    );
  }

  if (!data?.hasEmployeeProfile || !data.employe) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <UserCircleIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h2 className="mt-3 text-lg font-bold text-gray-900 dark:text-white">
          Aucun dossier salarié relié à ce compte
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {data?.message || "Contactez votre service RH pour lier votre fiche salarié à votre compte utilisateur."}
        </p>
      </div>
    );
  }

  const emp = data.employe;
  const affectation = emp.affectations?.[0];
  const contrat = emp.contrats?.[0];
  const solde = emp.soldesConges?.[0];
  const bulletins = emp.bulletinsPaie || [];
  const absences = emp.absences || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Mon Espace Collaborateur
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {emp.matricule} • {emp.nom} {emp.prenoms}
            {affectation?.poste?.intitule ? ` — ${affectation.poste.intitule}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsLeaveModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 transition"
        >
          <PlusIcon className="h-4 w-4 shrink-0" />
          <span>Poser une Demande de Congé</span>
        </button>
      </div>

      {/* Résumé Affectation & Soldes Congés */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <span className="text-xs text-gray-500">Établissement & Service</span>
          <div className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
            {affectation?.etablissement?.raisonSociale || "Non affecté"}
          </div>
          <div className="text-xs text-gray-500 mt-0.5">
            {affectation?.departement?.libelle || "-"}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <span className="text-xs text-gray-500">Contrat Actif</span>
          <div className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
            {contrat ? `${contrat.typeContrat} (${contrat.numeroContrat})` : "Aucun contrat actif"}
          </div>
          <div className="text-xs text-gray-500 mt-0.5">
            {contrat ? `Salaire de base : ${formatCurrency(contrat.salaireBaseMensuel)}` : "-"}
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <span className="text-xs text-gray-500">Congés Acquis / Pris ({solde?.anneeReference || 2026})</span>
          <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-white">
            {solde?.droitsAcquis ?? 0} j / {solde?.joursConsommes ?? 0} j
          </div>
          <div className="text-xs text-gray-500 mt-0.5">Compteur annuel</div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-xs dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Solde Congés Restant</span>
          <div className="mt-1 text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-400">
            {solde?.joursRestants ?? 0} jours
          </div>
          <div className="text-xs text-emerald-600/80 dark:text-emerald-400/80 mt-0.5">Disponibles</div>
        </div>
      </div>

      {/* Mes Derniers Bulletins de Paie */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
        <div className="border-b border-gray-100 px-6 py-4 dark:border-gray-800 flex items-center gap-2">
          <DocsIcon className="h-5 w-5 text-brand-500" />
          <h2 className="text-base font-bold text-gray-900 dark:text-white">Mes Bulletins de Paie</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
            <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50">
              <tr>
                <th className="px-6 py-3">N° Bulletin</th>
                <th className="px-6 py-3">Période</th>
                <th className="px-6 py-3 text-right">Salaire Brut</th>
                <th className="px-6 py-3 text-right">Net à Payer</th>
                <th className="px-6 py-3">Statut</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {bulletins.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-400">
                    Aucun bulletin de paie disponible pour le moment.
                  </td>
                </tr>
              ) : (
                bulletins.map((b) => {
                  const st = formatPayslipStatus(b.statut);
                  return (
                    <tr key={b.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50">
                      <td className="px-6 py-3 font-mono font-semibold text-gray-900 dark:text-white">{b.numeroBulletin}</td>
                      <td className="px-6 py-3 text-xs">
                        {new Date(b.dateDebutPeriode).toLocaleDateString("fr-FR")} — {new Date(b.dateFinPeriode).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-6 py-3 text-right font-mono">{formatCurrency(b.totalSalaireBrut)}</td>
                      <td className="px-6 py-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(b.netAPayer)}</td>
                      <td className="px-6 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.badgeClass}`}>{st.label}</span>
                      </td>
                      <td className="px-6 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedBulletinId(b.id);
                              setIsBulletinOpen(true);
                            }}
                            className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 transition shadow-theme-xs"
                            title="Consulter le bulletin"
                          ><EyeIcon className="h-4 w-4" /> <span>Détails</span></button>
                          <button
                            type="button"
                            disabled={isExportingPdf}
                            onClick={() => downloadPdf(b.id)}
                            className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-gray-200 bg-white text-brand-600 hover:bg-brand-50 dark:border-gray-700 dark:bg-gray-800 dark:text-brand-400 transition shadow-theme-xs"
                            title="Télécharger PDF"
                          ><DownloadIcon className="h-4 w-4" /> <span>Exporter</span></button>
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

      {/* Mes Demandes d'Absences */}
      <div className="rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
        <div className="border-b border-gray-100 px-6 py-4 dark:border-gray-800 flex items-center gap-2">
          <CalenderIcon className="h-5 w-5 text-brand-500" />
          <h2 className="text-base font-bold text-gray-900 dark:text-white">Mes Dernières Demandes de Congés & Absences</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
            <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50">
              <tr>
                <th className="px-6 py-3">Période</th>
                <th className="px-6 py-3">Jours Ouvrables</th>
                <th className="px-6 py-3">Motif</th>
                <th className="px-6 py-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {absences.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-400">
                    Aucune demande d&apos;absence enregistrée.
                  </td>
                </tr>
              ) : (
                absences.map((a) => {
                  const st = getAbsenceStatusBadge(a.statut);
                  return (
                    <tr key={a.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50">
                      <td className="px-6 py-3 text-xs">
                        Du {new Date(a.dateDebut).toLocaleDateString("fr-FR")} au {new Date(a.dateFin).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-6 py-3 font-mono font-bold text-gray-900 dark:text-white">{a.nombreJoursOuvrables} j</td>
                      <td className="px-6 py-3 text-xs">{a.motif || "-"}</td>
                      <td className="px-6 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.badgeClass}`}>{st.label}</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <BulletinPaieDetailModal
        bulletinId={selectedBulletinId}
        isOpen={isBulletinOpen}
        onClose={() => {
          setIsBulletinOpen(false);
          setSelectedBulletinId(null);
        }}
      />

      <Modal isOpen={isLeaveModalOpen} onClose={() => setIsLeaveModalOpen(false)} className="max-w-lg p-6">
        <form onSubmit={handleSubmitLeave} className="space-y-4">
          <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Nouvelle Demande d&apos;Absence</h2>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Type d&apos;absence <span className="text-rose-500">*</span></label>
            <Select2
              required
              value={leaveForm.typeAbsenceId}
              onChange={(e) => setLeaveForm({ ...leaveForm, typeAbsenceId: e.target.value })}
              className="w-full rounded-xl border border-gray-300 p-2.5 text-sm dark:bg-gray-800 dark:border-gray-700 dark:text-white"
            >
              <option value="">-- Sélectionner --</option>
              {absenceTypes.map((t) => (
                <option key={t.id} value={t.id}>{t.libelle}</option>
              ))}
            </Select2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Date de début <span className="text-rose-500">*</span></label>
              <input
                type="date"
                required
                value={leaveForm.dateDebut}
                onChange={(e) => setLeaveForm({ ...leaveForm, dateDebut: e.target.value })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Date de fin <span className="text-rose-500">*</span></label>
              <input
                type="date"
                required
                value={leaveForm.dateFin}
                onChange={(e) => setLeaveForm({ ...leaveForm, dateFin: e.target.value })}
                className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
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
              value={leaveForm.nombreJoursOuvrables}
              onChange={(e) => setLeaveForm({ ...leaveForm, nombreJoursOuvrables: parseFloat(e.target.value) || 1 })}
              className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Motif</label>
            <textarea
              rows={2}
              value={leaveForm.motif}
              onChange={(e) => setLeaveForm({ ...leaveForm, motif: e.target.value })}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
              placeholder="Précisez la raison de votre demande..."
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t dark:border-gray-800">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsLeaveModalOpen(false)}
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
              <span>{isSubmitting ? "Envoi..." : "Soumettre la Demande"}</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
