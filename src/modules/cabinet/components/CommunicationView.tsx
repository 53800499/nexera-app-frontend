"use client";

import React, { useRef, useState } from "react";
import { BellRing, FolderUp, MessageSquare, Plus } from "lucide-react";
import { cabinetApi } from "../services/cabinetApi.service";
import { useCommunication } from "../hooks/useCommunication";
import { usePortefeuille } from "../hooks/usePortefeuille";
import { useLinkedCompanies } from "../hooks/useLinkedCompanies";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { RequireCabinetAccess } from "./RequireCabinetAccess";
import { CabinetPageHeader } from "./CabinetPageHeader";
import Button from "@/components/ui/button/Button";
import type { CabinetStatutDemandePiece } from "../types/cabinet.types";
import { formatTypeMandat, formatStatutDemandePiece, formatMandatSelectOption } from "../utils/cabinetLabels";
import { Select2 } from "@/components/ui/Select2";

export function CommunicationView() {
  const [activeTab, setActiveTab] = useState<"demandes" | "messages" | "documents">(
    "demandes",
  );
  const [selectedMandatId, setSelectedMandatId] = useState("");

  const {
    demandesQuery,
    messagesQuery,
    documentsQuery,
    createDemandeMutation,
    relancerDemandeMutation,
    sendMessageMutation,
    addDocumentMutation,
  } = useCommunication(selectedMandatId || undefined);

  const { mandatsQuery } = usePortefeuille();
  const { companiesQuery } = useLinkedCompanies();

  const getClientName = (tenantId?: string | null) =>
    companiesQuery.data?.find((c) => c.id === tenantId)?.name;

  const [isDemandeModalOpen, setIsDemandeModalOpen] = useState(false);
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [isRelancingBatch, setIsRelancingBatch] = useState(false);

  const handleRelancerEcheances = async () => {
    setIsRelancingBatch(true);
    try {
      const res = await cabinetApi.relancerDemandesEcheances();
      await demandesQuery.refetch();
      await showResult({
        variant: "success",
        title: "Relances effectuées",
        message: res.message,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Relance impossible",
        message: err?.message || "Erreur lors de la relance automatique des demandes de pièces.",
      });
    } finally {
      setIsRelancingBatch(false);
    }
  };

  // Demande form
  const [demandeLibelle, setDemandeLibelle] = useState("");
  const [dateLimite, setDateLimite] = useState("");

  // Message form
  const [messageContent, setMessageContent] = useState("");

  // Document form
  const { showResult } = useActionFeedback();
  const docFileInputRef = useRef<HTMLInputElement | null>(null);
  const [docLibelle, setDocLibelle] = useState("");
  const [docUrl, setDocUrl] = useState("");
  const [docFileName, setDocFileName] = useState("");

  const handleSelectDocFile = (file?: File | null) => {
    if (!file) return;
    const maxBytes = 2 * 1024 * 1024;
    if (file.size > maxBytes) {
      void showResult({
        variant: "error",
        title: "Fichier trop volumineux",
        message: "La taille maximale autorisée pour un document partagé est de 2 Mo.",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDocUrl(reader.result);
        setDocFileName(file.name);
        if (!docLibelle.trim()) {
          setDocLibelle(file.name.replace(/\.[^.]+$/, ""));
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const demandes = demandesQuery.data ?? [];
  const messages = messagesQuery.data ?? [];
  const documents = documentsQuery.data ?? [];
  const mandats = mandatsQuery.data ?? [];

  const handleCreateDemande = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMandatId || !demandeLibelle) return;

    await createDemandeMutation.mutateAsync({
      cabinetClientMandatId: selectedMandatId,
      libelle: demandeLibelle,
      dateLimiteReponse: dateLimite || undefined,
    });

    setIsDemandeModalOpen(false);
    setDemandeLibelle("");
    setDateLimite("");
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMandatId || !messageContent.trim()) return;

    await sendMessageMutation.mutateAsync({
      cabinetClientMandatId: selectedMandatId,
      contenu: messageContent,
    });

    setMessageContent("");
  };

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMandatId || !docLibelle || !docUrl) {
      await showResult({
        variant: "error",
        title: "Champs requis",
        message: "Sélectionnez un dossier client, un titre et joignez un fichier.",
      });
      return;
    }

    await addDocumentMutation.mutateAsync({
      cabinetClientMandatId: selectedMandatId,
      libelle: docLibelle,
      fichierUrl: docUrl,
    });

    setIsDocModalOpen(false);
    setDocLibelle("");
    setDocUrl("");
    setDocFileName("");
    if (docFileInputRef.current) docFileInputRef.current.value = "";
    await showResult({
      variant: "success",
      title: "Document déposé",
      message: "Le document a été ajouté au coffre-fort partagé du dossier client.",
    });
  };

  return (
    <RequireCabinetAccess>
      <div className="space-y-6">
        <CabinetPageHeader
          pageTitle="Demandes & Échanges"
          heading="Demandes de Pièces, Coffre-Fort & Messagerie Client"
          description="Collecte dématérialisée des justificatifs, relances en 1 clic, messagerie directe et coffre-fort partagé par dossier."
          guidance="Sélectionnez d'abord un dossier client ci-dessous pour créer une demande de pièce, déposer un document partagé ou envoyer un message en direct à l'entreprise."
          icon={<MessageSquare className="w-5 h-5" />}
          actions={
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={isRelancingBatch}
                onClick={handleRelancerEcheances}
                startIcon={<BellRing className="w-3.5 h-3.5" />}
              >
                {isRelancingBatch ? "Relance..." : "Relancer échéances (< 48h)"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsDocModalOpen(true)}
                startIcon={<FolderUp className="w-3.5 h-3.5" />}
              >
                Déposer un Document
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => setIsDemandeModalOpen(true)}
                startIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Demander une Pièce
              </Button>
            </>
          }
        />

        {/* SÉLECTEUR DE MANDAT */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
            Filtrer par Dossier Client
          </label>
          <Select2
            value={selectedMandatId}
            onChange={(e) => setSelectedMandatId(e.target.value)}
            className="mt-1 block w-full sm:w-96 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="">Tous les dossiers clients du cabinet...</option>
            {mandats.map((m) => (
              <option key={m.id} value={m.id}>
                {formatMandatSelectOption(m, getClientName(m.clientTenantId))}
              </option>
            ))}
          </Select2>
        </div>

        {/* ONGLETS */}
        <div className="flex border-b border-gray-200 dark:border-gray-800">
          <button
            type="button"
            onClick={() => setActiveTab("demandes")}
            className={`border-b-2 px-4 py-2 text-sm font-semibold ${
              activeTab === "demandes"
                ? "border-brand-500 text-brand-600 dark:border-brand-400 dark:text-brand-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
          >
            Pièces Justificatives Demandées
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("messages")}
            className={`border-b-2 px-4 py-2 text-sm font-semibold ${
              activeTab === "messages"
                ? "border-brand-500 text-brand-600 dark:border-brand-400 dark:text-brand-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
          >
            Messagerie Client
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("documents")}
            className={`border-b-2 px-4 py-2 text-sm font-semibold ${
              activeTab === "documents"
                ? "border-brand-500 text-brand-600 dark:border-brand-400 dark:text-brand-400"
                : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
          >
            Documents Partagés
          </button>
        </div>

        {/* CONTENU ONGLET 1: DEMANDES DE PIÈCES */}
        {activeTab === "demandes" ? (
          <div className="space-y-4">
            {demandesQuery.isLoading ? (
              <LoadingBlock label="Chargement des demandes..." />
            ) : demandesQuery.isError ? (
              <ErrorState
                title="Erreur de chargement"
                message="Impossible de récupérer les demandes de pièces."
              />
            ) : demandes.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
                <p className="text-sm text-gray-500">
                  Aucune demande de pièce en attente pour ce dossier client.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-200 bg-gray-50/75 text-xs font-semibold uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50">
                    <tr>
                      <th className="py-3.5 px-4">Date Émission</th>
                      <th className="py-3.5 px-4">Pièce / Document Demandé</th>
                      <th className="py-3.5 px-4">Dossier Client</th>
                      <th className="py-3.5 px-4">Échéance</th>
                      <th className="py-3.5 px-4">Statut</th>
                      <th className="py-3.5 pr-4 text-right">Relance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {demandes.map((d) => (
                      <tr key={d.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                        <td className="py-3.5 px-4 text-gray-500">
                          {new Date(d.dateDemande).toLocaleDateString("fr-FR")}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-gray-900 dark:text-white">
                          {d.libelle}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-xs font-medium text-gray-800 dark:text-gray-200">
                            {formatMandatSelectOption(d.mandat, getClientName(d.mandat?.clientTenantId))}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-gray-500">
                          {d.dateLimiteReponse
                            ? new Date(d.dateLimiteReponse).toLocaleDateString("fr-FR")
                            : "Non définie"}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              d.statut === "RECUE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : d.statut === "RELANCEE"
                                  ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                            }`}
                          >
                            {formatStatutDemandePiece(d.statut)}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 text-right whitespace-nowrap">
                          {d.statut !== "RECUE" && (
                            <button
                              type="button"
                              onClick={() => relancerDemandeMutation.mutate(d.id)}
                              disabled={relancerDemandeMutation.isPending}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20 transition shadow-theme-xs whitespace-nowrap"
                            >
                              🔔 Relancer
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : activeTab === "messages" ? (
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs dark:border-gray-800 dark:bg-gray-900">
            {!selectedMandatId ? (
              <p className="py-8 text-center text-sm text-gray-500">
                Veuillez sélectionner un mandat client ci-dessus pour ouvrir le fil de discussion.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="max-h-96 space-y-3 overflow-y-auto rounded-lg border border-gray-100 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-gray-800/40">
                  {messages.length === 0 ? (
                    <p className="py-6 text-center text-xs text-gray-400">
                      Aucun message dans ce fil. Démarrez la conversation !
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex flex-col ${
                          m.auteurType === "COLLABORATEUR_CABINET"
                            ? "items-end"
                            : "items-start"
                        }`}
                      >
                        <div
                          className={`max-w-md rounded-xl p-3 text-xs shadow-xs ${
                            m.auteurType === "COLLABORATEUR_CABINET"
                              ? "bg-brand-500 text-white"
                              : "bg-white text-gray-900 dark:bg-gray-700 dark:text-white"
                          }`}
                        >
                          <p className="font-semibold text-[10px] opacity-80">
                            {m.auteurNom || "Cabinet"}
                          </p>
                          <p className="mt-1">{m.contenu}</p>
                          <p className="mt-1 text-[9px] opacity-60 text-right">
                            {new Date(m.dateEnvoi).toLocaleTimeString("fr-FR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={messageContent}
                    onChange={(e) => setMessageContent(e.target.value)}
                    placeholder="Écrivez votre message au client..."
                    className="flex-1 h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                  />
                  <button
                    type="submit"
                    disabled={sendMessageMutation.isPending || !messageContent.trim()}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition shadow-theme-xs"
                  >
                    Envoyer
                  </button>
                </form>
              </div>
            )}
          </div>
        ) : (
          <div>
            {!selectedMandatId ? (
              <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
                <p className="text-sm text-gray-500">
                  Sélectionnez un mandat pour explorer son coffre-fort de documents.
                </p>
              </div>
            ) : documents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
                <p className="text-sm text-gray-500">
                  Aucun document partagé sur ce mandat.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="rounded-lg border border-gray-200 bg-white p-4 shadow-xs dark:border-gray-800 dark:bg-gray-900"
                  >
                    <span className="text-2xl">📄</span>
                    <h4 className="mt-2 text-sm font-bold text-gray-900 dark:text-white">
                      {doc.libelle}
                    </h4>
                    <p className="mt-1 text-xs text-gray-500">
                      Déposé par {doc.deposeParNom} le {new Date(doc.dateDepot).toLocaleDateString("fr-FR")}
                    </p>
                    <a
                      href={doc.fichierUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-block text-xs font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
                    >
                      Télécharger / Consulter ↗
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MODAL DEMANDE PIÈCE */}
        {isDemandeModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Demander une pièce justificative au client
              </h3>

              <form onSubmit={handleCreateDemande} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Dossier Client concerné <span className="text-rose-500">*</span>
                  </label>
                  <Select2
                    value={selectedMandatId}
                    onChange={(e) => setSelectedMandatId(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="">Sélectionnez un dossier client...</option>
                    {mandats.map((m) => (
                      <option key={m.id} value={m.id}>
                        {formatMandatSelectOption(m, getClientName(m.clientTenantId))}
                      </option>
                    ))}
                  </Select2>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Libellé de la pièce attendue <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={demandeLibelle}
                    onChange={(e) => setDemandeLibelle(e.target.value)}
                    placeholder="Ex: Relevés bancaires BOA Décembre 2025"
                    required
                    className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Date limite de réponse
                  </label>
                  <input
                    type="date"
                    value={dateLimite}
                    onChange={(e) => setDateLimite(e.target.value)}
                    className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                  />
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsDemandeModalOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={createDemandeMutation.isPending}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition shadow-theme-xs"
                  >
                    {createDemandeMutation.isPending ? "Envoi..." : "Envoyer la Demande"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL DÉPÔT DOCUMENT */}
        {isDocModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Déposer un document partagé
              </h3>

              <form onSubmit={handleAddDocument} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Dossier Client destinataire <span className="text-rose-500">*</span>
                  </label>
                  <Select2
                    value={selectedMandatId}
                    onChange={(e) => setSelectedMandatId(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="">Sélectionnez un dossier client...</option>
                    {mandats.map((m) => (
                      <option key={m.id} value={m.id}>
                        {formatMandatSelectOption(m, getClientName(m.clientTenantId))}
                      </option>
                    ))}
                  </Select2>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Titre du document <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={docLibelle}
                    onChange={(e) => setDocLibelle(e.target.value)}
                    placeholder="Ex: Rapport d'audit intermédiaire 2025"
                    required
                    className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Fichier à partager (PDF, Image, Excel, Word — max. 2 Mo) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    ref={docFileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp,.xlsx,.xls,.csv,.doc,.docx"
                    className="hidden"
                    onChange={(e) => handleSelectDocFile(e.target.files?.[0])}
                  />
                  <div className="mt-1 flex items-center justify-between gap-3 rounded-lg border border-dashed border-gray-300 bg-gray-50/70 p-3 dark:border-gray-700 dark:bg-gray-800/40">
                    <span className="text-xs text-gray-600 dark:text-gray-300 truncate">
                      {docFileName || "Aucun fichier sélectionné"}
                    </span>
                    <button
                      type="button"
                      onClick={() => docFileInputRef.current?.click()}
                      className="inline-flex shrink-0 items-center rounded-lg border border-brand-300 bg-white px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-50 dark:border-brand-700 dark:bg-gray-900 dark:text-brand-300 transition"
                    >
                      {docFileName ? "Changer" : "Choisir un fichier"}
                    </button>
                  </div>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsDocModalOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition shadow-theme-xs"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={addDocumentMutation.isPending}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition shadow-theme-xs"
                  >
                    {addDocumentMutation.isPending ? "Dépôt..." : "Déposer le Document"}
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
