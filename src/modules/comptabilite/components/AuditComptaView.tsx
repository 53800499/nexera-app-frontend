"use client";

import React, { useEffect, useMemo, useState } from "react";
import { LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { comptabiliteApi } from "../services/comptabiliteApi.service";
import type { ComptaAuditEntry } from "../types/comptabilite.types";
import { Select2 } from "@/components/ui/Select2";
import { Modal } from "@/components/ui/modal";
import { Eye, Globe, Monitor } from "lucide-react";
import { previewAndDownloadFile } from "@/shared/utils/exportPreview";
import { usePagination } from "@/shared/components/table/usePagination";
import { TablePaginationBar } from "@/shared/components/table/TablePaginationBar";

const CATEGORY_LABELS: Record<string, string> = {
  PLAN_COMPTABLE: "Plan comptable",
  ECRITURES: "Écritures comptables",
  VALIDATION: "Validation",
  LETTRAGE: "Lettrage & rapprochement",
  CLOTURE: "Clôture & à-nouveaux",
  ARCHIVAGE: "Archivage légal",
  ETATS_FINANCIERS: "États financiers",
  FEC: "Export FEC",
  MIGRATION: "Reprise & migration",
  PARAMETRAGE: "Paramétrage",
  MOTEUR_REGLES: "Règles automatiques",
  LECTURE_EXTERNE: "Consultation externe",
};

const CATEGORIES = Object.keys(CATEGORY_LABELS);

const ACTION_LABELS: Record<string, string> = {
  CREATION_ECRITURE: "Création d'une écriture comptable",
  SUPPRESSION_BROUILLON: "Suppression d'un brouillon d'écriture",
  CONTREPASSATION_ECRITURE: "Contre-passation (extourne) d'écriture",
  CREATION_MODELE_SAISIE: "Création d'un modèle de saisie",
  VALIDATION_ECRITURE: "Validation d'une écriture comptable",
  REJET_ECRITURE: "Rejet d'une écriture comptable",
  MODIFICATION_COMPTE: "Modification d'un compte comptable",
  IMPORT_PLAN_COMPTABLE: "Importation en masse du plan comptable",
  MODIFICATION_JOURNAL: "Modification d'un journal comptable",
  CLOTURE_PERIODE: "Clôture d'une période mensuelle",
  CLOTURE_EXERCICE: "Clôture d'un exercice comptable",
  REOUVERTURE_EXERCICE: "Réouverture d'un exercice comptable",
  ARCHIVAGE_EXERCICE: "Archivage définitif de l'exercice",
  GENERATION_A_NOUVEAUX: "Génération des écritures à-nouveaux",
  LETTRAGE_MANUEL: "Lettrage manuel d'écritures",
  DELETTRAGE: "Annulation d'un lettrage",
  GENERATION_ETATS_FINANCIERS: "Génération des états financiers",
  GENERATION_FEC: "Export du Fichier des Écritures Comptables (FEC)",
  APPLICATION_MIGRATION_BASE: "Application d'une migration de données",
  CREATION_REGLE: "Création d'une règle de comptabilisation",
  MODIFICATION_REGLE: "Modification d'une règle de comptabilisation",
  LECTURE_RESULTAT_POUR_IS: "Consultation du résultat net pour calcul de l'IS",
};

const ENTITY_LABELS: Record<string, string> = {
  ComptaEcriture: "Écriture comptable",
  ComptaModeleSaisie: "Modèle de saisie",
  ComptaCompte: "Compte comptable",
  ComptaJournal: "Journal comptable",
  ComptaPeriode: "Période mensuelle",
  ComptaExercice: "Exercice comptable",
  ComptaLettrage: "Lettrage",
  ComptaEtatFinancierGenere: "État financier",
  ComptaFecExport: "Export FEC",
  ComptaJobImportExport: "Lot de migration",
  ComptaRegleComptabilisation: "Règle comptable",
};

const STATUT_LABELS: Record<string, string> = {
  BROUILLON: "Brouillon",
  SOUMISE: "En attente de validation",
  EN_ATTENTE_VALIDATION: "En attente de validation",
  VALIDEE: "Validée",
  REJETEE: "Rejetée",
  ACTIF: "Actif",
  DESACTIVE: "Désactivé",
  ARCHIVE: "Archivé",
  TOTAL: "Total",
  PARTIEL: "Partiel",
  PROVISOIRE: "Provisoire",
  DEFINITIF: "Définitif",
  DEFINITIVE: "Définitif",
  A_LA_DEMANDE: "À la demande",
  ARCHIVAGE: "Archivage légal",
  CONTROLE_FISCAL: "Contrôle fiscal",
  SN: "Système Normal (SN)",
  SMT: "Système Minimal de Trésorerie (SMT)",
};

function formatCodeFallback(value: string): string {
  const cleaned = value.replace(/_/g, " ").toLowerCase().trim();
  return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : "-";
}

function formatAmount(val: unknown): string {
  const num = Number(val);
  if (Number.isNaN(num)) return String(val ?? "");
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(num)} FCFA`;
}

function formatPeriodeMois(anneeMois: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(String(anneeMois).trim());
  if (!match) return anneeMois;
  const moisNoms = [
    "janvier", "février", "mars", "avril", "mai", "juin",
    "juillet", "août", "septembre", "octobre", "novembre", "décembre",
  ];
  const m = parseInt(match[2], 10);
  return `${moisNoms[m - 1] ?? match[2]} ${match[1]}`;
}

function formatCategory(cat: string): string {
  return CATEGORY_LABELS[cat] ?? formatCodeFallback(cat);
}

function formatAction(action: string): string {
  return ACTION_LABELS[action] ?? formatCodeFallback(action);
}

function formatEntity(log: ComptaAuditEntry): string {
  if (!log.entiteType) return "-";
  return ENTITY_LABELS[log.entiteType] ?? log.entiteType;
}

function formatActor(log: ComptaAuditEntry): string {
  if (log.acteurNom) return log.acteurNom;
  const raw = (log.acteurId || "").trim();
  if (!raw || raw === "SYSTEM") return "Système (automatique)";
  if (raw === "USER") return "Utilisateur";
  if (raw === "FISCALITE") return "Module Fiscalité";
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(raw)) {
    return `Utilisateur (${raw.slice(0, 8)})`;
  }
  return raw;
}

function translateStatus(val: unknown): string {
  const key = String(val ?? "").trim().toUpperCase();
  return STATUT_LABELS[key] ?? String(val ?? "");
}

function formatAuditDetails(log: ComptaAuditEntry): string {
  const d = log.detailsJson;
  if (!d || typeof d !== "object") {
    return d ? String(d) : "Aucune information complémentaire";
  }

  switch (log.action) {
    case "IMPORT_PLAN_COMPTABLE": {
      const parts = [
        `${d.crees ?? 0} compte(s) créé(s)`,
        `${d.misAJour ?? 0} mis à jour`,
        `${d.ignores ?? 0} ignoré(s)`,
      ];
      if (Number(d.erreurs) > 0) {
        parts.push(`${d.erreurs} ligne(s) en erreur`);
      }
      return parts.join(", ");
    }

    case "CREATION_ECRITURE": {
      const parts: string[] = [];
      if (d.libelle) parts.push(`Libellé : « ${d.libelle} »`);
      if (d.nbLignes !== undefined) parts.push(`${d.nbLignes} ligne(s)`);
      if (d.statut) parts.push(`Statut : ${translateStatus(d.statut)}`);
      return parts.join(" · ") || "Écriture enregistrée";
    }

    case "SUPPRESSION_BROUILLON":
      return d.libelle
        ? `Brouillon supprimé : « ${d.libelle} »`
        : "Brouillon d'écriture supprimé";

    case "CONTREPASSATION_ECRITURE": {
      const parts: string[] = [];
      if (d.numOrigine) parts.push(`Écriture d'origine n° ${d.numOrigine}`);
      if (d.motif) parts.push(`Motif : « ${d.motif} »`);
      return parts.join(" · ") || "Écriture contre-passée";
    }

    case "CREATION_MODELE_SAISIE":
      return d.libelle ? `Modèle : « ${d.libelle} »` : "Nouveau modèle de saisie créé";

    case "VALIDATION_ECRITURE":
      return d.numEcriture
        ? `Écriture validée sous le numéro officiel ${d.numEcriture}`
        : "Écriture comptable validée et verrouillée";

    case "REJET_ECRITURE":
      return d.motifRejet
        ? `Motif du rejet : « ${d.motifRejet} »`
        : "Écriture renvoyée en correction";

    case "MODIFICATION_COMPTE": {
      const parts: string[] = [];
      if (d.numeroCompte) parts.push(`Compte n° ${d.numeroCompte}`);
      if (d.statut) parts.push(`Statut : ${translateStatus(d.statut)}`);
      return parts.join(" · ") || "Compte mis à jour";
    }

    case "MODIFICATION_JOURNAL": {
      const parts: string[] = [];
      if (d.codeJournal) parts.push(`Journal ${d.codeJournal}`);
      if (d.libelle) parts.push(`Intitulé : « ${d.libelle} »`);
      return parts.join(" - ") || "Journal comptable mis à jour";
    }

    case "CLOTURE_PERIODE":
      return d.anneeMois
        ? `Période de ${formatPeriodeMois(d.anneeMois)} clôturée`
        : "Période mensuelle clôturée";

    case "CLOTURE_EXERCICE":
      return d.resultatNet !== undefined
        ? `Exercice clôturé avec un résultat net de ${formatAmount(d.resultatNet)}`
        : "Exercice comptable clôturé";

    case "REOUVERTURE_EXERCICE":
      return d.motif
        ? `Réouverture autorisée - Motif : « ${d.motif} »`
        : "Exercice rouvert pour régularisation";

    case "ARCHIVAGE_EXERCICE": {
      const parts: string[] = [];
      if (d.nbEcrituresScellees !== undefined) {
        parts.push(`${d.nbEcrituresScellees} écriture(s) scellée(s)`);
      }
      if (d.fecHashArchivage) {
        parts.push(`Empreinte SHA-256 : ${String(d.fecHashArchivage).slice(0, 12)}…`);
      }
      return parts.join(" · ") || "Exercice archivé définitivement";
    }

    case "GENERATION_A_NOUVEAUX": {
      const parts: string[] = [];
      if (d.numEcriture) parts.push(`Écriture d'ouverture n° ${d.numEcriture}`);
      if (d.nbLignes !== undefined) parts.push(`${d.nbLignes} ligne(s) de report`);
      return parts.join(" · ") || "Écritures à-nouveaux générées";
    }

    case "LETTRAGE_MANUEL": {
      const parts: string[] = [];
      if (d.codeLettre) parts.push(`Code de lettrage : ${d.codeLettre}`);
      if (d.nbLignes !== undefined) parts.push(`${d.nbLignes} ligne(s) rapprochée(s)`);
      if (d.statut) parts.push(`Statut : ${translateStatus(d.statut)}`);
      return parts.join(" · ") || "Lettrage effectué";
    }

    case "DELETTRAGE":
      return d.codeLettre
        ? `Lettrage ${d.codeLettre} annulé`
        : "Lettrage annulé";

    case "GENERATION_ETATS_FINANCIERS": {
      const parts: string[] = [];
      if (d.systemeRetenu) parts.push(translateStatus(d.systemeRetenu));
      if (d.typeEdition) parts.push(`Édition ${translateStatus(d.typeEdition).toLowerCase()}`);
      if (d.totalActif !== undefined) parts.push(`Total actif : ${formatAmount(d.totalActif)}`);
      if (d.resultatNet !== undefined) parts.push(`Résultat net : ${formatAmount(d.resultatNet)}`);
      return parts.join(" · ") || "États financiers générés";
    }

    case "GENERATION_FEC": {
      const parts: string[] = [];
      if (d.nomFichier) parts.push(`Fichier : ${d.nomFichier}`);
      if (d.nombreLignes !== undefined) parts.push(`${d.nombreLignes} ligne(s) exportée(s)`);
      if (d.motifGeneration) parts.push(`Motif : ${translateStatus(d.motifGeneration)}`);
      return parts.join(" · ") || "Fichier FEC généré";
    }

    case "APPLICATION_MIGRATION_BASE": {
      const parts: string[] = [];
      if (d.nbCreees !== undefined) parts.push(`${d.nbCreees} écriture(s) importée(s)`);
      if (d.exerciceHistoriqueDeclare) {
        parts.push(`Exercice repris : ${d.exerciceHistoriqueDeclare}`);
      }
      return parts.join(" · ") || "Migration de données appliquée";
    }

    case "CREATION_REGLE":
      return d.typeEvenement
        ? `Événement déclencheur : ${formatCodeFallback(String(d.typeEvenement))}`
        : "Nouvelle règle automatique créée";

    case "MODIFICATION_REGLE":
      return "Paramètres de la règle comptable mis à jour";

    case "LECTURE_RESULTAT_POUR_IS": {
      const parts: string[] = [];
      if (d.annee) parts.push(`Exercice ${d.annee}`);
      if (d.resultatNet !== undefined) {
        parts.push(`Résultat net transmis : ${formatAmount(d.resultatNet)}`);
      }
      return parts.join(" · ") || "Résultat net consulté par le module Fiscalité";
    }

    default: {
      const entries = Object.entries(d).filter(([, v]) => v !== null && v !== undefined && v !== "");
      if (entries.length === 0) return "Aucune information complémentaire";
      return entries
        .map(([k, v]) => {
          const readableKey = k
            .replace(/([A-Z])/g, " $1")
            .replace(/_/g, " ")
            .trim()
            .toLowerCase();
          const label = readableKey.charAt(0).toUpperCase() + readableKey.slice(1);
          const valStr = typeof v === "object" ? JSON.stringify(v) : String(v);
          return `${label} : ${valStr}`;
        })
        .join(" · ");
    }
  }
}

