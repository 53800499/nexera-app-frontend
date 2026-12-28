"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import ComponentCard from "@/components/common/ComponentCard";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import {
  CURRENCY_OPTIONS,
  DEFAULT_CURRENCY,
} from "@/shared/constants/currencies";
import {
  buildFormHydrationKey,
  useHydrateFormDefaults,
} from "@/shared/forms/useHydrateFormDefaults";
import { useSettingsFormFeedback } from "../hooks/useSettingsFormFeedback";
import {
  tenantSettingsSchema,
  type TenantSettingsFormValues,
} from "../schemas/settingsForm.schema";
import type { TenantCurrency, TenantSettings } from "../types/settings.types";
import { Select2 } from "@/components/ui/Select2";

type Props = {
  settings: TenantSettings;
  availableCurrencies?: TenantCurrency[];
  isCabinet?: boolean;
  isSubmitting: boolean;
  readOnly?: boolean;
  onSubmit: (values: TenantSettingsFormValues) => Promise<void>;
};

function toFormValues(settings: TenantSettings): TenantSettingsFormValues {
  return {
    tenantName: settings.tenantName ?? settings.legalName ?? settings.tradeName ?? "",
    primaryCurrency: settings.primaryCurrency ?? DEFAULT_CURRENCY,
    exchangeRateSource: settings.exchangeRateSource ?? "manual",
    latePaymentPenaltyRate:
      settings.latePaymentPenaltyRate != null
        ? String(settings.latePaymentPenaltyRate)
        : "",
    latePaymentPenaltyText: settings.latePaymentPenaltyText ?? "",
    legalName: settings.legalName ?? "",
    tradeName: settings.tradeName ?? "",
    siret: settings.siret ?? "",
    vatNumber: settings.vatNumber ?? "",
    registrationNumber: settings.registrationNumber ?? "",
    numeroInscriptionOrdre: settings.numeroInscriptionOrdre ?? "",
    paysCode: settings.paysCode ?? "BJ",
    shareCapital: settings.shareCapital ?? "",
    street: settings.companyAddress?.street ?? "",
    city: settings.companyAddress?.city ?? "",
    postalCode: settings.companyAddress?.postalCode ?? "",
    country: settings.companyAddress?.country ?? "",
    companyPhone: settings.companyPhone ?? "",
    companyEmail: settings.companyEmail ?? "",
    companyWebsite: settings.companyWebsite ?? "",
    acceptedPaymentMethods: settings.acceptedPaymentMethods ?? "",
    cgvText: settings.cgvText ?? "",
  };
}

