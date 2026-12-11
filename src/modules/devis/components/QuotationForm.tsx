"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { useFieldArray, useForm, type Resolver, type SubmitErrorHandler } from "react-hook-form";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { CurrencySelect } from "@/shared/components/form/CurrencySelect";
import { DEFAULT_CURRENCY } from "@/shared/constants/currencies";
import { LoadingBlock, useActionFeedback } from "@/shared/components/feedback";
import { applyFormApiErrors } from "@/shared/http/applyFormApiErrors";
import { resolveFormErrorMessage } from "@/shared/http/resolveFormErrorMessage";
import {
  focusFirstFormError,
  scrollToFormField,
} from "@/shared/forms/formErrorFocus";
import { useCatalogueItems } from "@/modules/catalogue/hooks/useCatalogue";
import type { CatalogItem, TaxRate } from "@/modules/catalogue/types/catalogue.types";
import { useClients } from "@/modules/crm/hooks/useClients";
import type { ClientSummary } from "@/modules/crm/types/client.types";
import type {
  CreateQuotationPayload,
  UpdateQuotationPayload,
} from "../types/quotation.types";
import {
  defaultQuotationLine,
  quotationFormSchema,
  type QuotationFormValues,
} from "../schemas/quotationForm.schema";
import { QuotationTotalsPanel } from "./QuotationTotalsPanel";
import { computeQuotationTotals } from "../utils/quotationCalculations";
import { usePaymentTerms } from "../hooks/usePaymentTerms";
import { Select2 } from "@/components/ui/Select2";

type Props = {
  isSubmitting: boolean;
  submitLabel: string;
  defaultValues?: Partial<QuotationFormValues>;
  taxRates: TaxRate[];
  lockClient?: boolean;
  onSubmit: (values: QuotationFormValues) => Promise<void>;
};

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="border-b border-gray-200 pb-2 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:border-gray-700">
      {children}
    </h3>
  );
}

