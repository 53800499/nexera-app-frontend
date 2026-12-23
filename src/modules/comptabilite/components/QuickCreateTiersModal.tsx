"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, Building2, CheckCircle2, UserPlus } from "lucide-react";
import Button from "@/components/ui/button/Button";
import { Select2 } from "@/components/ui/Select2";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import type { ComptaCompte, ComptaCompteAuxiliaire } from "../types/comptabilite.types";

interface QuickCreateTiersModalProps {
  isOpen: boolean;
  tiersType: "CLIENT" | "FOURNISSEUR";
  compteCollectif: ComptaCompte | null;
  onClose: () => void;
  onCreated: (auxiliaire: ComptaCompteAuxiliaire) => void;
}

export const QuickCreateTiersModal: React.FC<QuickCreateTiersModalProps> = ({
  isOpen,
  tiersType,
  compteCollectif,
  onClose,
  onCreated,
}) => {
  const [nom, setNom] = useState("");
  const [clientType, setClientType] = useState<"company" | "individual">("company");
  const [ifu, setIfu] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [numeroAuxiliaire, setNumeroAuxiliaire] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setNom("");
      setClientType("company");
      setIfu("");
      setEmail("");
      setTelephone("");
      setNumeroAuxiliaire("");
      setApiError(null);
    }
  }, [isOpen, tiersType, compteCollectif?.id]);

  const suggestedCode = useMemo(() => {
    const slug = nom
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9]/g, "")
      .toUpperCase()
      .slice(0, 6);
    const prefix = tiersType === "CLIENT" ? "411" : "401";
    return slug ? `${prefix}${slug}` : `${prefix}TIERS`;
  }, [nom, tiersType]);

  if (!isOpen || !compteCollectif) return null;

  const isClient = tiersType === "CLIENT";
  const labelTiers = isClient ? "Client" : "Fournisseur";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nom.trim() || nom.trim().length < 2) return;

    setIsSaving(true);
    setApiError(null);
    try {
      const res = await comptabiliteApi.createQuickTiersAuxiliaire({
        compteCollectifId: compteCollectif.id,
        tiersType,
        nom: nom.trim(),
        clientType: isClient ? clientType : undefined,
        ifu: ifu.trim() || undefined,
        email: email.trim() || undefined,
        telephone: telephone.trim() || undefined,
        numeroAuxiliaire: numeroAuxiliaire.trim() || undefined,
      });
      onCreated(res.auxiliaire);
      onClose();
    } catch (err: any) {
      setApiError(
        err?.message ||
          `Impossible de créer ce ${labelTiers.toLowerCase()}. Vérifiez les informations saisies et vos permissions.`,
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
              {isClient ? (
                <UserPlus className="h-4 w-4 text-brand-500" />
              ) : (
                <Building2 className="h-4 w-4 text-amber-500" />
              )}
              Nouveau {labelTiers} & Compte Auxiliaire ({isClient ? "411" : "401"})
            </h3>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Crée automatiquement la fiche {labelTiers.toLowerCase()} dans le module{" "}
              <strong>{isClient ? "Ventes / Clients" : "Achats / Fournisseurs"}</strong>{" "}
              et son compte auxiliaire rattaché au compte{" "}
              <strong className="font-mono">
                {compteCollectif.numero} — {compteCollectif.intitule}
              </strong>
              , sans perdre votre écriture.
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
              {isClient ? "Nom ou Raison sociale du client" : "Nom ou Raison sociale du fournisseur"}{" "}
              <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              autoFocus
              required
              minLength={2}
              value={nom}
              onChange={(e) => {
                setApiError(null);
                setNom(e.target.value);
              }}
              placeholder={isClient ? "Ex : BIO TOBERT SARL" : "Ex : JCA MANUTENTION"}
              className="mt-1 h-11 w-full rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-900 shadow-theme-xs focus:border-brand-400 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
            {nom.trim().length >= 2 && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Auxiliaire généré :{" "}
                <span className="font-mono font-bold">
                  {numeroAuxiliaire.trim().toUpperCase() || suggestedCode}
                </span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {isClient && (
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                  Nature du client
                </label>
                <div className="mt-1">
                  <Select2
                    value={clientType}
                    onChange={(e) =>
                      setClientType(e.target.value === "individual" ? "individual" : "company")
                    }
                    className="h-11 w-full rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-900 shadow-theme-xs focus:border-brand-400 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
                  >
                    <option value="company">Entreprise / Société</option>
                    <option value="individual">Particulier</option>
                  </Select2>
                </div>
              </div>
            )}

            <div className={isClient ? "" : "sm:col-span-2"}>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                IFU / N° Fiscal (optionnel)
              </label>
              <input
                type="text"
                value={ifu}
                onChange={(e) => setIfu(e.target.value)}
                placeholder="Ex : 3202400123456"
                className="mt-1 h-11 w-full rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-900 shadow-theme-xs focus:border-brand-400 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                Téléphone (optionnel)
              </label>
              <input
                type="text"
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                placeholder="Ex : +229 01 97 00 00 00"
                className="mt-1 h-11 w-full rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-900 shadow-theme-xs focus:border-brand-400 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
                E-mail (optionnel)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Ex : contact@entreprise.bj"
                className="mt-1 h-11 w-full rounded-lg border border-gray-300 bg-white px-4 text-sm text-gray-900 shadow-theme-xs focus:border-brand-400 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300">
              Code auxiliaire personnalisé (optionnel, max 13 car.)
            </label>
            <input
              type="text"
              maxLength={13}
              value={numeroAuxiliaire}
              onChange={(e) =>
                setNumeroAuxiliaire(e.target.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase())
              }
              placeholder={suggestedCode}
              className="mt-1 h-11 w-full rounded-lg border border-gray-300 bg-white px-4 font-mono text-sm uppercase text-gray-900 shadow-theme-xs focus:border-brand-400 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
            <Button type="button" variant="outline" size="sm" disabled={isSaving} onClick={onClose}>
              Annuler
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSaving || nom.trim().length < 2}
            >
              {isSaving ? "Création..." : `Créer et sélectionner ce ${labelTiers.toLowerCase()}`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