export function TenantSettingsForm({
  settings,
  availableCurrencies,
  isCabinet = false,
  isSubmitting,
  readOnly = false,
  onSubmit,
}: Props) {
  const mergedCurrencyOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const opt of CURRENCY_OPTIONS) {
      map.set(
        opt.value,
        opt.value === "XOF" ? "FCFA (XOF) - Franc CFA (BCEAO)" : opt.label,
      );
    }
    for (const cur of availableCurrencies || []) {
      if (!cur.isActive && !cur.isPrimary) continue;
      const code = cur.code.toUpperCase();
      if (!map.has(code)) {
        map.set(code, `${code}${cur.symbol ? ` (${cur.symbol})` : ""} - ${cur.name}`);
      }
    }
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [availableCurrencies]);

  const initialValues = useMemo(() => toFormValues(settings), [settings]);
  const hydrationKey = buildFormHydrationKey(initialValues);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<TenantSettingsFormValues>({
    resolver: zodResolver(tenantSettingsSchema),
    defaultValues: initialValues,
  });

  const { formError, clearFormError, handleApiError, handleInvalidSubmit } =
    useSettingsFormFeedback(setError, {
      formErrorId: "tenant-settings-form-error",
      apiErrorTitle: "Enregistrement impossible",
    });

  useHydrateFormDefaults(reset, initialValues, hydrationKey);

  const submit = handleSubmit(async (values) => {
    clearFormError();
    try {
      await onSubmit(values);
    } catch (error) {
      await handleApiError(error);
    }
  }, handleInvalidSubmit);

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {formError ? (
        <p
          id="tenant-settings-form-error"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
        >
          {formError}
        </p>
      ) : null}

      <ComponentCard
        title="Finance"
        desc="Devise, taux de change et pénalités de retard."
        className="!bg-transparent !shadow-none"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div data-form-field="primaryCurrency">
            <Label>
              Devise principale <span className="text-error-500">*</span>
            </Label>
            <Select2
              {...register("primaryCurrency")}
              disabled={readOnly}
              className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm dark:border-gray-700 dark:bg-gray-900"
            >
              {mergedCurrencyOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select2>
            {errors.primaryCurrency?.message ? (
              <p className="mt-1 text-xs text-error-500">{errors.primaryCurrency.message}</p>
            ) : (
              <p className="mt-1 text-xs text-gray-500">
                Devise par défaut utilisée sur tous les écrans, tableaux de bord, factures et états comptables (FCFA par défaut).
              </p>
            )}
          </div>
          <div>
            <Label>Source des taux de change</Label>
            <Select2
              {...register("exchangeRateSource")}
              disabled={readOnly}
              className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm dark:border-gray-700 dark:bg-gray-900"
            >
              <option value="manual">Manuel</option>
              <option value="api">API</option>
            </Select2>
          </div>
          <div>
            <Label>Pénalités de retard (% annuel)</Label>
            <Input
              type="number"
              step="0.01"
              {...register("latePaymentPenaltyRate")}
              disabled={readOnly}
            />
          </div>
          <div className="md:col-span-2">
            <Label>Texte pénalités de retard</Label>
            <textarea
              {...register("latePaymentPenaltyText")}
              disabled={readOnly}
              rows={2}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
            />
          </div>
        </div>
      </ComponentCard>

      <ComponentCard
        title={isCabinet ? "Identité du cabinet" : "Identité entreprise"}
        desc={
          isCabinet
            ? "Informations légales, ordinales et administratives du cabinet."
            : "Informations légales affichées sur vos documents."
        }
        className="!bg-transparent !shadow-none"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="md:col-span-2" data-form-field="tenantName">
            <Label>
              {isCabinet
                ? "Nom du cabinet (saisi à l'inscription)"
                : "Nom de l'entreprise (saisi à l'inscription)"}{" "}
              <span className="text-error-500">*</span>
            </Label>
            <Input
              placeholder={isCabinet ? "Ex: Cabinet Fiduciaire Excellence" : "Ex: Ma Société SARL"}
              {...register("tenantName")}
              disabled={readOnly}
              error={Boolean(errors.tenantName)}
              hint={errors.tenantName?.message}
            />
            <p className="mt-1 text-xs text-gray-500">
              Ce nom identifie votre organisation dans l&apos;espace de travail, les invitations et vos documents officiels.
            </p>
          </div>
          <div data-form-field="legalName">
            <Label>
              {isCabinet ? "Raison sociale du cabinet" : "Raison sociale"}
            </Label>
            <Input {...register("legalName")} disabled={readOnly} />
          </div>
          <div>
            <Label>{isCabinet ? "Nom usuel / Enseigne" : "Nom commercial"}</Label>
            <Input {...register("tradeName")} disabled={readOnly} />
          </div>
          {isCabinet && (
            <>
              <div data-form-field="numeroInscriptionOrdre">
                <Label>N° d'inscription à l'Ordre</Label>
                <Input
                  placeholder="ex: OECCA-BJ-2024-042"
                  {...register("numeroInscriptionOrdre")}
                  disabled={readOnly}
                />
              </div>
              <div data-form-field="paysCode">
                <Label>Pays de l'Ordre (Code pays ex: BJ, FR)</Label>
                <Input
                  placeholder="BJ"
                  {...register("paysCode")}
                  disabled={readOnly}
                />
              </div>
            </>
          )}
          <div data-form-field="siret">
            <Label>SIRET / Registre de commerce</Label>
            <Input
              placeholder="ex: RB/COT/20 B 12345"
              {...register("siret")}
              disabled={readOnly}
            />
          </div>
          <div data-form-field="vatNumber">
            <Label>N° IFU (Identifiant Fiscal Unique / TVA)</Label>
            <Input
              placeholder="ex: 3201912345678 (13 chiffres)"
              {...register("vatNumber")}
              disabled={readOnly}
            />
            <p className="mt-1 text-xs text-gray-500">
              Identifiant officiel à 13 chiffres requis pour la normalisation e-MECeF (DGI Bénin).
            </p>
          </div>
          <div>
            <Label>RCS / immatriculation</Label>
            <Input {...register("registrationNumber")} disabled={readOnly} />
          </div>
          <div>
            <Label>Capital social</Label>
            <Input {...register("shareCapital")} disabled={readOnly} />
          </div>
        </div>
      </ComponentCard>

      <ComponentCard
        title={
          isCabinet
            ? "Coordonnées officielles du cabinet"
            : "Coordonnées & mentions"
        }
        desc={
          isCabinet
            ? "Adresse du cabinet, contacts officiels et mentions légales."
            : "Adresse, contacts et conditions générales."
        }
        className="!bg-transparent !shadow-none"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="md:col-span-2" data-form-field="street">
            <Label>Adresse</Label>
            <Input {...register("street")} disabled={readOnly} />
          </div>
          <div>
            <Label>Ville</Label>
            <Input {...register("city")} disabled={readOnly} />
          </div>
          <div>
            <Label>Code postal</Label>
            <Input {...register("postalCode")} disabled={readOnly} />
          </div>
          <div>
            <Label>Pays</Label>
            <Input {...register("country")} disabled={readOnly} />
          </div>
          <div>
            <Label>Téléphone</Label>
            <Input {...register("companyPhone")} disabled={readOnly} />
          </div>
          <div data-form-field="companyEmail">
            <Label>Email</Label>
            <Input
              {...register("companyEmail")}
              disabled={readOnly}
              error={Boolean(errors.companyEmail)}
              hint={errors.companyEmail?.message}
            />
          </div>
          <div>
            <Label>Site web</Label>
            <Input {...register("companyWebsite")} disabled={readOnly} />
          </div>
          <div className="md:col-span-2">
            <Label>Modes de paiement acceptés</Label>
            <Input {...register("acceptedPaymentMethods")} disabled={readOnly} />
          </div>
          <div className="md:col-span-2">
            <Label>CGV (texte PDF)</Label>
            <textarea
              {...register("cgvText")}
              disabled={readOnly}
              rows={4}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800"
            />
          </div>
        </div>
      </ComponentCard>

      {!readOnly ? (
        <div className="sticky bottom-4 z-10 flex items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white/95 px-5 py-4 shadow-lg backdrop-blur dark:border-gray-700 dark:bg-gray-900/95">
          <p className="text-sm text-gray-500">
            {isDirty
              ? "Des modifications non enregistrées sont en cours."
              : "Toutes les modifications sont à jour."}
          </p>
          <Button disabled={isSubmitting}>
            {isSubmitting ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </div>
      ) : null}
    </form>
  );
}
