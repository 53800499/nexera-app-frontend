"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Keyboard, Plus, Scale, Sparkles, Trash2, X } from "lucide-react";
import Button from "@/components/ui/button/Button";
import { Select2 } from "@/components/ui/Select2";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import { formatComptaErrorMessage } from "../utils/comptaErrorGuide";
import type {
  ComptaCompte,
  ComptaCompteAuxiliaire,
  ComptaJournal,
} from "../types/comptabilite.types";

interface FastLine {
  compteId: string;
  compteAuxiliaireId?: string | null;
  libelleLigne: string;
  montantDebit: number;
  montantCredit: number;
}

interface QuickKilometerSaisiePanelProps {
  journaux: ComptaJournal[];
  comptesImputables: ComptaCompte[];
  auxiliaires: ComptaCompteAuxiliaire[];
  defaultJournalId?: string;
  onClose: () => void;
  onEntrySaved: () => Promise<void> | void;
  onRequestCreateCompte: (callback: (created: ComptaCompte) => void) => void;
  onRequestCreateTiers: (
    compte: ComptaCompte,
    tiersType: "CLIENT" | "FOURNISSEUR",
    callback: (aux: ComptaCompteAuxiliaire) => void,
  ) => void;
}

const emptyTwoLines = (): FastLine[] => [
  { compteId: "", compteAuxiliaireId: null, libelleLigne: "", montantDebit: 0, montantCredit: 0 },
  { compteId: "", compteAuxiliaireId: null, libelleLigne: "", montantDebit: 0, montantCredit: 0 },
];