function ClientSearchField({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (clientId: string, client?: ClientSummary) => void;
  disabled?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const { clientsQuery } = useClients({ q: query || undefined, limit: 10 });
  const clients = clientsQuery.data?.items ?? [];

  useEffect(() => {
    if (!value || query) return;
    const selected = clients.find((client) => client.id === value);
    if (selected) {
      setSearch(`${selected.code} — ${selected.companyName}`);
    }
  }, [value, clients, query]);

  return (
    <div className="relative">
      <Label>
        Client <span className="text-red-600">*</span>
      </Label>
      <Input
        value={search}
        disabled={disabled}
        placeholder="Rechercher un client (nom, code, SIRET...)"
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(event) => {
          setSearch(event.target.value);
          setQuery(event.target.value.trim());
          setOpen(true);
        }}
      />
      {open && !disabled && clients.length > 0 ? (
        <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-gray-200 bg-white p-1 shadow-lg dark:border-gray-700 dark:bg-gray-900">
          {clients.map((client) => (
            <li key={client.id}>
              <button
                type="button"
                className="w-full rounded px-2 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
                onMouseDown={() => {
                  onChange(client.id, client);
                  setSearch(`${client.code} — ${client.companyName}`);
                  setOpen(false);
                }}
              >
                <div className="font-medium">{client.companyName}</div>
                <div className="text-xs text-gray-500">{client.code}</div>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function ItemPicker({
  onSelect,
}: {
  onSelect: (item: CatalogItem) => void;
}) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const { itemsQuery } = useCatalogueItems(query || undefined);
  const items = (itemsQuery.data ?? []).filter((item) => !item.isArchived);

  return (
    <div className="relative min-w-[220px]">
      <Input
        value={search}
        placeholder="Article catalogue..."
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(event) => {
          setSearch(event.target.value);
          setQuery(event.target.value.trim());
          setOpen(true);
        }}
      />
      {open && items.length > 0 ? (
        <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-gray-200 bg-white p-1 shadow-lg dark:border-gray-700 dark:bg-gray-900">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="w-full rounded px-2 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
                onMouseDown={() => {
                  onSelect(item);
                  setSearch("");
                  setQuery("");
                  setOpen(false);
                }}
              >
                <div className="font-medium">
                  {item.reference} — {item.name}
                </div>
                <div className="flex items-center justify-between text-xs mt-0.5">
                  <span className="text-gray-500">
                    {item.priceHt.toFixed(2)} HT
                  </span>
                  {item.itemType === "product" ? (
                    <span
                      className={`font-medium ${
                        (item.stockQuantity ?? 0) > 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-500 font-semibold"
                      }`}
                    >
                      {(item.stockQuantity ?? 0) > 0
                        ? `Stock: ${item.stockQuantity} ${item.unit}`
                        : `Rupture (${item.stockQuantity ?? 0})`}
                    </span>
                  ) : (
                    <span className="text-gray-400 italic">Service</span>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function QuotationForm({
  isSubmitting,
  submitLabel,
  defaultValues,
  taxRates,
  lockClient = false,
  onSubmit,
}: Props) {
  const { showResult } = useActionFeedback();
  const [formError, setFormError] = useState<string | null>(null);
  const paymentTermsQuery = usePaymentTerms();
  const paymentTerms = paymentTermsQuery.data ?? [];
  const activeTaxRates = taxRates.filter((rate) => rate.isActive);
  const defaultTaxId =
    activeTaxRates.find((rate) => rate.isDefault)?.id ??
    activeTaxRates[0]?.id ??
    "";

  const initialValues = useMemo<QuotationFormValues>(
    () => ({
      clientId: defaultValues?.clientId ?? "",
      issueDate:
        defaultValues?.issueDate ?? new Date().toISOString().slice(0, 10),
      validUntil: defaultValues?.validUntil ?? "",
      currency: defaultValues?.currency ?? DEFAULT_CURRENCY,
      globalDiscountPct: defaultValues?.globalDiscountPct ?? 0,
      paymentTermId: defaultValues?.paymentTermId ?? "",
      notes: defaultValues?.notes ?? "",
      legalMentions: defaultValues?.legalMentions ?? "",
      lines:
        defaultValues?.lines && defaultValues.lines.length > 0
          ? defaultValues.lines
          : [defaultQuotationLine(defaultTaxId)],
    }),
    [defaultValues, defaultTaxId],
  );

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<QuotationFormValues>({
    resolver: zodResolver(quotationFormSchema) as Resolver<QuotationFormValues>,
    defaultValues: initialValues,
  });

  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const watchedLines = watch("lines");
  const globalDiscountPct = watch("globalDiscountPct");
  const currency = watch("currency");

  const totals = useMemo(
    () =>
      computeQuotationTotals(
        watchedLines ?? [],
        globalDiscountPct ?? 0,
        activeTaxRates,
      ),
    [watchedLines, globalDiscountPct, activeTaxRates],
  );

  const handleFormSubmit = async (values: QuotationFormValues) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      const { message, firstField } = applyFormApiErrors(error, setError, {
        internalNotes: "legalMentions",
      });
      const displayMessage = message ?? resolveFormErrorMessage(error);
      setFormError(displayMessage);
      void showResult({
        variant: "error",
        title: "Enregistrement impossible",
        message: firstField
          ? `${displayMessage} Le champ concerné est mis en évidence ci-dessous.`
          : displayMessage,
      });
      if (firstField) {
        window.setTimeout(() => scrollToFormField(firstField), 0);
      } else {
        document
          .getElementById("quotation-form-error")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  };

  const handleInvalidSubmit: SubmitErrorHandler<QuotationFormValues> = (
    fieldErrors,
  ) => {
    const firstError = focusFirstFormError(fieldErrors);
    if (!firstError) return;

    setFormError(firstError.message);
    void showResult({
      variant: "error",
      title: "Formulaire incomplet",
      message: `${firstError.message} Corrigez le champ indiqué puis réessayez.`,
    });
  };

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit, handleInvalidSubmit)}
      className="space-y-8"
      noValidate
    >
      {formError ? (
        <p
          id="quotation-form-error"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
        >
          {formError}
        </p>
      ) : null}
      <section className="space-y-4">
        <SectionTitle>En-tête</SectionTitle>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="md:col-span-2" data-form-field="clientId">
            <ClientSearchField
              value={watch("clientId")}
              disabled={lockClient}
              onChange={(clientId) => setValue("clientId", clientId, { shouldValidate: true })}
            />
            {errors.clientId ? (
              <p className="mt-1 text-xs text-red-600">{errors.clientId.message}</p>
            ) : null}
          </div>
          <div data-form-field="issueDate">
            <Label>
              Date du devis <span className="text-red-600">*</span>
            </Label>
            <Input type="date" {...register("issueDate")} />
            {errors.issueDate ? (
              <p className="mt-1 text-xs text-red-600">{errors.issueDate.message}</p>
            ) : null}
          </div>
          <div data-form-field="validUntil">
            <Label>Date de validité</Label>
            <Input type="date" {...register("validUntil")} />
            {errors.validUntil ? (
              <p className="mt-1 text-xs text-red-600">{errors.validUntil.message}</p>
            ) : null}
          </div>
          <div>
            <Label>Devise</Label>
            <CurrencySelect {...register("currency")} />
          </div>
          <div data-form-field="globalDiscountPct">
            <Label>Remise globale (%)</Label>
            <Input
              type="number"
              min={0}
              max={100}
              step="0.01"
              {...register("globalDiscountPct", { valueAsNumber: true })}
            />
            {errors.globalDiscountPct ? (
              <p className="mt-1 text-xs text-red-600">
                {errors.globalDiscountPct.message}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="space-y-4" data-form-field="lines">
        <SectionTitle>Lignes</SectionTitle>
        {errors.lines?.message ? (
          <p className="text-xs text-red-600">{errors.lines.message}</p>
        ) : null}
        <div className="space-y-3">
          {fields.map((field, index) => {
            const lineErrors = errors.lines?.[index];
            return (
            <div
              key={field.id}
              data-form-field={`lines.${index}`}
              className={`grid grid-cols-1 gap-3 rounded-lg border p-3 md:grid-cols-12 ${
                lineErrors
                  ? "border-red-300 dark:border-red-500/40"
                  : "border-gray-200 dark:border-gray-800"
              }`}
            >
              <div className="md:col-span-3 mt-0 md:mt-6">
                <ItemPicker
                  onSelect={(item) => {
                    setValue(`lines.${index}.itemId`, item.id);
                    setValue(`lines.${index}.description`, item.name);
                    setValue(`lines.${index}.unitPriceHt`, item.priceHt);
                    setValue(
                      `lines.${index}.taxRateId`,
                      item.defaultTaxRateId || defaultTaxId,
                    );
                  }}
                />
              </div>
              <div
                className="md:col-span-3"
                data-form-field={`lines.${index}.description`}
              >
                <Label>Description</Label>
                <Input
                  {...register(`lines.${index}.description`)}
                  error={Boolean(lineErrors?.description)}
                />
                {lineErrors?.description ? (
                  <p className="mt-1 text-xs text-red-600">
                    {lineErrors.description.message}
                  </p>
                ) : null}
              </div>
              <div
                className="md:col-span-1"
                data-form-field={`lines.${index}.quantity`}
              >
                <Label>Qté</Label>
                <Input
                  type="number"
                  min={0.01}
                  step="0.01"
                  error={Boolean(lineErrors?.quantity)}
                  {...register(`lines.${index}.quantity`, { valueAsNumber: true })}
                />
                {lineErrors?.quantity ? (
                  <p className="mt-1 text-xs text-red-600">
                    {lineErrors.quantity.message}
                  </p>
                ) : null}
              </div>
              <div
                className="md:col-span-2"
                data-form-field={`lines.${index}.unitPriceHt`}
              >
                <Label>Prix unit. HT</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  error={Boolean(lineErrors?.unitPriceHt)}
                  {...register(`lines.${index}.unitPriceHt`, { valueAsNumber: true })}
                />
                {lineErrors?.unitPriceHt ? (
                  <p className="mt-1 text-xs text-red-600">
                    {lineErrors.unitPriceHt.message}
                  </p>
                ) : null}
              </div>
              <div
                className="md:col-span-1"
                data-form-field={`lines.${index}.discountPct`}
              >
                <Label>Rem. %</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  error={Boolean(lineErrors?.discountPct)}
                  {...register(`lines.${index}.discountPct`, { valueAsNumber: true })}
                />
                {lineErrors?.discountPct ? (
                  <p className="mt-1 text-xs text-red-600">
                    {lineErrors.discountPct.message}
                  </p>
                ) : null}
              </div>
              <div
                className="md:col-span-1"
                data-form-field={`lines.${index}.taxRateId`}
              >
                <Label>TVA</Label>
                <Select2
                  className={`h-11 w-full rounded-lg border px-2 text-sm dark:bg-gray-900 ${
                    lineErrors?.taxRateId
                      ? "border-red-500 dark:border-red-500"
                      : "border-gray-300 dark:border-gray-700"
                  }`}
                  {...register(`lines.${index}.taxRateId`)}
                >
                  {activeTaxRates.map((rate) => (
                    <option key={rate.id} value={rate.id}>
                      {rate.rate}%
                    </option>
                  ))}
                </Select2>
                {lineErrors?.taxRateId ? (
                  <p className="mt-1 text-xs text-red-600">
                    {lineErrors.taxRateId.message}
                  </p>
                ) : null}
              </div>
              <div className="flex items-end md:col-span-1">
                <button
                  type="button"
                  onClick={() => remove(index)}
                  disabled={fields.length <= 1}
                  className="inline-flex items-center justify-center gap-2 h-11 w-full rounded-lg border border-red-200 text-sm text-red-600 disabled:opacity-40 font-medium transition"
                >
                  Suppr.
                </button>
              </div>
            </div>
          );
          })}
        </div>
        <button
          type="button"
          onClick={() => append(defaultQuotationLine(defaultTaxId))}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800 font-medium transition shadow-theme-xs text-gray-700 dark:text-gray-300"
        >
          Ajouter une ligne
        </button>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="space-y-4">
          <SectionTitle>Conditions</SectionTitle>
          <div className="space-y-3">
            <div data-form-field="paymentTermId">
              <Label>Conditions de paiement</Label>
              {paymentTermsQuery.isLoading ? (
                <LoadingBlock label="Chargement des conditions de paiement..." />
              ) : (
                <Select2
                  className="h-11 w-full rounded-lg border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                  {...register("paymentTermId")}
                >
                  <option value="">— Aucune —</option>
                  {paymentTerms.map((term) => (
                    <option key={term.id} value={term.id}>
                      {term.name}
                    </option>
                  ))}
                </Select2>
              )}
              {errors.paymentTermId ? (
                <p className="mt-1 text-xs text-red-600">
                  {errors.paymentTermId.message}
                </p>
              ) : null}
            </div>
            <div data-form-field="notes">
              <Label>Notes</Label>
              <textarea
                rows={3}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                {...register("notes")}
              />
            </div>
            <div data-form-field="legalMentions">
              <Label>Notes internes / mentions légales</Label>
              <textarea
                rows={3}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
                {...register("legalMentions")}
              />
            </div>
          </div>
        </section>
        <QuotationTotalsPanel totals={totals} currency={currency} />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60 transition shadow-theme-xs"
      >
        {isSubmitting ? "Enregistrement..." : submitLabel}
      </button>
    </form>
  );
}

function optionalText(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function buildQuotationHeaderFields(values: QuotationFormValues) {
  return {
    issueDate: values.issueDate,
    ...(optionalText(values.validUntil)
      ? { expiryDate: optionalText(values.validUntil) }
      : {}),
    currency: values.currency,
    discountPct: values.globalDiscountPct,
    ...(values.paymentTermId ? { paymentTermId: values.paymentTermId } : {}),
    ...(optionalText(values.notes) ? { notes: optionalText(values.notes) } : {}),
    ...(optionalText(values.legalMentions)
      ? { internalNotes: optionalText(values.legalMentions) }
      : {}),
  };
}

function buildQuotationLines(values: QuotationFormValues) {
  return values.lines.map((line) => ({
    ...(line.itemId ? { itemId: line.itemId } : {}),
    description: line.description.trim(),
    quantity: line.quantity,
    unitPriceHt: line.unitPriceHt,
    ...(line.discountPct > 0 ? { discountPct: line.discountPct } : {}),
    taxRateId: line.taxRateId,
  }));
}

/** Payload création aligné sur les champs persistés par le backend. */
export function buildCreateQuotationPayload(
  values: QuotationFormValues,
): CreateQuotationPayload {
  return {
    clientId: values.clientId,
    ...buildQuotationHeaderFields(values),
    lines: buildQuotationLines(values),
  };
}

/** Payload mise à jour — en-tête + lignes. */
export function buildUpdateQuotationPayload(
  values: QuotationFormValues,
): UpdateQuotationPayload {
  return {
    ...buildQuotationHeaderFields(values),
    lines: buildQuotationLines(values),
  };
}
