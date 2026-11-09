"use client";

import React, { useRef, useState } from "react";
import * as XLSX from "xlsx";
import { useActionFeedback } from "@/shared/components/feedback";
import { comptabiliteApi } from "../services/comptabiliteApi.service";

interface ImportPlanComptableModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ParsedCompteRow {
  ligne: number;
  numeroCompte: string;
  libelle: string;
  classe: number;
  actif: boolean;
  valide: boolean;
  erreur?: string;
}

export const ImportPlanComptableModal: React.FC<ImportPlanComptableModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { showResult } = useActionFeedback();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>("");
  const [parsedRows, setParsedRows] = useState<ParsedCompteRow[]>([]);
  const [ecraserExistant, setEcraserExistant] = useState<boolean>(true);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!isOpen) return null;

  // ---------------- TÉLÉCHARGEMENT DU MODÈLE TYPE ----------------

  const downloadSampleTemplate = (format: "xlsx" | "csv") => {
    const sampleData = [
      {
        "Numéro de Compte": "101100",
        "Intitulé du Compte": "Capital souscrit non appelé",
        "Classe": 1,
        "Actif (OUI/NON)": "OUI",
      },
      {
        "Numéro de Compte": "211000",
        "Intitulé du Compte": "Frais de développement",
        "Classe": 2,
        "Actif (OUI/NON)": "OUI",
      },
      {
        "Numéro de Compte": "311000",
        "Intitulé du Compte": "Marchandises A",
        "Classe": 3,
        "Actif (OUI/NON)": "OUI",
      },
      {
        "Numéro de Compte": "411100",
        "Intitulé du Compte": "Clients - Ventes locales",
        "Classe": 4,
        "Actif (OUI/NON)": "OUI",
      },
      {
        "Numéro de Compte": "401100",
        "Intitulé du Compte": "Fournisseurs d'exploitation",
        "Classe": 4,
        "Actif (OUI/NON)": "OUI",
      },
      {
        "Numéro de Compte": "521100",
        "Intitulé du Compte": "Banque Nationale (Compte courant principal)",
        "Classe": 5,
        "Actif (OUI/NON)": "OUI",
      },
      {
        "Numéro de Compte": "601100",
        "Intitulé du Compte": "Achats de marchandises",
        "Classe": 6,
        "Actif (OUI/NON)": "OUI",
      },
      {
        "Numéro de Compte": "701100",
        "Intitulé du Compte": "Ventes de marchandises",
        "Classe": 7,
        "Actif (OUI/NON)": "OUI",
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Plan_Comptable");

    const exportFileName = `modele_import_plan_comptable.${format}`;
    XLSX.writeFile(wb, exportFileName, { bookType: format === "csv" ? "csv" : "xlsx" });
  };

  // ---------------- LECTURE DU FICHIER EXCEL / CSV ----------------

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setIsProcessing(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = event.target?.result;
        const workbook = XLSX.read(data, { type: "binary" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(sheet, { defval: "" });

        if (!rawJson || rawJson.length === 0) {
          showResult({
            variant: "error",
            title: "Fichier vide",
            message: "Le fichier importé ne contient aucune ligne de données.",
          });
          setParsedRows([]);
          setIsProcessing(false);
          return;
        }

        const rows: ParsedCompteRow[] = [];

        rawJson.forEach((raw, idx) => {
          const ligneNum = idx + 2; // +2 car ligne 1 = en-têtes

          // Détection intelligente des colonnes selon les en-têtes usuels
          let rawCompte = "";
          let rawLibelle = "";
          let rawClasse: any = "";
          let rawActif: any = "";

          for (const key of Object.keys(raw)) {
            const cleanKey = key.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

            if (
              cleanKey.includes("compte") ||
              cleanKey.includes("numero") ||
              cleanKey === "code" ||
              cleanKey === "n_compte" ||
              cleanKey === "num"
            ) {
              if (!rawCompte || cleanKey.includes("numero") || cleanKey.includes("compte")) {
                rawCompte = String(raw[key] ?? "").trim();
              }
            }

            if (
              cleanKey.includes("libelle") ||
              cleanKey.includes("intitule") ||
              cleanKey.includes("nom") ||
              cleanKey.includes("description") ||
              cleanKey.includes("designation")
            ) {
              rawLibelle = String(raw[key] ?? "").trim();
            }

            if (cleanKey.includes("classe")) {
              rawClasse = raw[key];
            }

            if (cleanKey.includes("actif") || cleanKey.includes("statut")) {
              rawActif = raw[key];
            }
          }

          // Si pas trouvé par nom de clé, fallback sur les 2 premières colonnes
          if (!rawCompte && !rawLibelle) {
            const vals = Object.values(raw).map((v) => String(v ?? "").trim());
            if (vals[0]) rawCompte = vals[0];
            if (vals[1]) rawLibelle = vals[1];
          }

          const numeroNettoye = rawCompte.replace(/[\s.-]/g, "");
          const premierCaractere = parseInt(numeroNettoye.charAt(0), 10);
          const classeCalculee =
            parseInt(String(rawClasse), 10) ||
            (!isNaN(premierCaractere) && premierCaractere >= 1 && premierCaractere <= 9
              ? premierCaractere
              : 1);

          let actifBool = true;
          if (rawActif !== "") {
            const strActif = String(rawActif).trim().toLowerCase();
            if (strActif === "non" || strActif === "false" || strActif === "0" || strActif === "desactive" || strActif === "inactif") {
              actifBool = false;
            }
          }

          // Validation
          let erreur: string | undefined;
          let valide = true;

          if (!numeroNettoye) {
            valide = false;
            erreur = "Numéro de compte manquant";
          } else if (numeroNettoye.length < 2) {
            valide = false;
            erreur = "Numéro trop court (min. 2 caractères)";
          } else if (classeCalculee !== 4 && !/^\d+$/.test(numeroNettoye)) {
            valide = false;
            erreur = "Seuls les comptes de classe 4 peuvent comporter des lettres (Règle EF-002 AUDCIF)";
          } else if (!rawLibelle) {
            valide = false;
            erreur = "Intitulé / libellé obligatoire";
          }

          rows.push({
            ligne: ligneNum,
            numeroCompte: numeroNettoye,
            libelle: rawLibelle,
            classe: classeCalculee,
            actif: actifBool,
            valide,
            erreur,
          });
        });

        setParsedRows(rows);
      } catch (err: any) {
        console.error("Erreur parsing fichier Excel:", err);
        showResult({
          variant: "error",
          title: "Lecture impossible",
          message: err.message || "Impossible d'analyser le fichier. Vérifiez le format (Excel .xlsx, .xls ou .csv).",
        });
      } finally {
        setIsProcessing(false);
      }
    };

    reader.readAsBinaryString(file);
  };

  // ---------------- ENVOI AU BACKEND ----------------

  const handleImporter = async () => {
    const lignesValides = parsedRows.filter((r) => r.valide);
    if (lignesValides.length === 0) {
      showResult({
        variant: "brand",
        title: "Aucune ligne valide",
        message: "Corrigez les erreurs avant d'importer le plan comptable.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        ecraserExistant,
        comptes: lignesValides.map((r) => ({
          numeroCompte: r.numeroCompte,
          libelle: r.libelle,
          classe: r.classe,
          actif: r.actif,
        })),
      };

      const result = await comptabiliteApi.importPlanComptable(payload);

      showResult({
        variant: "success",
        title: "Importation réussie !",
        message: result.message || `${result.crees} compte(s) créé(s), ${result.misAJour} mis à jour.`,
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error("Erreur import plan comptable:", err);
      showResult({
        variant: "error",
        title: "Échec de l'importation",
        message: err.message || "Une erreur est survenue lors de l'enregistrement des comptes.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const nbValides = parsedRows.filter((r) => r.valide).length;
  const nbInvalides = parsedRows.length - nbValides;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl dark:bg-gray-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Importer un Plan Comptable (Excel / CSV)
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Chargez le plan comptable spécifique de votre entreprise aux normes SYSCOHADA.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Étape 1 : Téléchargement du modèle type */}
          <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4 dark:border-blue-900/30 dark:bg-blue-950/20">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-blue-900 dark:text-blue-200">
                  Besoin du modèle type prêt à l'emploi ?
                </p>
                <p className="text-xs text-blue-700 dark:text-blue-300">
                  Téléchargez notre fichier modèle avec les colonnes attendues (Numéro, Intitulé, Classe, Actif).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadSampleTemplate("xlsx")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 shadow-sm transition hover:bg-blue-50 dark:border-blue-800 dark:bg-gray-800 dark:text-blue-300"
                >
                  <svg className="h-3.5 w-3.5 text-emerald-600" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                  Modèle Excel (.xlsx)
                </button>
                <button
                  type="button"
                  onClick={() => downloadSampleTemplate("csv")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 shadow-sm transition hover:bg-blue-50 dark:border-blue-800 dark:bg-gray-800 dark:text-blue-300"
                >
                  Modèle CSV (.csv)
                </button>
              </div>
            </div>
          </div>

          {/* Étape 2 : Zone de dépôt de fichier */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50/50 p-8 text-center transition hover:border-blue-500 hover:bg-blue-50/30 dark:border-gray-700 dark:bg-gray-800/40"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>
            <p className="mt-3 text-sm font-semibold text-gray-800 dark:text-gray-200">
              {fileName ? fileName : "Cliquez ou glissez-déposez votre fichier Excel ou CSV"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Formats acceptés : .xlsx, .xls, .csv (séparateur virgule ou point-virgule)
            </p>
          </div>

          {/* Étape 3 : Aperçu des lignes & Statistiques */}
          {parsedRows.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                    {nbValides} compte(s) prêt(s) à importer
                  </span>
                  {nbInvalides > 0 && (
                    <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800 dark:bg-rose-900/30 dark:text-rose-300">
                      {nbInvalides} ligne(s) ignorée(s) ou en erreur
                    </span>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={ecraserExistant}
                    onChange={(e) => setEcraserExistant(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  Mettre à jour l'intitulé si le compte existe déjà
                </label>
              </div>

              {/* Table Preview */}
              <div className="max-h-60 overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-800">
                <table className="min-w-full divide-y divide-gray-200 text-left text-xs dark:divide-gray-800">
                  <thead className="sticky top-0 bg-gray-50 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                    <tr>
                      <th className="px-3 py-2">Ligne</th>
                      <th className="px-3 py-2">N° Compte</th>
                      <th className="px-3 py-2">Intitulé</th>
                      <th className="px-3 py-2">Classe</th>
                      <th className="px-3 py-2">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white dark:divide-gray-800/60 dark:bg-gray-900">
                    {parsedRows.slice(0, 100).map((r, i) => (
                      <tr key={i} className={!r.valide ? "bg-rose-50/50 dark:bg-rose-950/20" : ""}>
                        <td className="px-3 py-1.5 text-gray-400 font-mono">{r.ligne}</td>
                        <td className="px-3 py-1.5 font-bold font-mono text-gray-900 dark:text-white">
                          {r.numeroCompte || "—"}
                        </td>
                        <td className="px-3 py-1.5 text-gray-800 dark:text-gray-200">
                          {r.libelle || "—"}
                        </td>
                        <td className="px-3 py-1.5">
                          <span className="rounded bg-gray-100 px-1.5 py-0.5 font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                            Classe {r.classe}
                          </span>
                        </td>
                        <td className="px-3 py-1.5">
                          {r.valide ? (
                            <span className="text-emerald-600 font-medium dark:text-emerald-400">
                              Valide
                            </span>
                          ) : (
                            <span className="text-rose-600 font-medium" title={r.erreur}>
                              {r.erreur}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {parsedRows.length > 100 && (
                <p className="text-xs text-gray-500 italic text-center">
                  Affichage des 100 premières lignes sur {parsedRows.length} au total.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-gray-100 px-6 py-4 dark:border-gray-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={parsedRows.length === 0 || nbValides === 0 || isSubmitting || isProcessing}
            onClick={handleImporter}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-blue-500 transition disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <svg className="h-4 w-4 animate-spin text-white" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Importation en cours...
              </>
            ) : (
              <>Importer {nbValides > 0 ? `${nbValides} compte(s)` : ""}</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
