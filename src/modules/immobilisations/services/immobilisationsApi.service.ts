import { authorizedFetch } from "@/shared/http/authorizedFetch";
import type {
  DepreciationMethod,
  FixedAssetCategory,
  FixedAssetItem,
  ImmobilisationsSummary,
} from "../types/immobilisations.types";

export const immobilisationsApi = {
  getSummary: (year?: number) =>
    authorizedFetch<ImmobilisationsSummary>(
      year ? `/immobilisations/synthese?year=${year}` : "/immobilisations/synthese",
    ),

  listAssets: (params?: { search?: string; category?: string; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set("search", params.search);
    if (params?.category) q.set("category", params.category);
    if (params?.status) q.set("status", params.status);
    const qs = q.toString() ? `?${q.toString()}` : "";
    return authorizedFetch<FixedAssetItem[]>(`/immobilisations${qs}`);
  },

  createAsset: (payload: {
    name: string;
    category?: FixedAssetCategory;
    acquisitionDate: string;
    serviceDate?: string;
    acquisitionValue: number;
    residualValue?: number;
    usefulLifeYears?: number;
    depreciationMethod?: DepreciationMethod;
    assetAccount?: string;
    depreciationAccount?: string;
    expenseAccount?: string;
    counterpartAccount?: string;
    tvaRate?: number;
    tvaAmount?: number;
    tvaDeductible?: boolean;
    generateAcquisitionEntry?: boolean;
    location?: string;
    serialNumber?: string;
    supplierName?: string;
    notes?: string;
  }) =>
    authorizedFetch<FixedAssetItem & { acquisitionEntryId?: string | null; accountingNote?: string | null }>("/immobilisations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  postAnnualDepreciations: (fiscalYear: number) =>
    authorizedFetch<{
      success: boolean;
      fiscalYear: number;
      count: number;
      totalDotation: number;
      accountingEntryId: string | null;
      message: string;
    }>("/immobilisations/dotations/comptabiliser", {
      method: "POST",
      body: JSON.stringify({ fiscalYear }),
    }),

  disposeAsset: (
    id: string,
    payload: {
      disposalDate: string;
      disposalAmount: number;
      tvaRate?: number;
      encaissementImmediat?: boolean;
      mode?: "DISPOSED" | "SCRAPPED";
      notes?: string;
    },
  ) =>
    authorizedFetch<{
      success: boolean;
      vnc: number;
      plusOuMoinsValue: number;
      message: string;
    }>(`/immobilisations/${id}/ceder`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateAsset: (
    id: string,
    payload: {
      name?: string;
      location?: string;
      serialNumber?: string;
      supplierName?: string;
      assetAccount?: string;
      depreciationAccount?: string;
      expenseAccount?: string;
      notes?: string;
    },
  ) =>
    authorizedFetch<{
      success: boolean;
      asset: FixedAssetItem;
      message: string;
    }>(`/immobilisations/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
};
