"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Select2 } from "@/components/ui/Select2";
import { LoadingBlock, Spinner, useActionFeedback, useToast } from "@/shared/components/feedback";
import { rhApi } from "../services/rhApi.service";
import type {
  RhConnecteurEchange,
  RhJobImportExport,
  RhSimulateImportResult,
} from "../types/rh.types";

const TARGET_FIELDS = [
  { key: "matricule", label: "Matricule (auto si vide)" },
  { key: "nom", label: "Nom *" },
  { key: "prenoms", label: "Prénoms *" },
  { key: "emailProfessionnel", label: "Email professionnel" },
  { key: "telephone1", label: "Téléphone" },
  { key: "numeroCnss", label: "N° CNSS" },
  { key: "numeroIfu", label: "N° IFU" },
  { key: "sexe", label: "Sexe (HOMME/FEMME)" },
  { key: "dateEntreeEntreprise", label: "Date d'entrée (YYYY-MM-DD)" },
] as const;

type FieldKey = (typeof TARGET_FIELDS)[number]["key"];

const DEFAULT_GUESSES: Record<FieldKey, string[]> = {
  matricule: ["Matricule", "matricule", "Code"],
  nom: ["Nom", "nom", "NOM"],
  prenoms: ["Prenoms", "Prénoms", "prenoms", "Prenom"],
  emailProfessionnel: ["Email", "email", "emailProfessionnel", "Mail"],
  telephone1: ["Telephone", "Téléphone", "telephone1", "Tel"],
  numeroCnss: ["CNSS", "numeroCnss", "cnss"],
  numeroIfu: ["IFU", "numeroIfu", "ifu"],
  sexe: ["Sexe", "sexe", "Genre"],
  dateEntreeEntreprise: ["DateEntree", "dateEntreeEntreprise", "Date Embauche"],
};

