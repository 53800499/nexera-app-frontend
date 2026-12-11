"use client";

import { AlertTriangle, Check, Copy, RefreshCw, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import type { InvoiceDetail } from "../types/invoice.types";

type Props = {
  invoice: InvoiceDetail;
  onRetry?: () => void;
  isRetrying?: boolean;
};

function parseMecefError(rawMessage?: string | null): {
  badge: string;
  summary: string;
  details?: string;
  actionHint?: string;
  isAuthError: boolean;
} {
  if (!rawMessage || !rawMessage.trim()) {
    return {
      badge: "Erreur e-MECeF",
      summary:
        "Une erreur est survenue lors de la signature par la plateforme e-MECeF.",
      actionHint: "Vérifiez vos paramètres e-MECeF ou réessayez l'opération.",
      isAuthError: false,
    };
  }

  let text = rawMessage.trim();

  // Nettoyage de l'éventuelle coquille de date passée "(jeton expiré le <date future>)"
  text = text.replace(
    /\(jeton expiré le (\d{2}\/\d{2}\/(?:202[6-9]|20[3-9]\d)[^)]*)\)/gi,
    "(clé valide jusqu'au $1)",
  );

  // Détection d'erreur 401 ou JSON brut RFC 7235
  if (
    text.includes("401") ||
    text.includes("Unauthorized") ||
    text.includes("rfc7235") ||
    /authentification dgi refusée/i.test(text)
  ) {
    const isRawJson = text.includes('{"') || text.includes("rfc7235");
    return {
      badge: "Authentification DGI refusée (401 Non autorisé)",
      summary:
        "La plateforme SyGMEF (DGI) refuse l'accès avec la clé secrète API configurée.",
      details: isRawJson
        ? "Le serveur de la DGI rejette la clé secrète pour cette machine (NIM) ou cet IFU. Assurez-vous que le NIM est actif et que la clé API correspondante est bien renseignée."
        : text,
      actionHint:
        "Vérifiez que votre clé secrète (token API), votre NIM et votre IFU correspondent exactement aux informations de votre machine déclarée sur le portail SyGMEF (https://sygmef.impots.bj).",
      isAuthError: true,
    };
  }

  // Détection expiration réelle
  if (/expiré|token expiré/i.test(text) && !text.includes("valide jusqu'au")) {
    return {
      badge: "Clé API DGI expirée",
      summary:
        "Le jeton d'accès e-MECeF de votre entreprise a expiré auprès de la DGI.",
      details: text,
      actionHint:
        "Générez un nouveau token d'accès sur le portail SyGMEF puis mettez-le à jour dans vos paramètres Nexera.",
      isAuthError: true,
    };
  }

  // Détection 403 Forbidden
  if (text.includes("403") || /accès interdit|forbidden/i.test(text)) {
    return {
      badge: "Accès refusé par la DGI (403 Accès interdit)",
      summary:
        "Votre compte SyGMEF ne dispose pas des droits requis pour normaliser cette facture.",
      details: text,
      actionHint:
        "Vérifiez les habilitations de votre profil contribuable sur le portail SyGMEF.",
      isAuthError: true,
    };
  }

  // Détection timeout / serveur indisponible
  if (
    /délai d'attente dépassé|timeout|30s|inaccessible|econnrefused|enotfound|500|502|503|504/i.test(
      text,
    )
  ) {
    return {
      badge: "Serveur DGI indisponible",
      summary:
        "Le serveur e-MECeF de la DGI est momentanément indisponible ou saturé.",
      details: text,
      actionHint:
        "Aucune action requise sur vos identifiants. Patientez quelques minutes puis relancez la certification.",
      isAuthError: false,
    };
  }

  return {
    badge: "Échec de certification e-MECeF",
    summary: text,
    isAuthError: false,
  };
}

