export type FixedAssetCategory =
  | "INCORPORELLE"
  | "TERRAIN"
  | "BATIMENT"
  | "MATERIEL_OUTILLAGE"
  | "MATERIEL_BUREAU_INFO"
  | "MATERIEL_TRANSPORT"
  | "FINANCIERE";

export type DepreciationMethod = "LINEAIRE" | "DEGRESSIF" | "NON_AMORTISSABLE";

export interface FixedAssetDepreciationLine {
  id: string;
  fiscalYear: number;
  openingVnc: number;
  annualAmount: number;
  cumulatedAmount: number;
  closingVnc: number;
  status: "PLANNED" | "POSTED";
  accountingEntryId?: string | null;
  postedAt?: string | null;
}

export interface FixedAssetItem {
  id: string;
  code: string;
  name: string;
  category: FixedAssetCategory;
  acquisitionDate: string;
  serviceDate: string;
  acquisitionValue: number;
  residualValue: number;
  usefulLifeYears: number;
  depreciationMethod: DepreciationMethod;
  assetAccount: string;
  depreciationAccount: string;
  expenseAccount: string;
  location?: string | null;
  serialNumber?: string | null;
  supplierName?: string | null;
  status: "ACTIVE" | "DISPOSED" | "SCRAPPED";
  disposalDate?: string | null;
  disposalAmount?: number | null;
  notes?: string | null;
  cumulatedPosted: number;
  currentVnc: number;
  depreciations: FixedAssetDepreciationLine[];
}

export interface ImmobilisationsSummary {
  currentYear: number;
  availableYears?: number[];
  totalAssets: number;
  actifsCount: number;
  cedesCount: number;
  valeurBruteActive: number;
  amortissementsCumules: number;
  vncTotale: number;
  dotationAnneeEnCours: number;
  dotationsEnAttenteCount: number;
}
