import type { ComptaEcriture } from "../types/comptabilite.types";

const EVENT_LABELS: Record<string, string> = {
  "payment.recorded": "Encaissement règlement client",
  "payment.received": "Encaissement règlement client",
  "payment.cancelled": "Annulation règlement client",
  "invoice.issued": "Facture client émise",
  "credit_note.issued": "Avoir client émis",
  "invoice.cancelled": "Annulation facture client",
  "payroll.cycle.validated": "Validation cycle de paie",
  "rh.payroll.cycle_validated": "Validation cycle de paie",
  "expense_report.approved": "Note de frais approuvée",
  "ndf.report_approved": "Note de frais approuvée",
  "ndf.expense_approved": "Note de frais approuvée",
  "stock.inventory_closed": "Clôture inventaire stock",
  "stock.valuation_updated": "Valorisation des stocks",
  "stock.valuation_computed": "Valorisation des stocks",
  "fiscalite.tva.liquidee": "Liquidation de la TVA",
  "fiscalite.tva.payee": "Règlement de la TVA",
  "fiscalite.is.valide": "Validation impôt sur les sociétés (IS)",
  "fiscalite.is.acompte_paye": "Acompte impôt sur les sociétés (IS)",
  "fiscalite.autre_taxe.validee": "Constatation taxe locale / Patente / TPS",
  "fiscalite.autre_taxe.payee": "Règlement taxe locale / Patente / TPS",
};

const ORIGINE_LABELS: Record<string, string> = {
  MANUELLE: "Saisie manuelle",
  M1: "Facturation & Ventes",
  M2: "Stocks & Inventaires",
  M3: "Comptabilité",
  M4: "RH & Paie",
  M5: "Notes de Frais",
  M6: "Cabinet d'Expertise",
  M7: "Fiscalité & Trésorerie",
  MOTEUR_REGLES: "Automatique",
  IMPORT: "Import",
  EXTOURNE: "Contre-passation",
  CLOTURE: "Clôture d'exercice",
  MIGRATION: "Reprise / Migration",
};

export function formatEcritureOrigine(origine?: string | null): string {
  if (!origine) return "Saisie manuelle";
  const key = String(origine).trim().toUpperCase();
  return ORIGINE_LABELS[key] ?? origine;
}

const UUID_REGEX =
  /\s*[-—]?\s*([0-9a-f]{8})-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

const EVENT_DESCRIPTIONS: Record<string, string> = {
  "payment.recorded": "Déclenchée lorsqu'un règlement client est enregistré",
  "payment.received": "Déclenchée lorsqu'un paiement client est encaissé",
  "payment.cancelled": "Déclenchée lors de l'annulation d'un règlement",
  "invoice.issued": "Déclenchée à l'émission d'une facture client",
  "credit_note.issued": "Déclenchée lors de l'émission d'un avoir client",
  "invoice.cancelled": "Déclenchée lors de l'annulation d'une facture client",
  "payroll.cycle.validated": "Déclenchée lors de la validation d'un cycle de paie",
  "rh.payroll.cycle_validated": "Déclenchée lors de la validation d'un cycle de paie",
  "expense_report.approved": "Déclenchée lorsqu'une note de frais est approuvée",
  "ndf.report_approved": "Déclenchée lorsqu'un rapport de frais est validé",
  "ndf.expense_approved": "Déclenchée lorsqu'une note de frais est approuvée",
  "stock.inventory_closed": "Déclenchée lors de la clôture d'un inventaire de stock",
  "stock.valuation_updated": "Déclenchée lors de la mise à jour de valorisation des stocks",
  "stock.valuation_computed": "Déclenchée lors du calcul de valorisation des stocks",
  "fiscalite.tva.liquidee": "Déclenchée lors de la liquidation d'une déclaration de TVA",
  "fiscalite.tva.payee": "Déclenchée lors du règlement de la TVA",
  "fiscalite.is.valide": "Déclenchée lors de la validation du calcul de l'IS",
  "fiscalite.is.acompte_paye": "Déclenchée lors du paiement d'un acompte d'IS",
  "fiscalite.autre_taxe.validee": "Déclenchée lors de la validation d'une taxe locale (Patente, TPS, TFU)",
  "fiscalite.autre_taxe.payee": "Déclenchée lors du règlement d'une taxe locale (Patente, TPS, TFU)",
};

