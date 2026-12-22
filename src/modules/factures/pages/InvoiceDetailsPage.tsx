"use client";

import { ExternalLink, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { authorizedFetch } from "@/shared/http/authorizedFetch";
import { ChevronLeftIcon } from "@/icons";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { DataTable, type DataTableColumn } from "@/shared/components/table";
import {
  ErrorState,
  LoadingBlock,
  useActionFeedback,
  useActionFeedbackStore,
} from "@/shared/components/feedback";
import { resolveFormErrorMessage } from "@/shared/http/resolveFormErrorMessage";
import { formatMoney } from "@/modules/devis/utils/quotationCalculations";
import { ManualReminderForm } from "@/modules/relances/components/ManualReminderForm";
import { ReminderLevelBadge } from "@/modules/relances/components/ReminderLevelBadge";
import { useReminderAccess } from "@/modules/relances/hooks/useReminderAccess";
import {
  useInvoiceReminders,
  useReminders,
} from "@/modules/relances/hooks/useReminders";
import type { ManualReminderFormValues } from "@/modules/relances/schemas/reminderForm.schema";
import {
  reminderChannelLabel,
  reminderTypeLabel,
} from "@/modules/relances/utils/reminderLabels";
import { canSendManualReminder } from "@/modules/relances/utils/reminderStatusRules";
import { useInvoicePdf } from "../pdf/useInvoicePdf";
import { InvoicePdfPreviewModal } from "../components/InvoicePdfPreviewModal";
import { RequireInvoiceAccess } from "../components/RequireInvoiceAccess";
import { InvoicePaymentForm } from "../components/InvoicePaymentForm";
import { InvoiceStatusBadge } from "../components/InvoiceStatusBadge";
import { MecefStatusBadge } from "../components/MecefStatusBadge";
import { MecefCertificationCard } from "../components/MecefCertificationCard";
import { NormalizeInvoiceModal } from "../components/NormalizeInvoiceModal";
import { useInvoiceAccess } from "../hooks/useInvoiceAccess";
import { useInvoice, useInvoices } from "../hooks/useInvoices";
import type { InvoiceLine } from "../types/invoice.types";
import {
  invoiceStatusLabel,
  invoiceTypeLabel,
  normalizeInvoiceStatus,
  normalizeInvoiceType,
} from "../utils/invoiceLabels";
import {
  canCreateCreditNote,
  canDeleteInvoice,
  canDownloadInvoicePdf,
  canEditInvoice,
  canIssueInvoice,
  canRecordInvoicePayment,
  canSendInvoice,
  isInvoiceTerminal,
} from "../utils/invoiceStatusRules";

function formatDate(value?: string | Date | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("fr-FR");
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  wire: "Virement",
  check: "Chèque",
  cash: "Espèces",
  card: "Carte",
  other: "Autre",
  WIRE: "Virement",
  CHECK: "Chèque",
  CASH: "Espèces",
  CARD: "Carte",
  OTHER: "Autre",
  VIREMENT: "Virement",
  CHEQUE: "Chèque",
  ESPECES: "Espèces",
  CARTE: "Carte",
  MOBILE_MONEY: "Mobile Money",
};

const lineColumns = (currency: string): DataTableColumn<InvoiceLine>[] => [
  {
    key: "description",
    header: "Description",
    render: (line) => (
      <div>
        <p className="font-medium">{line.description}</p>
        {line.item ? (
          <p className="text-xs text-gray-500">{line.item.reference}</p>
        ) : null}
      </div>
    ),
  },
  {
    key: "qty",
    header: "Qté",
    render: (line) => line.quantity,
  },
  {
    key: "unit",
    header: "P.U. HT",
    render: (line) => formatMoney(line.unitPriceHt, currency),
  },
  {
    key: "discount",
    header: "Remise",
    render: (line) => `${line.discountPct}%`,
  },
  {
    key: "tax",
    header: "TVA",
    render: (line) => `${line.taxRate?.rate ?? 0}%`,
  },
  {
    key: "total",
    header: "Total TTC",
    render: (line) => formatMoney(line.lineTotalTtc, currency),
  },
];

export default function InvoiceDetailsPage({ id }: { id: string }) {
  const { runAction, showResult } = useActionFeedback();
  const isBusy = useActionFeedbackStore(
    (state) => state.loadingCount > 0 || state.isRedirecting,
  );
  const { preview, openPreview, downloadPdf, closePreview } = useInvoicePdf();
  const { canManageInvoices } = useInvoiceAccess();
  const invoiceQuery = useInvoice(id);
  const {
    removeMutation,
    issueMutation,
    sendMutation,
    creditNoteMutation,
    recordPaymentMutation,
    normalizeMutation,
  } = useInvoices();
  const [creditAmount, setCreditAmount] = useState<number | "">("");
  const [creditAmountError, setCreditAmountError] = useState<string | null>(null);
  const [showCreditForm, setShowCreditForm] = useState(false);
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [showNormalizeModal, setShowNormalizeModal] = useState(false);

  const { canManageReminders } = useReminderAccess();
  const invoiceRemindersQuery = useInvoiceReminders(id);
  const { sendManualMutation } = useReminders();

  const invoice = invoiceQuery.data;
  const status = invoice ? normalizeInvoiceStatus(invoice.status) : null;
  const discountPct = invoice?.discountPct ?? 0;
  const payments = invoice?.payments ?? [];
  const creditNotes = invoice?.creditNotes ?? [];
  const lines = invoice?.lines ?? [];
  const invoiceReminders = invoiceRemindersQuery.data ?? [];

  const existingCreditsTotal = (creditNotes ?? [])
    .filter((c: any) => c.status !== "cancelled")
    .reduce((sum: number, c: any) => sum + (c.totalTtc ?? 0), 0);
  const maxCreditAmount = Math.max(
    0,
    (invoice?.totalTtc ?? 0) - existingCreditsTotal,
  );

  const handlePreview = () => {
    if (!invoice) return;
    void runAction({
      loadingMessage: "Génération de l'aperçu...",
      showResultOnError: false,
      rethrowOnError: true,
      action: () => openPreview(invoice),
    }).catch((error) => {
      void showResult({
        variant: "error",
        title: "Aperçu impossible",
        message: resolveFormErrorMessage(error),
      });
    });
  };

  const handleDownloadPdf = () => {
    if (!invoice) return;
    void runAction({
      loadingMessage: "Génération du PDF...",
      success: { title: "PDF téléchargé" },
      showResultOnError: false,
      rethrowOnError: true,
      action: () => downloadPdf(invoice),
    }).catch((error) => {
      void showResult({
        variant: "error",
        title: "Génération PDF impossible",
        message: resolveFormErrorMessage(error),
      });
    });
  };

  const createCreditNote = async () => {
    setCreditAmountError(null);

    if (creditAmount !== "" && creditAmount > maxCreditAmount) {
      const message = `Le montant ne peut pas dépasser le montant maximal autorisé (${formatMoney(maxCreditAmount, invoice!.currency)}).`;
      setCreditAmountError(message);
      void showResult({
        variant: "error",
        title: "Avoir impossible",
        message,
      });
      return;
    }

    const isPartial = creditAmount !== "" && creditAmount > 0;
    const payload = isPartial ? { amountTtc: creditAmount } : {};

    await runAction({
      confirm: {
        title: isPartial ? "Créer un avoir partiel ?" : "Créer un avoir total ?",
        message: isPartial
          ? `Un avoir partiel de ${formatMoney(creditAmount, invoice!.currency)} sera généré.`
          : `Un avoir total de ${formatMoney(maxCreditAmount, invoice!.currency)} sera généré pour annuler cette facture.`,
        confirmLabel: "Créer l'avoir",
        variant: "warning",
      },
      loadingMessage: "Création de l'avoir...",
      success: {
        title: "Avoir créé",
        message: "Redirection vers le nouvel avoir.",
      },
      redirectTo: (creditNote) => `/factures/${creditNote.id}`,
      redirectMessage: "Ouverture de l'avoir...",
      showResultOnError: false,
      rethrowOnError: true,
      action: async () => {
        const created = await creditNoteMutation.mutateAsync({ id, payload });
        setShowCreditForm(false);
        setCreditAmount("");
        await invoiceQuery.refetch();
        return created;
      },
    }).catch((error) => {
      const message = resolveFormErrorMessage(error);
      setCreditAmountError(message);
      void showResult({
        variant: "error",
        title: "Création d'avoir impossible",
        message,
      });
    });
  };

  const handleNormalize = async (payload: { aibType?: any }) => {
    if (!invoice) return;
    await runAction({
      loadingMessage: "Certification e-MECeF en cours auprès de la DGI...",
      success: {
        title: "Facture normalisée avec succès",
        message: "Code de sécurité et QR code fiscaux générés.",
      },
      showResultOnError: false,
      rethrowOnError: true,
      action: async () => {
        await normalizeMutation.mutateAsync({ id: invoice.id, payload });
        setShowNormalizeModal(false);
        await invoiceQuery.refetch();
      },
    }).catch((error) => {
      void showResult({
        variant: "error",
        title: "Normalisation impossible",
        message: resolveFormErrorMessage(error),
      });
    });
  };

  const canNormalize =
    Boolean(invoice) &&
    canManageInvoices &&
    status !== "draft" &&
    invoice?.invoiceType !== "proforma" &&
    invoice?.normalizationStatus !== "normalized";

  return (
    <RequireInvoiceAccess>
      <div className="space-y-4">
        <Link
          href="/factures"
          className="inline-flex items-center text-sm text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
        >
          <ChevronLeftIcon />
          Retour aux factures
        </Link>

        {invoiceQuery.isPending && !invoiceQuery.data && (
          <LoadingBlock label="Chargement de la facture..." />
        )}

        {invoiceQuery.isError && (
          <ErrorState
            title="Facture introuvable"
            message="Impossible de charger cette facture."
            onRetry={() => invoiceQuery.refetch()}
          />
        )}

        {invoice && status ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-semibold text-gray-800 dark:text-white/90">
                    {invoice.number}
                  </h1>
                  <InvoiceStatusBadge status={status} />
                  <MecefStatusBadge status={invoice.normalizationStatus} />
                  <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                    {invoiceTypeLabel(normalizeInvoiceType(invoice.invoiceType))}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  {invoice.client?.companyName ?? "Client"} — émise le{" "}
                  {formatDate(invoice.issueDate)}
                  {invoice.dueDate
                    ? ` — échéance ${formatDate(invoice.dueDate)}`
                    : ""}
                </p>
              </div>

              {canManageInvoices ? (
                <div className="flex flex-wrap gap-2">
                  {canEditInvoice(status) ? (
                    <Link
                      href={`/factures/${invoice.id}/modifier`}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-brand-300 px-4 py-2.5 text-sm font-medium text-brand-600 hover:bg-brand-50 dark:border-brand-500/40 dark:text-brand-400 transition shadow-theme-xs"
                    >
                      Modifier
                    </Link>
                  ) : null}
                  {canIssueInvoice(status) ? (
                    <button
                      type="button"
                      onClick={() =>
                        void runAction({
                          confirm: {
                            title: "Émettre la facture ?",
                            message:
                              "La facture passera au statut émis et ne pourra plus être modifiée librement.",
                            confirmLabel: "Émettre",
                          },
                          loadingMessage: "Émission de la facture...",
                          success: {
                            title: "Facture émise",
                            message: invoice.number,
                          },
                          action: async () => {
                            await issueMutation.mutateAsync(invoice.id);
                            await invoiceQuery.refetch();
                          },
                        })
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 transition shadow-theme-xs"
                    >
                      Émettre
                    </button>
                  ) : null}
                  {canNormalize ? (
                    <button
                      type="button"
                      onClick={() => setShowNormalizeModal(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300 justify-center transition"
                    >
                      <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      {invoice.normalizationStatus === "failed"
                        ? "Réessayer e-MECeF"
                        : "Normaliser (e-MECeF)"}
                    </button>
                  ) : null}
                  {canSendInvoice(status) ? (
                    <button
                      type="button"
                      onClick={() =>
                        void runAction({
                          confirm: {
                            title: "Envoyer la facture ?",
                            message:
                              "La facture sera marquée comme envoyée au client.",
                            confirmLabel: "Envoyer",
                          },
                          loadingMessage: "Envoi de la facture...",
                          success: {
                            title: "Facture envoyée",
                            message: invoice.number,
                          },
                          error: {
                            title: "Envoi impossible",
                            message:
                              "Vérifiez le statut de la facture, l'e-mail du client et la configuration d'envoi dans Paramètres.",
                          },
                          action: async () => {
                            await sendMutation.mutateAsync({ id: invoice.id });
                            await invoiceQuery.refetch();
                          },
                        })
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-300 px-4 py-2.5 text-sm text-indigo-700 hover:bg-indigo-50 font-medium transition"
                    >
                      Envoyer
                    </button>
                  ) : null}
                  {canDownloadInvoicePdf(status) ? (
                    <>
                      <button
                        type="button"
                        onClick={handlePreview}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800 font-medium transition shadow-theme-xs text-gray-700 dark:text-gray-300"
                      >
                        Aperçu
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadPdf}
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800 font-medium transition shadow-theme-xs text-gray-700 dark:text-gray-300"
                      >
                        PDF
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await authorizedFetch<{
                              portalPath: string;
                              expiresAt: string;
                            }>(`/invoices/${invoice.id}/portal-link`, {
                              method: "POST",
                            });
                            const fullUrl =
                              typeof window !== "undefined"
                                ? `${window.location.origin}${res.portalPath}`
                                : res.portalPath;
                            await navigator.clipboard?.writeText(fullUrl);
                            await showResult({
                              variant: "success",
                              title: "Lien Portail Client copié",
                              message: `Le lien sécurisé (valide 30 jours) a été copié dans le presse-papiers :\n${fullUrl}`,
                            });
                          } catch (err: any) {
                            await showResult({
                              variant: "error",
                              title: "Génération impossible",
                              message:
                                err?.message ||
                                "Impossible de générer le lien Portail Client.",
                            });
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-4 py-2.5 text-sm text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300 font-medium transition shadow-theme-xs"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Lien Portail Client
                      </button>
                    </>
                  ) : null}
                  {canCreateCreditNote(status) ? (
                    <button
                      type="button"
                      onClick={() => setShowCreditForm((value) => !value)}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-300 px-4 py-2.5 text-sm text-amber-700 hover:bg-amber-50 font-medium transition"
                    >
                      Créer un avoir
                    </button>
                  ) : null}
                  {canDeleteInvoice(status) ? (
                    <button
                      type="button"
                      onClick={() =>
                        void runAction({
                          confirm: {
                            title: "Supprimer ce brouillon ?",
                            message:
                              "Cette facture sera définitivement supprimée.",
                            confirmLabel: "Supprimer",
                            variant: "danger",
                          },
                          loadingMessage: "Suppression en cours...",
                          success: { title: "Facture supprimée" },
                          redirectTo: "/factures",
                          redirectMessage: "Retour à la liste des factures...",
                          action: () => removeMutation.mutateAsync(invoice.id),
                        })
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-300 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 font-medium transition"
                    >
                      Supprimer
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>

            {isInvoiceTerminal(status) ? (
              <p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-900/50 dark:text-gray-400">
                Cette facture est en statut final ({invoiceStatusLabel(status)}
                ).
              </p>
            ) : null}

            {invoice.normalizationStatus === "normalized" ||
            invoice.normalizationStatus === "failed" ? (
              <MecefCertificationCard
                invoice={invoice}
                onRetry={() => setShowNormalizeModal(true)}
                isRetrying={normalizeMutation.isPending}
              />
            ) : null}

            {showCreditForm && canManageInvoices && canCreateCreditNote(status) ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-medium text-amber-900 dark:text-amber-200">
                      Créer un avoir
                    </h2>
                    <p className="text-xs text-amber-700/80 dark:text-amber-300/80">
                      Montant maximal créditable :{" "}
                      <span className="font-semibold">
                        {formatMoney(maxCreditAmount, invoice.currency)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreditForm(false);
                      setCreditAmount("");
                      setCreditAmountError(null);
                    }}
                    className="text-xs font-medium text-amber-800 underline hover:text-amber-950 dark:text-amber-300"
                  >
                    Fermer
                  </button>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <div className="min-w-[260px] flex-1" data-form-field="amountTtc">
                    <Label>Montant TTC (optionnel pour un avoir partiel)</Label>
                    <Input
                      type="number"
                      min={0.01}
                      max={maxCreditAmount}
                      step="0.01"
                      placeholder={`Laisser vide pour avoir total (${formatMoney(maxCreditAmount, invoice.currency)})`}
                      value={creditAmount}
                      error={Boolean(creditAmountError)}
                      onChange={(event) => {
                        setCreditAmountError(null);
                        setCreditAmount(
                          event.target.value
                            ? Number(event.target.value)
                            : "",
                        );
                      }}
                    />
                    {creditAmountError ? (
                      <p className="mt-1 text-xs text-red-600">
                        {creditAmountError}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                        {creditAmount !== "" && creditAmount > 0
                          ? `Avoir partiel de ${formatMoney(creditAmount, invoice.currency)}`
                          : `Laissez vide pour générer un avoir total annulant l'ensemble des lignes (${formatMoney(maxCreditAmount, invoice.currency)}).`}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void createCreditNote()}
                    disabled={maxCreditAmount <= 0}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50 transition shadow-theme-xs"
                  >
                    {creditAmount !== "" && creditAmount > 0
                      ? "Confirmer l'avoir partiel"
                      : `Confirmer l'avoir total (${formatMoney(maxCreditAmount, invoice.currency)})`}
                  </button>
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 md:col-span-2">
                <h2 className="mb-3 font-medium">Informations</h2>
                <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-gray-500">Client</dt>
                    <dd className="font-medium">
                      {invoice.client?.companyName ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">BC source</dt>
                    <dd>
                      {invoice.order ? (
                        <Link
                          href={`/commandes/${invoice.order.id}`}
                          className="text-brand-600 hover:underline"
                        >
                          {invoice.order.number}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Devis source</dt>
                    <dd>
                      {invoice.quotation ? (
                        <Link
                          href={`/devis/${invoice.quotation.id}`}
                          className="text-brand-600 hover:underline"
                        >
                          {invoice.quotation.number}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Facture d&apos;origine</dt>
                    <dd>
                      {invoice.originalInvoice ? (
                        <Link
                          href={`/factures/${invoice.originalInvoice.id}`}
                          className="text-brand-600 hover:underline"
                        >
                          {invoice.originalInvoice.number}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Devise</dt>
                    <dd>
                      {invoice.currency}
                      {invoice.exchangeRate && invoice.exchangeRate !== 1
                        ? ` (taux ${invoice.exchangeRate})`
                        : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Conditions de paiement</dt>
                    <dd>{invoice.paymentTerm?.name ?? "—"}</dd>
                  </div>
                </dl>
                {invoice.notes ? (
                  <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                    <span className="font-medium text-gray-800 dark:text-white/90">
                      Mentions :
                    </span>{" "}
                    {invoice.notes}
                  </p>
                ) : null}
                {invoice.internalNotes ? (
                  <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
                    <span className="font-medium text-gray-800 dark:text-white/90">
                      Notes internes :
                    </span>{" "}
                    {invoice.internalNotes}
                  </p>
                ) : null}
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900/50">
                <h2 className="mb-3 font-medium">Totaux</h2>
                <dl className="space-y-2 text-sm">
                  {invoice.subtotalHt != null ? (
                    <div className="flex justify-between">
                      <dt className="text-gray-500">Sous-total HT</dt>
                      <dd>{formatMoney(invoice.subtotalHt, invoice.currency)}</dd>
                    </div>
                  ) : null}
                  {discountPct > 0 ? (
                    <div className="flex justify-between">
                      <dt className="text-gray-500">
                        Remise globale ({discountPct}%)
                      </dt>
                      <dd>—</dd>
                    </div>
                  ) : null}
                  {invoice.totalTax != null ? (
                    <div className="flex justify-between">
                      <dt className="text-gray-500">TVA</dt>
                      <dd>{formatMoney(invoice.totalTax, invoice.currency)}</dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Total TTC</dt>
                    <dd className="font-medium">
                      {formatMoney(invoice.totalTtc, invoice.currency)}
                    </dd>
                  </div>
                  {Boolean(invoice.mecefAibAmount && invoice.mecefAibAmount > 0) && (
                    <>
                      <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                        <dt>Acompte AIB ({invoice.mecefAibType === "A" ? "1 %" : "5 %"})</dt>
                        <dd>+{formatMoney(invoice.mecefAibAmount ?? 0, invoice.currency)}</dd>
                      </div>
                      <div className="flex justify-between font-semibold">
                        <dt className="text-gray-700 dark:text-gray-200">Net à payer</dt>
                        <dd className="text-emerald-700 dark:text-emerald-400">
                          {formatMoney(
                            invoice.totalTtc + (invoice.mecefAibAmount ?? 0),
                            invoice.currency,
                          )}
                        </dd>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-gray-500">Payé</dt>
                    <dd>{formatMoney(invoice.amountPaid, invoice.currency)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-gray-200 pt-2 dark:border-gray-700">
                    <dt className="font-semibold">Reste dû</dt>
                    <dd className="text-lg font-semibold text-brand-600">
                      {formatMoney(invoice.amountDue, invoice.currency)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {canManageInvoices &&
            canRecordInvoicePayment(status, invoice.amountDue) ? (
              <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <h2 className="mb-3 font-medium">Enregistrer un paiement</h2>
                <InvoicePaymentForm
                  amountDue={invoice.amountDue}
                  currency={invoice.currency}
                  isSubmitting={isBusy}
                  onSubmit={async (values) => {
                    await runAction({
                      confirm: {
                        title: "Enregistrer le paiement ?",
                        message: `Montant : ${values.amount} ${invoice.currency}`,
                        confirmLabel: "Enregistrer",
                      },
                      loadingMessage: "Enregistrement du paiement...",
                      success: {
                        title: "Paiement enregistré",
                        message: invoice.number,
                      },
                      showResultOnError: false,
                      rethrowOnError: true,
                      action: async () => {
                        await recordPaymentMutation.mutateAsync({
                          id: invoice.id,
                          payload: {
                            amount: values.amount,
                            paymentMethod: values.paymentMethod,
                            ...(values.paymentDate
                              ? { paymentDate: values.paymentDate }
                              : {}),
                            ...(values.reference
                              ? { reference: values.reference }
                              : {}),
                            ...(values.notes ? { notes: values.notes } : {}),
                          },
                        });
                        await invoiceQuery.refetch();
                      },
                    });
                  }}
                />
              </div>
            ) : null}

            {canManageReminders &&
            status &&
            canSendManualReminder(status, invoice.amountDue) ? (
              <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-medium">Relance client</h2>
                  <Link
                    href={`/relances/historique?invoiceId=${invoice.id}`}
                    className="text-sm text-brand-600 hover:underline"
                  >
                    Voir l&apos;historique
                  </Link>
                </div>
                {showReminderForm ? (
                  <ManualReminderForm
                    isSubmitting={sendManualMutation.isPending || isBusy}
                    onCancel={() => setShowReminderForm(false)}
                    onSubmit={async (values: ManualReminderFormValues) => {
                      await runAction({
                        confirm: {
                          title: "Envoyer la relance ?",
                          message:
                            "Un message de relance sera envoyé au client selon le canal choisi.",
                          confirmLabel: "Envoyer",
                        },
                        loadingMessage: "Envoi de la relance...",
                        success: {
                          title: "Relance envoyée",
                          message: invoice.number,
                        },
                        showResultOnError: false,
                        rethrowOnError: true,
                        action: async () => {
                          await sendManualMutation.mutateAsync({
                            invoiceId: invoice.id,
                            payload: {
                              message: values.message,
                              channel: values.channel,
                              ...(values.subject?.trim()
                                ? { subject: values.subject.trim() }
                                : {}),
                              ...(values.level ? { level: values.level } : {}),
                            },
                          });
                          setShowReminderForm(false);
                          await invoiceRemindersQuery.refetch();
                        },
                      });
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowReminderForm(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-amber-300 px-4 py-2.5 text-sm text-amber-700 hover:bg-amber-50 font-medium transition"
                  >
                    Envoyer une relance manuelle
                  </button>
                )}
              </div>
            ) : null}

            {invoiceReminders.length > 0 ? (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                <div className="border-b border-gray-200 p-4 dark:border-gray-800">
                  <h2 className="font-medium">Relances envoyées</h2>
                </div>
                <div className="p-4">
                  <ul className="space-y-2 text-sm">
                    {invoiceReminders.map((reminder) => (
                      <li
                        key={reminder.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 px-3 py-2 dark:border-gray-800"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <ReminderLevelBadge level={reminder.level} />
                            <span className="text-xs text-gray-500">
                              {reminderTypeLabel(reminder.type)} —{" "}
                              {reminderChannelLabel(reminder.channel)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-gray-500">
                            {formatDate(reminder.sentAt)}
                            {reminder.subject ? ` — ${reminder.subject}` : ""}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}

            {payments.length > 0 ? (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                <div className="border-b border-gray-200 p-4 dark:border-gray-800">
                  <h2 className="font-medium">Paiements reçus</h2>
                </div>
                <div className="p-4">
                  <ul className="space-y-2 text-sm">
                    {payments.map((payment) => {
                      const rawDate =
                        payment.paymentDate ||
                        payment.payment?.paymentDate ||
                        payment.createdAt;
                      const rawMethod =
                        payment.paymentMethod || payment.payment?.paymentMethod;
                      const methodLabel = rawMethod
                        ? (PAYMENT_METHOD_LABELS[rawMethod] ??
                          PAYMENT_METHOD_LABELS[String(rawMethod).toLowerCase()] ??
                          rawMethod)
                        : null;
                      const ref =
                        payment.reference ?? payment.payment?.reference ?? null;

                      return (
                        <li
                          key={payment.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 px-3 py-2 dark:border-gray-800"
                        >
                          <div>
                            <p className="font-medium">
                              {formatMoney(payment.amount, invoice.currency)}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatDate(rawDate)}
                              {methodLabel ? ` — ${methodLabel}` : ""}
                              {ref ? ` — ${ref}` : ""}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            ) : null}

            {creditNotes.length > 0 ? (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                <div className="border-b border-gray-200 p-4 dark:border-gray-800">
                  <h2 className="font-medium">Avoirs liés</h2>
                </div>
                <div className="p-4">
                  <ul className="space-y-2 text-sm">
                    {creditNotes.map((note) => (
                      <li key={note.id}>
                        <Link
                          href={`/factures/${note.id}`}
                          className="font-medium text-brand-600 hover:underline"
                        >
                          {note.number}
                        </Link>
                        <span className="ml-2 text-gray-500">
                          {formatDate(note.issueDate)} —{" "}
                          {formatMoney(note.totalTtc, invoice.currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}

            {lines.length > 0 ? (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                <div className="border-b border-gray-200 p-4 dark:border-gray-800">
                  <h2 className="font-medium">Lignes de la facture</h2>
                </div>
                <div className="p-4">
                  <DataTable<InvoiceLine>
                    data={lines}
                    columns={lineColumns(invoice.currency)}
                    rowKey={(line) => line.id}
                  />
                </div>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
      <InvoicePdfPreviewModal
        preview={preview}
        invoiceNumber={invoice?.number}
        onClose={closePreview}
      />
      {invoice && (
        <NormalizeInvoiceModal
          isOpen={showNormalizeModal}
          onClose={() => setShowNormalizeModal(false)}
          invoice={invoice}
          onConfirm={handleNormalize}
          isSubmitting={normalizeMutation.isPending || isBusy}
        />
      )}
    </RequireInvoiceAccess>
  );
}
