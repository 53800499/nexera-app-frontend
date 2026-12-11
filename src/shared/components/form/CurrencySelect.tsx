"use client";

import { CURRENCY_OPTIONS, CURRENCY_CODES } from "@/shared/constants/currencies";
import { Select2, Select2Props } from "@/components/ui/Select2";

type Props = Omit<Select2Props, "options"> & {
  error?: boolean;
  hint?: string;
};

export function CurrencySelect({
  error = false,
  hint,
  className = "",
  ...props
}: Props) {
  const currencyOptions = CURRENCY_OPTIONS.filter(
    (option) => option.value === CURRENCY_CODES.XOF
  ).map((option) => ({
    value: option.value,
    label: option.label,
  }));

  return (
    <Select2
      options={currencyOptions}
      error={error}
      hint={hint}
      className={className}
      {...props}
    />
  );
}