export function formatEventCodeLabel(typeEvenement?: string | null): string {
  if (!typeEvenement) return "";
  const raw = String(typeEvenement).trim();
  return EVENT_LABELS[raw] ?? raw.replace(/[._]/g, " ");
}

export function getEventTriggerDescription(typeEvenement?: string | null): string {
  if (!typeEvenement) return "";
  const raw = String(typeEvenement).trim();
  return EVENT_DESCRIPTIONS[raw] ?? "Événement automatique du système";
}

export function formatEcritureLibelle(text?: string | null): string {
  if (!text) return "—";
  let out = String(text).trim();
  if (!out) return "—";

  // Remplacer les noms techniques d'événements par des libellés métier lisibles
  for (const [rawEvt, label] of Object.entries(EVENT_LABELS)) {
    const escaped = rawEvt.replace(/\./g, "\\.");
    const re = new RegExp(`\\b${escaped}\\b`, "gi");
    out = out.replace(re, label);
  }

  // Remplacer les UUID bruts par une référence courte lisible
  out = out.replace(UUID_REGEX, (_, shortHex: string) => {
    return ` (réf. ${shortHex.toUpperCase()})`;
  });

  // Normaliser le préfixe "Extourne ..." en "Contre-passation ..."
  out = out.replace(/^Extourne\b/i, "Contre-passation");

  return out.replace(/\s+/g, " ").trim();
}

export function formatPieceRef(ref?: string | null): string {
  if (!ref) return "—";
  const trimmed = String(ref).trim();
  if (!trimmed) return "—";
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return `Réf. ${trimmed.slice(0, 8).toUpperCase()}`;
  }
  return trimmed;
}

export function isEcritureExtourne(e: Partial<ComptaEcriture>): boolean {
  if (e.estExtourne) return true;
  if (e.pieceRef && e.pieceRef.startsWith("EXT-")) return true;
  return /^(Contre-passation|Extourne)\b/i.test(e.libelle || "");
}

export function getEcritureStatutBadge(e: Partial<ComptaEcriture>): {
  label: string;
  className: string;
  title?: string;
} {
  if (e.estContrePassee || e.statutMetier === "CONTRE_PASSEE") {
    return {
      label: "Contre-passée",
      className:
        "bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300",
      title: e.extourneParNum
        ? `Écriture annulée par la contre-passation ${e.extourneParNum}`
        : "Écriture annulée par contre-passation",
    };
  }

  if (e.contrepassationEnCours || e.statutMetier === "CONTREPASSATION_EN_COURS") {
    return {
      label: "Contre-passation en attente",
      className:
        "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
      title: "Une écriture de contre-passation est en attente de validation",
    };
  }

  if (isEcritureExtourne(e)) {
    const extTarget = e.extourneDeNum ? ` de ${e.extourneDeNum}` : "";
    switch (e.statut) {
      case "VALIDEE":
        return {
          label: "Contre-passation validée",
          className:
            "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300",
          title: `Contre-passation validée${extTarget}`,
        };
      case "EN_ATTENTE_VALIDATION":
        return {
          label: "Contre-passation à valider",
          className:
            "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
          title: `Contre-passation en attente de validation${extTarget}`,
        };
      case "REJETEE":
        return {
          label: "Contre-passation rejetée",
          className:
            "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300",
          title: `Contre-passation rejetée${extTarget}`,
        };
      default:
        return {
          label: "Contre-passation (brouillon)",
          className:
            "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
          title: `Contre-passation en brouillon${extTarget}`,
        };
    }
  }

  switch (e.statut) {
    case "VALIDEE":
      return {
        label: "Validée",
        className:
          "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
      };
    case "EN_ATTENTE_VALIDATION":
      return {
        label: "En attente de validation",
        className:
          "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
      };
    case "REJETEE":
      return {
        label: "Rejetée",
        className:
          "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
      };
    case "ANNULEE":
      return {
        label: "Annulée",
        className:
          "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
      };
    default:
      return {
        label: "Brouillon",
        className:
          "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
      };
  }
}
