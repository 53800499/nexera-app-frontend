import { getActiveCurrencyCode } from "@/shared/utils/currency";
import { pdf } from "@react-pdf/renderer";
import QRCode from "qrcode";
import type {
  PdfTemplate,
  TenantSettings,
} from "@/modules/parametres/types/settings.types";
import { settingsApi } from "@/modules/parametres/services/settingsApi.service";
import { sanitizePdfFileName } from "@/modules/devis/pdf/quotationPdfFormat";
import {
  createPdfPreviewUrl,
  downloadPdfBlob,
} from "@/shared/pdf/pdfBlob";
import { tokenStorage } from "@/modules/auth/services/tokenStorage.service";
import { invoicesApi } from "../services/invoicesApi.service";
import type { InvoiceDetail } from "../types/invoice.types";
import { InvoicePdfDocument } from "./InvoicePdfDocument";
import type { InvoicePdfContext, InvoicePdfMode } from "./invoicePdf.types";

const DEFAULT_TENANT: TenantSettings = {
  primaryCurrency: getActiveCurrencyCode(),
  exchangeRateSource: "manual",
};

const DEFAULT_TEMPLATE: PdfTemplate = {
  primaryColor: "#2563eb",
  layoutType: "classic",
  showPageNumbers: true,
};

export async function loadInvoicePdfContext(
  invoice: InvoiceDetail,
  options?: {
    tenant?: TenantSettings | null;
    template?: PdfTemplate | null;
    mode?: InvoicePdfMode;
  },
): Promise<InvoicePdfContext> {
  const [tenantResult, templateResult] = await Promise.allSettled([
    options?.tenant
      ? Promise.resolve(options.tenant)
      : settingsApi.getTenant(),
    options?.template
      ? Promise.resolve(options.template)
      : settingsApi.getPdfTemplate(),
  ]);

  const tenant =
    tenantResult.status === "fulfilled"
      ? tenantResult.value
      : options?.tenant ?? DEFAULT_TENANT;
  const template =
    templateResult.status === "fulfilled"
      ? templateResult.value
      : options?.template ?? DEFAULT_TEMPLATE;

  let mecefQrCodeDataUrl: string | null = null;
  const isNormalized =
    invoice.normalizationStatus === "normalized" &&
    Boolean(invoice.mecefCode);

  if (isNormalized && invoice.mecefQrCodeData) {
    try {
      mecefQrCodeDataUrl = await QRCode.toDataURL(invoice.mecefQrCodeData, {
        errorCorrectionLevel: "M",
        margin: 1,
        width: 160,
      });
    } catch {
      // fallback
    }
  }

  return {
    invoice,
    tenant,
    template,
    mode: options?.mode ?? "final",
    mecefQrCodeDataUrl,
  };
}

export async function generateInvoicePdfBlob(
  ctx: InvoicePdfContext,
): Promise<Blob> {
  return pdf(<InvoicePdfDocument ctx={ctx} />).toBlob();
}

export async function buildInvoicePdfBlob(
  invoice: InvoiceDetail,
  options?: {
    tenant?: TenantSettings | null;
    template?: PdfTemplate | null;
    mode?: InvoicePdfMode;
  },
): Promise<Blob> {
  const ctx = await loadInvoicePdfContext(invoice, options);
  return generateInvoicePdfBlob(ctx);
}

export function invoicePdfFileName(number: string) {
  return `facture-${sanitizePdfFileName(number)}.pdf`;
}

export async function downloadInvoicePdf(
  invoice: InvoiceDetail,
  options?: {
    tenant?: TenantSettings | null;
    template?: PdfTemplate | null;
  },
) {
  // Tentative de téléchargement du PDF officiel généré par le backend (avec signature DGI complète)
  try {
    const token = tokenStorage.getAccessToken();
    const url = invoicesApi.pdfUrl(invoice.id);
    const response = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (response.ok) {
      const blob = await response.blob();
      downloadPdfBlob(blob, invoicePdfFileName(invoice.number));
      return;
    }
  } catch {
    // fallback vers la génération côté client
  }

  const blob = await buildInvoicePdfBlob(invoice, {
    ...options,
    mode: "final",
  });
  downloadPdfBlob(blob, invoicePdfFileName(invoice.number));
}

export async function createInvoicePreviewUrl(
  invoice: InvoiceDetail,
  options?: {
    tenant?: TenantSettings | null;
    template?: PdfTemplate | null;
  },
) {
  const blob = await buildInvoicePdfBlob(invoice, {
    ...options,
    mode: "preview",
  });
  return {
    blob,
    url: createPdfPreviewUrl(blob),
    fileName: invoicePdfFileName(invoice.number),
  };
}
