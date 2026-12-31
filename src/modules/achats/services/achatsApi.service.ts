import { authorizedFetch } from "@/shared/http/authorizedFetch";
import type {
  AchatsSummary,
  PurchaseInvoiceItem,
  PurchaseNature,
  PurchasePaymentMethod,
  SupplierCategory,
  SupplierItem,
} from "../types/achats.types";

export const achatsApi = {
  getSummary: () => authorizedFetch<AchatsSummary>("/achats/synthese"),

  // Fournisseurs
  listSuppliers: (params?: { search?: string; activeOnly?: boolean }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set("search", params.search);
    if (params?.activeOnly) q.set("activeOnly", "true");
    const qs = q.toString() ? `?${q.toString()}` : "";
    return authorizedFetch<SupplierItem[]>(`/achats/fournisseurs${qs}`);
  },

  createSupplier: (payload: {
    name: string;
    code?: string;
    ifu?: string;
    rccm?: string;
    email?: string;
    phone?: string;
    address?: string;
    country?: string;
    category?: SupplierCategory;
    compteComptable?: string;
    paymentTermDays?: number;
    bankIban?: string;
    notes?: string;
  }) =>
    authorizedFetch<SupplierItem>("/achats/fournisseurs", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateSupplier: (id: string, payload: Partial<SupplierItem>) =>
    authorizedFetch<SupplierItem>(`/achats/fournisseurs/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deactivateSupplier: (id: string) =>
    authorizedFetch<{ success: boolean; message: string }>(
      `/achats/fournisseurs/${id}`,
      { method: "DELETE" },
    ),

  // Factures d'achat
  listInvoices: (params?: {
    supplierId?: string;
    status?: string;
    search?: string;
  }) => {
    const q = new URLSearchParams();
    if (params?.supplierId) q.set("supplierId", params.supplierId);
    if (params?.status) q.set("status", params.status);
    if (params?.search) q.set("search", params.search);
    const qs = q.toString() ? `?${q.toString()}` : "";
    return authorizedFetch<PurchaseInvoiceItem[]>(`/achats/factures${qs}`);
  },

  createInvoice: (payload: {
    supplierId: string;
    supplierInvoiceRef: string;
    issueDate: string;
    dueDate?: string;
    nature?: PurchaseNature;
    tvaDeductible?: boolean;
    applyAib?: boolean;
    aibRate?: number;
    notes?: string;
    lines: Array<{
      description: string;
      quantity: number;
      unitPriceHt: number;
      tvaRate?: number;
      accountNumber?: string;
    }>;
  }) =>
    authorizedFetch<PurchaseInvoiceItem>("/achats/factures", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  validateInvoice: (id: string) =>
    authorizedFetch<{
      success: boolean;
      message: string;
      invoice: PurchaseInvoiceItem;
      accountingEntryId: string | null;
      fiscalSynced: boolean;
    }>(`/achats/factures/${id}/valider`, { method: "POST" }),

  cancelInvoice: (id: string) =>
    authorizedFetch<{ success: boolean; message: string }>(
      `/achats/factures/${id}/annuler`,
      { method: "POST" },
    ),

  generateStockReceipt: (id: string) =>
    authorizedFetch<{
      success: boolean;
      movement: { id: string; number: string };
      message: string;
    }>(`/achats/factures/${id}/entree-stock`, { method: "POST" }),

  createFixedAssetsFromInvoice: (id: string) =>
    authorizedFetch<{
      success: boolean;
      count: number;
      message: string;
    }>(`/achats/factures/${id}/creer-immobilisation`, { method: "POST" }),

  recordPayment: (
    id: string,
    payload: {
      paymentDate: string;
      amount: number;
      method: PurchasePaymentMethod;
      reference?: string;
      notes?: string;
    },
  ) =>
    authorizedFetch<{
      success: boolean;
      message: string;
      invoice: PurchaseInvoiceItem;
    }>(`/achats/factures/${id}/reglements`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
