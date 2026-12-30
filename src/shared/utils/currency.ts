"use client";

import { create } from "zustand";

export const DEFAULT_CURRENCY_CODE = "XOF";
export const DEFAULT_CURRENCY_SYMBOL = "FCFA";

const STORAGE_KEY_PREFIX = "nexera_primary_currency_";
const ZERO_DECIMAL_CURRENCIES = new Set(["XOF", "XAF", "GNF", "JPY", "KRW", "RWF", "BIF", "DJF", "KMF", "MGA"]);

const CURRENCY_SYMBOLS: Record<string, string> = {
  XOF: "FCFA",
  XAF: "FCFA",
  FCFA: "FCFA",
  EUR: "€",
  USD: "$",
  GBP: "£",
  CHF: "CHF",
  CAD: "$CA",
  MAD: "MAD",
  GNF: "GNF",
};

function normalizeCurrencyCode(code?: string | null): string {
  const cleaned = (code || "").trim().toUpperCase();
  if (!cleaned || cleaned === "FCFA") return DEFAULT_CURRENCY_CODE;
  return cleaned;
}

function readStoredCurrency(tenantId?: string | null): string {
  if (typeof window === "undefined") return DEFAULT_CURRENCY_CODE;
  try {
    const key = tenantId ? `${STORAGE_KEY_PREFIX}${tenantId}` : `${STORAGE_KEY_PREFIX}active`;
    const val = window.localStorage.getItem(key) || window.localStorage.getItem(`${STORAGE_KEY_PREFIX}active`);
    return val ? normalizeCurrencyCode(val) : DEFAULT_CURRENCY_CODE;
  } catch {
    return DEFAULT_CURRENCY_CODE;
  }
}

interface CurrencyStoreState {
  code: string;
  setCode: (code: string) => void;
}

export const useCurrencyStore = create<CurrencyStoreState>((set) => ({
  code: readStoredCurrency(),
  setCode: (code: string) => set({ code: normalizeCurrencyCode(code) }),
}));

export function getActiveCurrencyCode(tenantId?: string | null): string {
  const storeCode = useCurrencyStore.getState().code;
  if (storeCode) return storeCode;
  return readStoredCurrency(tenantId);
}

export function setActiveCurrencyCode(
  code?: string | null,
  tenantId?: string | null,
): void {
  const normalized = normalizeCurrencyCode(code);
  useCurrencyStore.getState().setCode(normalized);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(`${STORAGE_KEY_PREFIX}active`, normalized);
      if (tenantId) {
        window.localStorage.setItem(`${STORAGE_KEY_PREFIX}${tenantId}`, normalized);
      }
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function getCurrencySymbol(codeOverride?: string | null): string {
  const code = normalizeCurrencyCode(codeOverride || getActiveCurrencyCode());
  return CURRENCY_SYMBOLS[code] || code;
}

/**
 * Formate un montant selon la devise configurée dans les paramètres entreprise
 * (par défaut FCFA / XOF, sans aucune devise codée en dur dans les écrans).
 */
export function formatAppCurrency(
  amount?: number | null,
  currencyOverride?: string | null,
  options?: { maximumFractionDigits?: number; minimumFractionDigits?: number },
): string {
  const numeric = Number(amount ?? 0);
  const safeVal = Number.isFinite(numeric) ? numeric : 0;
  const code = normalizeCurrencyCode(currencyOverride || getActiveCurrencyCode());
  const isZeroDec = ZERO_DECIMAL_CURRENCIES.has(code);
  const maxFrac = options?.maximumFractionDigits ?? (isZeroDec ? 0 : 2);
  const minFrac = options?.minimumFractionDigits ?? (isZeroDec ? 0 : 0);

  const normalizeSpaces = (str: string) => str.replace(/[\u00A0\u202F\u2007\u2009\u200A]/g, " ");

  if (code === "XOF" || code === "XAF") {
    const formatted = normalizeSpaces(
      new Intl.NumberFormat("fr-FR", {
        minimumFractionDigits: minFrac,
        maximumFractionDigits: maxFrac,
      }).format(safeVal),
    );
    return `${formatted} FCFA`;
  }

  try {
    return normalizeSpaces(
      new Intl.NumberFormat("fr-FR", {
        style: "currency",
        currency: code,
        minimumFractionDigits: minFrac,
        maximumFractionDigits: maxFrac,
      }).format(safeVal),
    );
  } catch {
    const formatted = normalizeSpaces(
      new Intl.NumberFormat("fr-FR", {
        minimumFractionDigits: minFrac,
        maximumFractionDigits: maxFrac,
      }).format(safeVal),
    );
    return `${formatted} ${getCurrencySymbol(code)}`;
  }
}

export function formatAppNumber(
  amount?: number | null,
  currencyOverride?: string | null,
  options?: { maximumFractionDigits?: number; minimumFractionDigits?: number },
): string {
  const numeric = Number(amount ?? 0);
  const safeVal = Number.isFinite(numeric) ? numeric : 0;
  const code = normalizeCurrencyCode(currencyOverride || getActiveCurrencyCode());
  const isZeroDec = ZERO_DECIMAL_CURRENCIES.has(code);
  const maxFrac = options?.maximumFractionDigits ?? (isZeroDec ? 0 : 2);
  const minFrac = options?.minimumFractionDigits ?? (isZeroDec ? 0 : 0);
  return new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  })
    .format(safeVal)
    .replace(/[\u00A0\u202F\u2007\u2009\u200A]/g, " ");
}

export function useActiveCurrency() {
  const code = useCurrencyStore((s) => s.code);
  return {
    code,
    symbol: getCurrencySymbol(code),
    format: (amount?: number | null, override?: string | null) =>
      formatAppCurrency(amount, override || code),
    formatNumber: (amount?: number | null, override?: string | null) =>
      formatAppNumber(amount, override || code),
  };
}
