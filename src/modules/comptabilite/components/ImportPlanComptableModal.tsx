"use client";

import React, { useRef, useState } from "react";
import { Spinner, useActionFeedback, useActionFeedbackStore } from "@/shared/components/feedback";
import { comptabiliteApi } from "../services/comptabiliteApi.service";

interface ImportPlanComptableModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void | Promise<void>;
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
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(true);

  if (!isOpen) return null;

  const handleClose = () => {
    setFileName("");
    setParsedRows([]);
    setIsDragging(false);
    setShowGuide(true);
    onClose();
  };

  // ---------------- TÉLÉCHARGEMENT DU MODÈLE TYPE ----------------

  const downloadSampleTemplate = async (format: "xlsx" | "csv") => {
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

    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Plan_Comptable");

    const exportFileName = `modele_import_plan_comptable.${format}`;
    XLSX.writeFile(wb, exportFileName, { bookType: format === "csv" ? "csv" : "xlsx" });
  };

  // ---------------- LECTURE DU FICHIER EXCEL / CSV ----------------

  const normalizeHeaderText = (value: unknown): string =>
    String(value ?? "")
      .replace(/^\uFEFF/, "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const classifyHeader = (
    value: unknown,
  ): "numero" | "libelle" | "classe" | "actif" | null => {
    const clean = normalizeHeaderText(value);
    if (!clean || clean.length > 35 || /^\d+$/.test(clean)) return null;

    // Priorité aux intitulés pour éviter que "Intitulé du Compte" ou "Nom du compte" ne soit pris pour le numéro
    if (
      clean.includes("libelle") ||
      clean.includes("intitule") ||
      clean.includes("designation") ||
      clean.includes("description") ||
      clean.includes("label") ||
      clean === "nom" ||
      clean === "nom compte" ||
      clean === "nom du compte"
    ) {
      return "libelle";
    }

    if (
      clean === "compte" ||
      clean === "code" ||
      clean === "code compte" ||
      clean === "no compte" ||
      clean === "numero" ||
      clean === "num" ||
      clean.includes("numero") ||
      clean.includes("n°") ||
      /\bnum\b/.test(clean) ||
      clean.includes("racine") ||
      clean.includes("account")
    ) {
      return "numero";
    }

    if (clean === "classe" || clean === "cl" || clean === "classe syscohada") {
      return "classe";
    }

    if (clean === "actif" || clean === "statut" || clean === "etat" || clean.startsWith("actif (")) {
      return "actif";
    }

    return null;
  };

  const processFile = (file: File) => {
    setFileName(file.name);
    setIsProcessing(true);

    const isCsv = file.name.toLowerCase().endsWith(".csv");
    const reader = new FileReader();

    reader.onload = async (event) => {
      try {
        const XLSX = await import("xlsx");
        const result = event.target?.result;
        const workbook = isCsv
          ? XLSX.read(String(result ?? "").replace(/^\uFEFF/, ""), { type: "string" })
          : XLSX.read(result, { type: "array" });

        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const matrix = XLSX.utils.sheet_to_json<any[]>(sheet, {
          header: 1,
          defval: "",
        });

        if (!matrix || matrix.length === 0) {
          showResult({
            variant: "error",
            title: "Fichier vide",
            message: "Le fichier importé ne contient aucune ligne de données.",
          });
          setParsedRows([]);
          return;
        }

        // Détecter automatiquement la ligne d'en-tête dans les 15 premières lignes (exige numéro ET libellé)
        let headerRowIdx = -1;
        let colNumero = -1;
        let colLibelle = -1;
        let colClasse = -1;
        let colActif = -1;

        const maxScan = Math.min(matrix.length, 15);
        for (let r = 0; r < maxScan; r++) {
          const row = matrix[r] || [];
          let foundNum = -1;
          let foundLib = -1;
          let foundCls = -1;
          let foundAct = -1;

          row.forEach((cell, cIdx) => {
            const kind = classifyHeader(cell);
            if (kind === "numero" && foundNum === -1) foundNum = cIdx;
            else if (kind === "libelle" && foundLib === -1) foundLib = cIdx;
            else if (kind === "classe" && foundCls === -1) foundCls = cIdx;
            else if (kind === "actif" && foundAct === -1) foundAct = cIdx;
          });

          if (foundNum !== -1 && foundLib !== -1) {
            headerRowIdx = r;
            colNumero = foundNum;
            colLibelle = foundLib;
            colClasse = foundCls;
            colActif = foundAct;
            break;
          }
        }

        const dataStartRow = headerRowIdx !== -1 ? headerRowIdx + 1 : 0;
        if (headerRowIdx === -1) {
          // Fichier sans ligne d'en-tête (ex: PLAN SYSCOHADA.XLS) : inférence par contenu
          const sampleRows = matrix
            .slice(0, maxScan)
            .filter((r) => Array.isArray(r) && r.some((c) => String(c ?? "").trim() !== ""));
          const colCount = sampleRows.reduce((m, r) => Math.max(m, r.length), 0);
          let bestNumCol = 0;
          let bestNumScore = -1;
          for (let c = 0; c < colCount; c++) {
            let numScore = 0;
            for (const row of sampleRows) {
              const val = String(row[c] ?? "")
                .trim()
                .replace(/\.0+$/, "")
                .replace(/[\s.-]/g, "");
              if (/^\d{2,13}$/.test(val) || /^4[0-9A-Za-z]{1,12}$/.test(val)) {
                numScore++;
              }
            }
            if (numScore > bestNumScore) {
              bestNumScore = numScore;
              bestNumCol = c;
            }
          }
          colNumero = bestNumCol;
          let bestLibCol = colNumero === 0 ? 1 : 0;
          let bestLibLen = -1;
          for (let c = 0; c < colCount; c++) {
            if (c === colNumero) continue;
            const totalLen = sampleRows.reduce(
              (s, row) => s + String(row[c] ?? "").trim().length,
              0,
            );
            if (totalLen > bestLibLen) {
              bestLibLen = totalLen;
              bestLibCol = c;
            }
          }
          colLibelle = bestLibCol;
          colClasse = -1;
          colActif = -1;
        }

        const rows: ParsedCompteRow[] = [];

        for (let r = dataStartRow; r < matrix.length; r++) {
          const row = matrix[r] || [];
          const hasContent = row.some((c) => String(c ?? "").trim() !== "");
          if (!hasContent) continue;

          const ligneNum = r + 1;
          let rawCompte = String(row[colNumero] ?? "").trim();
          let rawLibelle = String(row[colLibelle] ?? "").trim();
          const rawClasse = colClasse >= 0 ? row[colClasse] : "";
          const rawActif = colActif >= 0 ? row[colActif] : "";

          // Cas où numéro et intitulé sont dans la même cellule ("411000 - Clients")
          if (!rawLibelle && /^([0-9]{2,13}|4[0-9A-Za-z]{1,12})\s*[-–:]\s*(.+)$/.test(rawCompte)) {
            const m = rawCompte.match(/^([0-9]{2,13}|4[0-9A-Za-z]{1,12})\s*[-–:]\s*(.+)$/);
            if (m) {
              rawCompte = m[1].trim();
              rawLibelle = m[2].trim();
            }
          }

          // Nettoyage intelligent du numéro de compte (gestion des zéros décimaux Excel .0 / .00)
          const rawCompteClean = rawCompte.replace(/\.0+$/, "");
          const numeroNettoye = rawCompteClean.replace(/[\s.-]/g, "").toUpperCase();
          const libelleNettoye =
            rawLibelle.length > 255 ? rawLibelle.substring(0, 255) : rawLibelle;

          const premierCaractere = parseInt(numeroNettoye.charAt(0), 10);
          const classeExtraite = parseInt(
            String(rawClasse ?? "").replace(/\D+/g, ""),
            10,
          );
          const classeCalculee =
            !isNaN(classeExtraite) && classeExtraite >= 1 && classeExtraite <= 9
              ? classeExtraite
              : !isNaN(premierCaractere) && premierCaractere >= 1 && premierCaractere <= 9
                ? premierCaractere
                : 1;

          let actifBool = true;
          if (rawActif !== "" && rawActif !== null && rawActif !== undefined) {
            const strActif = normalizeHeaderText(rawActif);
            if (
              strActif === "non" ||
              strActif === "false" ||
              strActif === "0" ||
              strActif === "desactive" ||
              strActif === "inactif" ||
              strActif === "no"
            ) {
              actifBool = false;
            }
          }

          let erreur: string | undefined;
          let valide = true;

          if (!numeroNettoye) {
            valide = false;
            erreur = "Numéro de compte manquant";
          } else if (numeroNettoye.length < 2) {
            valide = false;
            erreur = "Numéro trop court (min. 2 caractères)";
          } else if (numeroNettoye.length > 13) {
            valide = false;
            erreur = `Numéro trop long (${numeroNettoye.length} car., max. 13 autorisés)`;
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
            libelle: libelleNettoye,
            classe: classeCalculee,
            actif: actifBool,
            valide,
            erreur,
          });
        }

        if (rows.length === 0) {
          showResult({
            variant: "error",
            title: "Aucune donnée détectée",
            message:
              "Aucune ligne exploitable n'a été trouvée sous l'en-tête. Vérifiez la disposition des colonnes.",
          });
        } else {
          setShowGuide(false);
        }

        setParsedRows(rows);
      } catch (err: any) {
        console.warn("Erreur parsing fichier Excel:", err instanceof Error ? err.message : String(err));
        showResult({
          variant: "error",
          title: "Lecture impossible",
          message:
            err?.message ||
            "Impossible d'analyser le fichier. Vérifiez le format (Excel .xlsx, .xls ou .csv).",
        });
      } finally {
        setIsProcessing(false);
      }
    };

    reader.onerror = () => {
      setIsProcessing(false);
      showResult({
        variant: "error",
        title: "Lecture impossible",
        message: "Impossible de lire le fichier sélectionné.",
      });
    };

    if (isCsv) {
      reader.readAsText(file, "UTF-8");
    } else {
      reader.readAsArrayBuffer(file);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    processFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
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
    useActionFeedbackStore
      .getState()
      .startLoading(`Importation de ${lignesValides.length} compte(s) en cours...`);
    try {
      const CHUNK_SIZE = 1500;
      let totalCrees = 0;
      let totalMisAJour = 0;
      let totalIgnores = 0;
      const allErreurs: Array<{ ligne: number; numero: string; message: string }> = [];

      for (let i = 0; i < lignesValides.length; i += CHUNK_SIZE) {
        const chunk = lignesValides.slice(i, i + CHUNK_SIZE);
        const result = await comptabiliteApi.importPlanComptable({
          ecraserExistant,
          comptes: chunk.map((r) => ({
            numeroCompte: r.numeroCompte,
            libelle: r.libelle,
            classe: r.classe,
            actif: r.actif,
          })),
        });
        totalCrees += result.crees ?? 0;
        totalMisAJour += result.misAJour ?? 0;
        totalIgnores += result.ignores ?? 0;
        if (Array.isArray(result.erreurs) && result.erreurs.length > 0) {
          allErreurs.push(...result.erreurs);
        }
      }

      if (allErreurs.length > 0) {
        const hasAnyImported = totalCrees > 0 || totalMisAJour > 0 || totalIgnores > 0;
        if (hasAnyImported) {
          await onSuccess();
          handleClose();
        }
        useActionFeedbackStore.getState().stopLoading();
        showResult({
          variant: hasAnyImported ? "brand" : "error",
          title: hasAnyImported ? "Importation partielle" : "Échec de l'importation",
          message: `${totalCrees} compte(s) créé(s), ${totalMisAJour} mis à jour, ${totalIgnores} ignoré(s). ${allErreurs.length} ligne(s) non importée(s) : première anomalie sur le compte « ${allErreurs[0]?.numero || "inconnu"} » (${allErreurs[0]?.message || ""}).`,
        });
      } else {
        await onSuccess();
        handleClose();
        useActionFeedbackStore.getState().stopLoading();
        showResult({
          variant: "success",
          title: "Importation réussie !",
          message: `${totalCrees} compte(s) créé(s), ${totalMisAJour} mis à jour, ${totalIgnores} ignoré(s).`,
        });
      }
    } catch (err: any) {
      console.warn("Erreur import plan comptable:", err instanceof Error ? err.message : String(err));
      useActionFeedbackStore.getState().stopLoading();
      showResult({
        variant: "error",
        title: "Échec de l'importation",
        message: err?.message || "Une erreur est survenue lors de l'enregistrement des comptes.",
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
            onClick={handleClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 hover:text-gray-900 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition shadow-theme-xs"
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 shadow-theme-xs transition hover:bg-blue-50 dark:border-blue-800 dark:bg-gray-800 dark:text-blue-300 justify-center"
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-700 shadow-theme-xs transition hover:bg-blue-50 dark:border-blue-800 dark:bg-gray-800 dark:text-blue-300 justify-center"
                >
                  Modèle CSV (.csv)
                </button>
              </div>
            </div>
          </div>

          {/* Guide et Consignes de disposition du fichier */}
          <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 transition-all dark:border-gray-800 dark:bg-gray-850">
            <button
              type="button"
              onClick={() => setShowGuide((prev) => !prev)}
              className="flex w-full items-center justify-between text-left"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Consignes & Disposition requise des colonnes Excel / CSV
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Cliquez pour {showGuide ? "masquer" : "afficher"} les règles de formatage et la structure attendue
                  </p>
                </div>
              </div>
              <svg
                className={`h-5 w-5 text-gray-400 transition-transform duration-200 ${showGuide ? "rotate-180" : ""}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showGuide && (
              <div className="mt-4 space-y-4 border-t border-gray-200/80 pt-4 dark:border-gray-700/60">
                {/* Tableau de disposition */}
                <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-100/80 text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Colonne (Ordre)</th>
                        <th className="px-3 py-2 font-semibold">En-têtes acceptés</th>
                        <th className="px-3 py-2 font-semibold">Obligatoire ?</th>
                        <th className="px-3 py-2 font-semibold">Format & Règles (SYSCOHADA)</th>
                        <th className="px-3 py-2 font-semibold">Exemple</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-gray-600 dark:divide-gray-800 dark:text-gray-300">
                      <tr>
                        <td className="px-3 py-2 font-medium font-mono text-blue-600 dark:text-blue-400">Colonne A (1)</td>
                        <td className="px-3 py-2 font-mono">Numéro de Compte, Numero, Code, Compte</td>
                        <td className="px-3 py-2">
                          <span className="inline-flex items-center rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">
                            Oui
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <strong>2 à 13 caractères.</strong> Strictement numérique pour les classes 1, 2, 3, 5, 6, 7, 8. Seule la <strong>classe 4</strong> autorise les lettres (Règle EF-002 AUDCIF).
                        </td>
                        <td className="px-3 py-2 font-mono font-semibold text-gray-800 dark:text-gray-200">601100 ou 411CLI01</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-medium font-mono text-blue-600 dark:text-blue-400">Colonne B (2)</td>
                        <td className="px-3 py-2 font-mono">Intitulé du Compte, Libellé, Intitulé, Nom</td>
                        <td className="px-3 py-2">
                          <span className="inline-flex items-center rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-900/30 dark:text-rose-300">
                            Oui
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          Libellé clair du compte (max. <strong>255 caractères</strong>).
                        </td>
                        <td className="px-3 py-2 text-gray-800 dark:text-gray-200">Achats de marchandises</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-medium font-mono text-blue-600 dark:text-blue-400">Colonne C (3)</td>
                        <td className="px-3 py-2 font-mono">Classe</td>
                        <td className="px-3 py-2">
                          <span className="inline-flex items-center rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                            Optionnel
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          Chiffre de <strong>1 à 9</strong>. Si omis, la classe est déduite du 1er chiffre du compte.
                        </td>
                        <td className="px-3 py-2 font-mono text-gray-800 dark:text-gray-200">6</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 font-medium font-mono text-blue-600 dark:text-blue-400">Colonne D (4)</td>
                        <td className="px-3 py-2 font-mono">Actif, Statut</td>
                        <td className="px-3 py-2">
                          <span className="inline-flex items-center rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                            Optionnel
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <code>OUI</code>, <code>NON</code>, <code>1</code>, <code>0</code>, <code>ACTIF</code>, <code>DESACTIVE</code>. Par défaut : <strong>OUI (Actif)</strong>.
                        </td>
                        <td className="px-3 py-2 font-mono text-gray-800 dark:text-gray-200">OUI</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Bonnes pratiques et pièges à éviter */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
                  <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/30 dark:bg-amber-950/20">
                    <p className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                      <span>⚠️</span> Format de cellule Excel recommandé
                    </p>
                    <p className="mt-1 text-amber-800 dark:text-amber-300 text-[11px] leading-relaxed">
                      Définissez le format de la colonne <strong>Numéro de compte en "Texte"</strong> dans Excel pour conserver les zéros initiaux et éviter les décimales parasites (ex: <code>411.00</code>).
                    </p>
                  </div>
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/30 dark:bg-emerald-950/20">
                    <p className="font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                      <span>💡</span> Ligne d'en-tête et disposition
                    </p>
                    <p className="mt-1 text-emerald-800 dark:text-emerald-300 text-[11px] leading-relaxed">
                      La <strong>ligne 1</strong> doit comporter les noms de colonnes. Ne fusionnez aucune cellule. Vos comptes doivent démarrer dès la <strong>ligne 2</strong>.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Étape 2 : Zone de dépôt de fichier */}
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsDragging(false);
            }}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition ${
              isDragging
                ? "border-blue-500 bg-blue-50/60 dark:border-blue-400 dark:bg-blue-950/30"
                : "border-gray-300 bg-gray-50/50 hover:border-blue-500 hover:bg-blue-50/30 dark:border-gray-700 dark:bg-gray-800/40"
            }`}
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
                          {r.numeroCompte || "-"}
                        </td>
                        <td className="px-3 py-1.5 text-gray-800 dark:text-gray-200">
                          {r.libelle || "-"}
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
            onClick={handleClose}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition shadow-theme-xs"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={parsedRows.length === 0 || nbValides === 0 || isSubmitting || isProcessing}
            onClick={handleImporter}
            className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 transition disabled:opacity-50 justify-center"
          >
            {isSubmitting ? (
              <>
                <Spinner size="xs" variant="white" />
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
