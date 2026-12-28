"use client";

import { Search } from "lucide-react";
import React, { useEffect, useState } from "react";
import { rhApi } from "../services/rhApi.service";
import type { RhEmploye } from "../types/rh.types";
import { EmployeDetail360Modal } from "./EmployeDetail360Modal";
import { EmployeFormModal } from "./EmployeFormModal";
import { ContratFormModal } from "./ContratFormModal";
import {
  EmployeImportJobsHistoryModal,
  EmployeImportSimulationModal,
} from "./EmployeImportJobsModal";
import { GroupIcon, EyeIcon, PlusIcon, PencilIcon, TrashBinIcon, DocsIcon, LockIcon } from "@/icons";
import { useActionFeedback, ErrorState, LoadingBlock } from "@/shared/components/feedback";
import { getEmployeeStatusBadge } from "../utils/rhFormatters";
import { useRhAccess } from "../hooks/useRhAccess";
import { Select2 } from "@/components/ui/Select2";
import { usePagination } from "@/shared/components/table/usePagination";
import { TablePaginationBar } from "@/shared/components/table/TablePaginationBar";

export const EmployeListView: React.FC = () => {
  const { runAction } = useActionFeedback();
  const { canManageEmployees } = useRhAccess();
  const [employes, setEmployes] = useState<RhEmploye[]>([]);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isJobsModalOpen, setIsJobsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Modals state
  const [selectedEmploye, setSelectedEmploye] = useState<RhEmploye | null>(null);
  const [is360Open, setIs360Open] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [employeToEdit, setEmployeToEdit] = useState<RhEmploye | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [contractEmployeId, setContractEmployeId] = useState<string | undefined>(undefined);
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);

  const fetchEmployes = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await rhApi.listEmployes({
        q: search || undefined,
        statutEmploi: statusFilter !== "ALL" ? statusFilter : undefined,
      });
      const items = Array.isArray(res) ? res : ((res as any)?.data || []);
      setEmployes(items);
    } catch (err: any) {
      console.warn("Erreur chargement salariés:", err?.message || err);
      setError(
        err?.message ||
          "Serveur ou réseau indisponible. Vérifiez la connexion au serveur API et réessayez.",
      );
      setEmployes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployes();
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchEmployes();
  };

  const handleOpenEdit = (emp: RhEmploye) => {
    setEmployeToEdit(emp);
    setIsEditOpen(true);
  };

  const handleOpenNewContract = (emp: RhEmploye) => {
    setContractEmployeId(emp.id);
    setIsContractModalOpen(true);
  };

  const handleDeleteEmploye = async (emp: RhEmploye) => {
    await runAction({
      loadingMessage: `Archivage du dossier ${emp.nom} ${emp.prenoms}...`,
      success: {
        title: "Salarié archivé",
        message: `Le collaborateur ${emp.nom} ${emp.prenoms} a été archivé avec succès.`,
      },
      error: {
        title: "Erreur d'archivage",
        message: "Impossible d'archiver le salarié.",
      },
      action: async () => {
        await rhApi.deleteEmploye(emp.id);
        await fetchEmployes();
      },
    });
  };

  const handleExportExcel = async () => {
    const XLSX = await import("xlsx");
    const fileName = `salaries_nexera_${new Date().toISOString().slice(0, 10)}.xlsx`;
    const rows = safeEmployes.map((e) => ({
      Matricule: e.matricule,
      Nom: e.nom,
      Prenoms: e.prenoms,
      Email: e.emailProfessionnel || e.emailPersonnel || "",
      Telephone: e.telephone1 || "",
      CNSS: e.numeroCnss || "",
      IFU: e.numeroIfu || "",
      Statut: e.statutEmploi,
      DateEntree: e.dateEntreeEntreprise
        ? new Date(e.dateEntreeEntreprise).toLocaleDateString("fr-FR")
        : "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Salaries");
    XLSX.writeFile(wb, fileName);
    rhApi
      .logExportJob({
        entiteCible: "rh_employe",
        nomFichier: fileName,
        nombreLignes: rows.length,
      })
      .catch(() => {});
  };

  const safeEmployes = Array.isArray(employes) ? employes : [];
  const pagination = usePagination(safeEmployes, 15);

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Répertoire des Salariés
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Dossiers administratifs 360°, contrats, carrière et coordonnées des collaborateurs
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsJobsModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 transition shadow-theme-xs"
          >
            <DocsIcon className="h-4 w-4 shrink-0" />
            <span>Historique Imports</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 transition shadow-theme-xs"
          >
            <DocsIcon className="h-4 w-4 shrink-0" />
            <span>Exporter Excel</span>
          </button>
          {canManageEmployees && (
            <>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50/70 px-3.5 py-2.5 text-sm font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 transition shadow-theme-xs"
              >
                <PlusIcon className="h-4 w-4 shrink-0" />
                <span>Importer Excel/CSV</span>
              </button>
              <button
                onClick={() => setIsCreateOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600 focus:outline-hidden transition-all active:scale-[0.98] justify-center"
              >
                <PlusIcon className="h-4 w-4 shrink-0 stroke-2" />
                <span>Nouveau Salarié</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Barre de filtres & recherche */}
      <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, matricule, email, IFU..."
            className="w-full h-11 rounded-lg border border-gray-300 bg-white py-2.5 pr-4 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800 pl-9 pr-4"
          />
          <span className="absolute left-3 top-2.5 text-gray-400">
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          </span>
        </form>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-gray-500">Statut :</span>
            <Select2
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white focus:ring-2 focus:ring-brand-500 outline-hidden"
            >
              <option value="ALL">Tous les statuts</option>
              <option value="ACTIF">Actif</option>
              <option value="EN_CONGE">En Congé</option>
              <option value="SUSPENDU">Suspendu</option>
              <option value="DEMISSIONNE">Démissionné</option>
              <option value="LICENCIE">Licencié</option>
              <option value="RETRAITE">Retraité</option>
            </Select2>
          </div>

          <div className="rounded-xl bg-gray-100 px-3 py-1.5 text-xs font-bold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
            {safeEmployes.length} collaborateur(s)
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-warning-200 bg-warning-50 p-4 text-sm text-warning-800 dark:border-warning-900/50 dark:bg-warning-950/50 dark:text-warning-300">
          <span>{error}</span>
          <button
            onClick={fetchEmployes}
            className="ml-4 font-semibold text-brand-600 dark:text-brand-400 hover:underline"
          >
            Réactualiser
          </button>
        </div>
      )}

      {/* Tableau des Employés */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
            <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
              <tr>
                <th className="px-6 py-4">Salarié</th>
                <th className="px-6 py-4">Matricule</th>
                <th className="px-6 py-4">Poste & Département</th>
                <th className="px-6 py-4">Contact</th>
                <th className="px-6 py-4">Statut</th>
                <th className="px-6 py-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-gray-500">
                    <LoadingBlock bare size="md" label="Chargement en cours" />
                  </td>
                </tr>
              ) : error && safeEmployes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6">
                    <ErrorState
                      title="Serveur ou réseau indisponible"
                      message={error}
                      onRetry={fetchEmployes}
                    />
                  </td>
                </tr>
              ) : safeEmployes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
                      <GroupIcon className="h-6 w-6 shrink-0 text-gray-400" />
                    </div>
                    <p className="font-semibold text-gray-700 dark:text-gray-300">Aucun salarié trouvé</p>
                    <p className="mt-1 text-xs text-gray-400">Commencez par ajouter votre premier collaborateur.</p>
                    <button
                      onClick={() => setIsCreateOpen(true)}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-600 shadow-theme-xs justify-center transition"
                    >
                      <PlusIcon className="h-3.5 w-3.5 shrink-0" />
                      <span>Nouveau Salarié</span>
                    </button>
                  </td>
                </tr>
              ) : (
                pagination.paginatedItems.map((emp) => {
                  const affectation = emp.affectations?.find((a) => a.estActuelle) || emp.affectations?.[0];
                  const dateEntree = emp.dateEntreeEntreprise || emp.dateEntree;
                  const contactInfo = emp.emailProfessionnel || emp.telephone1 || emp.telephonePrincipal || "-";
                  return (
                    <tr
                      key={emp.id}
                      className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 font-bold text-brand-600 dark:bg-brand-950/50 dark:text-brand-400 shadow-2xs">
                            {emp.nom?.[0] || "?"}
                            {emp.prenoms?.[0] || ""}
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900 dark:text-white flex items-center gap-1.5">
                              <span>{emp.nom} {emp.prenoms}</span>
                              {emp.utilisateur && (
                                <span
                                  title={`Compte ERP Actif (${emp.utilisateur.email})`}
                                  className="inline-flex items-center gap-0.5 rounded-full bg-blue-50 px-1.5 py-0.5 text-2xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/50 dark:border-blue-900/50"
                                >
                                  <LockIcon className="h-2.5 w-2.5" />
                                  <span>ERP</span>
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-gray-500">
                              Entré le {dateEntree ? new Date(dateEntree).toLocaleDateString("fr-FR") : "-"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs font-semibold text-gray-900 dark:text-white">
                          {emp.matricule}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-gray-900 dark:text-white font-medium">
                          {affectation?.poste?.intitule || "Non assigné"}
                        </div>
                        <div className="text-xs text-gray-500">
                          {affectation?.departement?.libelle || "-"}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs text-gray-900 dark:text-white">
                          {contactInfo}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {(() => {
                          const st = getEmployeeStatusBadge(emp.statutEmploi);
                          return (
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.badgeClass}`}>
                              {st.label}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end">
                          {/* Fiche 360° */}
                          <button
                            onClick={() => {
                              setSelectedEmploye(emp);
                              setIs360Open(true);
                            }}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-brand-200 bg-brand-50/70 text-brand-600 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 transition shadow-theme-xs"
                            title="Voir la fiche 360° et le dossier complet"
                          >
                            <EyeIcon className="h-5 w-5 shrink-0" />
                          </button>

                          {/* Nouveau Contrat */}
                          <button
                            onClick={() => handleOpenNewContract(emp)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-brand-200 bg-brand-50/70 text-brand-600 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 transition shadow-theme-xs"
                            title="Créer un contrat de travail"
                          >
                            <DocsIcon className="h-6 w-6 shrink-0" />
                          </button>

                          {/* Modifier Salarié */}
                          <button
                            onClick={() => handleOpenEdit(emp)}
                            className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-brand-200 bg-brand-50/70 text-brand-600 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 transition shadow-theme-xs"
                            title="Modifier les coordonnées et informations"
                          ><PencilIcon className="h-5 w-5 shrink-0" /> <span>Modifier</span></button>

                          {/* Archiver / Supprimer */}
                          <button
                            onClick={() => handleDeleteEmploye(emp)}
                            className="inline-flex gap-1.5 px-2.5 py-1.5 text-xs font-medium whitespace-nowrap items-center justify-center rounded-lg border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20 transition shadow-theme-xs"
                            title="Archiver le collaborateur"
                          ><TrashBinIcon className="h-5 w-5 shrink-0" /> <span>Archiver</span></button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <TablePaginationBar
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          pageSize={pagination.pageSize}
          startItem={pagination.startItem}
          endItem={pagination.endItem}
          onPageChange={pagination.setCurrentPage}
          onPageSizeChange={pagination.setPageSize}
          itemLabel="salariés"
        />
      </div>

      {/* Modale Dossier 360° */}
      <EmployeDetail360Modal
        employe={selectedEmploye}
        isOpen={is360Open}
        onClose={() => setIs360Open(false)}
        onEditEmploye={(emp) => {
          setIs360Open(false);
          handleOpenEdit(emp);
        }}
        onRefresh={fetchEmployes}
      />

      {/* Modale Nouveau Salarié */}
      <EmployeFormModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={fetchEmployes}
      />

      {/* Modale Modifier Salarié */}
      <EmployeFormModal
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setEmployeToEdit(null);
        }}
        onSuccess={fetchEmployes}
        employeToEdit={employeToEdit}
      />

      {/* Modale Nouveau Contrat de travail rattaché */}
      <ContratFormModal
        isOpen={isContractModalOpen}
        onClose={() => {
          setIsContractModalOpen(false);
          setContractEmployeId(undefined);
        }}
        onSuccess={fetchEmployes}
        initialEmployeId={contractEmployeId}
      />

      {/* Modale Simulation & Mapping Import Salariés */}
      <EmployeImportSimulationModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={fetchEmployes}
      />

      {/* Modale Historique des Jobs Import / Export */}
      <EmployeImportJobsHistoryModal
        isOpen={isJobsModalOpen}
        onClose={() => setIsJobsModalOpen(false)}
      />
    </div>
  );
};
