"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, Copy, Plus, UserPlus } from "lucide-react";
import { usePortefeuille } from "../hooks/usePortefeuille";
import { useCollaborateurs } from "../hooks/useCollaborateurs";
import { useLinkedCompanies } from "../hooks/useLinkedCompanies";
import { ErrorState, LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { RequireCabinetAccess } from "./RequireCabinetAccess";
import { CabinetPageHeader } from "./CabinetPageHeader";
import Button from "@/components/ui/button/Button";
import { cabinetApi } from "../services/cabinetApi.service";
import type { CabinetTypeMandat } from "../types/cabinet.types";
import { formatTypeMandat, formatStatutMandat } from "../utils/cabinetLabels";
import { Select2 } from "@/components/ui/Select2";

export function MandatsView() {
  const { mandatsQuery, createMandatMutation } = usePortefeuille();
  const { collaborateursQuery } = useCollaborateurs();
  const { companiesQuery } = useLinkedCompanies();
  const { showResult } = useActionFeedback();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [invCompanyName, setInvCompanyName] = useState("");
  const [invContactName, setInvContactName] = useState("");
  const [invContactEmail, setInvContactEmail] = useState("");
  const [invIfu, setInvIfu] = useState("");
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [invitations, setInvitations] = useState<Array<{
    id: string;
    companyName: string;
    contactName: string;
    contactEmail: string;
    ifu: string | null;
    token: string;
    statut: string;
    expiresAt: string;
    createdAt: string;
  }>>([]);

  const loadInvitations = async () => {
    try {
      const list = await cabinetApi.listClientInvitations();
      setInvitations(Array.isArray(list) ? list : []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadInvitations();
  }, []);

  const handleCreateClientInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invCompanyName.trim() || !invContactName.trim() || !invContactEmail.trim()) return;
    setCreatingInvite(true);
    try {
      const res = await cabinetApi.createClientInvitation({
        companyName: invCompanyName.trim(),
        contactName: invContactName.trim(),
        contactEmail: invContactEmail.trim(),
        ifu: invIfu.trim() || undefined,
      });
      const fullUrl =
        typeof window !== "undefined"
          ? `${window.location.origin}${res.onboardingPath}`
          : res.onboardingPath;
      setGeneratedLink(fullUrl);
      await loadInvitations();
      await showResult({
        variant: "success",
        title: "Invitation générée",
        message: res.message,
      });
    } catch (err: any) {
      await showResult({
        variant: "error",
        title: "Invitation impossible",
        message: err?.message || "Erreur lors de la création de l'invitation.",
      });
    } finally {
      setCreatingInvite(false);
    }
  };
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [typeMandat, setTypeMandat] = useState<CabinetTypeMandat>("TENUE_COMPTABLE");
  const [dateDebut, setDateDebut] = useState(new Date().toISOString().split("T")[0]);
  const [dateFin, setDateFin] = useState("");
  const [responsableId, setResponsableId] = useState("");

  const mandats = mandatsQuery.data ?? [];
  const collaborateurs = collaborateursQuery.data ?? [];
  const companies = companiesQuery.data ?? [];

  const handleCreateMandat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompanyId) return;

    await createMandatMutation.mutateAsync({
      clientTenantId: selectedCompanyId,
      typeMandat,
      dateDebut,
      dateFin: dateFin || undefined,
      collaborateurResponsableId: responsableId || undefined,
    });

    setIsModalOpen(false);
    setSelectedCompanyId("");
    setDateFin("");
  };

  return (
    <RequireCabinetAccess>
      <div className="space-y-6">
        <CabinetPageHeader
          pageTitle="Portefeuille & Mandats"
          heading="Portefeuille & Mandats Clients"
          description="Relations contractuelles, lettres de mission, interlocuteurs et onboarding direct des entreprises clientes."
          guidance="Invitez directement une entreprise dirigeante par lien sécurisé ou formalisez un mandat pour les dossiers déjà rattachés à votre cabinet."
          icon={<Briefcase className="w-5 h-5" />}
          actions={
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setGeneratedLink(null);
                  setIsInviteModalOpen(true);
                }}
                startIcon={<UserPlus className="w-3.5 h-3.5" />}
              >
                Inviter une Entreprise
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => setIsModalOpen(true)}
                startIcon={<Plus className="w-3.5 h-3.5" />}
              >
                Formaliser un Mandat
              </Button>
            </>
          }
        />

        {mandatsQuery.isLoading ? (
          <LoadingBlock label="Chargement des mandats..." />
        ) : mandatsQuery.isError ? (
          <ErrorState
            title="Erreur de chargement"
            message="Impossible de charger le portefeuille de mandats."
          />
        ) : mandats.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
            <p className="text-sm text-gray-500">
              Aucun mandat actif enregistré. Cliquez sur "+ Formaliser un Mandat" pour démarrer.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50/75 text-xs font-semibold uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50">
                <tr>
                  <th className="py-3.5 px-4">Client & Dossier</th>
                  <th className="py-3.5 px-4">Type de Mandat</th>
                  <th className="py-3.5 px-4">Responsable Cabinet</th>
                  <th className="py-3.5 px-4">Période</th>
                  <th className="py-3.5 px-4">Missions</th>
                  <th className="py-3.5 px-4">Statut</th>
                  <th className="py-3.5 pr-4 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {mandats.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
                    <td className="py-4 px-4">
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {companies.find((c) => c.id === m.clientTenantId)?.name || "Dossier client"}
                      </p>
                      <p className="text-xs text-gray-500">
                        {m.contactsClient?.length ? `${m.contactsClient.length} contact(s)` : "Aucun contact renseigné"}
                      </p>
                    </td>
                    <td className="py-4 px-4 font-medium text-brand-600 dark:text-brand-400">
                      {formatTypeMandat(m.typeMandat)}
                    </td>
                    <td className="py-4 px-4 text-gray-600 dark:text-gray-300">
                      {m.collaborateurResponsable?.nomPrenoms || (
                        <span className="text-xs text-amber-600">À désigner</span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-xs text-gray-500">
                      Du {new Date(m.dateDebut).toLocaleDateString("fr-FR")}
                      {m.dateFin ? ` au ${new Date(m.dateFin).toLocaleDateString("fr-FR")}` : " (Indéterminée)"}
                    </td>
                    <td className="py-4 px-4 text-xs text-gray-500">
                      {m._count?.missions ?? 0} mission(s)
                    </td>
                    <td className="py-4 px-4">
                      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {formatStatutMandat(m.statut)}
                      </span>
                    </td>
                    <td className="py-4 pr-4 text-right whitespace-nowrap">
                      <Link
                        href={`/cabinet/dossiers/${m.clientTenantId}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20 transition shadow-theme-xs whitespace-nowrap"
                      >
                        Ouvrir Dossier →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* MODAL CRÉATION MANDAT */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Formaliser un nouveau mandat client
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Crée la relation contractuelle entre le cabinet et l'entreprise cliente.
              </p>

              <form onSubmit={handleCreateMandat} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Entreprise Cliente (Dossier) <span className="text-rose-500">*</span>
                  </label>
                  <Select2
                    value={selectedCompanyId}
                    onChange={(e) => setSelectedCompanyId(e.target.value)}
                    required
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="">Sélectionnez une entreprise liée...</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select2>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Type de Mandat <span className="text-rose-500">*</span>
                  </label>
                  <Select2
                    value={typeMandat}
                    onChange={(e) => setTypeMandat(e.target.value as CabinetTypeMandat)}
                    required
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="TENUE_COMPTABLE">Tenue comptable mensuelle SYSCOHADA</option>
                    <option value="REVISION_ANNUELLE">Révision & Clôture annuelle des comptes</option>
                    <option value="EXPERTISE_PAIE">Gestion sociale & Paie</option>
                    <option value="ASSISTANCE_FISCALE">Fiscalité & Déclarations</option>
                    <option value="AUDIT_CONTRACTUEL">Audit contractuel</option>
                    <option value="MISSION_PONCTUELLE">Conseil & Mission ponctuelle</option>
                  </Select2>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Date de Début <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      value={dateDebut}
                      onChange={(e) => setDateDebut(e.target.value)}
                      required
                      className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      Date de Fin (Optionnelle)
                    </label>
                    <input
                      type="date"
                      value={dateFin}
                      onChange={(e) => setDateFin(e.target.value)}
                      className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 block"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                    Collaborateur Responsable du Dossier
                  </label>
                  <Select2
                    value={responsableId}
                    onChange={(e) => setResponsableId(e.target.value)}
                    className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="">Sélectionner un collaborateur responsable...</option>
                    {collaborateurs.map((collab) => (
                      <option key={collab.id} value={collab.id}>
                        {collab.nomPrenoms} ({collab.role?.libelle || "Collaborateur"})
                      </option>
                    ))}
                  </Select2>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition shadow-theme-xs"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={createMandatMutation.isPending}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition shadow-theme-xs"
                  >
                    {createMandatMutation.isPending ? "Création..." : "Créer le Mandat"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* SUIVI DES INVITATIONS D'ONBOARDING ENVOYÉES */}
        {invitations.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
            <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-800">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                Invitations d&apos;Onboarding Client en cours ({invitations.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 text-gray-500 dark:bg-gray-800/50 dark:text-gray-400">
                  <tr>
                    <th className="px-4 py-2.5">Entreprise</th>
                    <th className="px-4 py-2.5">Dirigeant / E-mail</th>
                    <th className="px-4 py-2.5">Expire le</th>
                    <th className="px-4 py-2.5">Statut</th>
                    <th className="px-4 py-2.5 text-right">Lien</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {invitations.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-2.5 font-semibold text-gray-900 dark:text-white">
                        {inv.companyName}
                        {inv.ifu ? <span className="ml-2 font-mono text-[10px] text-gray-400">IFU {inv.ifu}</span> : null}
                      </td>
                      <td className="px-4 py-2.5 text-gray-600 dark:text-gray-300">
                        {inv.contactName} • {inv.contactEmail}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-gray-500">
                        {new Date(inv.expiresAt).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                          {inv.statut}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            const url = `${window.location.origin}/register?cabinetInvite=${inv.token}`;
                            void navigator.clipboard?.writeText(url);
                            void showResult({
                              variant: "success",
                              title: "Lien copié",
                              message: `Lien d'activation pour ${inv.companyName} copié dans le presse-papiers.`,
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copier le lien
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODAL ONBOARDING CLIENT INITIÉ PAR LE CABINET */}
        {isInviteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                  Inviter une Entreprise Cliente (Onboarding Cabinet)
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Pré-créez le dossier et générez un lien d&apos;activation sécurisé à transmettre au dirigeant.
                </p>
              </div>

              <form onSubmit={handleCreateClientInvite} className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium mb-1">Raison Sociale <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={invCompanyName}
                    onChange={(e) => setInvCompanyName(e.target.value)}
                    placeholder="Ex : Bénin Logistique SARL"
                    className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium mb-1">Nom du Dirigeant <span className="text-rose-500">*</span></label>
                    <input
                      type="text"
                      required
                      value={invContactName}
                      onChange={(e) => setInvContactName(e.target.value)}
                      placeholder="Ex : Kossi Dossou"
                      className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">E-mail du Dirigeant <span className="text-rose-500">*</span></label>
                    <input
                      type="email"
                      required
                      value={invContactEmail}
                      onChange={(e) => setInvContactEmail(e.target.value)}
                      placeholder="dirigeant@entreprise.bj"
                      className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-medium mb-1">IFU (Optionnel — 13 chiffres)</label>
                  <input
                    type="text"
                    value={invIfu}
                    onChange={(e) => setInvIfu(e.target.value)}
                    placeholder="3202..."
                    className="w-full h-11 rounded-lg border border-gray-300 bg-white px-4 text-sm font-mono dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                  />
                </div>

                {generatedLink && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 space-y-2 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                    <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                      Lien d&apos;activation prêt à envoyer au dirigeant (valide 14 jours) :
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={generatedLink}
                        className="w-full h-11 rounded-lg border border-emerald-300 bg-white px-3 text-xs font-mono text-gray-800 dark:border-emerald-700 dark:bg-gray-900 dark:text-gray-200"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(generatedLink);
                          void showResult({
                            variant: "success",
                            title: "Lien copié",
                            message: "Le lien d'onboarding client a été copié dans le presse-papiers.",
                          });
                        }}
                        className="shrink-0 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Copier
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
                  <button
                    type="button"
                    onClick={() => setIsInviteModalOpen(false)}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300"
                  >
                    Fermer
                  </button>
                  <button
                    type="submit"
                    disabled={creatingInvite}
                    className="rounded-lg bg-brand-500 px-4 py-2 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-50"
                  >
                    {creatingInvite ? "Génération..." : "Générer l'invitation"}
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
