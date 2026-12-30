import { openPdfPreviewModal } from "@/shared/utils/exportGenericPdf";

export function openPdfBlob(blob: Blob, fileName = "document.pdf", title?: string) {
  openPdfPreviewModal(blob, fileName, title);
}

export function downloadPdfBlob(
  blob: Blob,
  fileName: string,
  options?: { skipPreview?: boolean; title?: string },
) {
  const safeName = fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`;
  // Si aucune modale d'aperçu n'est déjà ouverte (ex. clic direct sur un bouton "Télécharger PDF"),
  // afficher obligatoirement l'aperçu PDF avant téléchargement.
  const alreadyInsidePreview =
    options?.skipPreview ||
    (typeof document !== "undefined" &&
      Boolean(
        document.getElementById("nexera-pdf-preview-modal") ||
          document.querySelector('[data-pdf-preview-modal="true"]'),
      ));

  if (!alreadyInsidePreview && typeof document !== "undefined") {
    openPdfPreviewModal(blob, safeName, options?.title);
    return;
  }

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = safeName;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10_000);
}

export function createPdfPreviewUrl(blob: Blob) {
  return URL.createObjectURL(blob);
}

export function revokePdfPreviewUrl(url: string | null) {
  if (url) URL.revokeObjectURL(url);
}
