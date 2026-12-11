"use client";

import Alert from "@/components/ui/alert/Alert";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { ChevronLeftIcon } from "@/icons";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AUTH_ROUTES } from "../constants/routes";
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "../schemas/forgotPassword.schema";
import { passwordApi } from "../services/passwordApi.service";
import { AppError } from "@/shared/core/AppError";
import { ApiValidationError } from "@/shared/core/ApiValidationError";

export default function ForgotPasswordForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onBlur",
    defaultValues: { email: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    setIsSubmitting(true);

    try {
      const normalized = values.email.toLowerCase().trim();
      const response = await passwordApi.forgotPassword(normalized);
      const targetEmail = response.recipientEmail || normalized;
      setRecipientEmail(targetEmail);
      setSuccessMessage(
        response.message ||
          `Un lien de réinitialisation a été envoyé avec succès à l'adresse ${targetEmail}.`,
      );
      setIsSuccess(true);
    } catch (err) {
      if (err instanceof ApiValidationError) {
        Object.entries(err.fieldErrors).forEach(([field, msg]) => {
          if (field === "email") {
            setFieldError("email", { type: "server", message: msg });
          }
        });
      }
      const message =
        err instanceof AppError
          ? err.message
          : "Impossible d'envoyer l'e-mail de réinitialisation. Vérifiez que l'adresse e-mail est valide et réessayez.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  });

  return (
    <div className="flex w-full flex-1 flex-col lg:w-1/2">
      <div className="mx-auto mb-5 w-full max-w-md sm:pt-10">
        <Link
          href={AUTH_ROUTES.signIn}
          className="inline-flex items-center text-sm text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
        >
          <ChevronLeftIcon />
          Retour à la connexion
        </Link>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center">
        <div className="mb-5 sm:mb-8">
          <h1 className="mb-2 text-title-sm font-semibold text-gray-800 dark:text-white/90 sm:text-title-md">
            Mot de passe oublié
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Saisissez l&apos;adresse e-mail de votre compte pour recevoir un lien de réinitialisation.
          </p>
        </div>

        {isSuccess ? (
          <div className="space-y-4">
            <Alert
              variant="success"
              title={`E-mail envoyé à ${recipientEmail}`}
              message={
                successMessage ??
                `Un lien de réinitialisation vient d'être envoyé à ${recipientEmail}.`
              }
            />
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-200">
              <p className="font-semibold">
                Destinataire confirmé :{" "}
                <span className="underline">{recipientEmail}</span>
              </p>
              <p className="mt-1 text-emerald-700 dark:text-emerald-300">
                Si vous ne voyez pas l&apos;e-mail d&apos;ici 1 à 2 minutes, vérifiez votre dossier Courriers indésirables (Spams).
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsSuccess(false);
                setError(null);
              }}
              className="text-xs font-medium text-brand-500 hover:text-brand-600 dark:text-brand-400 underline"
            >
              Saisir une autre adresse e-mail ou renvoyer le lien
            </button>
          </div>
        ) : (
          <>
            {error && (
              <div className="mb-5 space-y-2">
                <Alert
                  variant="error"
                  title="Demande de réinitialisation"
                  message={error}
                />
                {/aucun compte|introuvable/i.test(error) && (
                  <div className="rounded-lg bg-brand-500/10 border border-brand-500/20 px-3.5 py-2 text-xs text-brand-700 dark:text-brand-300 flex items-center justify-between">
                    <span>Vous n&apos;avez pas encore de compte Nexera ?</span>
                    <Link
                      href={AUTH_ROUTES.signUp}
                      className="font-bold underline hover:text-brand-800 dark:hover:text-brand-200 shrink-0 ml-2"
                    >
                      Créer un compte &rarr;
                    </Link>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-6">
              <div>
                <Label>
                  E-mail <span className="text-error-500">*</span>
                </Label>
                <Input
                  type="email"
                  placeholder="vous@entreprise.com"
                  autoComplete="email"
                  {...register("email")}
                  error={Boolean(errors.email)}
                  hint={errors.email?.message}
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                size="sm"
                disabled={isSubmitting}
                loading={isSubmitting}
              >
                {isSubmitting ? "Vérification et envoi en cours..." : "Envoyer le lien"}
              </Button>
            </form>
          </>
        )}

        <p className="mt-5 text-center text-sm text-gray-700 dark:text-gray-400 sm:text-start">
          Vous vous souvenez de votre mot de passe ?{" "}
          <Link
            href={AUTH_ROUTES.signIn}
            className="text-brand-500 hover:text-brand-600 dark:text-brand-400"
          >
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}
