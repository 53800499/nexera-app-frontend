"use client";

import React, { useEffect, useState } from "react";
import { Select2 } from "@/components/ui/Select2";
import { Modal } from "@/components/ui/modal";
import { Eye, Globe, Monitor } from "lucide-react";
import { ErrorState, LoadingBlock } from "@/shared/components/feedback";
import { usePagination } from "@/shared/components/table/usePagination";
import { TablePaginationBar } from "@/shared/components/table/TablePaginationBar";
import { rhApi } from "../services/rhApi.service";
import type { RhJournalAuditEntry } from "../types/rh.types";

const ENTITY_LABELS: Record<string, string> = {
  rh_employe: "Dossier Salarié",
  rh_contrat: "Contrat de Travail",
  rh_contrat_rupture: "Rupture de Contrat",
  rh_absence: "Congé / Absence",
  rh_solde_conge: "Solde de Congés",
  rh_cycle_paie: "Cycle de Paie",
  rh_bulletin_paie: "Bulletin de Paie",
  rh_solde_tout_compte: "Solde de Tout Compte",
  rh_solde_tout_compte_od: "OD Solde de Tout Compte",
  rh_ecriture_comptable_paie: "Écriture OD Paie",
  rh_declaration_sociale_fiscale: "Déclaration Sociale/Fiscale",
  rh_job_import_export: "Import / Export RH",
};

