"use client";

import React, { useEffect, useState } from "react";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { cabinetApi } from "../services/cabinetApi.service";
import { formatEcritureLibelle, formatEcritureOrigine } from "@/modules/comptabilite/utils/ecritureFormat";

const formatCurrency = (val?: number | null) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "XOF",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));

export function CompanyAccountingTab({ companyTenantId }: { companyTenantId: string }) {
  const { confirm, showResult } = useActionFeedback();
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [validatingId, setValidatingId] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await cabinetApi.getCompanyAccounting(companyTenantId);
      setData(res);
    } catch (err: any) {
      setError(err?.message || "Impossible de charger la comptabilité de ce dossier.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [companyTenantId]);

  const handleValider = async (ec: any) => {
    const ok = await confirm({
      title: "Valider définitivement cette écriture ?",
      message: `L'écriture « ${formatEcritureLibelle(ec.libelle)} » (${formatCurrency(ec.totalDebit)}) sera définitivement verrouillée sur le dossier du client.`,
      confirmLabel: "Valider définitivement",
    });
    if (!ok) return;

    setValidatingId(ec.id);
    try {
      const res = await cabinetApi.validateCompanyEcriture(companyTenantId, ec.id);
      await load();
      await showResult({
        variant: "success",
        title: "Écriture validée",
        message: res.message,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Validation impossible",
        message: err?.message || "Erreur lors de la validation.",
      });
    } finally {
      setValidatingId(null);
    }
  };

  if (isLoading) return <LoadingBlock label="Chargement de la comptabilité du dossier..." />;
  if (error) return <ErrorState title="Accès comptabilité" message={error} onRetry={load} />;
  if (!data?.exerciceActif) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700">
        Aucun exercice comptable ouvert ou initialisé sur ce dossier client.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs text-gray-500">Exercice actif</p>
          <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
            {data.exerciceActif.code || data.exerciceActif.annee} ({data.exerciceActif.statut})
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs text-gray-500">Écritures à valider</p>
          <p className="mt-1 text-lg font-bold text-amber-600 dark:text-amber-400">
            {data.kpis.ecrituresEnAttente} en attente • {data.kpis.ecrituresValidees} validées
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs text-gray-500">Total Mouvements Validés</p>
          <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
            {formatCurrency(data.kpis.totalDebit)}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-xs text-gray-500">Résultat Net Estimé (Cl. 7 - Cl. 6)</p>
          <p
            className={`mt-1 text-lg font-bold ${
              data.kpis.resultatNetEstime >= 0
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {formatCurrency(data.kpis.resultatNetEstime)}
          </p>
        </div>
      </div>

      {/* Écritures récentes & en attente */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
        <div className="border-b border-gray-100 p-4 dark:border-gray-800">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            Écritures comptables récentes & File de révision ({data.ecritures.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Journal</th>
                <th className="px-4 py-2.5">Libellé</th>
                <th className="px-4 py-2.5">Origine</th>
                <th className="px-4 py-2.5 text-right">Montant</th>
                <th className="px-4 py-2.5 text-center">Statut</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {data.ecritures.map((ec: any) => (
                <tr key={ec.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/40">
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    {new Date(ec.dateEcriture).toLocaleDateString("fr-FR")}
                  </td>
                  <td className="px-4 py-2.5 font-mono font-bold">
                    {ec.journal?.codeJournal || "OD"}
                  </td>
                  <td className="px-4 py-2.5 max-w-xs truncate font-medium text-gray-900 dark:text-white">
                    {formatEcritureLibelle(ec.libelle)}
                  </td>
                  <td className="px-4 py-2.5 text-gray-500">
                    {formatEcritureOrigine(ec.origine)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-semibold whitespace-nowrap">
                    {formatCurrency(ec.totalDebit)}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        ec.statut === "VALIDEE"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                      }`}
                    >
                      {ec.statut === "VALIDEE" ? "Validée" : "À valider"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {ec.statut !== "VALIDEE" && (
                      <button
                        type="button"
                        disabled={validatingId === ec.id}
                        onClick={() => handleValider(ec)}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700 disabled:opacity-50 transition"
                      >
                        {validatingId === ec.id ? "Validation..." : "Valider"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Balance générale */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
        <div className="border-b border-gray-100 p-4 dark:border-gray-800">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            Balance Générale des comptes validés ({data.balance.length} comptes)
          </h3>
        </div>
        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/60 dark:text-gray-400 sticky top-0">
              <tr>
                <th className="px-4 py-2.5">Compte</th>
                <th className="px-4 py-2.5">Libellé</th>
                <th className="px-4 py-2.5 text-right">Total Débit</th>
                <th className="px-4 py-2.5 text-right">Total Crédit</th>
                <th className="px-4 py-2.5 text-right">Solde Débiteur</th>
                <th className="px-4 py-2.5 text-right">Solde Créditeur</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {data.balance.map((b: any) => (
                <tr key={b.numeroCompte}>
                  <td className="px-4 py-2 font-mono font-bold text-gray-900 dark:text-white">
                    {b.numeroCompte}
                  </td>
                  <td className="px-4 py-2 text-gray-700 dark:text-gray-300">{b.libelle}</td>
                  <td className="px-4 py-2 text-right">{formatCurrency(b.totalDebit)}</td>
                  <td className="px-4 py-2 text-right">{formatCurrency(b.totalCredit)}</td>
                  <td className="px-4 py-2 text-right font-semibold">
                    {b.soldeDebiteur > 0 ? formatCurrency(b.soldeDebiteur) : "—"}
                  </td>
                  <td className="px-4 py-2 text-right font-semibold">
                    {b.soldeCrediteur > 0 ? formatCurrency(b.soldeCrediteur) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function CompanyTaxTab({ companyTenantId }: { companyTenantId: string }) {
  const { confirm, showResult } = useActionFeedback();
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visingId, setVisingId] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await cabinetApi.getCompanyTax(companyTenantId);
      setData(res);
    } catch (err: any) {
      setError(err?.message || "Impossible de charger les données fiscales de ce dossier.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [companyTenantId]);

  const handleViserLiasse = async (liasse: any, annee: number) => {
    const ok = await confirm({
      title: `Apposer le visa cabinet sur la liasse ${annee} ?`,
      message: "La liasse fiscale sera marquée comme certifiée et validée par le cabinet.",
      confirmLabel: "Apposer le visa",
    });
    if (!ok) return;

    setVisingId(liasse.id);
    try {
      const res = await cabinetApi.viserCompanyLiasse(companyTenantId, liasse.id);
      await load();
      await showResult({
        variant: "success",
        title: "Visa cabinet apposé",
        message: res.message,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Visa impossible",
        message: err?.message || "Impossible de viser cette liasse.",
      });
    } finally {
      setVisingId(null);
    }
  };

  if (isLoading) return <LoadingBlock label="Chargement des déclarations fiscales..." />;
  if (error) return <ErrorState title="Accès fiscalité" message={error} onRetry={load} />;
  if (!data?.contribuable) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700">
        Aucun profil fiscal contribuable configuré sur ce dossier client.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-gray-500">Profil Contribuable</p>
          <p className="text-base font-bold text-gray-900 dark:text-white">
            IFU : <span className="font-mono">{data.contribuable.identifiantFiscalUnique}</span>
          </p>
        </div>
        <div className="text-xs text-gray-500">
          Secteur : <strong className="text-gray-800 dark:text-gray-200">{data.contribuable.secteurActivite || "Standard"}</strong>
        </div>
      </div>

      {/* Liasses fiscales & IS */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
        <div className="border-b border-gray-100 p-4 dark:border-gray-800">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            Impôt sur les Sociétés (IS) & Liasses Fiscales SYSCOHADA
          </h3>
        </div>
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {(data.exercicesFiscaux || []).length === 0 ? (
            <p className="p-4 text-xs text-gray-500">Aucun exercice fiscal enregistré.</p>
          ) : (
            data.exercicesFiscaux.map((ex: any) => {
              const annee = new Date(ex.dateFin).getFullYear();
              const liasse = ex.liasseFiscale;
              return (
                <div
                  key={ex.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4"
                >
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-gray-900 dark:text-white">
                      Exercice {annee}
                    </p>
                    <p className="text-xs text-gray-500">
                      IS dû : <strong>{formatCurrency(ex.calculIs?.isDu)}</strong> • Résultat fiscal :{" "}
                      <strong>{formatCurrency(ex.calculIs?.resultatFiscal)}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {liasse ? (
                      liasse.valideParCabinet ? (
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                          ✓ Liasse visée par le cabinet
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={visingId === liasse.id}
                          onClick={() => handleViserLiasse(liasse, annee)}
                          className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition"
                        >
                          {visingId === liasse.id ? "Signature..." : "Viser la liasse en 1 clic"}
                        </button>
                      )
                    ) : (
                      <span className="text-xs text-gray-400">Liasse non encore générée</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Déclarations TVA */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
        <div className="border-b border-gray-100 p-4 dark:border-gray-800">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            Déclarations de TVA ({data.declarationsTva?.length || 0})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
              <tr>
                <th className="px-4 py-2.5">Période</th>
                <th className="px-4 py-2.5 text-right">TVA Collectée</th>
                <th className="px-4 py-2.5 text-right">TVA Déductible</th>
                <th className="px-4 py-2.5 text-right">TVA Nette Due / Crédit</th>
                <th className="px-4 py-2.5 text-center">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {(data.declarationsTva || []).map((tva: any) => (
                <tr key={tva.id}>
                  <td className="px-4 py-2.5 font-mono font-bold">{tva.periode}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(tva.tvaCollectee)}</td>
                  <td className="px-4 py-2.5 text-right">{formatCurrency(tva.tvaDeductible)}</td>
                  <td className="px-4 py-2.5 text-right font-bold">{formatCurrency(tva.tvaNetteDue)}</td>
                  <td className="px-4 py-2.5 text-center">
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                      {tva.statut}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function CompanyPayrollTab({ companyTenantId }: { companyTenantId: string }) {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await cabinetApi.getCompanyPayroll(companyTenantId);
      setData(res);
    } catch (err: any) {
      setError(err?.message || "Impossible de charger la paie de ce dossier.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [companyTenantId]);

  if (isLoading) return <LoadingBlock label="Chargement des cycles de paie..." />;
  if (error) return <ErrorState title="Accès paie" message={error} onRetry={load} />;

  const cycles = data?.cycles || [];
  if (cycles.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700">
        Aucun cycle de paie enregistré sur ce dossier client.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
      <div className="border-b border-gray-100 p-4 dark:border-gray-800">
        <h3 className="text-sm font-bold text-gray-900 dark:text-white">
          Cycles de Paie & Charges Sociales ({cycles.length})
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
            <tr>
              <th className="px-4 py-2.5">Période</th>
              <th className="px-4 py-2.5 text-center">Bulletins</th>
              <th className="px-4 py-2.5 text-right">Masse Brute</th>
              <th className="px-4 py-2.5 text-right">Net à Payer</th>
              <th className="px-4 py-2.5 text-right">ITS + VPS</th>
              <th className="px-4 py-2.5 text-right">CNSS Totale</th>
              <th className="px-4 py-2.5 text-center">Statut</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {cycles.map((c: any) => (
              <tr key={c.id}>
                <td className="px-4 py-2.5 font-mono font-bold">
                  {String(c.mois).padStart(2, "0")}/{c.annee}
                </td>
                <td className="px-4 py-2.5 text-center">{c.nombreBulletins}</td>
                <td className="px-4 py-2.5 text-right">{formatCurrency(c.totalBrut)}</td>
                <td className="px-4 py-2.5 text-right font-semibold">{formatCurrency(c.totalNet)}</td>
                <td className="px-4 py-2.5 text-right">{formatCurrency(c.totalIts + c.totalVps)}</td>
                <td className="px-4 py-2.5 text-right">{formatCurrency(c.totalCnss)}</td>
                <td className="px-4 py-2.5 text-center">
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                    {c.statut}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function CompanyFeuillesMaitressesTab({ companyTenantId }: { companyTenantId: string }) {
  const [data, setData] = useState<{
    exerciceN: { id: string; code: string; statut: string } | null;
    exerciceN1: { id: string; code: string; statut: string } | null;
    cycles: Array<{
      code: string;
      label: string;
      soldeN: number;
      soldeN1: number;
      variation: number;
      variationPct: number | null;
      nbLignesN: number;
      comptes: Array<{
        numeroCompte: string;
        libelle: string;
        soldeN: number;
        soldeN1: number;
        variation: number;
      }>;
    }>;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seuilSignification, setSeuilSignification] = useState<number>(500000);
  const [onlySignificant, setOnlySignificant] = useState(false);
  const [expandedCycles, setExpandedCycles] = useState<Record<string, boolean>>({});

  const load = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await cabinetApi.getCompanyFeuillesMaitresses(companyTenantId);
      setData(res);
    } catch (err: any) {
      setError(err?.message || "Impossible de charger les feuilles maîtresses de révision.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [companyTenantId]);

  const toggleCycle = (code: string) => {
    setExpandedCycles((prev) => ({ ...prev, [code]: !prev[code] }));
  };

  if (isLoading) {
    return <LoadingBlock label="Calcul des feuilles maîtresses par cycles OHADA..." />;
  }
  if (error) {
    return <ErrorState title="Feuilles Maîtresses" message={error} onRetry={load} />;
  }
  if (!data?.exerciceN) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700">
        Aucun exercice comptable validé n&apos;est disponible pour établir les feuilles maîtresses sur ce dossier.
      </div>
    );
  }

  const allCycles = data.cycles || [];
  const significantCount = allCycles.filter((c) => Math.abs(c.variation) >= seuilSignification).length;
  const visibleCycles = onlySignificant
    ? allCycles.filter((c) => Math.abs(c.variation) >= seuilSignification)
    : allCycles;

  const handleExportCsv = () => {
    const header = [
      "Cycle",
      "Compte",
      "Libelle",
      `Solde ${data.exerciceN?.code || "N"}`,
      `Solde ${data.exerciceN1?.code || "N-1"}`,
      "Variation",
      "Significatif",
    ];
    const rows: string[][] = [];
    for (const c of visibleCycles) {
      const isSig = Math.abs(c.variation) >= seuilSignification ? "OUI" : "NON";
      rows.push([
        c.label,
        "TOTAL CYCLE",
        c.code,
        String(c.soldeN),
        String(c.soldeN1),
        String(c.variation),
        isSig,
      ]);
      for (const acc of c.comptes) {
        rows.push([
          c.code,
          acc.numeroCompte,
          acc.libelle,
          String(acc.soldeN),
          String(acc.soldeN1),
          String(acc.variation),
          Math.abs(acc.variation) >= seuilSignification ? "OUI" : "NON",
        ]);
      }
    }
    const csv = [header, ...rows]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";"))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `feuilles-maitresses-${data.exerciceN?.code || "N"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Bandeau de guidage & paramètres de révision */}
      <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4 dark:border-brand-500/30 dark:bg-brand-500/10">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
              Feuilles Maîtresses de Révision — Comparatif {data.exerciceN.code} vs{" "}
              {data.exerciceN1 ? data.exerciceN1.code : "Aucun N-1"}
            </h3>
            <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-300">
              Synthèse par cycle SYSCOHADA sur écritures validées uniquement. Ajustez votre seuil de signification pour cibler les variations significatives.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-gray-300">
              <span>Seuil (FCFA)</span>
              <input
                type="number"
                min={0}
                step={50000}
                value={seuilSignification}
                onChange={(e) => setSeuilSignification(Math.max(0, Number(e.target.value) || 0))}
                className="h-11 w-36 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </label>
            <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
              <input
                type="checkbox"
                checked={onlySignificant}
                onChange={(e) => setOnlySignificant(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
              />
              <span>Écarts significatifs ({significantCount})</span>
            </label>
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-11 rounded-lg border border-gray-300 bg-white px-4 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Exporter CSV
            </button>
          </div>
        </div>
      </div>

      {/* Tableau des 11 cycles OHADA */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
              <tr>
                <th className="px-4 py-3">Cycle SYSCOHADA</th>
                <th className="px-4 py-3 text-right">Solde {data.exerciceN.code}</th>
                <th className="px-4 py-3 text-right">
                  Solde {data.exerciceN1 ? data.exerciceN1.code : "N-1"}
                </th>
                <th className="px-4 py-3 text-right">Variation</th>
                <th className="px-4 py-3 text-right">Var. %</th>
                <th className="px-4 py-3 text-center">Seuil</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {visibleCycles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                    Aucun cycle ne dépasse le seuil de signification de {formatCurrency(seuilSignification)}.
                  </td>
                </tr>
              ) : (
                visibleCycles.map((cycle) => {
                  const isSignificant = Math.abs(cycle.variation) >= seuilSignification;
                  const isOpen = Boolean(expandedCycles[cycle.code]);
                  return (
                    <React.Fragment key={cycle.code}>
                      <tr
                        onClick={() => toggleCycle(cycle.code)}
                        className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/40"
                      >
                        <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                          <span className="mr-2 inline-block w-4 text-gray-400">
                            {isOpen ? "▾" : "▸"}
                          </span>
                          {cycle.label}
                          <span className="ml-2 text-[11px] font-normal text-gray-400">
                            ({cycle.comptes.length} comptes)
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-gray-900 dark:text-white">
                          {formatCurrency(cycle.soldeN)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-gray-600 dark:text-gray-300">
                          {formatCurrency(cycle.soldeN1)}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-mono font-semibold ${
                            cycle.variation > 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : cycle.variation < 0
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-gray-500"
                          }`}
                        >
                          {cycle.variation > 0 ? "+" : ""}
                          {formatCurrency(cycle.variation)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-gray-600 dark:text-gray-300">
                          {cycle.variationPct !== null
                            ? `${cycle.variationPct > 0 ? "+" : ""}${cycle.variationPct}%`
                            : "—"}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {isSignificant ? (
                            <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                              Significatif
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                              Sous seuil
                            </span>
                          )}
                        </td>
                      </tr>
                      {isOpen &&
                        (cycle.comptes.length === 0 ? (
                          <tr className="bg-gray-50/70 dark:bg-gray-800/30">
                            <td colSpan={6} className="px-10 py-2.5 text-gray-400 italic">
                              Aucun mouvement validé sur ce cycle.
                            </td>
                          </tr>
                        ) : (
                          cycle.comptes.map((acc) => {
                            const accSig = Math.abs(acc.variation) >= seuilSignification;
                            return (
                              <tr
                                key={`${cycle.code}-${acc.numeroCompte}`}
                                className="bg-gray-50/60 dark:bg-gray-800/25"
                              >
                                <td className="px-10 py-2 text-gray-700 dark:text-gray-300">
                                  <span className="mr-2 font-mono font-semibold text-brand-600 dark:text-brand-400">
                                    {acc.numeroCompte}
                                  </span>
                                  {acc.libelle}
                                </td>
                                <td className="px-4 py-2 text-right font-mono text-gray-800 dark:text-gray-200">
                                  {formatCurrency(acc.soldeN)}
                                </td>
                                <td className="px-4 py-2 text-right font-mono text-gray-500 dark:text-gray-400">
                                  {formatCurrency(acc.soldeN1)}
                                </td>
                                <td
                                  className={`px-4 py-2 text-right font-mono ${
                                    acc.variation > 0
                                      ? "text-emerald-600 dark:text-emerald-400"
                                      : acc.variation < 0
                                        ? "text-rose-600 dark:text-rose-400"
                                        : "text-gray-400"
                                  }`}
                                >
                                  {acc.variation > 0 ? "+" : ""}
                                  {formatCurrency(acc.variation)}
                                </td>
                                <td className="px-4 py-2 text-right text-gray-400">—</td>
                                <td className="px-4 py-2 text-center">
                                  {accSig ? (
                                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                                      À justifier
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-gray-400">OK</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })
                        ))}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
