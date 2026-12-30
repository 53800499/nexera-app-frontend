"use client";

import { Modal } from "@/components/ui/modal";
import { downloadPdfBlob } from "@/shared/pdf/pdfBlob";
import type { InvoicePdfPreviewState } from "../pdf/useInvoicePdf";

type InvoicePdfPreviewModalProps = {
  preview: InvoicePdfPreviewState | null;
  invoiceNumber?: string;
  onClose: () => void;
};

export function InvoicePdfPreviewModal({
  preview,
  invoiceNumber,
  onClose,
}: InvoicePdfPreviewModalProps) {
  if (!preview) return null;

  return (
    <Modal
      isOpen
      onClose={onClose}
      className="max-w-5xl w-[95vw]"
      showCloseButton
    >
      <div
        data-pdf-preview-modal="true"
        className="flex flex-col p-4 pt-12 sm:p-6 sm:pt-14"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">
              Aperçu de la facture
            </h2>
            {invoiceNumber ? (
              <p className="text-sm text-gray-500">{invoiceNumber}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() =>
              downloadPdfBlob(preview.blob, preview.fileName, { skipPreview: true })
            }
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-brand-300 px-4 py-2.5 text-sm font-medium text-brand-600 hover:bg-brand-50 dark:border-brand-500/40 dark:text-brand-400 transition"
          >
            Télécharger le PDF
          </button>
        </div>
        <iframe
          src={preview.url}
          title={`Aperçu ${invoiceNumber ?? "facture"}`}
          className="h-[75vh] w-full rounded-xl border border-gray-200 bg-white dark:border-gray-700"
        />
      </div>
    </Modal>
  );
}