export const AuditComptaView: React.FC = () => {
  const { showResult } = useActionFeedback();
  const [logs, setLogs] = useState<ComptaAuditEntry[]>([]);
  const [categorie, setCategorie] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<ComptaAuditEntry | null>(null);

  const chargerAudit = async () => {
    setIsLoading(true);
    try {
      const data = await comptabiliteApi.getJournalAudit({
        categorie: categorie || undefined,
        limite: 150,
      });
      setLogs(data);
    } catch (err: any) {
      console.warn("Erreur chargement journal d'audit comptable:", err instanceof Error ? err.message : String(err));
      showResult({
        variant: "error",
        title: "Chargement impossible",
        message:
          err?.message ||
          "Impossible de charger le journal d'audit comptable.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    chargerAudit();
  }, [categorie]);

  const filteredLogs = useMemo(() => {
    const q = actionFilter.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter((log) => {
      const searchable = [
        formatCategory(log.categorie),
        formatAction(log.action),
        formatEntity(log),
        formatActor(log),
        formatAuditDetails(log),
        log.adresseIp || "",
        log.action,
      ]
        .join(" ")
        .toLowerCase();
      return searchable.includes(q);
    });
  }, [actionFilter, logs]);

  const pagination = usePagination(filteredLogs, 15);

  const handleExportAudit = async () => {
    const XLSX = await import("xlsx");
    const rows = filteredLogs.map((l) => ({
      Date: new Date(l.horodatage).toLocaleString("fr-FR"),
      Catégorie: formatCategory(l.categorie),
      Action: formatAction(l.action),
      "Élément concerné": formatEntity(l),
      Utilisateur: formatActor(l),
      "Adresse IP": l.adresseIp || "-",
      Détails: formatAuditDetails(l),
    }));
    const headers = [
      "Date",
      "Catégorie",
      "Action",
      "Élément concerné",
      "Utilisateur",
      "Adresse IP",
      "Détails",
    ];
    const previewRows = rows.map((r) => [
      r.Date,
      r.Catégorie,
      r.Action,
      r["Élément concerné"],
      r.Utilisateur,
      r["Adresse IP"],
      r.Détails,
    ]);
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Journal_Audit");
    const wbOut = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([wbOut], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    await previewAndDownloadFile(blob, "journal_audit_comptable.xlsx", {
      title: "Journal d'Audit Comptable (Excel)",
      summary: [
        { label: "Événements exportés", value: String(rows.length) },
        { label: "Format", value: "Excel (.xlsx)" },
      ],
      previewTable: {
        headers,
        rows: previewRows,
        totalRows: rows.length,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Journal d&apos;Audit Comptable (UC-20)
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Piste d&apos;audit immuable et exhaustive des opérations comptables, validations, clôtures et exports légaux.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportAudit}
          disabled={filteredLogs.length === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 justify-center transition"
        >
          Exporter l&apos;Audit (.xlsx)
        </button>
      </div>

      {/* Filtres */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
            Catégorie
          </label>
          <Select2
            value={categorie}
            onChange={(e) => setCategorie(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-xs dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="">Toutes les catégories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {formatCategory(c)}
              </option>
            ))}
          </Select2>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
            Rechercher dans le journal
          </label>
          <input
            type="text"
            placeholder="Ex: validation, clôture, compte, utilisateur..."
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="mt-1 w-full h-11 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
          />
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={chargerAudit}
            className="inline-flex items-center justify-center gap-2 w-full rounded-lg bg-brand-500 py-2.5 text-sm font-medium text-white hover:bg-brand-600 transition shadow-theme-xs"
          >
            Actualiser
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50/75 font-semibold uppercase tracking-wider text-gray-600 dark:border-gray-800 dark:bg-gray-800/50 dark:text-gray-400">
              <th className="py-3 px-4">Date &amp; heure</th>
              <th className="py-3 px-4">Catégorie</th>
              <th className="py-3 px-4">Opération effectuée</th>
              <th className="py-3 px-4">Élément concerné</th>
              <th className="py-3 px-4">Utilisateur</th>
              <th className="py-3 px-4 text-right">Détails</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-6 text-center">
                  <LoadingBlock bare size="md" label="Chargement en cours" />
                </td>
              </tr>
            ) : filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-gray-400">
                  Aucune trace d&apos;audit enregistrée pour ces critères.
                </td>
              </tr>
            ) : (
              pagination.paginatedItems.map((log) => (
                <tr key={log.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40">
                  <td className="py-3 px-4 text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    {new Date(log.horodatage).toLocaleString("fr-FR")}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      {formatCategory(log.categorie)}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                    {formatAction(log.action)}
                  </td>
                  <td className="py-3 px-4 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                    {formatEntity(log)}
                  </td>
                  <td className="py-3 px-4 text-gray-700 dark:text-gray-300">
                    <div className="font-medium">{formatActor(log)}</div>
                    {log.acteurEmail ? (
                      <div className="text-[11px] text-gray-400">{log.acteurEmail}</div>
                    ) : null}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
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
              ))
            )}
          </tbody>
        </table>
        <TablePaginationBar
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          pageSize={pagination.pageSize}
          startItem={pagination.startItem}
          endItem={pagination.endItem}
          onPageChange={pagination.setCurrentPage}
          onPageSizeChange={pagination.setPageSize}
          itemLabel="traces d'audit"
        />
      </div>

      {/* Modal Détails d'Audit Comptable */}
      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        className="max-w-xl p-4 sm:p-6 max-h-[85vh] overflow-y-auto"
      >
        {selectedLog && (
          <div className="space-y-4">
            <div className="border-b border-gray-200 pb-3 dark:border-gray-800">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  {formatCategory(selectedLog.categorie)}
                </span>
                <span className="font-mono text-xs text-gray-400">
                  {new Date(selectedLog.horodatage).toLocaleString("fr-FR")}
                </span>
              </div>
              <h3 className="mt-1.5 text-base font-bold text-gray-900 dark:text-white">
                {formatAction(selectedLog.action)}
              </h3>
              <p className="mt-0.5 text-xs text-gray-500">
                Élément : {formatEntity(selectedLog)} - Utilisateur : {formatActor(selectedLog)}
                {selectedLog.acteurEmail ? ` (${selectedLog.acteurEmail})` : ""}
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
                    title={selectedLog.userAgent || ""}
                  >
                    {selectedLog.userAgent || "Non renseigné"}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 p-3.5 text-xs text-gray-700 dark:border-gray-800 dark:text-gray-200">
              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                Description
              </span>
              <p className="leading-relaxed">{formatAuditDetails(selectedLog)}</p>
            </div>

            {selectedLog.detailsJson && (
              <div>
                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                  Détails techniques complets
                </span>
                <pre className="max-h-60 overflow-x-auto rounded-xl border border-gray-800 bg-gray-950 p-3 text-xs font-mono text-emerald-400">
                  {JSON.stringify(selectedLog.detailsJson, null, 2)}
                </pre>
              </div>
            )}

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
