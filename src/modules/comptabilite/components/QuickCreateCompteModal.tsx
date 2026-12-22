"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Plus, CheckCircle2, AlertCircle } from "lucide-react";
import Button from "@/components/ui/button/Button";
import { Select2 } from "@/components/ui/Select2";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import type { ComptaCompte } from "../types/comptabilite.types";

const SYSCOHADA_CLASSES: Record<number, { label: string; defaultSens: "DEBITEUR" | "CREDITEUR" }> = {
  1: { label: "Classe 1 — Comptes de ressources durables", defaultSens: "CREDITEUR" },
  2: { label: "Classe 2 — Comptes d'actif immobilisé", defaultSens: "DEBITEUR" },
  3: { label: "Classe 3 — Comptes de stocks", defaultSens: "DEBITEUR" },
  4: { label: "Classe 4 — Comptes de tiers", defaultSens: "DEBITEUR" },
  5: { label: "Classe 5 — Comptes de trésorerie", defaultSens: "DEBITEUR" },
  6: { label: "Classe 6 — Comptes de charges", defaultSens: "DEBITEUR" },
  7: { label: "Classe 7 — Comptes de produits", defaultSens: "CREDITEUR" },
  8: { label: "Classe 8 — Autres charges & produits HAO", defaultSens: "DEBITEUR" },
};

function inferSensAttendu(numero: string): "DEBITEUR" | "CREDITEUR" {
  const clean = numero.trim().toUpperCase();
  if (!clean) return "DEBITEUR";
  if (
    clean.startsWith("40") ||
    clean.startsWith("42") ||
    clean.startsWith("43") ||
    clean.startsWith("44") ||
    clean.startsWith("28") ||
    clean.startsWith("29") ||
    clean.startsWith("39") ||
    clean.startsWith("49") ||
    clean.startsWith("59")
  ) {
    return "CREDITEUR";
  }
  const cls = parseInt(clean.charAt(0), 10);
  return SYSCOHADA_CLASSES[cls]?.defaultSens || "DEBITEUR";
}

interface QuickCreateCompteModalProps {
  isOpen: boolean;
  existingComptes: ComptaCompte[];
  onClose: () => void;
  onCreatedOrSelected: (compte: ComptaCompte) => void;
}

