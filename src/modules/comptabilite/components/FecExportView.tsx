"use client";

import React, { useEffect, useState } from "react";
import { useActionFeedback, useActionFeedbackStore } from "@/shared/components/feedback";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import type { ComptaExercice, ComptaFecExport } from "../types/comptabilite.types";
import { DocumentArrowDownIcon, EyeIcon } from "./ComptaIcons";
import { Select2 } from "@/components/ui/Select2";
import { useAuthStore } from "@/modules/auth/store/authStore";
import {
  resolveDefaultExercice,
  setStoredActiveExerciceId,
} from "../utils/activeExercice";

export const FecExportView: React.FC = () => {
  const { showResult } = useActionFeedback();
  const tenantId = useAuthStore((s) => s.user?.tenantId);
  const [exercices, setExercices] = useState<ComptaExercice[]>([]);
  const [selectedExercice, setSelectedExercice] = useState<string>("");
  const [format, setFormat] = useState<"CSV" | "TXT_TAB" | "TXT_PIPE">("CSV");
  const [motif, setMotif] = useState<"A_LA_DEMANDE" | "ARCHIVAGE" | "CONTROLE_FISCAL">("A_LA_DEMANDE");
  const [historique, setHistorique] = useState<ComptaFecExport[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [detailExport, setDetailExport] = useState<ComptaFecExport | null>(null);
  const [previewFec, setPreviewFec] = useState<{
    nomFichier: string;
    nombreLignes: number;
    empreinteSha256: string;
    fileContent: string;
    formatLabel: string;
  } | null>(null);

  useEffect(() => {
    comptabiliteApi
      .getExercices()
      .then((exs) => {
        setExercices(exs);
        const courant = resolveDefaultExercice(exs, tenantId);
        if (courant) {
          setSelectedExercice(courant.id);
          chargerHistorique(courant.id);
        }
      })
      .catch((err) => {
        console.warn("Erreur chargement exercices comptables:", err instanceof Error ? err.message : String(err));
        showResult({
          variant: "error",
          title: "Chargement impossible",
          message:
            err?.message ||
            "Impossible de charger les exercices comptables.",
        });
      });
  }, []);

  const chargerHistorique = async (exId?: string) => {
    try {
      const data = await comptabiliteApi.getHistoriqueFec(exId);
      setHistorique(data);
    } catch (err: any) {
      const msg = err?.message || "Impossible de charger l'historique des exports FEC.";
      console.warn("Erreur chargement historique FEC:", msg);
      showResult({
        variant: "error",
        title: "Chargement impossible",
        message: msg,
      });
    }
  };

  const triggerFecDownload = (fileContent: string, nomFichier: string) => {
    const mime = nomFichier.endsWith(".csv")
      ? "text/csv;charset=utf-8"
      : "text/plain;charset=utf-8";
    const blob = new Blob([fileContent], { type: mime });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nomFichier;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const handleGenererFec = async () => {
    if (!selectedExercice) return;
    setIsExporting(true);
    useActionFeedbackStore
      .getState()
      .startLoading("Génération et scellement du fichier FEC en cours...");
    try {
      const res = await comptabiliteApi.genererFec({
        exerciceId: selectedExercice,
        format,
        motifGeneration: motif,
      });

      const formatLabel =
        format === "TXT_TAB"
          ? "Texte tabulé (\\t)"
          : format === "TXT_PIPE"
            ? "Texte délimité par barre verticale (|)"
            : "CSV standard (;)";

      await chargerHistorique(selectedExercice);
      useActionFeedbackStore.getState().stopLoading();

      // Ouvrir l'aperçu obligatoire avant téléchargement
      setPreviewFec({
        nomFichier: res.nomFichier,
        nombreLignes: res.nombreLignes,
        empreinteSha256: res.empreinteSha256,
        fileContent: res.fileContent,
        formatLabel,
      });
    } catch (err: any) {
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Erreur génération FEC",
        message: err.message || "Erreur lors de la génération du fichier FEC.",
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Export FEC (Arrêté N°1085/MEF/CAB/SGM/DGI/DLC)
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Fichier des Écritures Comptables dématérialisé pour la Direction Générale des Impôts (Bénin / UEMOA).
          </p>
        </div>
      </div>

      {/* Generation Card */}
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <h2 className="text-base font-bold text-gray-900 dark:text-white pb-3 border-b border-gray-100 dark:border-gray-800">
          Paramètres de l'Export Légal
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              Exercice Comptable
            </label>
            <Select2
              value={selectedExercice}
              onChange={(e) => {
                setSelectedExercice(e.target.value);
                setStoredActiveExerciceId(e.target.value, tenantId);
                chargerHistorique(e.target.value);
              }}
              className="mt-1 w-full rounded-lg border border-gray-300 p-2.5 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              {exercices.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  Exercice {ex.annee} ({ex.statut})
                </option>
              ))}
            </Select2>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              Format de Délimitation
            </label>
            <Select2
              value={format}
              onChange={(e: any) => setFormat(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 p-2.5 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="CSV">CSV standard (Séparateur point-virgule ';')</option>
              <option value="TXT_TAB">Texte tabulé (Séparateur tabulation '\t')</option>
              <option value="TXT_PIPE">Texte délimité par barre verticale '|'</option>
            </Select2>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              Motif de l'Export
            </label>
            <Select2
              value={motif}
              onChange={(e: any) => setMotif(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 p-2.5 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="A_LA_DEMANDE">À la demande / Contrôle interne</option>
              <option value="CONTROLE_FISCAL">Contrôle fiscal officiel DGI</option>
              <option value="ARCHIVAGE">Archivage annuel légal</option>
            </Select2>
          </div>
        </div>

        {/* Legal Checklist notice */}
        <div className="mt-6 rounded-lg bg-blue-50/50 p-4 border border-blue-200 dark:border-blue-900/40 dark:bg-blue-950/20 text-xs text-blue-950 dark:text-blue-300">
          <p className="font-bold">Normes de conformité Arrêté N°1085 :</p>
          <ul className="mt-1 list-disc list-inside space-y-1 text-[11px] text-gray-600 dark:text-gray-400">
            <li>18 champs obligatoires ordonnés (JournalCode à Idevise)</li>
            <li>Seules les écritures au statut validé sont intégrées</li>
            <li>Continuité séquentielle stricte de la numérotation des écritures</li>
            <li>Calcul automatique de l'empreinte d'intégrité cryptographique SHA-256</li>
            <li>Nommage légal : FEC_IFU_AAAAMMJJ.txt</li>
          </ul>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={handleGenererFec}
            disabled={isExporting || !selectedExercice}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 disabled:opacity-50 justify-center transition"
          >
            <DocumentArrowDownIcon className="w-4 h-4" />
            {isExporting ? "Génération & Scellement..." : "Générer et Télécharger le FEC"}
          </button>
        </div>
      </div>

      {/* Historique des exports */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="border-b border-gray-200 bg-gray-50/75 p-4 font-bold text-xs uppercase tracking-wider text-gray-600 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
          Historique des Exports et Scellements FEC
        </div>
        <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-100 text-gray-500 dark:border-gray-800">
              <th className="py-2.5 px-4">Date Génération</th>
              <th className="py-2.5 px-4">Nom de Fichier</th>
              <th className="py-2.5 px-4">Format</th>
              <th className="py-2.5 px-4">Lignes</th>
              <th className="py-2.5 px-4">Motif</th>
              <th className="py-2.5 px-4">Empreinte SHA-256</th>
              <th className="py-2.5 px-4 text-center">Scellé</th>
              <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {historique.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-gray-400">
                  Aucun export FEC archivé pour cet exercice.
                </td>
              </tr>
            ) : (
              historique.map((h) => (
                <tr key={h.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30">
                  <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                    {new Date(h.genereLe).toLocaleString("fr-FR")}
                  </td>
                  <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                    {h.nomFichier}
                  </td>
                  <td className="py-3 px-4">
                    <span className="rounded bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {h.format}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono font-medium text-gray-800 dark:text-gray-200">
                    {h.nombreLignes}
                  </td>
                  <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                    {h.motifGeneration}
                  </td>
                  <td className="py-3 px-4 font-mono text-[10px] text-gray-500 max-w-xs truncate" title={h.empreinteSha256}>
                    {h.empreinteSha256}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                        h.scelle
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                      }`}
                    >
                      {h.scelle ? "Scellé (Archivé)" : "Non scellé"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setDetailExport(h)}
                      title="Consulter les détails du scellement et de l'archive FEC"
                      aria-label="Détail"
                      className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 hover:text-gray-900 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition shadow-theme-xs"
                    ><EyeIcon className="w-3.5 h-3.5" /> <span>Détails</span></button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>

      {/* Modal Détail Export FEC */}
      {detailExport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl dark:bg-gray-900">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4 dark:border-gray-800">
              <div>
                <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                  EXPORT FEC OFFICIEL
                </span>
                <h2 className="text-base font-bold text-gray-900 dark:text-white">
                  {detailExport.nomFichier}
                </h2>
              </div>
              <button
                onClick={() => setDetailExport(null)}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                  <span className="text-gray-500">Date de génération</span>
                  <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                    {new Date(detailExport.genereLe).toLocaleString("fr-FR")}
                  </p>
                </div>
                <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                  <span className="text-gray-500">Nombre d'écritures</span>
                  <p className="mt-1 font-mono font-bold text-gray-900 dark:text-white">
                    {detailExport.nombreLignes} lignes
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                  <span className="text-gray-500">Format & Délimiteur</span>
                  <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                    {detailExport.format}
                  </p>
                </div>
                <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                  <span className="text-gray-500">Motif réglementaire</span>
                  <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                    {detailExport.motifGeneration}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
                <span className="text-gray-500">Empreinte Cryptographique d'Intégrité (SHA-256)</span>
                <p className="mt-1 font-mono text-[11px] text-gray-900 break-all select-all dark:text-gray-100">
                  {detailExport.empreinteSha256}
                </p>
              </div>

              <div className="rounded-lg bg-emerald-50/60 p-3 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-300">
                <span className="font-bold">Garantie d'Intangibilité (Arrêté N°1085) :</span>
                <p className="mt-1 text-[11px]">
                  Fichier normalisé conforme à la nomenclature DGI Bénin / UEMOA. L'empreinte SHA-256 garantit qu'aucune ligne comptable n'a été altérée ou insérée a posteriori.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setDetailExport(null)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-100 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 transition"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Aperçu obligatoire avant téléchargement FEC */}
      {previewFec && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-xl bg-white shadow-2xl dark:bg-gray-900 border border-gray-200 dark:border-gray-800 overflow-hidden">
            <div className="flex items-start justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40">
              <div>
                <span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-400">
                  APERÇU AVANT TÉLÉCHARGEMENT - FEC OFFICIEL
                </span>
                <h2 className="text-base font-bold text-gray-900 dark:text-white mt-0.5">
                  {previewFec.nomFichier}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {previewFec.nombreLignes} ligne(s) • Format : {previewFec.formatLabel} • SHA-256 : {previewFec.empreinteSha256?.substring(0, 24)}...
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewFec(null)}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5 space-y-3 text-xs">
              <div className="text-gray-600 dark:text-gray-400">
                Aperçu des 25 premières lignes du fichier généré (18 colonnes réglementaires Arrêté N°1085) :
              </div>
              <pre className="rounded-lg border border-gray-200 bg-gray-950 p-4 text-[11px] leading-relaxed text-emerald-300 overflow-x-auto font-mono">
                {previewFec.fileContent.split(/\r?\n/).slice(0, 26).join("\n")}
                {previewFec.fileContent.split(/\r?\n/).length > 26
                  ? `\n... (${previewFec.fileContent.split(/\r?\n/).length - 26} lignes supplémentaires)`
                  : ""}
              </pre>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-100 px-6 py-3.5 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40">
              <button
                type="button"
                onClick={() => setPreviewFec(null)}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerFecDownload(previewFec.fileContent, previewFec.nomFichier);
                  showResult({
                    variant: "success",
                    title: "Fichier FEC téléchargé",
                    message: `${previewFec.nomFichier} (${previewFec.nombreLignes} lignes) a été téléchargé.\nEmpreinte SHA-256 : ${previewFec.empreinteSha256?.substring(0, 32)}...`,
                  });
                  setPreviewFec(null);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 transition"
              >
                <DocumentArrowDownIcon className="w-4 h-4" />
                Confirmer et télécharger le FEC
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
