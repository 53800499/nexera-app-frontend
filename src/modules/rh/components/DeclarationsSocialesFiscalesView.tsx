"use client";

import React, { useEffect, useState } from "react";
import { rhApi } from "../services/rhApi.service";
import type { RhDeclarationSocialeFiscale } from "../types/rh.types";
import { DocsIcon, DownloadIcon } from "@/icons";
import { formatDeclarationType, formatDeclarationStatus } from "../utils/rhFormatters";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { Select2 } from "@/components/ui/Select2";

export const DeclarationsSocialesFiscalesView: React.FC = () => {
  const { runAction } = useActionFeedback();
  const [declarations, setDeclarations] = useState<RhDeclarationSocialeFiscale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [annee, setAnnee] = useState(new Date().getFullYear());

  const fetchDeclarations = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await rhApi.listDeclarations(undefined, annee);
      setDeclarations(Array.isArray(res) ? res : ((res as any)?.data || []));
    } catch (err: any) {
      console.warn("Erreur déclarations:", err?.message || err);
      setError(
        err?.message ||
          "Serveur ou réseau indisponible. Vérifiez la connexion au serveur API et réessayez.",
      );
      setDeclarations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeclarations();
  }, [annee]);

  const formatCurrency = (val?: number) =>
    new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: "XOF",
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }).format(val || 0);

  const safeDeclarations = Array.isArray(declarations) ? declarations : [];

  const handleExportDeclarations = async (format: "csv" | "xlsx") => {
    if (safeDeclarations.length === 0) return;
    const XLSX = await import("xlsx");
    const rows = safeDeclarations.map((d) => ({
      Periode: d.periodeDeclaration,
      TypeDeclaration: d.typeDeclaration,
      Libelle: formatDeclarationType(d.typeDeclaration),
      Etablissement: d.etablissement?.raisonSociale || "",
      AssietteBrute: d.montantBase || 0,
      MontantDuFCFA: d.montantTotal || 0,
      NombreSalaries: d.nombreSalariesConcernes || 0,
      DateLimiteLegale: d.dateLimiteLegale
        ? new Date(d.dateLimiteLegale).toISOString().slice(0, 10)
        : "",
      Statut: d.statut,
    }));
    const fileName = `declarations_sociales_fiscales_${annee}.${format}`;
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Declarations");
    XLSX.writeFile(wb, fileName, { bookType: format });
    rhApi
      .logExportJob({
        entiteCible: "rh_declaration_sociale_fiscale",
        nomFichier: fileName,
        nombreLignes: rows.length,
      })
      .catch(() => {});
  };

  const handleExportNominatif = async (dec: RhDeclarationSocialeFiscale) => {
    try {
      const data = await rhApi.getDeclarationNominatif(dec.id);
      const rows = (data?.lignes || []).map((l: any) => ({
        Matricule: l.matricule,
        Salarie: l.nomComplet,
        NPI: l.npi,
        Numero_CNSS: l.numeroCnss,
        IFU: l.numeroIfu,
        Enfants: l.nombreEnfants,
        Salaire_Brut: l.salaireBrut,
        Brut_Imposable: l.brutImposable,
        ITS: l.montantIts,
        VPS_Patronal: l.montantVps,
        CNSS_Salariale: l.montantCnssSalariale,
        CNSS_Patronale: l.montantCnssPatronale,
        Total_CNSS: l.totalCnss,
        Net_A_Payer: l.netAPayer,
      }));
      if (rows.length === 0) return;
      const XLSX = await import("xlsx");
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Nominatif");
      const fileName = `Nominatif_${dec.typeDeclaration}_${dec.periodeDeclaration}.xlsx`;
      XLSX.writeFile(wb, fileName);
      rhApi
        .logExportJob({
          entiteCible: "rh_declaration_nominatif",
          nomFichier: fileName,
          nombreLignes: rows.length,
        })
        .catch(() => {});
    } catch (err: any) {
      setError(err?.message || "Impossible d'exporter l'état nominatif.");
    }
  };

  const handleExportDas = async () => {
    try {
      const data = await rhApi.getDasAnnuelle(annee);
      const rows = (data?.lignes || []).map((l: any) => ({
        Matricule: l.matricule,
        Salarie: l.nomComplet,
        NPI: l.npi,
        Numero_CNSS: l.numeroCnss,
        IFU: l.numeroIfu,
        Mois_Travailles: l.moisTravailles,
        Cumul_Brut: l.totalBrut,
        Cumul_Brut_Imposable: l.totalBrutImposable,
        Cumul_ITS: l.totalIts,
        Cumul_VPS: l.totalVps,
        Cumul_CNSS_Salariale: l.totalCnssSalariale,
        Cumul_CNSS_Patronale: l.totalCnssPatronale,
        Cumul_Total_CNSS: l.totalCnss,
        Cumul_Net_Paye: l.totalNetAPayer,
      }));
      if (rows.length === 0) {
        setError(`Aucun bulletin trouvé pour générer la DAS ${annee}.`);
        return;
      }
      const XLSX = await import("xlsx");
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, `DAS_${annee}`);
      const fileName = `DAS_Annuelle_${annee}.xlsx`;
      XLSX.writeFile(wb, fileName);
      rhApi
        .logExportJob({
          entiteCible: "rh_das_annuelle",
          nomFichier: fileName,
          nombreLignes: rows.length,
        })
        .catch(() => {});
    } catch (err: any) {
      setError(err?.message || "Impossible de générer la DAS annuelle.");
    }
  };

  const handleUpdateStatut = async (
    dec: RhDeclarationSocialeFiscale,
    statut: "TRANSMIS_M7" | "PAYE",
  ) => {
    const isPay = statut === "PAYE";
    await runAction({
      confirm: {
        title: isPay
          ? `Confirmer le paiement (${formatDeclarationType(dec.typeDeclaration)}) ?`
          : `Marquer la déclaration comme transmise ?`,
        message: isPay
          ? `Montant : ${formatCurrency(dec.montantTotal)}. Le paiement générera automatiquement l'écriture comptable de décaissement (4311/4471 -> 5211) et mettra à jour le calendrier fiscal.`
          : `La déclaration ${dec.periodeDeclaration} passera au statut Transmise.`,
        confirmLabel: isPay ? "Confirmer le paiement" : "Marquer transmise",
        variant: isPay ? "warning" : "default",
      },
      loadingMessage: isPay
        ? "Enregistrement du paiement et comptabilisation..."
        : "Mise à jour du statut...",
      success: {
        title: isPay ? "Déclaration payée et comptabilisée" : "Déclaration mise à jour",
        message: isPay
          ? "Le règlement a été enregistré en Comptabilité (Trésorerie) et synchronisé avec la Fiscalité."
          : "Le statut de la déclaration a été mis à jour.",
      },
      error: {
        title: "Erreur de mise à jour",
        message: "Impossible de mettre à jour cette déclaration.",
      },
      action: async () => {
        await rhApi.updateDeclarationStatus(dec.id, {
          statut,
          modePaiement: "VIREMENT_BANCAIRE",
        });
        await fetchDeclarations();
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Déclarations Fiscales & Sociales
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Déclarations mensuelles ITS, VPS (4 %) et Cotisations CNSS (Bénin / DGI / CNSS)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button
            type="button"
            disabled={safeDeclarations.length === 0}
            onClick={() => handleExportDeclarations("csv")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 transition shadow-theme-xs"
          >
            <DownloadIcon className="h-4 w-4 shrink-0" />
            <span>Export CSV / Tiers</span>
          </button>
          <button
            type="button"
            disabled={safeDeclarations.length === 0}
            onClick={() => handleExportDeclarations("xlsx")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-2 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 transition shadow-theme-xs"
          >
            <DownloadIcon className="h-4 w-4 shrink-0" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportDas}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition shadow-theme-xs"
          >
            <DownloadIcon className="h-4 w-4 shrink-0" />
            <span>DAS Annuelle ({annee})</span>
          </button>
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider ml-1">Année :</span>
          <Select2
            value={annee}
            onChange={(e) => setAnnee(parseInt(e.target.value, 10))}
            className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-sm font-bold text-gray-700 shadow-2xs focus:border-brand-500 focus:outline-hidden dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
          >
            <option value={2027}>2027</option>
            <option value={2026}>2026 (CGI 2026)</option>
            <option value={2025}>2025</option>
          </Select2>
        </div>
      </div>

      {/* Barre de statut */}
      <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 shadow-xs">
        <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Déclarations obligatoires (DGI & CNSS)
        </div>
        <div className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-400">
          {safeDeclarations.length} déclaration(s)
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-warning-200 bg-warning-50 p-4 text-sm text-warning-800 dark:border-warning-900/50 dark:bg-warning-950/50 dark:text-warning-300">
          <span>{error}</span>
          <button
            onClick={fetchDeclarations}
            className="ml-4 font-semibold text-brand-600 dark:text-brand-400 hover:underline"
          >
            Réactualiser
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
            <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
              <tr>
                <th className="px-6 py-4">Période</th>
                <th className="px-6 py-4">Type de Déclaration</th>
                <th className="px-6 py-4">Établissement</th>
                <th className="px-6 py-4 text-right">Assiette / Base Brute</th>
                <th className="px-6 py-4 text-right">Montant Dû (FCFA)</th>
                <th className="px-6 py-4">Salariés</th>
                <th className="px-6 py-4">Date Limite Légale</th>
                <th className="px-6 py-4">Statut</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-6 text-center text-gray-500">
                    <LoadingBlock bare size="md" label="Chargement en cours" />
                  </td>
                </tr>
              ) : error && safeDeclarations.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-6">
                    <ErrorState
                      title="Serveur ou réseau indisponible"
                      message={error}
                      onRetry={fetchDeclarations}
                    />
                  </td>
                </tr>
              ) : safeDeclarations.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-gray-500">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
                      <DocsIcon className="h-6 w-6 shrink-0 text-gray-400" />
                    </div>
                    <p className="font-semibold text-gray-700 dark:text-gray-300">Aucune déclaration générée pour {annee}</p>
                    <p className="mt-1 text-xs text-gray-400">Ouvrez un cycle de paie et cliquez sur "Déclarations fiscales & sociales".</p>
                  </td>
                </tr>
              ) : (
                safeDeclarations.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50 transition-colors">
                    <td className="px-6 py-4 font-mono font-bold text-gray-900 dark:text-white">
                      {d.periodeDeclaration}
                    </td>
                    <td className="px-6 py-4 font-semibold text-gray-900 dark:text-white">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-xs font-bold text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
                          {d.typeDeclaration.startsWith("ITS") ? "ITS" : d.typeDeclaration.startsWith("VPS") ? "VPS" : "CNSS"}
                        </span>
                        <span>{formatDeclarationType(d.typeDeclaration)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">{d.etablissement?.raisonSociale}</td>
                    <td className="px-6 py-4 text-right font-mono">{formatCurrency(d.montantBase)}</td>
                    <td className="px-6 py-4 text-right font-mono font-bold text-red-600 dark:text-red-400">
                      {formatCurrency(d.montantTotal)}
                    </td>
                    <td className="px-6 py-4">{d.nombreSalariesConcernes} salariés</td>
                    <td className="px-6 py-4 text-xs font-medium text-amber-700 dark:text-amber-400">
                      Avant le {d.dateLimiteLegale ? new Date(d.dateLimiteLegale).toLocaleDateString("fr-FR") : "-"}
                    </td>
                    <td className="px-6 py-4">
                      {(() => {
                        const st = formatDeclarationStatus(d.statut);
                        return (
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.badgeClass}`}>
                            {st.label}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleExportNominatif(d)}
                          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                        >
                          Nominatif
                        </button>
                        {d.statut === "A_DECLARER" && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatut(d, "TRANSMIS_M7")}
                            className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300"
                          >
                            Déclarer
                          </button>
                        )}
                        {d.statut !== "PAYE" && (
                          <button
                            type="button"
                            onClick={() => handleUpdateStatut(d, "PAYE")}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-500"
                          >
                            Payer
                          </button>
                        )}
                      </div>
                    </td>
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
