"use client";

import React, { useEffect, useRef, useState } from "react";
import { useValidations } from "../hooks/useValidations";
import { cabinetApi } from "../services/cabinetApi.service";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { AppError } from "@/shared/core/AppError";
import { RequireCabinetAccess } from "./RequireCabinetAccess";
import type {
  CabinetCircuitValidation,
  CabinetDecisionValidation,
  CabinetMethodeSignature,
} from "../types/cabinet.types";
import {
  formatObjetMetier,
  formatRoleCode,
  formatDecisionValidation,
  formatMethodeSignature,
} from "../utils/cabinetLabels";
import { Select2 } from "@/components/ui/Select2";

export function ValidationsView() {
  const { showResult } = useActionFeedback();
  const sigFileInputRef = useRef<HTMLInputElement | null>(null);
  const {
    circuitsQuery,
    submitValidationMutation,
    apposeSignatureMutation,
  } = useValidations();

  const [isVisaModalOpen, setIsVisaModalOpen] = useState(false);
  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);

  // Visa decision state
  const [circuitId, setCircuitId] = useState("");
  const [visaObjetType, setVisaObjetType] = useState("rh_cycle_paie");
  const [visaObjetId, setVisaObjetId] = useState("");
  const [decision, setDecision] = useState<CabinetDecisionValidation>("APPROUVE");
  const [commentaire, setCommentaire] = useState("");

  // Signature state
  const [sigObjetType, setSigObjetType] = useState("tax_liasse_fiscale");
  const [sigObjetId, setSigObjetId] = useState("");
  const [methode, setMethode] = useState<CabinetMethodeSignature>(
    "SIGNATURE_ELECTRONIQUE_QUALIFIEE",
  );
  const [empreinte, setEmpreinte] = useState("");
  const [sigFileName, setSigFileName] = useState("");
  const [isHashingFile, setIsHashingFile] = useState(false);
  const [objetsEligibles, setObjetsEligibles] = useState<
    { objetType: string; objetId: string; label: string; clientName: string; statut: string }[]
  >([]);
  const [showManualVisaRef, setShowManualVisaRef] = useState(false);
  const [showManualSigRef, setShowManualSigRef] = useState(false);

  useEffect(() => {
    cabinetApi
      .listObjetsEligibles()
      .then((list) => setObjetsEligibles(list || []))
      .catch(() => {});
  }, []);

  const handleComputeFileHash = async (file?: File | null) => {
    if (!file) return;
    setIsHashingFile(true);
    try {
      const buffer = await file.arrayBuffer();
      const digest = await window.crypto.subtle.digest("SHA-256", buffer);
      const hashHex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      setEmpreinte(hashHex);
      setSigFileName(file.name);
      if (!sigObjetId.trim()) {
        setSigObjetId(file.name);
      }
    } catch {
      await showResult({
        variant: "error",
        title: "Calcul SHA-256 impossible",
        message: "Impossible de calculer l'empreinte numérique de ce fichier.",
      });
    } finally {
      setIsHashingFile(false);
    }
  };

  const circuits = circuitsQuery.data ?? [];

  const handleSubmitVisa = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCircuitId = circuitId.trim();
    const cleanType = visaObjetType.trim();
    const cleanId = visaObjetId.trim();

    if (!cleanCircuitId || !cleanType || !cleanId) {
      await showResult({
        variant: "error",
        title: "Champs obligatoires",
        message: "Veuillez renseigner le circuit, le type et l'identifiant de l'objet.",
      });
      return;
    }

    try {
      const res: any = await submitValidationMutation.mutateAsync({
        cabinetCircuitValidationId: cleanCircuitId,
        objetType: cleanType,
        objetId: cleanId,
        etapeOrdre: 1,
        decision,
        commentaire: commentaire.trim() || undefined,
      });

      setIsVisaModalOpen(false);
      setCommentaire("");
      setVisaObjetId("");
      await showResult({
        variant: "success",
        title: "Visa enregistré",
        message:
          res?.message || "La décision de visa a été enregistrée avec succès.",
      });
    } catch (error) {
      const message =
        error instanceof AppError
          ? error.message
          : "Impossible d'enregistrer la décision de validation.";
      await showResult({
        variant: "error",
        title: "Validation impossible",
        message,
      });
    }
  };

  const handleApposeSignature = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanType = sigObjetType.trim();
    const cleanId = sigObjetId.trim();
    const cleanEmpreinte = empreinte.trim();

    if (!cleanType || !cleanId || !cleanEmpreinte) {
      await showResult({
        variant: "error",
        title: "Champs obligatoires",
        message:
          "Sélectionnez un fichier pour calculer son empreinte SHA-256 (ou saisissez-la) ainsi que le type et la référence du document.",
      });
      return;
    }

    try {
      await apposeSignatureMutation.mutateAsync({
        objetType: cleanType,
        objetId: cleanId,
        methodeSignature: methode,
        empreinteDocument: cleanEmpreinte,
      });

      setIsSignatureModalOpen(false);
      setSigObjetId("");
      setEmpreinte("");
      setSigFileName("");
      if (sigFileInputRef.current) sigFileInputRef.current.value = "";
      await showResult({
        variant: "success",
        title: "Signature électronique apposée",
        message: "La signature probante a été enregistrée avec son empreinte SHA-256.",
      });
    } catch (error) {
      const message =
        error instanceof AppError
          ? error.message
          : "Impossible d'apposer la signature électronique.";
      await showResult({
        variant: "error",
        title: "Signature impossible",
        message,
      });
    }
  };

  return (
    <RequireCabinetAccess>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Validations, Visas & Signatures Électroniques
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Processus probants de validation hiérarchique et signature certifiée des livrables
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsVisaModalOpen(true)}
              className="inline-flex items-center justify-center rounded-lg border border-brand-500 px-4 py-2.5 text-sm font-medium text-brand-600 hover:bg-brand-50 dark:border-brand-400 dark:text-brand-400 dark:hover:bg-brand-950/30 transition"
            >
              + Apposer un Visa
            </button>
            <button
              type="button"
              onClick={() => setIsSignatureModalOpen(true)}
              className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 focus:outline-hidden transition"
            >
              🔏 Signature Probante
            </button>
          </div>
        </div>

        {/* WORKFLOWS DE VALIDATION CONFIGURÉS */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <h2 className="text-base font-bold text-gray-900 dark:text-white">
            Circuits de Validation Actifs
          </h2>
          <p className="text-xs text-gray-500">
            Étapes de visa requises avant délivrance aux tiers (Banques, Impôts, Dirigeants)
          </p>

          {circuitsQuery.isLoading ? (
            <LoadingBlock label="Chargement des circuits..." />
          ) : circuits.length === 0 ? (
            <p className="py-6 text-sm text-gray-500">Aucun circuit configuré.</p>
          ) : (
            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              {circuits.map((circuit) => (
                <div
                  key={circuit.id}
                  className="flex flex-col justify-between rounded-lg border border-gray-100 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-gray-800/40"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-brand-700 dark:text-brand-300">
                        {formatObjetMetier(circuit.typeObjetCible)}
                      </span>
                      <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {circuit.actif ? "Actif" : "Inactif"}
                      </span>
                    </div>

                    <div className="mt-4 space-y-2.5">
                      {circuit.etapes.map((e) => (
                        <div key={e.etape} className="flex items-start gap-2 text-xs">
                          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-500 font-bold text-white">
                            {e.etape}
                          </span>
                          <div>
                            <p className="font-semibold text-gray-800 dark:text-gray-200">
                              {e.libelle}
                            </p>
                            <p className="text-[10px] text-gray-500">
                              Rôle requis : {formatRoleCode(e.roleCode)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* MODAL APPOSER VISA */}
        {isVisaModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Apposer une décision de visa / validation
              </h3>

              <form onSubmit={handleSubmitVisa} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Circuit de validation applicable <span className="text-rose-500">*</span>
                  </label>
                  <Select2
                    value={circuitId}
                    onChange={(e) => setCircuitId(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="">Sélectionnez un circuit de validation...</option>
                    {circuits.map((c) => (
                      <option key={c.id} value={c.id}>
                        {formatObjetMetier(c.typeObjetCible)} - ({c.etapes.length} étapes de visa)
                      </option>
                    ))}
                  </Select2>
                </div>

                {objetsEligibles.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Sélectionner un livrable client réel (recommandé)
                    </label>
                    <Select2
                      value={visaObjetId}
                      onChange={(e) => {
                        const found = objetsEligibles.find((o) => o.objetId === e.target.value);
                        if (found) {
                          setVisaObjetType(found.objetType);
                          setVisaObjetId(found.objetId);
                          const matchingCircuit = circuits.find(
                            (c) => c.typeObjetCible === found.objetType,
                          );
                          if (matchingCircuit && !circuitId) {
                            setCircuitId(matchingCircuit.id);
                          }
                        }
                      }}
                      className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    >
                      <option value="">Choisir un exercice, TVA, IS, liasse, paie ou NDF...</option>
                      {objetsEligibles.map((o) => (
                        <option key={`visa-${o.objetType}-${o.objetId}`} value={o.objetId}>
                          {o.label}
                        </option>
                      ))}
                    </Select2>
                    <button
                      type="button"
                      onClick={() => setShowManualVisaRef((v) => !v)}
                      className="mt-1.5 text-[11px] font-medium text-brand-600 hover:underline dark:text-brand-400"
                    >
                      {showManualVisaRef ? "Masquer la saisie manuelle" : "Saisie manuelle d'une référence"}
                    </button>
                  </div>
                )}

                {(objetsEligibles.length === 0 || showManualVisaRef) && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                        Type d&apos;objet métier <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={visaObjetType}
                        onChange={(e) => setVisaObjetType(e.target.value)}
                        required
                        className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                        ID / Référence de l&apos;objet métier <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={visaObjetId}
                        onChange={(e) => setVisaObjetId(e.target.value)}
                        placeholder="Ex: b5f0535e-9a29-450f-9080-1a0678d4baec, rh_cycle_2026_08..."
                        required
                        className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Décision de validation <span className="text-rose-500">*</span>
                  </label>
                  <Select2
                    value={decision}
                    onChange={(e) =>
                      setDecision(e.target.value as CabinetDecisionValidation)
                    }
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="APPROUVE">Approuvé (Bon pour émission / Clôture)</option>
                    <option value="RENVOYE_POUR_CORRECTION">
                      Renvoyé pour correction (Modifications requises)
                    </option>
                    <option value="REJETE">Rejeté (Non conforme)</option>
                  </Select2>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Commentaire / Visa d&apos;expert
                  </label>
                  <textarea
                    value={commentaire}
                    onChange={(e) => setCommentaire(e.target.value)}
                    rows={2}
                    placeholder="Précisions éventuelles sur la validation..."
                    className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                  />
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsVisaModalOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={submitValidationMutation.isPending}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition shadow-theme-xs"
                  >
                    {submitValidationMutation.isPending
                      ? "Enregistrement..."
                      : "Valider"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL SIGNATURE PROBANTE */}
        {isSignatureModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Apposer une signature électronique certifiée
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Garantit l'intégrité, l'authenticité et la non-répudiation du document selon les normes OHADA / eIDAS.
              </p>

              <form onSubmit={handleApposeSignature} className="mt-4 space-y-4">
                {objetsEligibles.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Sélectionner un livrable client réel (recommandé)
                    </label>
                    <Select2
                      value={sigObjetId}
                      onChange={(e) => {
                        const found = objetsEligibles.find((o) => o.objetId === e.target.value);
                        if (found) {
                          setSigObjetType(found.objetType);
                          setSigObjetId(found.objetId);
                        }
                      }}
                      className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    >
                      <option value="">Choisir un exercice, TVA, IS, liasse, paie ou NDF...</option>
                      {objetsEligibles.map((o) => (
                        <option key={`${o.objetType}-${o.objetId}`} value={o.objetId}>
                          {o.label}
                        </option>
                      ))}
                    </Select2>
                    <button
                      type="button"
                      onClick={() => setShowManualSigRef((v) => !v)}
                      className="mt-1.5 text-[11px] font-medium text-brand-600 hover:underline dark:text-brand-400"
                    >
                      {showManualSigRef ? "Masquer la saisie manuelle" : "Saisie manuelle d'une référence"}
                    </button>
                  </div>
                )}

                {(objetsEligibles.length === 0 || showManualSigRef) && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                        Type de document / Livrable <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={sigObjetType}
                        onChange={(e) => setSigObjetType(e.target.value)}
                        required
                        className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                        ID / Référence du document <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={sigObjetId}
                        onChange={(e) => setSigObjetId(e.target.value)}
                        placeholder="Ex: b5f0535e-9a29-450f-9080-1a0678d4baec, tax_liasse_2026..."
                        required
                        className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Niveau de Signature <span className="text-rose-500">*</span>
                  </label>
                  <Select2
                    value={methode}
                    onChange={(e) =>
                      setMethode(e.target.value as CabinetMethodeSignature)
                    }
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="SIGNATURE_ELECTRONIQUE_QUALIFIEE">
                      Signature Électronique Qualifiée (Certificat eIDAS / RGS**)
                    </option>
                    <option value="SIGNATURE_ELECTRONIQUE_SIMPLE">
                      Signature Électronique Standard (Horodatage sécurisé)
                    </option>
                    <option value="SIGNATURE_MANUSCRITE_SCANNEE">
                      Signature Manuscrite Numérisée (Griffe cabinet)
                    </option>
                  </Select2>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Document à signer (calcul automatique de l&apos;empreinte SHA-256)
                  </label>
                  <input
                    ref={sigFileInputRef}
                    type="file"
                    accept=".pdf,.xlsx,.xls,.csv,.txt,.doc,.docx,.jpg,.png"
                    className="hidden"
                    onChange={(e) => void handleComputeFileHash(e.target.files?.[0])}
                  />
                  <div className="mt-1 flex items-center justify-between gap-3 rounded-lg border border-dashed border-gray-300 bg-gray-50/70 p-3 dark:border-gray-700 dark:bg-gray-800/40">
                    <span className="text-xs text-gray-600 dark:text-gray-300 truncate">
                      {isHashingFile
                        ? "Calcul de l'empreinte SHA-256..."
                        : sigFileName || "Sélectionnez le livrable PDF/FEC/Liasse à sceller"}
                    </span>
                    <button
                      type="button"
                      onClick={() => sigFileInputRef.current?.click()}
                      className="inline-flex shrink-0 items-center rounded-lg border border-brand-300 bg-white px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-50 dark:border-brand-700 dark:bg-gray-900 dark:text-brand-300 transition"
                    >
                      Calculer SHA-256
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Empreinte Numérique SHA-256 du document <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={empreinte}
                    onChange={(e) => setEmpreinte(e.target.value)}
                    placeholder="Calculée automatiquement depuis le fichier ci-dessus..."
                    required
                    className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block font-mono"
                  />
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsSignatureModalOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={apposeSignatureMutation.isPending}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition shadow-theme-xs"
                  >
                    {apposeSignatureMutation.isPending
                      ? "Signature en cours..."
                      : "Signer le Document"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </RequireCabinetAccess>
  );
}
