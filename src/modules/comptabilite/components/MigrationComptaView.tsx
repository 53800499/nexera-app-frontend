"use client";

import React, { useEffect, useState } from "react";
import { previewAndDownloadFile } from "@/shared/utils/exportPreview";
import { useActionFeedback, useActionFeedbackStore } from "@/shared/components/feedback";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import type { ComptaExercice } from "../types/comptabilite.types";
import { Select2 } from "@/components/ui/Select2";

export const MigrationComptaView: React.FC = () => {
  const { confirm, showResult } = useActionFeedback();
  const [exercices, setExercices] = useState<ComptaExercice[]>([]);
  const [selectedExercice, setSelectedExercice] = useState("");
  const [exerciceHistoriqueClos, setExerciceHistoriqueClos] = useState(true);
  const [logicielSource, setLogicielSource] = useState("FEC / Sage / Ciel / Excel");
  const [jobs, setJobs] = useState<any[]>([]);
  const [simulation, setSimulation] = useState<any | null>(null);
  const [parsedEcritures, setParsedEcritures] = useState<any[]>([]);
  const [fileName, setFileName] = useState("");
  const [isSimulating, setIsSimulating] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  const charger = async () => {
    try {
      const [exs, jbs] = await Promise.all([
        comptabiliteApi.getExercices(),
        comptabiliteApi.getMigrationJobs(),
      ]);
      setExercices(exs);
      setJobs(jbs);
      if (exs.length > 0 && !selectedExercice) setSelectedExercice(exs[0].id);
    } catch (err: any) {
      const msg = err?.message || "Impossible de charger les données de migration.";
      console.warn("Erreur chargement migration comptable:", msg);
      showResult({
        variant: "error",
        title: "Chargement impossible",
        message: msg,
      });
    }
  };

  useEffect(() => {
    charger();
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setSimulation(null);

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const XLSX = await import("xlsx");
        const data = evt.target?.result;
        const wb = XLSX.read(data, { type: "binary" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rawRows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

        // Grouper les lignes FEC/Excel par numéro d'écriture ou (date + journal + libellé)
        const grouped = new Map<string, any>();
        rawRows.forEach((r, idx) => {
          const codeJournal = String(r.JournalCode || r.CodeJournal || r.Journal || "OD").trim();
          const numOrig = String(r.EcritureNum || r.NumEcriture || `IMP-${idx + 1}`).trim();
          const rawDate = String(r.EcritureDate || r.DateEcriture || "").trim();
          const dateNorm = /^\d{8}$/.test(rawDate)
            ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`
            : rawDate || new Date().toISOString().substring(0, 10);
          const key = `${codeJournal}__${numOrig}__${dateNorm}`;

          if (!grouped.has(key)) {
            grouped.set(key, {
              numEcritureOrigine: String(r.EcritureNum || r.NumEcriture || "").trim() || undefined,
              dateEcriture: dateNorm,
              codeJournal,
              libelle: String(r.EcritureLib || r.Libelle || "Écriture importée").trim(),
              refPiece: String(r.PieceRef || r.RefPiece || "").trim() || undefined,
              lignes: [],
            });
          }
          grouped.get(key).lignes.push({
            numeroCompte: String(r.CompteNum || r.NumeroCompte || r.Compte || "").trim(),
            libelleCompte: String(r.CompteLib || r.LibelleCompte || "").trim() || undefined,
            libelleLigne: String(r.EcritureLib || r.LibelleLigne || r.Libelle || "").trim() || undefined,
            montantDebit: parseFloat(String(r.Debit ?? r.MontDebit ?? 0).replace(",", ".")) || 0,
            montantCredit: parseFloat(String(r.Credit ?? r.MontCredit ?? 0).replace(",", ".")) || 0,
          });
        });

        setParsedEcritures(Array.from(grouped.values()));
      } catch (err: any) {
        showResult({
          variant: "error",
          title: "Lecture impossible",
          message: err.message || "Format de fichier non reconnu (attendu : FEC ou Excel/CSV structuré).",
        });
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleSimuler = async () => {
    if (!selectedExercice || parsedEcritures.length === 0) return;
    setIsSimulating(true);
    useActionFeedbackStore
      .getState()
      .startLoading("Simulation et contrôle des écritures à importer...");
    try {
      const res = await comptabiliteApi.simulerMigration({
        exerciceId: selectedExercice,
        exerciceHistoriqueClos,
        logicielSource,
        ecritures: parsedEcritures,
      });
      setSimulation(res);
      await charger();
      useActionFeedbackStore.getState().stopLoading();
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur simulation migration",
        message: err.message || "Erreur lors de la simulation.",
      });
    } finally {
      setIsSimulating(false);
    }
  };

  const handleAppliquer = async () => {
    if (!simulation?.jobId) return;
    const confirmed = await confirm({
      title: "Appliquer l'importation de la base comptable",
      message: `Importer ${simulation.ecrituresValides} écriture(s) valide(s) dans l'exercice sélectionné ? (${exerciceHistoriqueClos ? "Statut VALIDEE avec conservation des numéros d'origine" : "Statut BROUILLON"})`,
      confirmLabel: "Appliquer définitivement",
      cancelLabel: "Annuler",
      variant: "warning",
    });
    if (!confirmed) return;

    setIsApplying(true);
    useActionFeedbackStore
      .getState()
      .startLoading("Application définitive de la migration en cours...");
    try {
      const res = await comptabiliteApi.appliquerMigration(simulation.jobId);
      setSimulation(null);
      setParsedEcritures([]);
      setFileName("");
      await charger();
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "success",
        title: "Migration appliquée",
        message: res.message,
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur application migration",
        message: err.message || "Erreur lors de l'application du job.",
      });
    } finally {
      setIsApplying(false);
    }
  };

  const handleExportPortable = async (tousExercices: boolean) => {
    try {
      const data = await comptabiliteApi.exporterBaseComplete(
        tousExercices ? undefined : selectedExercice || undefined,
      );
      await previewAndDownloadFile(
        JSON.stringify(data, null, 2),
        `nexera_base_comptable_${tousExercices ? "complete" : "exercice"}.json`,
        {
          title: tousExercices
            ? "Export Base Comptable Complète (JSON)"
            : "Export Exercice Comptable (JSON)",
          mimeType: "application/json",
        },
      );
    } catch (err: any) {
      showResult({
        variant: "error",
        title: "Erreur export base",
        message: err.message || "Impossible d'exporter la base comptable.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Migration & Portabilité Base Comptable (UC-19)
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Reprise d&apos;historique depuis un FEC ou fichier Excel/CSV avec simulation préalable obligatoire (EF-074) et export intégral (EF-077).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleExportPortable(false)}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 transition shadow-theme-xs"
          >
            Exporter Exercice (JSON)
          </button>
          <button
            type="button"
            onClick={() => handleExportPortable(true)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 transition"
          >
            Exporter Toute la Base (EF-077)
          </button>
        </div>
      </div>

      {/* Formulaire Import & Simulation */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 space-y-4">
        <h2 className="text-sm font-bold text-gray-900 dark:text-white">
          1. Charger un fichier FEC / Excel / CSV à simuler
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
              Exercice cible
            </label>
            <Select2
              value={selectedExercice}
              onChange={(e) => setSelectedExercice(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              {exercices.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  Exercice {ex.annee} ({ex.statut})
                </option>
              ))}
            </Select2>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
              Logiciel / Format source
            </label>
            <input
              type="text"
              value={logicielSource}
              onChange={(e) => setLogicielSource(e.target.value)}
              className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
            />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={exerciceHistoriqueClos}
                onChange={(e) => setExerciceHistoriqueClos(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600"
              />
              Exercice déjà clos chez l&apos;ancien prestataire (EF-075)
            </label>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-dashed border-gray-300 p-4 dark:border-gray-700">
          <div>
            <input
              type="file"
              accept=".csv,.txt,.xlsx,.xls"
              onChange={handleFileUpload}
              className="text-xs text-gray-600 dark:text-gray-300"
            />
            {fileName && (
              <p className="mt-1 text-xs text-emerald-600 font-semibold">
                {fileName} - {parsedEcritures.length} écriture(s) détectée(s)
              </p>
            )}
          </div>
          <button
            type="button"
            disabled={parsedEcritures.length === 0 || isSimulating}
            onClick={handleSimuler}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition shadow-theme-xs"
          >
            {isSimulating ? "Simulation..." : "Lancer la Simulation (EF-074)"}
          </button>
        </div>

        {simulation && (
          <div className="space-y-3 rounded-lg border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900/40 dark:bg-blue-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 text-xs font-semibold">
                <span className="text-emerald-700 dark:text-emerald-300">
                  {simulation.ecrituresValides} écriture(s) valide(s)
                </span>
                <span className="text-rose-600">
                  {simulation.nombreAnomalies} anomalie(s)
                </span>
              </div>
              <button
                type="button"
                disabled={simulation.ecrituresValides === 0 || isApplying}
                onClick={handleAppliquer}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50 transition"
              >
                {isApplying ? "Application..." : "Valider et Appliquer l'Import"}
              </button>
            </div>

            <div className="max-h-56 overflow-y-auto rounded border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                  <tr>
                    <th className="px-3 py-1.5">Date</th>
                    <th className="px-3 py-1.5">Journal</th>
                    <th className="px-3 py-1.5">N° Origine</th>
                    <th className="px-3 py-1.5">Libellé</th>
                    <th className="px-3 py-1.5">Statut Simulation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {(simulation.apercu || []).map((a: any) => (
                    <tr key={a.index}>
                      <td className="px-3 py-1.5 font-mono">{a.dateEcriture}</td>
                      <td className="px-3 py-1.5 font-bold">{a.codeJournal}</td>
                      <td className="px-3 py-1.5 font-mono">{a.numEcritureOrigine || "Auto"}</td>
                      <td className="px-3 py-1.5 truncate max-w-xs">{a.libelle}</td>
                      <td className="px-3 py-1.5">
                        {a.anomalie ? (
                          <span className="text-rose-600 font-medium">{a.anomalie}</span>
                        ) : (
                          <span className="text-emerald-600 font-medium">Prête ({a.nbLignes} lignes)</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Historique Jobs */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-sm font-bold text-gray-900 dark:text-white mb-3">
          Historique des Jobs de Migration
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500 dark:border-gray-800">
                <th className="py-2 px-3">Date</th>
                <th className="py-2 px-3">Statut</th>
                <th className="py-2 px-3">Écritures</th>
                <th className="py-2 px-3">Anomalies</th>
                <th className="py-2 px-3">Type Exercice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-gray-400">
                    Aucun job de migration enregistré.
                  </td>
                </tr>
              ) : (
                jobs.map((j) => (
                  <tr key={j.id}>
                    <td className="py-2 px-3 font-mono">{new Date(j.lanceLe).toLocaleString("fr-FR")}</td>
                    <td className="py-2 px-3 font-semibold">{j.statut}</td>
                    <td className="py-2 px-3 font-mono">{j.nombreLignesTraitees || 0}</td>
                    <td className="py-2 px-3 font-mono text-rose-600">{j.nombreAnomalies || 0}</td>
                    <td className="py-2 px-3">{j.exerciceHistoriqueDeclare ? "Historique Clos" : "Exercice Ouvert"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
