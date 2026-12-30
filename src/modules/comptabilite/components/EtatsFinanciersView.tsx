"use client";

import React, { useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { useActionFeedback } from "@/shared/components/feedback";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import type {
  ComptaExercice,
  EtatFinancierResponse,
} from "../types/comptabilite.types";
import { Select2 } from "@/components/ui/Select2";
import { Modal } from "@/components/ui/modal";
import { exportStructuredPdf } from "@/shared/utils/exportGenericPdf";
import { formatAppCurrency, getCurrencySymbol } from "@/shared/utils/currency";
import { useAuthStore } from "@/modules/auth/store/authStore";
import {
  resolveDefaultExercice,
  setStoredActiveExerciceId,
} from "../utils/activeExercice";

export const EtatsFinanciersView: React.FC = () => {
  const { showResult } = useActionFeedback();
  const tenantId = useAuthStore((s) => s.user?.tenantId);
  const [exercices, setExercices] = useState<ComptaExercice[]>([]);
  const [selectedExercice, setSelectedExercice] = useState<string>("");
  const [systeme, setSysteme] = useState<"SN" | "SMT">("SN");
  const [masquerNulles, setMasquerNulles] = useState<boolean>(false);
  const [etat, setEtat] = useState<EtatFinancierResponse | null>(null);
  const [historique, setHistorique] = useState<any[]>([]);
  const [selectedNoteKey, setSelectedNoteKey] = useState<string>("Note 34");
  const [activeTab, setActiveTab] = useState<
    "BILAN" | "RESULTAT" | "FLUX" | "NOTES" | "HISTORIQUE"
  >("BILAN");
  const [isLoadingInit, setIsLoadingInit] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [showExcelPreviewModal, setShowExcelPreviewModal] = useState(false);

  const isBusy = isLoadingInit || isGenerating || isExportingExcel || isExportingPdf;
  const activeActionLabel = isLoadingInit
    ? "Chargement des exercices comptables..."
    : isGenerating
      ? "Calcul et génération des états financiers SYSCOHADA en cours..."
      : isExportingExcel
        ? systeme === "SMT"
          ? "Génération du classeur Excel SMT (9 feuilles) en cours..."
          : "Génération du classeur Excel officiel DGI (67 feuilles) en cours..."
        : isExportingPdf
          ? "Génération du rapport PDF en cours..."
          : "";

  useEffect(() => {
    setIsLoadingInit(true);
    comptabiliteApi
      .getExercices()
      .then((exs) => {
        setExercices(exs);
        const courant = resolveDefaultExercice(exs, tenantId);
        if (courant) {
          setSelectedExercice(courant.id);
          const initSys = (courant.systemeComptable === "SMT" ? "SMT" : "SN") as "SN" | "SMT";
          setSysteme(initSys);
          genererEtat(courant.id, "PROVISOIRE", initSys);
        }
      })
      .catch((err) => {
        showResult({
          variant: "error",
          title: "Chargement impossible",
          message: err?.message || "Impossible de charger les exercices comptables.",
        });
      })
      .finally(() => {
        setIsLoadingInit(false);
      });
  }, []);

  const genererEtat = async (
    exId: string,
    typeEdition: "PROVISOIRE" | "DEFINITIF",
    sysOverride?: "SN" | "SMT",
  ) => {
    const sysToUse = sysOverride ?? systeme;
    setIsGenerating(true);
    try {
      const res = await comptabiliteApi.genererEtatsFinanciers({
        exerciceId: exId,
        systemeRetenu: sysToUse,
        typeEdition,
      });
      setEtat(res);
      if (sysToUse === "SMT") {
        setSelectedNoteKey("Note 1");
      } else if (selectedNoteKey === "Note 1" || !res.notesAnnexes?.some((n) => n.numeroNote === selectedNoteKey)) {
        setSelectedNoteKey("Note 34");
      }
      const hist = await comptabiliteApi.getHistoriqueEtatsFinanciers(exId).catch(() => []);
      setHistorique(hist);
    } catch (err: any) {
      showResult({
        variant: "error",
        title: "Erreur calcul états financiers",
        message: err?.message || "Erreur lors du calcul des états financiers.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExportExcelOfficiel = async () => {
    if (!selectedExercice || !etat) return;
    setIsExportingExcel(true);
    try {
      const { blob, fileName } = await comptabiliteApi.exportEtatsFinanciersExcel({
        exerciceId: selectedExercice,
        systemeRetenu: systeme,
        masquerRubriquesNulles: masquerNulles,
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setShowExcelPreviewModal(false);
      showResult({
        variant: "success",
        title: "Classeur officiel exporté",
        message:
          systeme === "SMT"
            ? "Le classeur officiel SMT (9 feuilles SYSCOHADA) a été téléchargé."
            : "Le classeur officiel DGI Système Normal (67 feuilles SYSCOHADA) a été téléchargé.",
      });
    } catch (err: any) {
      showResult({
        variant: "error",
        title: "Erreur export Excel",
        message: err?.message || "Impossible de générer le classeur Excel officiel.",
      });
    } finally {
      setIsExportingExcel(false);
    }
  };

  const handleExportPdf = async () => {
    if (!etat || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const ex = exercices.find((e) => e.id === selectedExercice);
      const devSym = getCurrencySymbol(etat?.entite?.devise);
      const actifRows = ((etat as any)?.postesBilan || [])
        .filter((p: any) => p.section === "ACTIF")
        .map((p: any) => [
          p.ref || "",
          p.libelle || "",
          Number(p.brutN || 0).toLocaleString("fr-FR"),
          Number(p.amortProvN || 0).toLocaleString("fr-FR"),
          Number(p.netN || 0).toLocaleString("fr-FR"),
          Number(p.netN1 || 0).toLocaleString("fr-FR"),
        ]);
      const passifRows = ((etat as any)?.postesBilan || [])
        .filter((p: any) => p.section === "PASSIF")
        .map((p: any) => [
          p.ref || "",
          p.libelle || "",
          Number(p.netN || 0).toLocaleString("fr-FR"),
          Number(p.netN1 || 0).toLocaleString("fr-FR"),
        ]);
      const crRows = ((etat as any)?.postesResultat || []).map((r: any) => [
        r.code || r.refExcel || "",
        r.libelle || "",
        Number(r.netN || 0).toLocaleString("fr-FR"),
        Number(r.netN1 || 0).toLocaleString("fr-FR"),
      ]);
      await exportStructuredPdf({
        fileName: `Etats_Financiers_SYSCOHADA_${ex?.annee || "Exercice"}.pdf`,
        title: `États Financiers SYSCOHADA - Exercice ${ex?.annee || ""}`,
        subtitle: etat?.entite?.nom || "Synthèse Bilan & Compte de Résultat",
        meta: [
          { label: "IFU", value: etat?.entite?.ifu || "Non renseigné" },
          { label: "RCCM", value: etat?.entite?.rccm || "Non renseigné" },
          { label: "Devise", value: devSym },
        ],
        sections: [
          {
            type: "table",
            heading: "Bilan - ACTIF",
            headers: ["Réf", "Poste", `Brut N (${devSym})`, `Amort/Prov (${devSym})`, `Net N (${devSym})`, `Net N-1 (${devSym})`],
            rightAlignCols: [2, 3, 4, 5],
            rows: actifRows.length > 0 ? actifRows : [["-", "Aucune donnée générée", "0", "0", "0", "0"]],
          },
          {
            type: "table",
            heading: "Bilan - PASSIF",
            headers: ["Réf", "Poste", `Net N (${devSym})`, `Net N-1 (${devSym})`],
            rightAlignCols: [2, 3],
            rows: passifRows.length > 0 ? passifRows : [["-", "Aucune donnée générée", "0", "0"]],
          },
          {
            type: "table",
            heading: "Compte de Résultat",
            headers: ["Réf", "Poste", `Net N (${devSym})`, `Net N-1 (${devSym})`],
            rightAlignCols: [2, 3],
            rows: crRows.length > 0 ? crRows : [["-", "Aucune donnée générée", "0", "0"]],
          },
        ],
      });
    } catch (err: any) {
      showResult({
        variant: "error",
        title: "Erreur export PDF",
        message: err?.message || "Impossible de générer le PDF des états financiers.",
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const formatAmount = (val?: number | null) => {
    const n = Number(val || 0);
    return new Intl.NumberFormat("fr-FR", {
      maximumFractionDigits: 0,
    }).format(Math.round(n));
  };

  const formatCurrency = (val?: number | null) =>
    formatAppCurrency(val, etat?.entite?.devise);

  const actifPostes = (etat?.postesBilan || []).filter((p) => {
    if (p.section !== "ACTIF") return false;
    if (!masquerNulles || p.isTotal || p.isSectionHeader) return true;
    return (p.brutN || 0) !== 0 || (p.amortProvN || 0) !== 0 || (p.netN || 0) !== 0 || (p.netN1 || 0) !== 0;
  });

  const passifPostes = (etat?.postesBilan || []).filter((p) => {
    if (p.section !== "PASSIF") return false;
    if (!masquerNulles || p.isTotal) return true;
    return (p.netN || 0) !== 0 || (p.netN1 || 0) !== 0;
  });

  const resultatPostes = (etat?.postesResultat || []).filter((r) => {
    if (!masquerNulles || r.isTotal) return true;
    return (r.netN || 0) !== 0 || (r.netN1 || 0) !== 0;
  });

  const selectedNote = (etat?.notesAnnexes || []).find(
    (n) => n.numeroNote === selectedNoteKey,
  );

  const renderNoteContent = (note: { numeroNote: string; libelleNote: string; contenuJson: any }) => {
    const c = note.contenuJson || {};
    if (Array.isArray(c.lignes)) {
      return (
        <div className="space-y-3">
          {c.inventaireStock?.dateInventaire && (
            <div className="rounded-lg bg-emerald-50 dark:bg-emerald-900/20 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
              Inventaire physique validé (Module Stock) : <strong>{c.inventaireStock.dateInventaire}</strong> - Session{" "}
              <span className="font-mono">{c.inventaireStock.numeroSession}</span>
              {c.inventaireStock.entrepot ? ` (${c.inventaireStock.entrepot})` : ""}
            </div>
          )}
          {c.echeances && (
            <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 px-3 py-2 text-xs text-blue-800 dark:text-blue-200 flex flex-wrap gap-4">
              <span>Échéances Factures Clients :</span>
              <span>≤ 1 an : <strong>{formatAmount(c.echeances.unAnAuPlus)}</strong></span>
              <span>1 à 2 ans : <strong>{formatAmount(c.echeances.unADeuxAns)}</strong></span>
              <span>&gt; 2 ans : <strong>{formatAmount(c.echeances.plusDeDeuxAns)}</strong></span>
            </div>
          )}
          {c.rapprochementBancaire?.dateDernierReleve && (
            <div className="rounded-lg bg-indigo-50 dark:bg-indigo-900/20 px-3 py-2 text-xs text-indigo-800 dark:text-indigo-200">
              Dernier relevé bancaire rapproché : <strong>{c.rapprochementBancaire.dateDernierReleve}</strong>
              {c.rapprochementBancaire.journalLibelle ? ` (${c.rapprochementBancaire.journalLibelle})` : ""}
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500 uppercase">
                  <th className="py-2 pr-3">Libellé / Rubrique</th>
                  {c.lignes[0]?.ouverture !== undefined ? (
                    <>
                      <th className="py-2 px-3 text-right">Ouverture</th>
                      <th className="py-2 px-3 text-right">Augmentations</th>
                      <th className="py-2 px-3 text-right">Diminutions</th>
                      <th className="py-2 pl-3 text-right">Clôture N</th>
                    </>
                  ) : (
                    <>
                      <th className="py-2 px-3 text-right">Année N</th>
                      <th className="py-2 px-3 text-right">Année N-1</th>
                      {c.lignes[0]?.n2 !== undefined && (
                        <>
                          <th className="py-2 px-2 text-right">N-2</th>
                          <th className="py-2 px-2 text-right">N-3</th>
                          <th className="py-2 px-2 text-right">N-4</th>
                        </>
                      )}
                      {c.lignes[0]?.variationPct !== undefined && (
                        <th className="py-2 pl-3 text-right">Var. %</th>
                      )}
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {c.lignes.map((l: any, i: number) => (
                  <tr key={i}>
                    <td className="py-2 pr-3 font-medium text-gray-800 dark:text-gray-200">
                      {l.libelle || l.designation || l.nom || l.ref}
                    </td>
                    {l.ouverture !== undefined ? (
                      <>
                        <td className="py-2 px-3 text-right font-mono">{formatAmount(l.ouverture)}</td>
                        <td className="py-2 px-3 text-right font-mono">
                          {formatAmount(l.acquisitions ?? l.dotations ?? 0)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono">
                          {formatAmount(l.cessions ?? l.diminutions ?? 0)}
                        </td>
                        <td className="py-2 pl-3 text-right font-mono font-semibold">{formatAmount(l.cloture)}</td>
                      </>
                    ) : (
                      <>
                        <td className="py-2 px-3 text-right font-mono font-semibold">
                          {formatAmount(l.anneeN ?? l.montant ?? l.prixCession ?? 0)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-gray-500">
                          {formatAmount(l.anneeN1 ?? l.vnc ?? 0)}
                        </td>
                        {l.n2 !== undefined && (
                          <>
                            <td className="py-2 px-2 text-right font-mono text-gray-500">{formatAmount(l.n2)}</td>
                            <td className="py-2 px-2 text-right font-mono text-gray-500">{formatAmount(l.n3)}</td>
                            <td className="py-2 px-2 text-right font-mono text-gray-500">{formatAmount(l.n4)}</td>
                          </>
                        )}
                        {l.variationPct !== undefined && (
                          <td className="py-2 pl-3 text-right font-mono text-gray-500">
                            {l.variationPct !== null ? `${l.variationPct}%` : "-"}
                          </td>
                        )}
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (Array.isArray(c.indicateurs)) {
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500 uppercase">
                <th className="py-2 pr-3">Indicateur Financier (Note 34)</th>
                <th className="py-2 px-3 text-right">Exercice N</th>
                <th className="py-2 px-3 text-right">Exercice N-1</th>
                <th className="py-2 pl-3 text-right">Var. %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {c.indicateurs.map((ind: any, idx: number) => (
                <tr key={idx}>
                  <td className="py-2 pr-3 font-medium text-gray-800 dark:text-gray-200">{ind.libelle}</td>
                  <td className="py-2 px-3 text-right font-mono font-semibold">{formatAmount(ind.anneeN)}</td>
                  <td className="py-2 px-3 text-right font-mono text-gray-500">{formatAmount(ind.anneeN1)}</td>
                  <td className="py-2 pl-3 text-right font-mono text-gray-500">
                    {ind.variationPct !== null ? `${ind.variationPct}%` : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (note.numeroNote === "Note 2") {
      return (
        <div className="space-y-3 text-xs text-gray-700 dark:text-gray-300">
          <div className="rounded-lg bg-gray-50 dark:bg-gray-900/50 p-3">
            <div className="font-semibold text-gray-900 dark:text-white mb-1">A - Déclaration de conformité au SYSCOHADA</div>
            <p>{c.declarationConformite}</p>
          </div>
          <div className="rounded-lg bg-gray-50 dark:bg-gray-900/50 p-3">
            <div className="font-semibold text-gray-900 dark:text-white mb-1">B - Règles et méthodes comptables</div>
            <p>{c.reglesMethodes}</p>
          </div>
          <div className="rounded-lg bg-gray-50 dark:bg-gray-900/50 p-3">
            <div className="font-semibold text-gray-900 dark:text-white mb-1">C - Dérogations aux postulats</div>
            <p>{c.derogations}</p>
          </div>
        </div>
      );
    }

    return (
      <pre className="whitespace-pre-wrap rounded-lg bg-gray-50 p-3 text-xs text-gray-700 dark:bg-gray-900/60 dark:text-gray-300">
        {JSON.stringify(c, null, 2)}
      </pre>
    );
  };

  return (
    <div className="space-y-6">
      {/* En-tête et contrôles */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            États Financiers Annuels SYSCOHADA Révisé
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Conformité officielle AUDCIF : Modèle DGI Système Normal (67 feuilles) &amp; Système Minimal de Trésorerie (9 feuilles).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 cursor-pointer">
            <input
              type="checkbox"
              checked={masquerNulles}
              onChange={(e) => setMasquerNulles(e.target.checked)}
              className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
            />
            <span>Masquer lignes à 0</span>
          </label>

          <button
            type="button"
            onClick={() => selectedExercice && genererEtat(selectedExercice, "PROVISOIRE")}
            disabled={!selectedExercice || isGenerating}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition"
          >
            {isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>{isGenerating ? "Calcul..." : "Actualiser"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowExcelPreviewModal(true)}
            disabled={!etat || isExportingExcel || isGenerating}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-emerald-500 disabled:opacity-50 transition"
          >
            {isExportingExcel && <Loader2 className="h-4 w-4 animate-spin" />}
            {isExportingExcel
              ? "Génération Excel DGI..."
              : `Exporter Excel officiel (${systeme === "SMT" ? "9 feuilles" : "67 feuilles DGI"})`}
          </button>

          <button
            type="button"
            onClick={() => selectedExercice && genererEtat(selectedExercice, "DEFINITIF")}
            disabled={
              !selectedExercice ||
              isGenerating ||
              exercices.find((e) => e.id === selectedExercice)?.statut === "OUVERT"
            }
            title="Disponible uniquement sur exercice CLÔTURÉ ou ARCHIVÉ (EF-067)"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 disabled:opacity-50 transition"
          >
            {isGenerating && <Loader2 className="h-4 w-4 animate-spin" />}
            Édition Définitive
          </button>

          <Select2
            value={systeme}
            disabled={isGenerating}
            onChange={(e: any) => {
              const nextSys = e.target.value as "SN" | "SMT";
              setSysteme(nextSys);
              if (selectedExercice) genererEtat(selectedExercice, "PROVISOIRE", nextSys);
            }}
            className="rounded-lg border border-gray-300 bg-white p-2 text-xs font-semibold text-gray-700 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="SN">Système Normal (SN - 67 feuilles DGI)</option>
            <option value="SMT">Système Minimal de Trésorerie (SMT - 9 feuilles)</option>
          </Select2>

          <Select2
            value={selectedExercice}
            disabled={isGenerating}
            onChange={(e: any) => {
              setSelectedExercice(e.target.value);
              setStoredActiveExerciceId(e.target.value, tenantId);
              genererEtat(e.target.value, "PROVISOIRE");
            }}
            className="rounded-lg border border-gray-300 bg-white p-2 text-xs font-semibold text-gray-700 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            {exercices.map((ex) => (
              <option key={ex.id} value={ex.id}>
                Exercice {ex.annee} ({ex.statut})
              </option>
            ))}
          </Select2>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={!etat || isExportingPdf || isGenerating}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-brand-200 bg-brand-50/70 px-4 py-2.5 text-sm font-medium text-brand-700 shadow-theme-xs hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 transition"
          >
            {isExportingPdf && <Loader2 className="h-4 w-4 animate-spin" />}
            {isExportingPdf ? "Génération PDF..." : "Exporter PDF"}
          </button>
        </div>
      </div>

      {/* Bandeau Loader visible dès qu'une action est en cours */}
      {isBusy && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-xl border border-brand-200 bg-brand-50/80 px-4 py-3 text-sm font-medium text-brand-800 shadow-xs dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-200"
        >
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-brand-600 dark:text-brand-400" />
          <div className="flex-1">
            <div>{activeActionLabel}</div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-brand-200/70 dark:bg-brand-900/60">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-brand-600 dark:bg-brand-400" />
            </div>
          </div>
        </div>
      )}

      {/* Loader plein écran initial tant que le premier calcul n'est pas arrivé */}
      {!etat && (isLoadingInit || isGenerating) && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-gray-200 bg-white py-16 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900/50">
          <Loader2 className="h-8 w-8 animate-spin text-brand-600 dark:text-brand-400" />
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
            {activeActionLabel || "Chargement des états financiers..."}
          </p>
          <p className="text-xs text-gray-500">
            Agrégation de la balance générale, du bilan, du compte de résultat et des notes annexes SYSCOHADA.
          </p>
        </div>
      )}

      {/* Fiche Identification Entité & Contrôles (EF-060 / EF-061 / EF-066) */}
      {etat && (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900/50 md:grid-cols-4">
          <div>
            <div className="text-[11px] uppercase tracking-wide text-gray-500">Désignation entité</div>
            <div className="font-semibold text-sm text-gray-900 dark:text-white">{etat.entite?.nom || "-"}</div>
            <div className="text-xs text-gray-500">
              IFU: {etat.entite?.ifu || "Non renseigné"} {etat.entite?.rccm ? `• RCCM: ${etat.entite.rccm}` : ""}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wide text-gray-500">Exercice &amp; Durée</div>
            <div className="font-semibold text-sm text-gray-900 dark:text-white">
              Clos le {etat.entite?.exerciceClos || `31-12-${etat.annee}`}
            </div>
            <div className="text-xs text-gray-500">
              Durée : {etat.entite?.dureeMois ?? 12} mois • Comparatif N-1 ({etat.anneeN1 ?? etat.annee - 1})
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wide text-gray-500">Régime / Seuil CA</div>
            <div className="font-semibold text-sm text-gray-900 dark:text-white">
              {etat.systemeComptable} ({etat.feuillesOfficielCount ?? (etat.systemeComptable === "SMT" ? 9 : 67)} feuilles)
            </div>
            <div className="text-xs text-gray-500">
              CA: {formatCurrency(etat.caExercice)} • Suggéré: <strong>{etat.systemeSuggere}</strong>
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wide text-gray-500">Contrôle Bilan (EF-062)</div>
            <div
              className={`font-semibold text-sm ${
                etat.bilan.equilibre ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600"
              }`}
            >
              {etat.bilan.equilibre
                ? "Équilibré (Actif = Passif)"
                : `Déséquilibre : ${formatCurrency(etat.bilan.ecart)}`}
            </div>
            <div className="text-xs text-gray-500">
              Édition : <strong>{etat.typeEdition}</strong> • Modèle : {etat.modeleOfficielConfigure ? "Actif" : "Standard"}
            </div>
          </div>
        </div>
      )}

      {/* Onglets */}
      <div className="border-b border-gray-200 dark:border-gray-800">
        <nav className="flex flex-wrap gap-6">
          {[
            { id: "BILAN", label: etat?.systemeComptable === "SMT" ? "Bilan SMT" : "Bilan SYSCOHADA (Actif / Passif)" },
            { id: "RESULTAT", label: etat?.systemeComptable === "SMT" ? "Compte de Résultat SMT" : "Compte de Résultat (TA..XI)" },
            { id: "FLUX", label: etat?.systemeComptable === "SMT" ? "Trésorerie, Créances & Dettes (SMT)" : "Tableau des Flux (TFT)" },
            { id: "NOTES", label: `Notes Annexes (${etat?.notesAnnexes?.length ?? 0})` },
            { id: "HISTORIQUE", label: `Historique (${historique.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as any)}
              className={`border-b-2 pb-3 text-sm font-medium transition ${
                activeTab === tab.id
                  ? "border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400"
                  : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {isGenerating && (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500 dark:border-gray-800 dark:bg-gray-900">
          Calcul SYSCOHADA des exercices N et N-1 en cours...
        </div>
      )}

      {!isGenerating && etat && activeTab === "BILAN" && (
        <>
          {etat.systemeComptable === "SMT" && etat.smtData ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                  BILAN SMT - ACTIF (en {getCurrencySymbol(etat?.entite?.devise)})
                </h3>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500">
                      <th className="py-2 text-left">Rubrique</th>
                      <th className="py-2 text-center">Note</th>
                      <th className="py-2 text-right">Exercice N</th>
                      <th className="py-2 text-right">Exercice N-1</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {etat.smtData.bilan.actif.map((row) => (
                      <tr key={row.code} className={row.isTotal ? "bg-gray-50 dark:bg-gray-800/70 font-bold" : ""}>
                        <td className="py-2 pr-2">{row.libelle}</td>
                        <td className="py-2 text-center text-gray-400">{row.noteRef || ""}</td>
                        <td className="py-2 text-right font-mono">{formatAmount(row.netN)}</td>
                        <td className="py-2 text-right font-mono text-gray-500">{formatAmount(row.netN1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                  BILAN SMT - PASSIF (en {getCurrencySymbol(etat?.entite?.devise)})
                </h3>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500">
                      <th className="py-2 text-left">Rubrique</th>
                      <th className="py-2 text-center">Note</th>
                      <th className="py-2 text-right">Exercice N</th>
                      <th className="py-2 text-right">Exercice N-1</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {etat.smtData.bilan.passif.map((row) => (
                      <tr key={row.code} className={row.isTotal ? "bg-gray-50 dark:bg-gray-800/70 font-bold" : ""}>
                        <td className="py-2 pr-2">{row.libelle}</td>
                        <td className="py-2 text-center text-gray-400">{row.noteRef || ""}</td>
                        <td className="py-2 text-right font-mono">{formatAmount(row.netN)}</td>
                        <td className="py-2 text-right font-mono text-gray-500">{formatAmount(row.netN1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              {/* ACTIF SN */}
              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 overflow-x-auto">
                <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                  BILAN ACTIF ({etat.annee} / {etat.anneeN1 ?? etat.annee - 1}) - en {getCurrencySymbol(etat?.entite?.devise)}
                </h3>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500">
                      <th className="py-2 pr-2 text-left">Réf.</th>
                      <th className="py-2 pr-2 text-left">ACTIF</th>
                      <th className="py-2 px-1 text-center">Note</th>
                      <th className="py-2 px-2 text-right">Brut N</th>
                      <th className="py-2 px-2 text-right">Amort/Prov</th>
                      <th className="py-2 px-2 text-right">Net N</th>
                      <th className="py-2 pl-2 text-right">Net N-1</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {actifPostes.map((p) => (
                      <tr
                        key={p.ref}
                        className={
                          p.isTotal
                            ? "bg-brand-50/70 dark:bg-brand-900/20 font-bold text-gray-900 dark:text-white"
                            : p.isSectionHeader
                              ? "bg-gray-50 dark:bg-gray-800/50 font-semibold"
                              : ""
                        }
                      >
                        <td className="py-1.5 pr-2 font-mono text-gray-500">{p.ref}</td>
                        <td className="py-1.5 pr-2">{p.libelle}</td>
                        <td className="py-1.5 px-1 text-center text-gray-400">{p.noteRef || ""}</td>
                        <td className="py-1.5 px-2 text-right font-mono">{formatAmount(p.brutN)}</td>
                        <td className="py-1.5 px-2 text-right font-mono text-gray-500">{formatAmount(p.amortProvN)}</td>
                        <td className="py-1.5 px-2 text-right font-mono font-semibold">{formatAmount(p.netN)}</td>
                        <td className="py-1.5 pl-2 text-right font-mono text-gray-500">{formatAmount(p.netN1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* PASSIF SN */}
              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 overflow-x-auto">
                <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                  BILAN PASSIF ({etat.annee} / {etat.anneeN1 ?? etat.annee - 1}) - en {getCurrencySymbol(etat?.entite?.devise)}
                </h3>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500">
                      <th className="py-2 pr-2 text-left">Réf.</th>
                      <th className="py-2 pr-2 text-left">PASSIF</th>
                      <th className="py-2 px-1 text-center">Note</th>
                      <th className="py-2 px-2 text-right">Net N</th>
                      <th className="py-2 pl-2 text-right">Net N-1</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {passifPostes.map((p) => (
                      <tr
                        key={p.ref}
                        className={
                          p.isTotal
                            ? "bg-brand-50/70 dark:bg-brand-900/20 font-bold text-gray-900 dark:text-white"
                            : ""
                        }
                      >
                        <td className="py-1.5 pr-2 font-mono text-gray-500">{p.ref}</td>
                        <td className="py-1.5 pr-2">{p.libelle}</td>
                        <td className="py-1.5 px-1 text-center text-gray-400">{p.noteRef || ""}</td>
                        <td className="py-1.5 px-2 text-right font-mono font-semibold">{formatAmount(p.netN)}</td>
                        <td className="py-1.5 pl-2 text-right font-mono text-gray-500">{formatAmount(p.netN1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {!isGenerating && etat && activeTab === "RESULTAT" && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 overflow-x-auto">
          {etat.systemeComptable === "SMT" && etat.smtData ? (
            <>
              <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                COMPTE DE RÉSULTAT SMT (Recettes / Dépenses &amp; Résultat G)
              </h3>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500">
                    <th className="py-2 text-left">Rubriques</th>
                    <th className="py-2 px-2 text-center">Réf / Note</th>
                    <th className="py-2 px-3 text-right">Exercice N</th>
                    <th className="py-2 pl-3 text-right">Exercice N-1</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {etat.smtData.resultat.lignes.map((r) => (
                    <tr key={r.code} className={r.isTotal ? "bg-brand-50/60 dark:bg-brand-900/20 font-bold" : ""}>
                      <td className="py-2 pr-3">{r.libelle}</td>
                      <td className="py-2 px-2 text-center text-gray-500">{r.noteRef || ""}</td>
                      <td className="py-2 px-3 text-right font-mono">{formatAmount(r.montantN)}</td>
                      <td className="py-2 pl-3 text-right font-mono text-gray-500">{formatAmount(r.montantN1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <>
              <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                COMPTE DE RÉSULTAT SYSCOHADA RÉVISÉ (TA → XI)
              </h3>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500">
                    <th className="py-2 pr-2 text-left">Réf.</th>
                    <th className="py-2 pr-2 text-left">LIBELLÉS</th>
                    <th className="py-2 px-2 text-center">Signe</th>
                    <th className="py-2 px-2 text-center">Note</th>
                    <th className="py-2 px-3 text-right">Net N ({etat.annee})</th>
                    <th className="py-2 pl-3 text-right">Net N-1 ({etat.anneeN1 ?? etat.annee - 1})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {resultatPostes.map((r) => (
                    <tr
                      key={r.code}
                      className={
                        r.isTotal
                          ? "bg-brand-50/70 dark:bg-brand-900/20 font-bold text-gray-900 dark:text-white"
                          : ""
                      }
                    >
                      <td className="py-1.5 pr-2 font-mono text-gray-500">{r.refExcel || r.code}</td>
                      <td className="py-1.5 pr-2">{r.libelle}</td>
                      <td className="py-1.5 px-2 text-center font-mono text-gray-500">{r.signe}</td>
                      <td className="py-1.5 px-2 text-center text-gray-400">{r.noteRef || ""}</td>
                      <td className="py-1.5 px-3 text-right font-mono">{formatAmount(r.netN)}</td>
                      <td className="py-1.5 pl-3 text-right font-mono text-gray-500">{formatAmount(r.netN1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      )}

      {!isGenerating && etat && activeTab === "FLUX" && (
        <div className="space-y-6">
          {etat.systemeComptable === "SMT" && etat.smtData ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 overflow-x-auto">
                <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                  Journal de Trésorerie SMT (Note 4)
                </h3>
                <div className="mb-3 flex justify-between text-xs text-gray-600 dark:text-gray-300">
                  <span>Report à nouveau : <strong>{formatCurrency(etat.smtData.note4Tresorerie.reportANouveau)}</strong></span>
                  <span>Solde à reporter : <strong>{formatCurrency(etat.smtData.note4Tresorerie.soldeAReporter)}</strong></span>
                </div>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500">
                      <th className="py-1.5 text-left">Date</th>
                      <th className="py-1.5 text-left">Libellé</th>
                      <th className="py-1.5 text-right">Recettes</th>
                      <th className="py-1.5 text-right">Dépenses</th>
                      <th className="py-1.5 text-right">Solde</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {etat.smtData.note4Tresorerie.lignes.length === 0 ? (
                      <tr><td colSpan={5} className="py-4 text-center text-gray-400">Aucun mouvement de trésorerie saisi</td></tr>
                    ) : (
                      etat.smtData.note4Tresorerie.lignes.map((l, idx) => (
                        <tr key={idx}>
                          <td className="py-1.5">{l.date}</td>
                          <td className="py-1.5">{l.libelle}</td>
                          <td className="py-1.5 text-right font-mono text-emerald-600">{formatAmount(l.recette)}</td>
                          <td className="py-1.5 text-right font-mono text-rose-600">{formatAmount(l.depense)}</td>
                          <td className="py-1.5 text-right font-mono font-semibold">{formatAmount(l.solde)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 overflow-x-auto">
                <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                  Suivi des Créances Impayées (SMT)
                </h3>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500">
                      <th className="py-1.5 text-left">Date</th>
                      <th className="py-1.5 text-left">N° Facture</th>
                      <th className="py-1.5 text-left">Client</th>
                      <th className="py-1.5 text-right">Montant</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {etat.smtData.creancesImpayees.length === 0 ? (
                      <tr><td colSpan={4} className="py-4 text-center text-gray-400">Aucune créance impayée</td></tr>
                    ) : (
                      etat.smtData.creancesImpayees.map((c, idx) => (
                        <tr key={idx}>
                          <td className="py-1.5">{c.date}</td>
                          <td className="py-1.5 font-mono">{c.numeroFacture}</td>
                          <td className="py-1.5">{c.client}</td>
                          <td className="py-1.5 text-right font-mono font-semibold">{formatAmount(c.montant)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 overflow-x-auto">
              <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
                TABLEAU DES FLUX DE TRÉSORERIE SYSCOHADA (ZA → ZH)
              </h3>
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500">
                    <th className="py-2 pr-2 text-left">Réf.</th>
                    <th className="py-2 pr-2 text-left">LIBELLÉS</th>
                    <th className="py-2 px-3 text-right">Exercice N</th>
                    <th className="py-2 pl-3 text-right">Exercice N-1</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {(etat.postesTft || []).map((t) => (
                    <tr
                      key={t.ref}
                      className={
                        t.isTotal
                          ? "bg-brand-50/70 dark:bg-brand-900/20 font-bold"
                          : t.isHeader
                            ? "bg-gray-50 dark:bg-gray-800/50 font-semibold"
                            : ""
                      }
                    >
                      <td className="py-1.5 pr-2 font-mono text-gray-500">{t.ref}</td>
                      <td className="py-1.5 pr-2">{t.libelle}</td>
                      <td className="py-1.5 px-3 text-right font-mono">{formatAmount(t.montantN)}</td>
                      <td className="py-1.5 pl-3 text-right font-mono text-gray-500">{formatAmount(t.montantN1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {!isGenerating && etat && activeTab === "NOTES" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sommaire des Notes (Liste des notes A / N/A) */}
          <div className="lg:col-span-5 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 max-h-[620px] overflow-y-auto">
            <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
              Liste officielle des Notes ({etat.listeNotes?.length ?? etat.notesAnnexes?.length ?? 0})
            </h3>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {(etat.listeNotes || []).map((n) => {
                const active = selectedNoteKey === n.numeroNote;
                return (
                  <button
                    key={n.numeroNote}
                    type="button"
                    onClick={() => setSelectedNoteKey(n.numeroNote)}
                    className={`flex w-full items-center justify-between gap-2 px-2 py-2 text-left text-xs rounded transition ${
                      active
                        ? "bg-brand-50 text-brand-700 font-semibold dark:bg-brand-900/30 dark:text-brand-300"
                        : "hover:bg-gray-50 dark:hover:bg-gray-800/50"
                    }`}
                  >
                    <span className="truncate">
                      <span className="font-mono font-semibold mr-2">{n.numeroNote}</span>
                      {n.libelleNote}
                    </span>
                    <span
                      className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-bold ${
                        n.applicable
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                          : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                      }`}
                    >
                      {n.applicable ? "A" : "N/A"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Détail de la Note sélectionnée */}
          <div className="lg:col-span-7 rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            {selectedNote ? (
              <div className="space-y-4">
                <div className="border-b border-gray-100 dark:border-gray-800 pb-3">
                  <div className="text-xs font-mono uppercase text-brand-600">{selectedNote.numeroNote}</div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">{selectedNote.libelleNote}</h3>
                </div>
                {renderNoteContent(selectedNote)}
              </div>
            ) : (
              <div className="py-12 text-center text-sm text-gray-500">
                Sélectionnez une note annexe dans la liste pour afficher son détail.
              </div>
            )}
          </div>
        </div>
      )}

      {!isGenerating && activeTab === "HISTORIQUE" && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 overflow-x-auto">
          <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
            Historique des éditions conservées (EF-065)
          </h3>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700 text-gray-500">
                <th className="py-2 text-left">Date génération</th>
                <th className="py-2 text-left">Système</th>
                <th className="py-2 text-left">Édition</th>
                <th className="py-2 text-right">Total Actif ({getCurrencySymbol(etat?.entite?.devise)})</th>
                <th className="py-2 text-right">Total Passif ({getCurrencySymbol(etat?.entite?.devise)})</th>
                <th className="py-2 text-right">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {historique.length === 0 ? (
                <tr><td colSpan={6} className="py-6 text-center text-gray-400">Aucune édition archivée pour cet exercice</td></tr>
              ) : (
                historique.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2">{new Date(h.genereLe).toLocaleString("fr-FR")}</td>
                    <td className="py-2 font-semibold">{h.systemeComptable}</td>
                    <td className="py-2">{h.typeEdition}</td>
                    <td className="py-2 text-right font-mono">{formatAmount(Number(h.totalActif))}</td>
                    <td className="py-2 text-right font-mono">{formatAmount(Number(h.totalPassif))}</td>
                    <td className="py-2 text-right">{h.notesAnnexes?.length ?? 0}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modale d'aperçu obligatoire avant export Excel officiel */}
      {etat && (
        <Modal
          isOpen={showExcelPreviewModal}
          onClose={() => !isExportingExcel && setShowExcelPreviewModal(false)}
        >
          <div className="p-5 sm:p-6 space-y-4 text-xs">
            <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                Aperçu avant export - Classeur Excel officiel {systeme === "SMT" ? "SMT (9 feuilles)" : "DGI Système Normal (67 feuilles)"}
              </h3>
              <p className="text-gray-500 mt-1">
                Vérifiez les informations clés ci-dessous avant de générer et télécharger le fichier Excel.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-gray-200 bg-gray-50/70 p-3.5 dark:border-gray-800 dark:bg-gray-900/50">
              <div>
                <div className="text-[11px] text-gray-500">Entité</div>
                <div className="font-semibold text-gray-900 dark:text-white">{etat.entite?.nom || "-"}</div>
                <div className="text-[11px] text-gray-500">
                  IFU : {etat.entite?.ifu || "Non renseigné"} {etat.entite?.rccm ? `• RCCM : ${etat.entite.rccm}` : ""}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-gray-500">Exercice &amp; Modèle</div>
                <div className="font-semibold text-gray-900 dark:text-white">
                  Exercice {etat.annee} (clos le {etat.entite?.exerciceClos || `31-12-${etat.annee}`})
                </div>
                <div className="text-[11px] text-gray-500">
                  {systeme === "SMT" ? "9 feuilles SMT" : "67 feuilles DGI (GARDE, R1-R4, Bilan, Résultat, TFT, Notes 1-35)"}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-gray-500">Bilan (Actif / Passif)</div>
                <div className="font-mono font-semibold text-gray-900 dark:text-white">
                  Actif : {formatCurrency(etat.bilan?.actif?.totalActif)}
                </div>
                <div className="font-mono text-gray-600 dark:text-gray-300">
                  Passif : {formatCurrency(etat.bilan?.passif?.totalPassif)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-gray-500">Résultat &amp; Équilibre</div>
                <div className="font-mono font-semibold text-gray-900 dark:text-white">
                  Résultat net : {formatCurrency(etat.compteResultat?.resultatNet)}
                </div>
                <div className={etat.bilan?.equilibre ? "text-emerald-600 font-semibold" : "text-rose-600 font-semibold"}>
                  {etat.bilan?.equilibre ? "Bilan équilibré (Actif = Passif)" : `Écart détecté : ${formatCurrency(etat.bilan?.ecart)}`}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/50 px-3 py-2 text-[11px] text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
              Options appliquées : <strong>{masquerNulles ? "Lignes nulles masquées" : "Toutes les rubriques affichées"}</strong> • Formules Excel natives et liens inter-feuilles préservés.
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <button
                type="button"
                disabled={isExportingExcel}
                onClick={() => setShowExcelPreviewModal(false)}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={isExportingExcel}
                onClick={handleExportExcelOfficiel}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 transition"
              >
                {isExportingExcel && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isExportingExcel ? "Génération en cours..." : "Confirmer et télécharger le classeur Excel"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