export function MecefCertificationCard({
  invoice,
  onRetry,
  isRetrying = false,
}: Props) {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const {
    normalizationStatus,
    mecefCode,
    mecefNim,
    mecefCounters,
    mecefQrCodeData,
    mecefNormalizedAt,
    mecefAibType,
    mecefAibAmount,
    mecefErrorMessage,
    originalMecefCode,
  } = invoice;

  useEffect(() => {
    const qrData = mecefQrCodeData || mecefCode;
    if (!qrData) {
      setQrCodeDataUrl(null);
      return;
    }

    let isMounted = true;
    QRCode.toDataURL(qrData, {
      width: 160,
      margin: 1,
      color: {
        dark: "#064e3b", // dark emerald
        light: "#ffffff",
      },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (isMounted) setQrCodeDataUrl(url);
      })
      .catch((err) => {
        console.warn("Erreur génération QR Code e-MECeF:", err instanceof Error ? err.message : String(err));
      });

    return () => {
      isMounted = false;
    };
  }, [mecefQrCodeData, mecefCode]);

  const copyCode = async () => {
    if (!mecefCode) return;
    try {
      await navigator.clipboard.writeText(mecefCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const formattedDate = mecefNormalizedAt
    ? new Date(mecefNormalizedAt).toLocaleString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : null;

  if (normalizationStatus === "failed") {
    const parsedError = parseMecefError(mecefErrorMessage);

    return (
      <div className="rounded-2xl border border-red-200 bg-red-50/70 p-5 shadow-xs dark:border-red-900/40 dark:bg-red-950/20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-900/50 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" strokeWidth="2" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-red-900 dark:text-red-300">
                  Échec de la certification e-MECeF (DGI Bénin)
                </h3>
                <span className="inline-flex items-center rounded-full bg-red-200/70 px-2 py-0.5 text-[11px] font-semibold text-red-800 dark:bg-red-900/60 dark:text-red-300">
                  {parsedError.badge}
                </span>
              </div>

              <p className="text-sm font-medium text-red-800 dark:text-red-300">
                {parsedError.summary}
              </p>

              {parsedError.details && parsedError.details !== parsedError.summary && (
                <p className="rounded-lg bg-red-100/60 px-3 py-2 text-xs leading-relaxed text-red-700 dark:bg-red-900/30 dark:text-red-300">
                  {parsedError.details}
                </p>
              )}

              {parsedError.actionHint && (
                <div className="flex items-start gap-1.5 pt-1 text-xs text-red-700/90 dark:text-red-400">
                  <span className="font-semibold">💡 Conseil :</span>
                  <span>{parsedError.actionHint}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                disabled={isRetrying}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white shadow-theme-xs hover:bg-red-700 disabled:opacity-50 justify-center transition"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRetrying ? "animate-spin" : ""}`} aria-hidden="true" />
                {isRetrying ? "Certification en cours..." : "Réessayer"}
              </button>
            )}

            <Link
              href="/parametres/emecef"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 transition shadow-theme-xs whitespace-nowrap"
            >
              Paramètres e-MECeF
            </Link>

            <a
              href="https://sygmef.impots.bj"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 shadow-xs hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              SyGMEF ↗
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (normalizationStatus !== "normalized") {
    return null;
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border-2 border-emerald-500/30 bg-gradient-to-br from-emerald-50/90 via-emerald-50/40 to-transparent p-5 shadow-sm dark:border-emerald-500/20 dark:from-emerald-950/20 dark:via-emerald-950/10">
      {/* Decorative background seal */}
      <div className="pointer-events-none absolute -right-6 -bottom-6 opacity-5 dark:opacity-10">
        <ShieldCheck className="h-44 w-44 text-emerald-800" aria-hidden="true" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200/60 pb-3.5 dark:border-emerald-800/40">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white shadow-sm">
            <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <span className="text-[11px] font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
              Direction Générale des Impôts (DGI Bénin)
            </span>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Facture Certifiée Conforme — e-MECeF
            </h3>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Signature Numérique Validée
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-12">
        {/* Left: QR Code scannable */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-emerald-200/80 bg-white p-3 shadow-inner md:col-span-3 dark:border-emerald-800/60 dark:bg-gray-900">
          {qrCodeDataUrl ? (
            <img
              src={qrCodeDataUrl}
              alt="QR Code e-MECeF scannable"
              className="h-32 w-32 rounded-lg object-contain"
            />
          ) : (
            <div className="flex h-32 w-32 items-center justify-center rounded bg-gray-100 text-xs text-gray-400">
              QR Code
            </div>
          )}
          <span className="mt-2 text-[11px] font-medium text-emerald-800 dark:text-emerald-400">
            Scannez pour vérifier
          </span>
        </div>

        {/* Right: Certified details */}
        <div className="space-y-3 md:col-span-9">
          <div>
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Code de sécurité MECeF (DGI) :
            </span>
            <div className="mt-1 flex items-center gap-2">
              <span className="font-mono text-sm font-bold tracking-wider text-emerald-900 select-all sm:text-base dark:text-emerald-300">
                {mecefCode || "—"}
              </span>
              <button
                type="button"
                onClick={copyCode}
                className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                title="Copier le code MECeF"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth="2" aria-hidden="true" />
                    Copié !
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" strokeWidth="2" aria-hidden="true" />
                    Copier
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
            <div className="rounded-lg bg-white/70 p-2.5 dark:bg-gray-800/70">
              <dt className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                NIM (Machine)
              </dt>
              <dd className="font-mono text-xs font-semibold text-gray-800 dark:text-gray-200">
                {mecefNim || "N/A"}
              </dd>
            </div>

            <div className="rounded-lg bg-white/70 p-2.5 dark:bg-gray-800/70">
              <dt className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                Compteurs (MC/TC)
              </dt>
              <dd className="font-mono text-xs font-semibold text-gray-800 dark:text-gray-200">
                {mecefCounters || "N/A"}
              </dd>
            </div>

            <div className="rounded-lg bg-white/70 p-2.5 dark:bg-gray-800/70">
              <dt className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                Date certification
              </dt>
              <dd className="text-xs font-medium text-gray-800 dark:text-gray-200">
                {formattedDate || "N/A"}
              </dd>
            </div>

            <div className="rounded-lg bg-white/70 p-2.5 dark:bg-gray-800/70">
              <dt className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                AIB appliqué
              </dt>
              <dd className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                {mecefAibType === "A"
                  ? "A (1 % - IFU)"
                  : mecefAibType === "B"
                    ? "B (5 % - Sans IFU)"
                    : "Aucun (0 %)"}
                {Boolean(mecefAibAmount && mecefAibAmount > 0) && (
                  <span className="block text-[11px] font-normal text-gray-500">
                    {mecefAibAmount?.toLocaleString("fr-FR", {
                      minimumFractionDigits: 2,
                    })}{" "}
                    {invoice.currency}
                  </span>
                )}
              </dd>
            </div>
          </div>

          {originalMecefCode && (
            <div className="rounded-lg border border-emerald-200/50 bg-white/50 px-3 py-1.5 text-xs text-gray-600 dark:border-emerald-800/30 dark:bg-gray-800/40 dark:text-gray-300">
              <span className="font-medium text-emerald-800 dark:text-emerald-400">
                Facture d'origine certifiée :
              </span>{" "}
              <span className="font-mono">{originalMecefCode}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
