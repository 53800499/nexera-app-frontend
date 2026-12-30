"use client";
import { formatAppCurrency, formatAppNumber, useActiveCurrency } from "@/shared/utils/currency";

import React, { useEffect, useState } from "react";
import { LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import type {
  ComptaExercice,
  GrandLivreCompte,
} from "../types/comptabilite.types";
import { Select2 } from "@/components/ui/Select2";
import { formatEcritureLibelle, formatPieceRef } from "../utils/ecritureFormat";
import { exportStructuredPdf } from "@/shared/utils/exportGenericPdf";
import { useAuthStore } from "@/modules/auth/store/authStore";
import {
  resolveDefaultExercice,
  setStoredActiveExerciceId,
} from "../utils/activeExercice";

export const GrandLivreView: React.FC = () => {
  const { showResult } = useActionFeedback();
  const tenantId = useAuthStore((s) => s.user?.tenantId);
  const [exercices, setExercices] = useState<ComptaExercice[]>([]);
  const [selectedExercice, setSelectedExercice] = useState<string>("");
  const [compteNumero, setCompteNumero] = useState<string>("");
  const [dateDebut, setDateDebut] = useState<string>("");
  const [dateFin, setDateFin] = useState<string>("");
  const [grandLivre, setGrandLivre] = useState<GrandLivreCompte[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    comptabiliteApi
      .getExercices()
      .then((exs) => {
        setExercices(exs);
        const courant = resolveDefaultExercice(exs, tenantId);
        if (courant) {
          setSelectedExercice(courant.id);
          chargerGrandLivre(courant.id);
        } else {
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.warn("Erreur chargement exercices comptables:", err instanceof Error ? err.message : String(err));
        setIsLoading(false);
        showResult({
          variant: "error",
          title: "Chargement impossible",
          message:
            err?.message ||
            "Impossible de charger les exercices comptables.",
        });
      });
  }, []);

  const chargerGrandLivre = async (exId?: string) => {
    const id = exId || selectedExercice;
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await comptabiliteApi.getGrandLivre({
        exerciceId: id,
        compteNumero: compteNumero || undefined,
        dateDebut: dateDebut || undefined,
        dateFin: dateFin || undefined,
      });
      setGrandLivre(data);
    } catch (err: any) {
      const msg = err?.message || "Impossible de charger le Grand Livre.";
      console.warn("Erreur chargement Grand Livre:", msg);
      showResult({
        variant: "error",
        title: "Chargement impossible",
        message: msg,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const { symbol: currencySymbol } = useActiveCurrency();
  const formatCurrency = (val: number) =>
    formatAppCurrency(val || 0);
  const formatAmount = (val: number) =>
    formatAppNumber(val || 0);

  return (
    <div className="space-y-6">
      {/* Title & Filters */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Grand Livre Général
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Détail chronologique des mouvements validés par compte, avec solde progressif.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const ex = exercices.find((e) => e.id === selectedExercice);
            const rows: string[][] = [];
            for (const c of grandLivre as any[]) {
              for (const l of c.lignes || []) {
                rows.push([
                  `${c.numeroCompte || c.compteNumero || ""} ${c.intitule || c.compteIntitule || ""}`.trim(),
                  l.dateEcriture ? new Date(l.dateEcriture).toLocaleDateString("fr-FR") : "",
                  formatEcritureLibelle(l.libelle || ""),
                  formatCurrency(l.montantDebit ?? l.debit ?? 0),
                  formatCurrency(l.montantCredit ?? l.credit ?? 0),
                  formatCurrency(l.soldeProgressif || 0),
                ]);
              }
            }
            void exportStructuredPdf({
              fileName: `Grand_Livre_${ex?.annee || "Exercice"}.pdf`,
              title: `Grand Livre Général - Exercice ${ex?.annee || ""}`,
              orientation: "landscape",
              sections: [
                {
                  type: "table",
                  headers: ["Compte", "Date", "Libellé", "Débit", "Crédit", "Solde"],
                  rightAlignCols: [3, 4, 5],
                  rows: rows.length > 0 ? rows : [["-", "-", "Aucun mouvement", "0", "0", "0"]],
                },
              ],
            });
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50/70 px-4 py-2.5 text-sm font-medium text-brand-700 shadow-theme-xs hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 justify-center transition"
        >
          Exporter PDF
        </button>
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-4">
        <div>
          <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
            Exercice
          </label>
          <Select2
            value={selectedExercice}
            onChange={(e) => {
              setSelectedExercice(e.target.value);
              setStoredActiveExerciceId(e.target.value, tenantId);
              chargerGrandLivre(e.target.value);
            }}
            className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            {exercices.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.annee} ({ex.statut})
              </option>
            ))}
          </Select2>
        </div>

        <div>
          <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
            Filtre Compte (N° ou Racine)
          </label>
          <input
            type="text"
            placeholder="Ex: 521, 411, 701..."
            value={compteNumero}
            onChange={(e) => setCompteNumero(e.target.value)}
            className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
          />
        </div>

        <div>
          <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
            Date Début
          </label>
          <input
            type="date"
            value={dateDebut}
            onChange={(e) => setDateDebut(e.target.value)}
            className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
          />
        </div>

        <div className="flex items-end">
          <button
            onClick={() => chargerGrandLivre()}
            className="inline-flex items-center justify-center gap-2 w-full rounded-lg bg-brand-500 py-2.5 text-sm font-medium text-white hover:bg-brand-600 shadow-theme-xs transition"
          >
            Filtrer
          </button>
        </div>
      </div>

      {/* Grand Livre per Account */}
      {isLoading ? (
        <LoadingBlock label="Chargement en cours" minHeight="min-h-[240px]" />
      ) : grandLivre.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-12 text-center text-gray-400 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          Aucun compte mouvementé avec écriture validée pour cette sélection.
        </div>
      ) : (
        <div className="space-y-6">
          {grandLivre.map((c) => (
            <div
              key={c.compteId}
              className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
            >
              {/* Account Header */}
              <div className="flex flex-wrap items-center justify-between border-b border-gray-200 bg-gray-50/80 px-5 py-3 dark:border-gray-800 dark:bg-gray-800/60">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-base font-bold text-blue-600 dark:text-blue-400">
                    {c.numeroCompte}
                  </span>
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    {c.intituleCompte}
                  </span>
                  <span className="rounded bg-gray-200 px-2 py-0.5 text-[10px] font-bold text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                    Classe {c.classe}
                  </span>
                </div>
                <div className="flex items-center gap-6 font-mono text-xs">
                  <div>
                    <span className="text-gray-400">Total Débit : </span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {formatCurrency(c.totalDebit)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">Total Crédit : </span>
                    <span className="font-bold text-gray-900 dark:text-white">
                      {formatCurrency(c.totalCredit)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">Solde : </span>
                    <span
                      className={`font-bold ${
                        c.soldeFinal >= 0
                          ? "text-blue-600 dark:text-blue-400"
                          : "text-purple-600 dark:text-purple-400"
                      }`}
                    >
                      {c.soldeFinal >= 0 ? "D: " : "C: "}
                      {formatCurrency(Math.abs(c.soldeFinal))}
                    </span>
                  </div>
                </div>
              </div>

              {/* Transactions Table */}
              <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-500 dark:border-gray-800">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">N° Écriture</th>
                    <th className="py-2.5 px-4">Journal</th>
                    <th className="py-2.5 px-4">Pièce</th>
                    <th className="py-2.5 px-4">Libellé</th>
                    <th className="py-2.5 px-4 text-right">Débit ({currencySymbol})</th>
                    <th className="py-2.5 px-4 text-right">Crédit ({currencySymbol})</th>
                    <th className="py-2.5 px-4 text-right">Solde Progressif ({currencySymbol})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {c.lignes.map((l) => (
                    <tr key={l.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30">
                      <td className="py-2.5 px-4 text-gray-800 dark:text-gray-200">
                        {new Date(l.dateEcriture).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-medium text-gray-600 dark:text-gray-300">
                        {l.numEcriture}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-gray-700 dark:text-gray-300">
                        {l.journalCode}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-gray-500">
                        {formatPieceRef(l.pieceRef)}
                      </td>
                      <td className="py-2.5 px-4 text-gray-700 dark:text-gray-300">
                        {formatEcritureLibelle(l.libelle)}
                        {l.compteAuxiliaire && (
                          <span className="ml-2 text-[10px] text-indigo-500 font-mono">
                            [{l.compteAuxiliaire.code}]
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-gray-900 dark:text-white">
                        {l.debit > 0 ? formatAmount(l.debit) : "-"}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-gray-900 dark:text-white">
                        {l.credit > 0 ? formatAmount(l.credit) : "-"}
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono font-bold ${
                          l.soldeProgressif >= 0
                            ? "text-blue-600 dark:text-blue-400"
                            : "text-purple-600 dark:text-purple-400"
                        }`}
                      >
                        {formatAmount(l.soldeProgressif)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