const ACTION_LABELS: Record<string, { label: string; cls: string }> = {
  CREATION: { label: "Création", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300" },
  MODIFICATION: { label: "Modification", cls: "bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300" },
  SUPPRESSION: { label: "Suppression", cls: "bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300" },
  CONSULTATION: { label: "Consultation", cls: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
  EXPORT: { label: "Export", cls: "bg-purple-100 text-purple-800 dark:bg-purple-950/50 dark:text-purple-300" },
  VALIDATION_PAIE: { label: "Validation Paie", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300" },
  IMPRESSION_BULLETIN: { label: "Consultation Bulletin", cls: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300" },
};

function formatAuditDetails(json: any): string {
  if (!json || typeof json !== "object") return "-";
  const entries = Object.entries(json).filter(([, v]) => v !== undefined && v !== null && v !== "");
  if (entries.length === 0) return "-";
  return entries
    .slice(0, 4)
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" • ");
}

export const AuditRhView: React.FC = () => {
  const [logs, setLogs] = useState<RhJournalAuditEntry[]>([]);
  const [entiteFilter, setEntiteFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedLog, setSelectedLog] = useState<RhJournalAuditEntry | null>(null);
  const pagination = usePagination(logs, 15);

  const loadLogs = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await rhApi.listAuditLogs({
        entiteNom: entiteFilter || undefined,
        actionAudit: actionFilter || undefined,
        limit: 120,
      });
      setLogs(Array.isArray(res) ? res : []);
    } catch (err: any) {
      setError(err?.message || "Impossible de charger le journal d'audit RH.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [entiteFilter, actionFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Journal d&apos;Audit RH &amp; Paie
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Traçabilité des accès dossiers, validations paie, contrats et mouvements de données personnelles.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Select2
            value={entiteFilter}
            onChange={(e) => setEntiteFilter(e.target.value)}
            className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-700 dark:text-white"
          >
            <option value="">Toutes les entités</option>
            {Object.entries(ENTITY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </Select2>

          <Select2
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-700 dark:text-white"
          >
            <option value="">Toutes les actions</option>
            {Object.entries(ACTION_LABELS).map(([k, info]) => (
              <option key={k} value={k}>{info.label}</option>
            ))}
          </Select2>
        </div>
      </div>

      {error ? (
        <ErrorState title="Erreur de chargement" message={error} onRetry={loadLogs} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-gray-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
              <thead className="border-b border-gray-100 bg-gray-50/75 text-xs font-semibold uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-800/50">
                <tr>
                  <th className="px-6 py-3">Date &amp; Heure</th>
                  <th className="px-6 py-3">Entité</th>
                  <th className="px-6 py-3">Action</th>
                  <th className="px-6 py-3">Utilisateur</th>
                  <th className="px-6 py-3 text-right">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center">
                      <LoadingBlock bare size="md" label="Chargement en cours" />
                    </td>
                  </tr>
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-gray-400">
                      Aucune trace d&apos;audit RH enregistrée pour ces filtres.
                    </td>
                  </tr>
                ) : (
                  pagination.paginatedItems.map((log) => {
                    const actionInfo = ACTION_LABELS[log.actionAudit] || {
                      label: log.actionAudit,
                      cls: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
                    };
                    const userLabel = log.utilisateur
                      ? `${log.utilisateur.firstName || ""} ${log.utilisateur.lastName || ""}`.trim() || log.utilisateur.email
                      : "Système";
                    return (
                      <tr key={log.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50">
                        <td className="px-6 py-3 text-xs whitespace-nowrap">
                          {new Date(log.dateAction).toLocaleString("fr-FR")}
                        </td>
                        <td className="px-6 py-3 font-medium text-gray-900 dark:text-white">
                          {ENTITY_LABELS[log.entiteNom] || log.entiteNom}
                        </td>
                        <td className="px-6 py-3">
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${actionInfo.cls}`}>
                            {actionInfo.label}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-xs">{userLabel}</td>
                        <td className="px-6 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedLog(log)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 transition"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Détails</span>
                          </button>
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
            itemLabel="traces d'audit RH"
          />
        </div>
      )}

      {/* Modal Détails d'Audit RH */}
      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        className="max-w-xl p-4 sm:p-6 max-h-[85vh] overflow-y-auto"
      >
        {selectedLog && (
          <div className="space-y-4">
            <div className="border-b border-gray-200 pb-3 dark:border-gray-800">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                  {ENTITY_LABELS[selectedLog.entiteNom] || selectedLog.entiteNom}
                </span>
                <span className="font-mono text-xs text-gray-400">
                  {new Date(selectedLog.dateAction).toLocaleString("fr-FR")}
                </span>
              </div>
              <h3 className="mt-1.5 text-base font-bold text-gray-900 dark:text-white">
                {ACTION_LABELS[selectedLog.actionAudit]?.label || selectedLog.actionAudit}
              </h3>
              <p className="mt-0.5 text-xs text-gray-500">
                Utilisateur :{" "}
                {selectedLog.utilisateur
                  ? `${selectedLog.utilisateur.firstName || ""} ${selectedLog.utilisateur.lastName || ""}`.trim() ||
                    selectedLog.utilisateur.email
                  : "Système"}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-gray-50/80 p-3.5 text-xs sm:grid-cols-2 dark:border-gray-800 dark:bg-gray-800/40">
              <div className="flex items-start gap-2">
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    Adresse IP de l&apos;appareil
                  </span>
                  <span className="font-mono font-semibold text-gray-900 dark:text-white">
                    {selectedLog.adresseIp || "Non relevée"}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                    Appareil / Navigateur
                  </span>
                  <span
                    className="block truncate text-gray-700 dark:text-gray-300"
                    title={(selectedLog as any).userAgent || ""}
                  >
                    {(selectedLog as any).userAgent || "Non renseigné"}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 p-3.5 text-xs text-gray-700 dark:border-gray-800 dark:text-gray-200">
              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                Description
              </span>
              <p className="leading-relaxed">
                {formatAuditDetails(selectedLog.champsModifiesJson) !== "-"
                  ? formatAuditDetails(selectedLog.champsModifiesJson)
                  : "Aucune information complémentaire"}
              </p>
            </div>

            <div>
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                Champs modifiés &amp; données
              </span>
              <pre className="max-h-60 overflow-x-auto rounded-xl border border-gray-800 bg-gray-950 p-3 text-xs font-mono text-emerald-400">
                {JSON.stringify(selectedLog.champsModifiesJson || {}, null, 2)}
              </pre>
            </div>

            <div className="flex justify-end border-t border-gray-200 pt-3 dark:border-gray-800">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
              >
                Fermer
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
