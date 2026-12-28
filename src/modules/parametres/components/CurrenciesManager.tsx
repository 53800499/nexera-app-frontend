"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { useActionFeedback } from "@/shared/components/feedback";
import { useSettingsFormFeedback } from "../hooks/useSettingsFormFeedback";
import {
  currencySchema,
  type CurrencyFormValues,
} from "../schemas/settingsForm.schema";
import type { TenantCurrency } from "../types/settings.types";

type Props = {
  currencies: TenantCurrency[];
  canManage: boolean;
  isSubmitting: boolean;
  onCreate: (values: CurrencyFormValues) => Promise<unknown>;
  onUpdate: (id: string, values: CurrencyFormValues) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
  onSetPrimary?: (code: string) => Promise<unknown>;
};

const emptyValues: CurrencyFormValues = {
  code: "",
  name: "",
  symbol: "",
  manualRate: "",
  isActive: true,
};

export function CurrenciesManager({
  currencies,
  canManage,
  isSubmitting,
  onCreate,
  onUpdate,
  onDelete,
  onSetPrimary,
}: Props) {
  const { runAction } = useActionFeedback();
  const [editingId, setEditingId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CurrencyFormValues>({
    resolver: zodResolver(currencySchema),
    defaultValues: emptyValues,
  });

  const { formError, clearFormError, handleApiError, handleInvalidSubmit } =
    useSettingsFormFeedback(setError, {
      formErrorId: "currency-form-error",
      apiErrorTitle: "Action impossible",
    });

  const startEdit = (currency: TenantCurrency) => {
    setEditingId(currency.id);
    clearFormError();
    reset({
      code: currency.code,
      name: currency.name,
      symbol: currency.symbol ?? "",
      manualRate:
        currency.manualRate != null ? String(currency.manualRate) : "",
      isActive: currency.isActive,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    clearFormError();
    reset(emptyValues);
  };

  const handleSetPrimary = (currency: TenantCurrency) => {
    if (!onSetPrimary) return;
    void runAction({
      confirm: {
        title: `Définir ${currency.code} comme devise principale ?`,
        message: `Tous les écrans, tableaux de bord, factures et états comptables utiliseront désormais ${currency.name} (${currency.symbol || currency.code}) par défaut.`,
        confirmLabel: "Définir comme principale",
      },
      loadingMessage: "Mise à jour de la devise principale...",
      success: {
        title: "Devise principale mise à jour",
        message: `${currency.code} (${currency.name}) est désormais votre devise principale.`,
      },
      error: {
        title: "Changement impossible",
        message: "Impossible de modifier la devise principale pour le moment.",
      },
      action: () => onSetPrimary(currency.code),
    });
  };

  const handleDelete = (currency: TenantCurrency) => {
    void runAction({
      confirm: {
        title: "Supprimer cette devise ?",
        message: `La devise ${currency.code} (${currency.name}) sera retirée de votre catalogue.`,
        confirmLabel: "Supprimer",
        variant: "danger",
      },
      loadingMessage: "Suppression de la devise...",
      success: {
        title: "Devise supprimée",
        message: currency.code,
      },
      error: {
        title: "Suppression impossible",
        message:
          "La devise principale ou une devise encore utilisée ne peut pas être supprimée.",
      },
      action: () => onDelete(currency.id),
    });
  };

  const submit = handleSubmit(async (values) => {
    clearFormError();
    try {
      let result: unknown;
      if (editingId) {
        result = await runAction({
          confirm: {
            title: "Mettre à jour cette devise ?",
            message: `Les informations de ${values.code.toUpperCase()} seront mises à jour.`,
            confirmLabel: "Mettre à jour",
          },
          loadingMessage: "Mise à jour de la devise...",
          success: {
            title: "Devise mise à jour",
            message: values.code.toUpperCase(),
          },
          error: {
            title: "Mise à jour impossible",
            message: "Vérifiez le nom, le symbole et le taux manuel.",
          },
          showResultOnError: false,
          rethrowOnError: true,
          action: () => onUpdate(editingId, values),
        });
      } else {
        result = await runAction({
          confirm: {
            title: "Ajouter cette devise ?",
            message: `La devise ${values.code.toUpperCase()} (${values.name}) sera ajoutée.`,
            confirmLabel: "Créer",
          },
          loadingMessage: "Création de la devise...",
          success: {
            title: "Devise créée",
            message: values.code.toUpperCase(),
          },
          error: {
            title: "Création impossible",
            message:
              "Vérifiez le code ISO (3 lettres), le nom et le taux manuel.",
          },
          showResultOnError: false,
          rethrowOnError: true,
          action: () => onCreate(values),
        });
      }
      if (result !== undefined) {
        cancelEdit();
      }
    } catch (error) {
      await handleApiError(error);
    }
  }, handleInvalidSubmit);

  return (
    <div className="space-y-6">
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left dark:bg-gray-900">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Nom</th>
              <th className="px-4 py-3">Symbole</th>
              <th className="px-4 py-3">Taux manuel</th>
              <th className="px-4 py-3">Principale</th>
              <th className="px-4 py-3">Active</th>
              {canManage ? <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th> : null}
            </tr>
          </thead>
          <tbody>
            {currencies.map((currency) => (
              <tr
                key={currency.id}
                className="border-t border-gray-100 dark:border-gray-800"
              >
                <td className="px-4 py-3 font-medium">{currency.code}</td>
                <td className="px-4 py-3">{currency.name}</td>
                <td className="px-4 py-3">{currency.symbol ?? "-"}</td>
                <td className="px-4 py-3">{currency.manualRate ?? "-"}</td>
                <td className="px-4 py-3">
                  {currency.isPrimary ? (
                    <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                      Principale
                    </span>
                  ) : (
                    <span className="text-gray-400">-</span>
                  )}
                </td>
                <td className="px-4 py-3">{currency.isActive ? "Oui" : "Non"}</td>
                {canManage ? (
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <div className="inline-flex gap-1.5 justify-end items-center">
                      {!currency.isPrimary && currency.isActive && onSetPrimary ? (
                        <button
                          type="button"
                          disabled={isSubmitting}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20 transition shadow-theme-xs whitespace-nowrap"
                          onClick={() => handleSetPrimary(currency)}
                        >
                          Définir principale
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50/70 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100 disabled:opacity-50 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20 transition shadow-theme-xs whitespace-nowrap"
                        onClick={() => startEdit(currency)}
                      >
                        Modifier
                      </button>
                      {!currency.isPrimary ? (
                        <button
                          type="button"
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 transition shadow-theme-xs whitespace-nowrap"
                          onClick={() => handleDelete(currency)}
                        >
                          Supprimer
                        </button>
                      ) : null}
                    </div>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canManage ? (
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-4 font-medium">
            {editingId ? "Modifier la devise" : "Nouvelle devise"}
          </h2>
          {formError ? (
            <p
              id="currency-form-error"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300"
            >
              {formError}
            </p>
          ) : null}
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div data-form-field="code">
                <Label>Code ISO</Label>
                <Input
                  {...register("code")}
                  disabled={Boolean(editingId)}
                  error={Boolean(errors.code)}
                  hint={errors.code?.message}
                />
              </div>
              <div data-form-field="name">
                <Label>Nom</Label>
                <Input
                  {...register("name")}
                  error={Boolean(errors.name)}
                  hint={errors.name?.message}
                />
              </div>
              <div data-form-field="symbol">
                <Label>Symbole</Label>
                <Input {...register("symbol")} />
              </div>
              <div data-form-field="manualRate">
                <Label>Taux manuel</Label>
                <Input type="number" step="0.0001" {...register("manualRate")} />
              </div>
            </div>
            {editingId ? (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" {...register("isActive")} />
                Active
              </label>
            ) : null}
            <div className="flex gap-2">
              <Button disabled={isSubmitting}>
                {editingId ? "Mettre à jour" : "Créer"}
              </Button>
              {editingId ? (
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm dark:border-gray-700 font-medium transition shadow-theme-xs text-gray-700 dark:text-gray-300"
                  onClick={cancelEdit}
                >
                  Annuler
                </button>
              ) : null}
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
