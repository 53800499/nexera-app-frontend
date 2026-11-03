import { AlertTriangle, ShieldCheck } from "lucide-react";
import type { InvoiceNormalizationStatus } from "../types/invoice.types";

type Props = {
  status?: InvoiceNormalizationStatus | null;
  className?: string;
  showIfNotNormalized?: boolean;
};

export function MecefStatusBadge({
  status,
  className = "",
  showIfNotNormalized = false,
}: Props) {
  if (!status || status === "not_normalized") {
    if (!showIfNotNormalized) return null;
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400 ${className}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />
        Non normalisée
      </span>
    );
  }

  if (status === "pending") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 ring-1 ring-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/30 ${className}`}
      >
        <span className="h-1.5 w-1.5 animate-ping rounded-full bg-amber-500" />
        Certification en cours...
      </span>
    );
  }

  if (status === "failed") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 ring-1 ring-red-500/20 dark:bg-red-500/10 dark:text-red-400 dark:ring-red-500/30 ${className}`}
      >
        <AlertTriangle className="h-3.5 w-3.5 text-red-500" strokeWidth="2" aria-hidden="true" />
        Échec DGI
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/30 ${className}`}
      title="Certifiée conforme Direction Générale des Impôts (e-MECeF Bénin)"
    >
      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
      Normalisée DGI
    </span>
  );
}
