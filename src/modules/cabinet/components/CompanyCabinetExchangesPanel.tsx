"use client";

import React, { useEffect, useRef, useState } from "react";
import { LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { cabinetApi } from "../services/cabinetApi.service";
import { formatStatutDemandePiece } from "../utils/cabinetLabels";

export function CompanyCabinetExchangesPanel() {
  const { showResult } = useActionFeedback();
  const [demandes, setDemandes] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeDemandeIdRef = useRef<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [dems, docs] = await Promise.all([
        cabinetApi.listDemandesEntreprise().catch(() => []),
        cabinetApi.listDocumentsEntreprise().catch(() => []),
      ]);
      setDemandes(dems || []);
      setDocuments(docs || []);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const triggerUploadForDemande = (demandeId: string) => {
    activeDemandeIdRef.current = demandeId;
    fileInputRef.current?.click();
  };

  const handleFileChange = (file?: File | null) => {
    const demandeId = activeDemandeIdRef.current;
    if (!file || !demandeId) return;
    if (file.size > 2 * 1024 * 1024) {
      void showResult({
        variant: "error",
        title: "Fichier trop volumineux",
        message: "La taille maximale autorisée est de 2 Mo.",
      });
      return;
    }

    setUploadingId(demandeId);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (typeof reader.result !== "string") return;
        await cabinetApi.repondreDemandeEntreprise(demandeId, {
          libelle: file.name,
          fichierUrl: reader.result,
        });
        await loadData();
        await showResult({
          variant: "success",
          title: "Pièce transmise au cabinet",
          message: `Le fichier « ${file.name} » a été transmis à votre expert-comptable.`,
        });
      } catch (err: any) {
        await showResult({
          variant: "error",
          title: "Envoi impossible",
          message: err?.message || "Impossible de transmettre cette pièce.",
        });
      } finally {
        setUploadingId(null);
        activeDemandeIdRef.current = null;
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsDataURL(file);
  };

  if (isLoading) {
    return <LoadingBlock label="Chargement des échanges avec votre cabinet..." />;
  }

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx,.xls,.csv,.doc,.docx"
        className="hidden"
        onChange={(e) => handleFileChange(e.target.files?.[0])}
      />

      {/* Demandes de pièces du cabinet */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 lg:p-6 space-y-4">
        <div>
          <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
            Demandes de pièces de votre cabinet ({demandes.length})
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Consultez les pièces justificatives demandées par votre expert-comptable et déposez-les directement ici.
          </p>
        </div>

        {demandes.length === 0 ? (
          <p className="text-sm text-gray-500">
            Aucune demande de pièce en cours de la part de votre cabinet.
          </p>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {demandes.map((dem) => {
              const estRecue = dem.statut === "RECUE" || dem.statut === "VALIDEE";
              return (
                <div
                  key={dem.id}
                  className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">
                      {dem.libelle}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Cabinet : {dem.mandat?.cabinetEntite?.raisonSociale || "Cabinet comptable"}
                      {dem.dateLimiteReponse
                        ? ` • Échéance : ${new Date(dem.dateLimiteReponse).toLocaleDateString("fr-FR")}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        estRecue
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : dem.statut === "RELANCEE"
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                          : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                      }`}
                    >
                      {formatStatutDemandePiece(dem.statut)}
                    </span>
                    {!estRecue && (
                      <button
                        type="button"
                        disabled={uploadingId === dem.id}
                        onClick={() => triggerUploadForDemande(dem.id)}
                        className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition"
                      >
                        {uploadingId === dem.id ? "Envoi..." : "Déposer la pièce"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Documents partagés */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 lg:p-6 space-y-4">
        <div>
          <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
            Coffre-fort de documents partagés ({documents.length})
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Livrables déposés par votre cabinet et pièces transmises par votre entreprise.
          </p>
        </div>

        {documents.length === 0 ? (
          <p className="text-sm text-gray-500">
            Aucun document partagé pour le moment.
          </p>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    {doc.libelle}
                  </p>
                  <p className="text-xs text-gray-500">
                    Déposé par {doc.deposeParNom || (doc.deposeParType === "CONTACT_CLIENT" ? "Votre entreprise" : "Cabinet")} •{" "}
                    {doc.dateDepot ? new Date(doc.dateDepot).toLocaleDateString("fr-FR") : ""}
                  </p>
                </div>
                {doc.fichierUrl && (
                  <a
                    href={doc.fichierUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={doc.fichierUrl.startsWith("data:") ? doc.libelle : undefined}
                    className="inline-flex items-center justify-center rounded-lg border border-brand-300 bg-white px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-50 dark:border-brand-700 dark:bg-gray-800 dark:text-brand-300 transition shrink-0"
                  >
                    Ouvrir / Télécharger
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
