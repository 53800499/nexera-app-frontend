export type SupplierCategory =
  | "MARCHANDISES"
  | "SERVICES"
  | "TRAVAUX"
  | "IMMOBILISATIONS"
  | "AUTRE";

export type PurchaseNature = "BIENS" | "SERVICES" | "TRAVAUX" | "FRAIS_GENERAUX";

export type PurchaseStatus =
  | "DRAFT"
  | "VALIDATED"
  | "PARTIALLY_PAID"
  | "PAID"
  | "CANCELLED";

export type PurchasePaymentMethod =
  | "VIREMENT"
  | "CHEQUE"
  | "MOBILE_MONEY"
  | "ESPECES"
  | "CARTE";

export interface SupplierItem {
  id: string;
  code: string;
  name: string;
  ifu?: string | null;
  rccm?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  country: string;
  category: SupplierCategory;
  compteComptable: string;
  paymentTermDays: number;
  bankIban?: string | null;
  isActive: boolean;
  notes?: string | null;
  invoicesCount?: number;
  totalFacture?: number;
  soldeDu?: number;
  createdAt: string;
}

export interface PurchaseInvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPriceHt: number;
  tvaRate: number;
  accountNumber: string;
  totalHt: number;
  totalTva: number;
  totalTtc: number;
}

export interface PurchasePaymentItem {
  id: string;
  paymentDate: string;
  amount: number;
  method: PurchasePaymentMethod;
  reference?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface PurchaseInvoiceItem {
  id: string;
  supplierId: string;
  internalNumber: string;
  supplierInvoiceRef: string;
  issueDate: string;
  dueDate: string;
  nature: PurchaseNature;
  status: PurchaseStatus;
  currency: string;
  totalHt: number;
  totalTva: number;
  tvaDeductible: boolean;
  aibRate: number;
  aibAmount: number;
  totalTtc: number;
  netAPayer: number;
  amountPaid: number;
  notes?: string | null;
  accountingEntryId?: string | null;
  supplier?: {
    id: string;
    code: string;
    name: string;
    ifu?: string | null;
    compteComptable?: string;
  };
  lines: PurchaseInvoiceLineItem[];
  payments: PurchasePaymentItem[];
  createdAt: string;
}

export interface AchatsSummary {
  suppliersCount: number;
  invoicesCount: number;
  brouillonsCount: number;
  totalAchatsHt: number;
  totalTvaDeductible: number;
  totalAibOperee: number;
  dettesFournisseurs: number;
  montantEchu: number;
  facturesEchuesCount: number;
}