export const QuickCreateCompteModal: React.FC<QuickCreateCompteModalProps> = ({
  isOpen,
  existingComptes,
  onClose,
  onCreatedOrSelected,
}) => {
  const [numero, setNumero] = useState("");
  const [intitule, setIntitule] = useState("");
  const [sensAttendu, setSensAttendu] = useState<"DEBITEUR" | "CREDITEUR">("DEBITEUR");
  const [sensTouched, setSensTouched] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setNumero("");
      setIntitule("");
      setSensAttendu("DEBITEUR");
      setSensTouched(false);
      setApiError(null);
    }
  }, [isOpen]);

  const normalizedNumero = numero.trim().toUpperCase();
  const detectedClass = useMemo(() => {
    if (!normalizedNumero) return null;
    const c = parseInt(normalizedNumero.charAt(0), 10);
    return SYSCOHADA_CLASSES[c] ? { num: c, ...SYSCOHADA_CLASSES[c] } : null;
  }, [normalizedNumero]);

  useEffect(() => {
    if (!sensTouched && normalizedNumero) {
      setSensAttendu(inferSensAttendu(normalizedNumero));
    }
  }, [normalizedNumero, sensTouched]);

  const existingMatch = useMemo(() => {
    if (!normalizedNumero) return null;
    return (
      existingComptes.find(
        (c) => (c.numero || c.numeroCompte || "").toUpperCase() === normalizedNumero,
      ) || null
    );
  }, [existingComptes, normalizedNumero]);

  const validationError = useMemo(() => {
    if (!normalizedNumero) return null;
    const first = parseInt(normalizedNumero.charAt(0), 10);
    if (Number.isNaN(first) || first < 1 || first > 8) {
      return "Le numéro doit commencer par une classe SYSCOHADA comprise entre 1 et 8.";
    }
    if (normalizedNumero.length < 3) {
      return "Un compte imputable doit comporter au moins 3 caractères (les comptes à 1 ou 2 chiffres sont des comptes de regroupement).";
    }
    if (normalizedNumero.length > 13) {
      return "Le numéro de compte ne peut pas dépasser 13 caractères (règle AUDCIF).";
    }
    if (first === 4) {
      if (!/^[4][0-9A-Z]+$/.test(normalizedNumero)) {
        return "Pour la classe 4, utilisez uniquement des chiffres et lettres majuscules sans espaces ni symboles.";
      }
    } else if (!/^[0-9]+$/.test(normalizedNumero)) {
      return "Hors classe 4, seuls les chiffres sont autorisés (règle EF-002 AUDCIF).";
    }
    return null;
  }, [normalizedNumero]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (existingMatch) {
      onCreatedOrSelected(existingMatch);
      onClose();
      return;
    }
    if (validationError || !normalizedNumero || !intitule.trim()) return;

    setIsSaving(true);
    setApiError(null);
    try {
      const created = await comptabiliteApi.createCompte({
        numeroCompte: normalizedNumero,
        numero: normalizedNumero,
        libelle: intitule.trim(),
        intitule: intitule.trim(),
        classe: (detectedClass?.num || parseInt(normalizedNumero.charAt(0), 10)) as any,
        sensAttendu,
        actif: true,
      });
      onCreatedOrSelected(created);
      onClose();
    } catch (err: any) {
      setApiError(
        err?.message ||
          "Impossible de créer ce compte comptable. Vérifiez le numéro et vos permissions.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-60 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-3 dark:border-gray-800">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Plus className="h-4 w-4 text-brand-500" />
              Créer un Compte Comptable SYSCOHADA
            </h3>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Le compte créé sera ajouté à votre plan comptable et immédiatement sélectionné sur votre ligne d&apos;écriture sans perdre votre saisie.
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {apiError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{apiError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Numéro de compte imputable <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              autoFocus
              required
              maxLength={13}
              value={numero}
              onChange={(e) => {
                setApiError(null);
                setNumero(e.target.value.toUpperCase());
              }}
              placeholder="Ex : 605500, 411CLI01, 521200"
              className="mt-1 h-11 w-full rounded-lg border border-gray-300 bg-white px-4 font-mono text-sm uppercase text-gray-900 shadow-theme-xs focus:border-brand-400 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
            {detectedClass && !validationError && !existingMatch && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {detectedClass.label}
              </p>
            )}
            {validationError && (
              <p className="mt-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {validationError}
              </p>
            )}
            {existingMatch && (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                <span>
                  Ce compte existe déjà :{" "}
                  <strong>
                    {existingMatch.numero} — {existingMatch.intitule}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onCreatedOrSelected(existingMatch);
                    onClose();
                  }}
                  className="shrink-0 rounded-md bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                >
                  Utiliser
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Intitulé du compte <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required={!existingMatch}
              disabled={Boolean(existingMatch)}
              value={intitule}
              onChange={(e) => setIntitule(e.target.value)}
              placeholder="Ex : Fournitures informatiques & consommables"
              className="mt-1 h-11 w-full rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-900 shadow-theme-xs focus:border-brand-400 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 disabled:bg-gray-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:disabled:bg-gray-800"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Sens attendu (détecté automatiquement selon SYSCOHADA)
            </label>
            <div className="mt-1">
              <Select2
                value={sensAttendu}
                onValueChange={(v) => {
                  setSensTouched(true);
                  setSensAttendu(v as "DEBITEUR" | "CREDITEUR");
                }}
              >
                <option value="DEBITEUR">Débiteur (Actif / Charges)</option>
                <option value="CREDITEUR">Créditeur (Passif / Produits)</option>
              </Select2>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
            <Button size="sm" variant="outline" type="button" onClick={onClose} disabled={isSaving}>
              Annuler
            </Button>
            <Button
              size="sm"
              variant="primary"
              type="submit"
              disabled={isSaving || Boolean(validationError) || (!existingMatch && (!normalizedNumero || !intitule.trim()))}
            >
              {isSaving
                ? "Création..."
                : existingMatch
                  ? "Utiliser ce compte"
                  : "Créer & Sélectionner"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