interface EmployeImportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const EmployeImportSimulationModal: React.FC<EmployeImportDialogProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { runAction } = useActionFeedback();
  const toast = useToast();

  const [fileName, setFileName] = useState("");
  const [rawRows, setRawRows] = useState<Array<Record<string, any>>>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<FieldKey, string>>({
    matricule: "",
    nom: "",
    prenoms: "",
    emailProfessionnel: "",
    telephone1: "",
    numeroCnss: "",
    numeroIfu: "",
    sexe: "",
    dateEntreeEntreprise: "",
  });

  const [connecteurs, setConnecteurs] = useState<RhConnecteurEchange[]>([]);
  const [selectedConnecteurId, setSelectedConnecteurId] = useState("");
  const [templateName, setTemplateName] = useState("");

  const [simulating, setSimulating] = useState(false);
  const [simulation, setSimulation] = useState<RhSimulateImportResult | null>(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      rhApi.listConnecteurs().then(setConnecteurs).catch(() => setConnecteurs([]));
    } else {
      setFileName("");
      setRawRows([]);
      setHeaders([]);
      setSimulation(null);
      setSelectedConnecteurId("");
    }
  }, [isOpen]);

  const applyAutoMapping = (cols: string[], connector?: RhConnecteurEchange) => {
    const next: Record<FieldKey, string> = {
      matricule: "",
      nom: "",
      prenoms: "",
      emailProfessionnel: "",
      telephone1: "",
      numeroCnss: "",
      numeroIfu: "",
      sexe: "",
      dateEntreeEntreprise: "",
    };

    if (connector) {
      for (const m of connector.mappings) {
        const key = m.colonneCible as FieldKey;
        if (key in next && cols.includes(m.champExterne)) {
          next[key] = m.champExterne;
        }
      }
    }

    (Object.keys(DEFAULT_GUESSES) as FieldKey[]).forEach((field) => {
      if (!next[field]) {
        const match = DEFAULT_GUESSES[field].find((alias) => cols.includes(alias));
        if (match) next[field] = match;
      }
    });

    setMapping(next);
    setSimulation(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const buffer = await file.arrayBuffer();
    const XLSX = await import("xlsx");
    const wb = XLSX.read(buffer, { type: "array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws);
    if (rows.length === 0) {
      toast.warning("Fichier vide", "Aucune ligne détectée dans la première feuille.");
      return;
    }

    const detectedHeaders = Array.from(
      new Set(rows.flatMap((r) => Object.keys(r))),
    );
    setFileName(file.name);
    setRawRows(rows);
    setHeaders(detectedHeaders);
    const activeConnector = connecteurs.find((c) => c.id === selectedConnecteurId);
    applyAutoMapping(detectedHeaders, activeConnector);
  };

  const buildMappedRows = () =>
    rawRows.map((row) => ({
      matricule: mapping.matricule ? String(row[mapping.matricule] ?? "").trim() || undefined : undefined,
      nom: mapping.nom ? String(row[mapping.nom] ?? "").trim() : "",
      prenoms: mapping.prenoms ? String(row[mapping.prenoms] ?? "").trim() : "",
      emailProfessionnel: mapping.emailProfessionnel ? String(row[mapping.emailProfessionnel] ?? "").trim() || undefined : undefined,
      telephone1: mapping.telephone1 ? String(row[mapping.telephone1] ?? "").trim() || undefined : undefined,
      numeroCnss: mapping.numeroCnss ? String(row[mapping.numeroCnss] ?? "").trim() || undefined : undefined,
      numeroIfu: mapping.numeroIfu ? String(row[mapping.numeroIfu] ?? "").trim() || undefined : undefined,
      sexe: mapping.sexe ? String(row[mapping.sexe] ?? "").trim() || undefined : undefined,
      dateEntreeEntreprise: mapping.dateEntreeEntreprise ? String(row[mapping.dateEntreeEntreprise] ?? "").trim() || undefined : undefined,
    }));

  const handleSimulate = async () => {
    if (rawRows.length === 0) return;
    if (!mapping.nom || !mapping.prenoms) {
      toast.warning("Mapping incomplet", "Associez au moins les colonnes Nom et Prénoms.");
      return;
    }
    try {
      setSimulating(true);
      const res = await rhApi.simulateImportEmployesBatch(buildMappedRows());
      setSimulation(res);
    } catch (err: any) {
      toast.error("Erreur simulation", err?.message || "Impossible de simuler l'import.");
    } finally {
      setSimulating(false);
    }
  };

  const handleSaveTemplate = async () => {
    if (!templateName.trim()) {
      toast.warning("Nom requis", "Saisissez un libellé pour enregistrer ce gabarit de mapping.");
      return;
    }
    const mappings = (Object.entries(mapping) as Array<[FieldKey, string]>)
      .filter(([, col]) => Boolean(col))
      .map(([colonneCible, champExterne]) => ({
        champExterne,
        tableCible: "rh_employe",
        colonneCible,
        estObligatoire: colonneCible === "nom" || colonneCible === "prenoms",
      }));

    const code = templateName
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_")
      .slice(0, 32);

    try {
      const saved = await rhApi.saveConnecteur({
        code,
        libelle: templateName.trim(),
        typeConnecteur: fileName.endsWith(".csv") ? "CSV" : "XLSX",
        mappings,
      });
      setConnecteurs((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
      setSelectedConnecteurId(saved.id);
      setTemplateName("");
      toast.success("Gabarit sauvegardé", `Le mapping "${saved.libelle}" est réutilisable.`);
    } catch (err: any) {
      toast.error("Erreur sauvegarde", err?.message || "Impossible d'enregistrer le gabarit.");
    }
  };

  const handleConfirmImport = async () => {
    if (!simulation || simulation.valides === 0) return;
    const validRows = buildMappedRows().filter((_, idx) => simulation.preview[idx]?.valide);
    setImporting(true);
    try {
      await runAction({
        confirm: {
          title: `Importer ${validRows.length} salarié(s) valide(s) ?`,
          message:
            simulation.erreurs > 0
              ? `${simulation.erreurs} ligne(s) en anomalie seront ignorées pour préserver l'intégrité des dossiers.`
              : "Toutes les lignes simulées sont valides et vont être créées en base.",
          confirmLabel: "Confirmer l'importation",
          variant: "default",
        },
        loadingMessage: `Importation de ${validRows.length} fiche(s)...`,
        success: {
          title: "Importation exécutée",
          message: `${validRows.length} fiche(s) salarié ont été enregistrées et journalisées.`,
        },
        error: {
          title: "Erreur d'importation",
          message: "Impossible d'importer les fiches salariés.",
        },
        action: async () => {
          await rhApi.importEmployesBatch(validRows, fileName, selectedConnecteurId || undefined);
          onClose();
          onSuccess();
        },
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-4xl p-6">
      <div className="space-y-5 max-h-[82vh] overflow-y-auto pr-1">
        <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Importation Salariés - Mapping &amp; Simulation (EF-052 / EF-054)
          </h2>
          <p className="text-xs text-gray-500">
            Chargez un fichier Excel/CSV, associez les colonnes et lancez une simulation avant écriture en base.
          </p>
        </div>

        {/* Étape 1 : Fichier & Connecteur */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border border-gray-200 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-gray-800/30">
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              1. Fichier source (.xlsx, .xls, .csv)
            </label>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="block w-full text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-500 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-600 cursor-pointer"
            />
            {fileName && (
              <p className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                {fileName} - {rawRows.length} ligne(s) détectée(s)
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
              Gabarit de mapping réutilisable
            </label>
            <Select2
              value={selectedConnecteurId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedConnecteurId(id);
                const conn = connecteurs.find((c) => c.id === id);
                if (headers.length > 0) applyAutoMapping(headers, conn);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            >
              <option value="">-- Détection automatique par défaut --</option>
              {connecteurs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.libelle} ({c.typeConnecteur})
                </option>
              ))}
            </Select2>
          </div>
        </div>

        {/* Étape 2 : Mapping des colonnes */}
        {headers.length > 0 && (
          <div className="space-y-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                2. Correspondance des champs
              </h3>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="Nom du gabarit à sauvegarder..."
                  className="h-8 rounded-lg border border-gray-300 bg-white px-2.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleSaveTemplate}
                  className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  Sauvegarder gabarit
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {TARGET_FIELDS.map((f) => (
                <div key={f.key}>
                  <label className="block font-medium text-gray-600 dark:text-gray-400 mb-1">
                    {f.label}
                  </label>
                  <Select2
                    value={mapping[f.key]}
                    onChange={(e) => {
                      setMapping((prev) => ({ ...prev, [f.key]: e.target.value }));
                      setSimulation(null);
                    }}
                    className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="">-- Ignorer --</option>
                    {headers.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </Select2>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={simulating}
                onClick={handleSimulate}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 disabled:opacity-50 shadow-theme-xs"
              >
                {simulating && <Spinner size="xs" variant="white" />}
                <span>{simulating ? "Simulation..." : "Simuler & Contrôler l'intégrité"}</span>
              </button>
            </div>
          </div>
        )}

        {/* Étape 3 : Rapport de simulation */}
        {simulation && (
          <div className="space-y-3 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                3. Résultat de la simulation
              </h3>
              <div className="flex gap-2 text-xs font-semibold">
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                  Total : {simulation.total}
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                  Valides : {simulation.valides}
                </span>
                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                  Anomalies : {simulation.erreurs}
                </span>
              </div>
            </div>

            <div className="max-h-56 overflow-auto rounded-lg border border-gray-100 dark:border-gray-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 uppercase dark:bg-gray-800/60 dark:text-gray-400">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Matricule</th>
                    <th className="px-3 py-2">Nom &amp; Prénoms</th>
                    <th className="px-3 py-2">Contrôle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {simulation.preview.map((row) => (
                    <tr key={row.ligne} className={row.valide ? "" : "bg-rose-50/50 dark:bg-rose-950/20"}>
                      <td className="px-3 py-1.5 font-mono">{row.ligne}</td>
                      <td className="px-3 py-1.5 font-mono">{row.matricule}</td>
                      <td className="px-3 py-1.5 font-medium text-gray-900 dark:text-white">
                        {row.nom} {row.prenoms}
                      </td>
                      <td className="px-3 py-1.5">
                        {row.valide ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Valide</span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400 font-semibold">{row.erreur}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-gray-100 pt-3 dark:border-gray-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
          >
            Fermer
          </button>
          <button
            type="button"
            disabled={!simulation || simulation.valides === 0 || importing}
            onClick={handleConfirmImport}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {importing && <Spinner size="xs" variant="white" />}
            <span>
              Importer {simulation ? `${simulation.valides} ligne(s) valide(s)` : ""}
            </span>
          </button>
        </div>
      </div>
    </Modal>
  );
};

interface ImportJobsHistoryProps {
  isOpen: boolean;
  onClose: () => void;
}

export const EmployeImportJobsHistoryModal: React.FC<ImportJobsHistoryProps> = ({
  isOpen,
  onClose,
}) => {
  const [jobs, setJobs] = useState<RhJobImportExport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    rhApi
      .listImportExportJobs()
      .then(setJobs)
      .catch(() => setJobs([]))
      .finally(() => setLoading(false));
  }, [isOpen]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="max-w-4xl p-6">
      <div className="space-y-4">
        <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Historique des Imports &amp; Exports RH (EF-053)
          </h2>
          <p className="text-xs text-gray-500">
            Journal d&apos;exécution des transferts de masse et rapport détaillé des erreurs ligne par ligne.
          </p>
        </div>

        <div className="max-h-[62vh] overflow-auto rounded-xl border border-gray-200 dark:border-gray-800">
          <table className="w-full text-left text-xs text-gray-600 dark:text-gray-300">
            <thead className="bg-gray-50 uppercase text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Fichier / Connecteur</th>
                <th className="px-4 py-3 text-center">Lignes</th>
                <th className="px-4 py-3 text-center">Statut</th>
                <th className="px-4 py-3">Détail erreurs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center">
                    <LoadingBlock bare size="sm" label="Chargement en cours" />
                  </td>
                </tr>
              ) : jobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-400">
                    Aucun job d&apos;import ou d&apos;export enregistré pour le moment.
                  </td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {new Date(job.dateExecution).toLocaleString("fr-FR")}
                    </td>
                    <td className="px-4 py-2.5 font-semibold">{job.typeOperation}</td>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-gray-900 dark:text-white">
                        {job.nomFichier || "-"}
                      </div>
                      {job.connecteur && (
                        <div className="text-[11px] text-gray-400">
                          Gabarit : {job.connecteur.libelle}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center font-mono">
                      {job.nombreSucces}/{job.nombreLignesTraitees}
                      {job.nombreErreurs > 0 && (
                        <span className="ml-1 text-rose-600">({job.nombreErreurs} err.)</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          job.statut === "SUCCES"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                            : job.statut === "SUCCES_PARTIEL"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                            : "bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
                        }`}
                      >
                        {job.statut}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 max-w-xs">
                      {Array.isArray(job.rapportErreursJson) && job.rapportErreursJson.length > 0 ? (
                        <div className="space-y-0.5 text-[11px] text-rose-600 dark:text-rose-400">
                          {job.rapportErreursJson.slice(0, 3).map((er, i) => (
                            <div key={i}>
                              L.{er.ligne} : {er.erreur}
                            </div>
                          ))}
                          {job.rapportErreursJson.length > 3 && (
                            <div className="text-gray-400">
                              +{job.rapportErreursJson.length - 3} autre(s)...
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end border-t border-gray-100 pt-3 dark:border-gray-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
          >
            Fermer
          </button>
        </div>
      </div>
    </Modal>
  );
};
