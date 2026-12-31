"use client";

import React, { useState } from "react";
import { Calculator, Clock, FileText, Mail, Plus, Printer, X } from "lucide-react";
import { useHonoraires } from "../hooks/useHonoraires";
import { useMissions } from "../hooks/useMissions";
import { usePortefeuille } from "../hooks/usePortefeuille";
import { useLinkedCompanies } from "../hooks/useLinkedCompanies";
import { cabinetApi } from "../services/cabinetApi.service";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { exportStructuredPdf } from "@/shared/utils/exportGenericPdf";
import { RequireCabinetAccess } from "./RequireCabinetAccess";
import { CabinetPageHeader } from "./CabinetPageHeader";
import Button from "@/components/ui/button/Button";
import type { CabinetNoteHonoraires, CabinetStatutNoteHonoraires } from "../types/cabinet.types";
import { formatTypeMandat, formatStatutNoteHonoraires, formatMandatSelectOption } from "../utils/cabinetLabels";
import { Select2 } from "@/components/ui/Select2";

export function HonorairesView() {
  const [activeTab, setActiveTab] = useState<"temps" | "notes">("temps");
  const [filterMandat, setFilterMandat] = useState("");

  const { showResult, confirm } = useActionFeedback();
  const [sendingEmailNoteId, setSendingEmailNoteId] = useState<string | null>(null);
  const {
    tempsQuery,
    notesQuery,
    createTempsMutation,
    createNoteMutation,
    createNoteFromTempsMutation,
    updateNoteMutation,
  } = useHonoraires({
    mandatId: filterMandat || undefined,
  });

  const { missionsQuery } = useMissions({
    mandatId: filterMandat || undefined,
  });
  const { mandatsQuery } = usePortefeuille();
  const { companiesQuery } = useLinkedCompanies();

  const getClientName = (tenantId?: string | null) =>
    companiesQuery.data?.find((c) => c.id === tenantId)?.name;

  const [isTempsModalOpen, setIsTempsModalOpen] = useState(false);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [isFromTempsModalOpen, setIsFromTempsModalOpen] = useState(false);
  const [previewNote, setPreviewNote] = useState<CabinetNoteHonoraires | null>(null);

  // From-temps form
  const [fromTempsMandatId, setFromTempsMandatId] = useState("");
  const [fromTempsRate, setFromTempsRate] = useState(25000);
  const [fromTempsTva, setFromTempsTva] = useState(18);

  // Temps form
  const [missionId, setMissionId] = useState("");
  const [datePrestation, setDatePrestation] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [dureeHeures, setDureeHeures] = useState(2);
  const [description, setDescription] = useState("");
  const [facturable, setFacturable] = useState(true);

  // Note form (numéro généré séquentiellement par le backend si laissé vide)
  const [mandatId, setMandatId] = useState("");
  const [noteNumero, setNoteNumero] = useState("");
  const [dateEmission, setDateEmission] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [montantHt, setMontantHt] = useState(500000);
  const [tauxTva, setTauxTva] = useState(18); // 18% UEMOA standard
  const [ligneLibelle, setLigneLibelle] = useState("Prestations de tenue comptable et révision");

  const temps = tempsQuery.data ?? [];
  const notes = notesQuery.data ?? [];
  const missions = missionsQuery.data ?? [];
  const mandats = mandatsQuery.data ?? [];

  const handleCreateTemps = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!missionId || dureeHeures <= 0) return;

    await createTempsMutation.mutateAsync({
      cabinetMissionId: missionId,
      datePrestation,
      dureeHeures: Number(dureeHeures),
      description: description || undefined,
      facturable,
    });

    setIsTempsModalOpen(false);
    setDescription("");
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mandatId || montantHt <= 0) return;

    const tva = (montantHt * tauxTva) / 100;
    const ttc = montantHt + tva;

    try {
      const created = await createNoteMutation.mutateAsync({
        cabinetClientMandatId: mandatId,
        numero: noteNumero.trim() || undefined,
        dateEmission,
        montantTotalHt: montantHt,
        montantTva: tva,
        montantTotalTtc: ttc,
        deviseCode: "XOF",
        statut: "EMISE",
        lignes: [
          {
            libelle: ligneLibelle,
            quantite: 1,
            prixUnitaire: montantHt,
            montant: montantHt,
          },
        ],
      });

      setIsNoteModalOpen(false);
      setNoteNumero("");
      setActiveTab("notes");
      await showResult({
        variant: "success",
        title: "Note d'honoraires émise",
        message: `La note ${created.numero} (${ttc.toLocaleString("fr-FR")} XOF TTC) a été enregistrée.`,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Émission impossible",
        message: err?.message || "Impossible d'émettre cette note d'honoraires.",
      });
    }
  };

  const handleCreateNoteFromTemps = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromTempsMandatId || fromTempsRate <= 0) return;

    try {
      const created = await createNoteFromTempsMutation.mutateAsync({
        cabinetClientMandatId: fromTempsMandatId,
        tauxHoraire: Number(fromTempsRate),
        tauxTva: Number(fromTempsTva),
      });
      setIsFromTempsModalOpen(false);
      setActiveTab("notes");
      await showResult({
        variant: "success",
        title: "Note générée depuis les temps passés",
        message: `La note ${created.numero} (${Number(created.montantTotalTtc).toLocaleString("fr-FR")} ${created.deviseCode} TTC) a été générée à partir des heures facturables.`,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Génération impossible",
        message: err?.message || "Aucun temps facturable trouvé pour ce dossier.",
      });
    }
  };

  const handleStatusChange = async (id: string, statut: CabinetStatutNoteHonoraires) => {
    await updateNoteMutation.mutateAsync({
      id,
      payload: { statut },
    });
  };

  return (
    <RequireCabinetAccess>
      <div className="space-y-6">
        <CabinetPageHeader
          pageTitle="Temps & Honoraires"
          heading="Temps Passé & Facturation des Honoraires"
          description="Saisie des feuilles de temps collaborateurs, conversion en notes d'honoraires séquentielles et aperçu PDF officiel."
          guidance="La numérotation chrono (HON-AAAA-00001) est attribuée automatiquement par le serveur. Vous pouvez aussi convertir directement les heures facturables d'un dossier en note d'honoraires."
          icon={<FileText className="w-5 h-5" />}
          actions={
            <>
              <Button
                size="sm"
                variant="neutral"
                title="Enregistrer des heures passées sur une mission client"
                onClick={() => setIsTempsModalOpen(true)}
                startIcon={<Clock className="w-3.5 h-3.5" />}
              >
                Déclarer du Temps
              </Button>
              <Button
                size="sm"
                variant="brand"
                title="Générer une note d'honoraires à partir des temps déclarés"
                onClick={() => setIsFromTempsModalOpen(true)}
                startIcon={<Calculator className="w-3.5 h-3.5" />}
              >
                Facturer les Temps
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => setIsNoteModalOpen(true)}
                startIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Émettre une Note
              </Button>
            </>
          }
        />

        {/* ONGLETS NAVIGATION */}
        <div className="flex border-b border-gray-200 dark:border-gray-800">
          <button
            type="button"
            onClick={() => setActiveTab("temps")}
            className={`border-b-2 px-4 py-2 text-sm font-semibold ${
              activeTab === "temps"
                ? "border-brand-500 text-brand-600 dark:border-brand-400 dark:text-brand-400"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Relevés de Temps ({temps.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`border-b-2 px-4 py-2 text-sm font-semibold ${
              activeTab === "notes"
                ? "border-brand-500 text-brand-600 dark:border-brand-400 dark:text-brand-400"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Notes d'Honoraires Émises ({notes.length})
          </button>
        </div>

        {activeTab === "temps" ? (
          <div>
            {tempsQuery.isLoading ? (
              <LoadingBlock label="Chargement des temps passés..." />
            ) : tempsQuery.isError ? (
              <ErrorState
                title="Erreur de chargement"
                message="Impossible de récupérer les feuilles de temps."
              />
            ) : temps.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
                <p className="text-sm text-gray-500">
                  Aucun temps saisi pour le moment.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-200 bg-gray-50/75 text-xs font-semibold uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50">
                    <tr>
                      <th className="py-3.5 px-4">Date</th>
                      <th className="py-3.5 px-4">Collaborateur</th>
                      <th className="py-3.5 px-4">Mission / Dossier</th>
                      <th className="py-3.5 px-4">Description</th>
                      <th className="py-3.5 px-4">Durée</th>
                      <th className="py-3.5 pr-4 text-right">Facturable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {temps.map((t) => (
                      <tr key={t.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                        <td className="py-3.5 px-4 font-medium text-gray-900 dark:text-white">
                          {new Date(t.datePrestation).toLocaleDateString("fr-FR")}
                        </td>
                        <td className="py-3.5 px-4 text-gray-700 dark:text-gray-300">
                          {t.collaborateur?.nomPrenoms}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-gray-900 dark:text-white">
                            {t.mission?.libelle}
                          </p>
                          <p className="text-xs text-gray-500 font-medium">
                            {formatMandatSelectOption(t.mission?.mandat, getClientName(t.mission?.mandat?.clientTenantId))}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-gray-600 dark:text-gray-300">
                          {t.description || "-"}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">
                          {t.dureeHeures} h
                        </td>
                        <td className="py-3.5 pr-4 text-right">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                              t.facturable
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                            }`}
                          >
                            {t.facturable ? "Oui" : "Non"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div>
            {notesQuery.isLoading ? (
              <LoadingBlock label="Chargement des factures d'honoraires..." />
            ) : notesQuery.isError ? (
              <ErrorState
                title="Erreur de chargement"
                message="Impossible de récupérer les notes d'honoraires."
              />
            ) : notes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
                <p className="text-sm text-gray-500">
                  Aucune note d'honoraires émise.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-200 bg-gray-50/75 text-xs font-semibold uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50">
                    <tr>
                      <th className="py-3.5 px-4">Numéro</th>
                      <th className="py-3.5 px-4">Date Émission</th>
                      <th className="py-3.5 px-4">Dossier Client</th>
                      <th className="py-3.5 px-4">Total HT</th>
                      <th className="py-3.5 px-4">Total TTC</th>
                      <th className="py-3.5 px-4">Statut</th>
                      <th className="py-3.5 pr-4 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {notes.map((n) => (
                      <tr key={n.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                        <td className="py-3.5 px-4 font-mono font-bold text-gray-900 dark:text-white">
                          <div>{n.numero}</div>
                          {(n as any).emecefCodeMecef && (
                            <span className="mt-0.5 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                              e-MECeF ✓ {(n as any).emecefCodeMecef.slice(0, 14)}…
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-gray-500">
                          {new Date(n.dateEmission).toLocaleDateString("fr-FR")}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-xs font-medium text-gray-800 dark:text-gray-200">
                            {formatMandatSelectOption(n.mandat, getClientName(n.mandat?.clientTenantId))}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-gray-700 dark:text-gray-300">
                          {n.montantTotalHt.toLocaleString("fr-FR")} {n.deviseCode}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">
                          {n.montantTotalTtc.toLocaleString("fr-FR")} {n.deviseCode}
                        </td>
                        <td className="py-3.5 px-4">
                          <Select2
                            value={n.statut}
                            onChange={(e) =>
                              handleStatusChange(n.id, e.target.value as CabinetStatutNoteHonoraires)
                            }
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold focus:outline-none ${
                              n.statut === "PAYEE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : n.statut === "EN_RETARD"
                                  ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            }`}
                          >
                            <option value="BROUILLON">Brouillon</option>
                            <option value="EMISE">Émise</option>
                            <option value="PAYEE">Payée ✓</option>
                            <option value="EN_RETARD">En retard</option>
                            <option value="ANNULEE">Annulée</option>
                          </Select2>
                        </td>
                        <td className="py-3.5 pr-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {!(n as any).emecefCodeMecef && n.statut !== "ANNULEE" && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const res = await cabinetApi.normaliserNoteEmecef(n.id);
                                    await notesQuery.refetch();
                                    await showResult({
                                      variant: "success",
                                      title: "Note normalisée e-MECeF",
                                      message: res.message,
                                    });
                                  } catch (err: any) {
                                    await showResult({
                                      variant: "error",
                                      title: "Normalisation impossible",
                                      message: err?.message || "Erreur lors de la normalisation e-MECeF.",
                                    });
                                  }
                                }}
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 transition shadow-theme-xs whitespace-nowrap"
                              >
                                Normaliser e-MECeF
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={sendingEmailNoteId === n.id}
                              onClick={async () => {
                                const ok = await confirm({
                                  title: `Envoyer la note ${n.numero} par email ?`,
                                  message:
                                    "La note d'honoraires sera envoyée par email au contact principal du dossier client.",
                                  confirmLabel: "Envoyer par email",
                                });
                                if (!ok) return;
                                setSendingEmailNoteId(n.id);
                                try {
                                  const res = await cabinetApi.sendNoteHonorairesEmail(n.id);
                                  await showResult({
                                    variant: "success",
                                    title: "Note envoyée",
                                    message: res.message,
                                  });
                                } catch (err: any) {
                                  await showResult({
                                    variant: "error",
                                    title: "Envoi impossible",
                                    message:
                                      err?.message ||
                                      "Impossible d'envoyer cette note d'honoraires par email.",
                                  });
                                } finally {
                                  setSendingEmailNoteId(null);
                                }
                              }}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300 transition shadow-theme-xs whitespace-nowrap"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              {sendingEmailNoteId === n.id ? "Envoi..." : "Envoyer"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setPreviewNote(n)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition shadow-theme-xs whitespace-nowrap"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              Aperçu / PDF
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* MODAL SAISIE TEMPS */}
        {isTempsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Saisir une prestation de temps passé
              </h3>

              <form onSubmit={handleCreateTemps} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Mission associée <span className="text-rose-500">*</span>
                  </label>
                  <Select2
                    value={missionId}
                    onChange={(e) => setMissionId(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="">Sélectionnez la mission concernée...</option>
                    {missions.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.libelle} - {formatMandatSelectOption(m.mandat, getClientName(m.mandat?.clientTenantId))}
                      </option>
                    ))}
                  </Select2>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Date de prestation <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={datePrestation}
                      onChange={(e) => setDatePrestation(e.target.value)}
                      required
                      className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Durée en heures <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      min="0.25"
                      value={dureeHeures}
                      onChange={(e) => setDureeHeures(Number(e.target.value))}
                      required
                      className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Description du travail effectué
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    placeholder="Ex: Rapprochements bancaires BOA et Ecobank Q4..."
                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="facturable"
                    checked={facturable}
                    onChange={(e) => setFacturable(e.target.checked)}
                    className="size-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <label htmlFor="facturable" className="text-xs text-gray-700 dark:text-gray-300">
                    Prestation facturable au client
                  </label>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsTempsModalOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={createTempsMutation.isPending}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition shadow-theme-xs"
                  >
                    {createTempsMutation.isPending ? "Enregistrement..." : "Enregistrer Temps"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL ÉMISSION NOTE HONORAIRES */}
        {isNoteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Émettre une note d'honoraires cabinet
              </h3>

              <form onSubmit={handleCreateNote} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Mandat Client Bénéficiaire <span className="text-rose-500">*</span>
                  </label>
                  <Select2
                    value={mandatId}
                    onChange={(e) => setMandatId(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="">Sélectionnez le dossier client...</option>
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
                      Numéro (auto si vide)
                    </label>
                    <input
                      type="text"
                      value={noteNumero}
                      onChange={(e) => setNoteNumero(e.target.value)}
                      placeholder="Auto : HON-2026-00001"
                      className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Date d'Émission <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={dateEmission}
                      onChange={(e) => setDateEmission(e.target.value)}
                      required
                      className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Libellé de la prestation principale <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={ligneLibelle}
                    onChange={(e) => setLigneLibelle(e.target.value)}
                    required
                    className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Montant Total HT (XOF) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="1000"
                      min="0"
                      value={montantHt}
                      onChange={(e) => setMontantHt(Number(e.target.value))}
                      required
                      className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Taux TVA (%)
                    </label>
                    <input
                      type="number"
                      value={tauxTva}
                      onChange={(e) => setTauxTva(Number(e.target.value))}
                      className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                    />
                  </div>
                </div>

                <div className="rounded-lg bg-gray-50 p-3 text-xs text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                  <p>
                    Montant TVA :{" "}
                    <strong>{((montantHt * tauxTva) / 100).toLocaleString("fr-FR")} XOF</strong>
                  </p>
                  <p className="mt-1 text-sm font-bold text-brand-700 dark:text-brand-300">
                    Total TTC à payer :{" "}
                    {(montantHt + (montantHt * tauxTva) / 100).toLocaleString("fr-FR")} XOF
                  </p>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsNoteModalOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={createNoteMutation.isPending}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition shadow-theme-xs"
                  >
                    {createNoteMutation.isPending ? "Émission..." : "Émettre la Note"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL FACTURATION DES TEMPS PASSÉS */}
        {isFromTempsModalOpen && (
          <div className="fixed inset-0 z-99999 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Convertir les temps facturables en Note d&apos;Honoraires
              </h3>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Regroupe automatiquement les heures facturables par mission sur le dossier choisi avec numérotation chrono.
              </p>

              <form onSubmit={handleCreateNoteFromTemps} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Dossier Client <span className="text-rose-500">*</span>
                  </label>
                  <Select2
                    value={fromTempsMandatId}
                    onChange={(e) => setFromTempsMandatId(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="">Sélectionnez le dossier client...</option>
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
                      Taux Horaire HT (XOF) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1000"
                      step="1000"
                      value={fromTempsRate}
                      onChange={(e) => setFromTempsRate(Number(e.target.value))}
                      required
                      className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Taux TVA (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={fromTempsTva}
                      onChange={(e) => setFromTempsTva(Number(e.target.value))}
                      className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                    />
                  </div>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <Button size="sm" variant="outline" type="button" onClick={() => setIsFromTempsModalOpen(false)}>
                    Annuler
                  </Button>
                  <Button size="sm" variant="primary" type="submit" disabled={createNoteFromTempsMutation.isPending}>
                    {createNoteFromTempsMutation.isPending ? "Génération..." : "Générer la Note"}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL APERÇU / IMPRESSION PDF NOTE D'HONORAIRES */}
        {previewNote && (
          <div className="fixed inset-0 z-99999 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
            <div className="w-full max-w-2xl rounded-2xl bg-white p-6 sm:p-8 shadow-2xl text-gray-900 space-y-6">
              <div className="flex items-start justify-between border-b border-gray-200 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                    Note d&apos;Honoraires Officielle
                  </p>
                  <h3 className="text-xl font-bold text-gray-900 mt-0.5">
                    {(previewNote.mandat as any)?.cabinetEntite?.raisonSociale || "Cabinet d'Expertise Comptable"}
                  </h3>
                  {(previewNote.mandat as any)?.cabinetEntite?.numeroInscriptionOrdre && (
                    <p className="text-xs text-gray-500">
                      N° Ordre OECCA : {(previewNote.mandat as any).cabinetEntite.numeroInscriptionOrdre}
                    </p>
                  )}
                  {(previewNote.mandat as any)?.cabinetEntite?.adresse && (
                    <p className="text-xs text-gray-500">
                      {(previewNote.mandat as any).cabinetEntite.adresse}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-mono text-base font-bold text-gray-900">{previewNote.numero}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Émise le {new Date(previewNote.dateEmission).toLocaleDateString("fr-FR")}
                  </p>
                  <span className="mt-1 inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                    {formatStatutNoteHonoraires(previewNote.statut)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-gray-50 p-4 text-xs">
                <p className="font-semibold text-gray-500 uppercase">Destinataire / Dossier Client</p>
                <p className="mt-1 text-sm font-bold text-gray-900">
                  {formatMandatSelectOption(previewNote.mandat, getClientName(previewNote.mandat?.clientTenantId))}
                </p>
              </div>

              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-500 uppercase">
                    <th className="py-2 pr-3">Prestation</th>
                    <th className="py-2 px-3 text-right">Qté</th>
                    <th className="py-2 px-3 text-right">P.U. HT</th>
                    <th className="py-2 pl-3 text-right">Montant HT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(previewNote.lignes || []).map((l, idx) => (
                    <tr key={l.id || idx}>
                      <td className="py-2.5 pr-3 font-medium text-gray-900">{l.libelle}</td>
                      <td className="py-2.5 px-3 text-right">{l.quantite ?? 1}</td>
                      <td className="py-2.5 px-3 text-right">
                        {Number(l.prixUnitaire ?? l.montant).toLocaleString("fr-FR")} {previewNote.deviseCode}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-semibold">
                        {Number(l.montant).toLocaleString("fr-FR")} {previewNote.deviseCode}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="ml-auto max-w-xs space-y-1.5 rounded-xl bg-gray-50 p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-600">Total HT</span>
                  <span className="font-semibold">{Number(previewNote.montantTotalHt).toLocaleString("fr-FR")} {previewNote.deviseCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">TVA</span>
                  <span className="font-semibold">{Number(previewNote.montantTva).toLocaleString("fr-FR")} {previewNote.deviseCode}</span>
                </div>
                <div className="flex justify-between border-t border-gray-200 pt-2 text-sm font-bold text-indigo-700">
                  <span>Net à payer TTC</span>
                  <span>{Number(previewNote.montantTotalTtc).toLocaleString("fr-FR")} {previewNote.deviseCode}</span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-gray-200 pt-4 print:hidden">
                <p className="text-[11px] text-gray-500">
                  Document généré par Nexera ERP • Espace Cabinet
                </p>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setPreviewNote(null)} startIcon={<X className="w-3.5 h-3.5" />}>
                    Fermer
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() =>
                      void exportStructuredPdf({
                        fileName: `Note_Honoraires_${previewNote.numero || previewNote.id.slice(0, 8)}.pdf`,
                        title: `NOTE D'HONORAIRES N° ${previewNote.numero || previewNote.id.slice(0, 8)}`,
                        subtitle: `Émise le ${new Date(previewNote.dateEmission).toLocaleDateString("fr-FR")}`,
                        badge: previewNote.statut,
                        meta: [
                          { label: "Montant HT", value: `${Number((previewNote as any).montantTotalHt ?? (previewNote as any).montantHt ?? 0).toLocaleString("fr-FR")} ${previewNote.deviseCode}` },
                          { label: "TVA", value: `${Number(previewNote.montantTva || 0).toLocaleString("fr-FR")} ${previewNote.deviseCode}` },
                          { label: "Net à payer TTC", value: `${Number(previewNote.montantTotalTtc || 0).toLocaleString("fr-FR")} ${previewNote.deviseCode}` },
                          { label: "Statut", value: previewNote.statut },
                        ],
                        sections: [
                          {
                            type: "text",
                            heading: "Détail de la prestation",
                            paragraphs: [
                              (previewNote as any).objet || (previewNote as any).description || "Honoraires d'expertise comptable et d'accompagnement fiscal.",
                            ],
                          },
                        ],
                      })
                    }
                    startIcon={<Printer className="w-3.5 h-3.5" />}
                  >
                    Exporter PDF
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </RequireCabinetAccess>
  );
}