export const QuickKilometerSaisiePanel: React.FC<QuickKilometerSaisiePanelProps> = ({
  journaux,
  comptesImputables,
  auxiliaires,
  defaultJournalId,
  onClose,
  onEntrySaved,
  onRequestCreateCompte,
  onRequestCreateTiers,
}) => {
  const [journalId, setJournalId] = useState(defaultJournalId || journaux[0]?.id || "");
  const [dateEcriture, setDateEcriture] = useState(() => new Date().toISOString().slice(0, 10));
  const [pieceRef, setPieceRef] = useState("");
  const [libelle, setLibelle] = useState("");
  const [lignes, setLignes] = useState<FastLine[]>(emptyTwoLines);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sessionCount, setSessionCount] = useState(0);
  const [lastSavedLabel, setLastSavedLabel] = useState<string | null>(null);
  const pieceRefInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!journalId && journaux.length > 0) {
      setJournalId(defaultJournalId || journaux[0].id);
    }
  }, [journalId, journaux, defaultJournalId]);

  const totalDebit = useMemo(
    () => lignes.reduce((s, l) => s + (Number(l.montantDebit) || 0), 0),
    [lignes],
  );
  const totalCredit = useMemo(
    () => lignes.reduce((s, l) => s + (Number(l.montantCredit) || 0), 0),
    [lignes],
  );
  const ecart = Math.round((totalDebit - totalCredit) * 100) / 100;
  const isBalanced = Math.abs(ecart) <= 0.01 && totalDebit > 0;

  const handleAutoBalance = useCallback(() => {
    setLignes((prev) => {
      if (prev.length === 0) return prev;
      const copy = [...prev];
      // Trouver la dernière ligne sans montant, ou à défaut la dernière ligne
      let targetIdx = copy.length - 1;
      const emptyAmountIdx = [...copy]
        .reverse()
        .findIndex((l) => !Number(l.montantDebit) && !Number(l.montantCredit));
      if (emptyAmountIdx >= 0) {
        targetIdx = copy.length - 1 - emptyAmountIdx;
      }

      const otherDebit = copy.reduce(
        (s, l, i) => (i === targetIdx ? s : s + (Number(l.montantDebit) || 0)),
        0,
      );
      const otherCredit = copy.reduce(
        (s, l, i) => (i === targetIdx ? s : s + (Number(l.montantCredit) || 0)),
        0,
      );
      const diff = Math.round((otherDebit - otherCredit) * 100) / 100;
      if (Math.abs(diff) <= 0.01) return prev;

      if (diff > 0) {
        copy[targetIdx] = {
          ...copy[targetIdx],
          montantDebit: 0,
          montantCredit: diff,
        };
      } else {
        copy[targetIdx] = {
          ...copy[targetIdx],
          montantDebit: Math.abs(diff),
          montantCredit: 0,
        };
      }
      return copy;
    });
  }, []);

  const handleAddLine = useCallback(() => {
    setLignes((prev) => [
      ...prev,
      {
        compteId: "",
        compteAuxiliaireId: null,
        libelleLigne: libelle.trim(),
        montantDebit: 0,
        montantCredit: 0,
      },
    ]);
  }, [libelle]);

  const handleSave = useCallback(
    async (soumettreValidation: boolean) => {
      setErrorMsg(null);
      const validLines = lignes.filter(
        (l) => l.compteId && (Number(l.montantDebit) > 0 || Number(l.montantCredit) > 0),
      );
      if (!journalId) {
        setErrorMsg("Sélectionnez un journal comptable avant d'enregistrer.");
        return;
      }
      if (validLines.length < 2) {
        setErrorMsg("Saisissez au moins 2 lignes avec un compte et un montant > 0.");
        return;
      }
      if (Math.abs(ecart) > 0.01) {
        setErrorMsg(
          `Écriture déséquilibrée (écart de ${Math.abs(ecart).toLocaleString("fr-FR")} FCFA). Utilisez Alt+E ou le bouton « Équilibrer » pour solder automatiquement.`,
        );
        return;
      }

      const effectiveLibelle =
        libelle.trim() ||
        validLines.find((l) => l.libelleLigne.trim())?.libelleLigne.trim() ||
        "Écriture comptable";

      setIsSaving(true);
      try {
        await comptabiliteApi.createEcriture({
          journalId,
          dateEcriture,
          libelle: effectiveLibelle,
          pieceRef: pieceRef.trim() || undefined,
          soumettreValidation,
          lignes: validLines.map((l) => ({
            compteId: l.compteId,
            compteAuxiliaireId: l.compteAuxiliaireId || undefined,
            libelleLigne: l.libelleLigne.trim() || effectiveLibelle,
            montantDebit: Number(l.montantDebit) || 0,
            montantCredit: Number(l.montantCredit) || 0,
          })),
        });

        setSessionCount((c) => c + 1);
        setLastSavedLabel(
          `${effectiveLibelle} - ${totalDebit.toLocaleString("fr-FR")} FCFA (${soumettreValidation ? "Soumise en validation" : "Brouillon"
          })`,
        );

        // Conserve le même journal et la même date pour enchaîner immédiatement (saisie au kilomètre)
        setPieceRef("");
        setLibelle("");
        setLignes(emptyTwoLines());
        await onEntrySaved();
        setTimeout(() => pieceRefInputRef.current?.focus(), 40);
      } catch (err: any) {
        setErrorMsg(formatComptaErrorMessage(err, "Impossible d'enregistrer l'écriture."));
      } finally {
        setIsSaving(false);
      }
    },
    [journalId, dateEcriture, libelle, pieceRef, lignes, ecart, totalDebit, onEntrySaved],
  );

  // Raccourcis clavier globaux du panneau
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "e") {
        e.preventDefault();
        handleAutoBalance();
      } else if (e.altKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        handleAddLine();
      } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        void handleSave(Boolean(e.shiftKey));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleAutoBalance, handleAddLine, handleSave]);

  return (
    <section className="rounded-2xl border-2 border-brand-200 bg-white p-5 shadow-theme-sm dark:border-brand-500/30 dark:bg-gray-900">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-3 dark:border-gray-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
              <Keyboard className="h-3.5 w-3.5" />
              Saisie rapide au clavier
            </span>
            {sessionCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {sessionCount} écriture(s) saisie(s)
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Enchaînez vos écritures sans quitter la grille : le journal et la date restent conservés entre chaque pièce.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-1.5 text-[11px] text-gray-500 lg:flex">
            <kbd className="rounded border border-gray-300 bg-gray-50 px-1.5 py-0.5 font-mono text-[10px] dark:border-gray-700 dark:bg-gray-800">
              Alt+E
            </kbd>
            <span>Équilibrer</span>
            <kbd className="ml-2 rounded border border-gray-300 bg-gray-50 px-1.5 py-0.5 font-mono text-[10px] dark:border-gray-700 dark:bg-gray-800">
              Alt+L
            </kbd>
            <span>+ Ligne</span>
            <kbd className="ml-2 rounded border border-gray-300 bg-gray-50 px-1.5 py-0.5 font-mono text-[10px] dark:border-gray-700 dark:bg-gray-800">
              Ctrl+Entrée
            </kbd>
            <span>Enregistrer &amp; suivante</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <X className="h-3.5 w-3.5" />
            Fermer
          </button>
        </div>
      </div>

      {lastSavedLabel && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Dernière écriture enregistrée : <strong>{lastSavedLabel}</strong> - prêt pour la pièce suivante.
          </span>
        </div>
      )}

      {errorMsg && (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* En-tête de pièce persistant */}
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-3">
          <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300">
            Journal <span className="text-rose-500">*</span>
          </label>
          <Select2
            value={journalId}
            onChange={(e) => setJournalId(e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          >
            {journaux.map((j) => (
              <option key={j.id} value={j.id}>
                {j.codeJournal} - {j.libelle}
              </option>
            ))}
          </Select2>
        </div>

        <div className="md:col-span-2">
          <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300">
            Date <span className="text-rose-500">*</span>
          </label>
          <input
            type="date"
            value={dateEcriture}
            onChange={(e) => setDateEcriture(e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300">
            Réf. pièce
          </label>
          <input
            ref={pieceRefInputRef}
            type="text"
            value={pieceRef}
            onChange={(e) => setPieceRef(e.target.value)}
            placeholder="FAC-001, CHQ..."
            className="mt-1 h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </div>

        <div className="md:col-span-5">
          <label className="block text-[11px] font-semibold text-gray-700 dark:text-gray-300">
            Libellé général <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={libelle}
            onChange={(e) => setLibelle(e.target.value)}
            placeholder="Ex : Règlement facture client / Achat marchandises"
            className="mt-1 h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </div>
      </div>

      {/* Grille des lignes */}
      <div className="mt-4 space-y-2">
        {lignes.map((ligne, idx) => {
          const cptObj = comptesImputables.find((c) => c.id === ligne.compteId);
          const num = String(cptObj?.numero || cptObj?.numeroCompte || "");
          const tType: "CLIENT" | "FOURNISSEUR" | null = num.startsWith("411")
            ? "CLIENT"
            : num.startsWith("401")
              ? "FOURNISSEUR"
              : null;
          const filteredAux = tType ? auxiliaires.filter((a) => a.typeTiers === tType) : [];

          return (
            <div
              key={idx}
              className="grid grid-cols-12 items-center gap-2 rounded-lg border border-gray-200 bg-gray-50/50 p-2 dark:border-gray-800 dark:bg-gray-800/40"
            >
              <div className="col-span-4">
                <Select2
                  value={ligne.compteId}
                  onChange={(e) => {
                    const id = e.target.value;
                    const c = comptesImputables.find((item) => item.id === id);
                    const nextLabel = c?.intitule || c?.libelle || "";
                    setLignes((prev) => {
                      const copy = [...prev];
                      copy[idx] = {
                        ...copy[idx],
                        compteId: id,
                        compteAuxiliaireId: null,
                        libelleLigne: copy[idx].libelleLigne?.trim()
                          ? copy[idx].libelleLigne
                          : libelle.trim() || nextLabel,
                      };
                      return copy;
                    });
                    if (!libelle.trim() && nextLabel) setLibelle(nextLabel);
                  }}
                  className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                >
                  <option value="">Compte imputable...</option>
                  {comptesImputables.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.numero} - {c.intitule}
                    </option>
                  ))}
                </Select2>
              </div>

              <div className="col-span-4">
                <input
                  type="text"
                  value={ligne.libelleLigne}
                  onChange={(e) => {
                    const val = e.target.value;
                    setLignes((prev) => {
                      const copy = [...prev];
                      copy[idx].libelleLigne = val;
                      return copy;
                    });
                  }}
                  placeholder="Libellé ligne"
                  className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                />
              </div>

              <div className="col-span-2">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={ligne.montantDebit || ""}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    setLignes((prev) => {
                      const copy = [...prev];
                      copy[idx].montantDebit = val;
                      if (val > 0) copy[idx].montantCredit = 0;
                      return copy;
                    });
                  }}
                  placeholder="Débit"
                  className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-right font-mono text-xs text-blue-600 dark:border-gray-700 dark:bg-gray-900 dark:text-blue-400"
                />
              </div>

              <div className="col-span-2 flex items-center gap-1">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={ligne.montantCredit || ""}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0;
                    setLignes((prev) => {
                      const copy = [...prev];
                      copy[idx].montantCredit = val;
                      if (val > 0) copy[idx].montantDebit = 0;
                      return copy;
                    });
                  }}
                  placeholder="Crédit"
                  className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-right font-mono text-xs text-purple-600 dark:border-gray-700 dark:bg-gray-900 dark:text-purple-400"
                />
                {lignes.length > 2 && (
                  <button
                    type="button"
                    onClick={() => setLignes((prev) => prev.filter((_, i) => i !== idx))}
                    className="rounded p-1 text-gray-400 hover:text-rose-500"
                    title="Supprimer cette ligne"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {tType && cptObj && (
                <div className="col-span-12 mt-1 flex flex-wrap items-center gap-2 border-t border-gray-200/80 pt-2 dark:border-gray-700/70">
                  <span className="shrink-0 text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                    {tType === "CLIENT" ? "Tiers Client (411) :" : "Tiers Fournisseur (401) :"}
                  </span>
                  <div className="min-w-[200px] flex-1">
                    <Select2
                      value={ligne.compteAuxiliaireId || ""}
                      onChange={(e) => {
                        const val = e.target.value || null;
                        setLignes((prev) => {
                          const copy = [...prev];
                          copy[idx].compteAuxiliaireId = val;
                          return copy;
                        });
                      }}
                      className="h-9 w-full rounded-lg border border-gray-300 bg-white px-2.5 text-xs dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                    >
                      <option value="">
                        {tType === "CLIENT"
                          ? "Sélectionner un client existant (optionnel)..."
                          : "Sélectionner un fournisseur existant (optionnel)..."}
                      </option>
                      {filteredAux.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.codeAuxiliaire} - {a.intitule}
                        </option>
                      ))}
                    </Select2>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onRequestCreateTiers(cptObj, tType, (aux) => {
                        setLignes((prev) => {
                          const copy = [...prev];
                          if (copy[idx]) copy[idx].compteAuxiliaireId = aux.id;
                          return copy;
                        });
                      })
                    }
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {tType === "CLIENT" ? "Nouveau client" : "Nouveau fournisseur"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Barre d'actions & équilibre */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 dark:border-gray-800">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAddLine}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
          >
            <Plus className="h-3.5 w-3.5" />
            Ajouter ligne (Alt+L)
          </button>
          <button
            type="button"
            onClick={handleAutoBalance}
            disabled={Math.abs(ecart) <= 0.01}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-40 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300"
          >
            <Scale className="h-3.5 w-3.5" />
            Équilibrer (Alt+E)
          </button>
          <button
            type="button"
            onClick={() =>
              onRequestCreateCompte((created) => {
                const targetIdx = lignes.findIndex((l) => !l.compteId);
                const idx = targetIdx >= 0 ? targetIdx : lignes.length - 1;
                setLignes((prev) => {
                  const copy = [...prev];
                  if (copy[idx]) copy[idx].compteId = created.id;
                  return copy;
                });
              })
            }
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Créer un compte
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 font-mono text-xs">
            <span>
              D : <strong className="text-blue-600 dark:text-blue-400">{totalDebit.toLocaleString("fr-FR")}</strong>
            </span>
            <span>
              C : <strong className="text-purple-600 dark:text-purple-400">{totalCredit.toLocaleString("fr-FR")}</strong>
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-sans text-[11px] font-bold ${isBalanced
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                  : "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                }`}
            >
              {isBalanced
                ? "Équilibrée ✓"
                : `Écart : ${Math.abs(ecart).toLocaleString("fr-FR")}`}
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSaving || !isBalanced}
            onClick={() => void handleSave(false)}
          >
            {isSaving ? "..." : "Brouillon & suivante"}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isSaving || !isBalanced}
            onClick={() => void handleSave(true)}
          >
            {isSaving ? "Enregistrement..." : "Soumettre & suivante"}
          </Button>
        </div>
      </div>
    </section>
  );
};

