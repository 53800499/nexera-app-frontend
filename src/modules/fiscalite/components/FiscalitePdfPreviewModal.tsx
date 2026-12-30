"use client";

import { Download } from "lucide-react";
import React, { useRef } from "react";
import { Modal } from "@/components/ui/modal";
import { downloadPdfBlob } from "@/shared/pdf/pdfBlob";
import { PrinterIcon } from "./FiscaliteIcons";

export type FiscalitePdfPreviewState = {
  url: string;
  fileName: string;
  blob: Blob;
  title: string;
  subtitle?: string;
};

type Props = {
  preview: FiscalitePdfPreviewState | null;
  onClose: () => void;
};

export const FiscalitePdfPreviewModal: React.FC<Props> = ({
  preview,
  onClose,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  if (!preview) return null;

  const handlePrint = () => {
    try {
      iframeRef.current?.contentWindow?.focus();
      iframeRef.current?.contentWindow?.print();
    } catch {
      window.open(preview.url, "_blank");
    }
  };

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
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3 dark:border-gray-800">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
              {preview.title}
            </h2>
            {preview.subtitle ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {preview.subtitle}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 transition justify-center shadow-theme-xs"
              title="Lancer l'impression directe du document"
            >
              <PrinterIcon className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400" />
              <span>Imprimer</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadPdfBlob(preview.blob, preview.fileName, { skipPreview: true })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-600 transition shadow-theme-xs justify-center"
              title="Télécharger le fichier PDF sur votre ordinateur"
            >
              <Download className="h-3.5 w-3.5" strokeWidth="2" aria-hidden="true" />
              <span>Télécharger le PDF</span>
            </button>
          </div>
        </div>
        <iframe
          ref={iframeRef}
          src={preview.url}
          title={preview.title}
          className="h-[75vh] w-full rounded-xl border border-gray-200 bg-white dark:border-gray-700 shadow-inner"
        />
      </div>
    </Modal>
  );
};
