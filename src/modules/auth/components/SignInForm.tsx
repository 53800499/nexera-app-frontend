"use client";

import Alert from "@/components/ui/alert/Alert";
import Checkbox from "@/components/form/input/Checkbox";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { ChevronLeftIcon, EyeCloseIcon, EyeIcon } from "@/icons";
import { NexeraLogo } from "@/components/brand/NexeraLogo";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiValidationError } from "@/shared/core/ApiValidationError";
import { Controller, useForm } from "react-hook-form";
import { env } from "@/shared/config/env";
import { AUTH_ROUTES } from "../constants/routes";
import { useAuth } from "../hooks/useAuth";
import {
  signInSchema,
  type SignInFormValues,
} from "../schemas/signIn.schema";

export default function SignInForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [sessionReplacedNotice, setSessionReplacedNotice] = useState(false);
  const [inviteInfo, setInviteInfo] = useState<{ cabinetName?: string; companyName?: string; email?: string } | null>(null);
  const { login, isLoading, error, clearError } = useAuth();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("reason") === "session_replaced") {
      setSessionReplacedNotice(true);
    }
    const token = params.get("invite");
    if (!token) return;
    fetch(`${env.apiBaseUrl}/public/cabinet-invitations/${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setInviteInfo(data);
      })
      .catch(() => {});
  }, []);
  const {
    register,
    control,
    handleSubmit,
    setError: setFieldError,
    formState: { errors },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    clearError();
    try {
      await login(values);
    } catch (err: any) {
      if (err instanceof ApiValidationError) {
        Object.entries(err.fieldErrors).forEach(([field, msg]) => {
          if (field === "email" || field === "password") {
            setFieldError(field, { type: "server", message: msg });
          }
        });
      } else if (err?.statusCode === 401) {
        setFieldError("password", {
          type: "server",
          message: "Vérifiez votre adresse email et votre mot de passe",
        });
      }
    }
  });


  return (
    <div className="flex flex-col flex-1 lg:w-1/2 w-full">
      <div className="mb-6 px-4 pt-6 lg:hidden">
        <NexeraLogo workspace="neutral" showContext />
      </div>
      <div className="w-full max-w-md sm:pt-10 mx-auto mb-5">
        <Link
          href={AUTH_ROUTES.dashboard}
          className="inline-flex items-center text-sm text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
        >
          <ChevronLeftIcon />
          Retour au tableau de bord
        </Link>
      </div>
      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
              Connexion
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Portail unique NEXERA - redirection automatique vers votre espace (Entreprise, Cabinet ou Administration)
            </p>
          </div>

          {sessionReplacedNotice && (
            <div className="mb-5">
              <Alert
                variant="warning"
                title="Session fermée par sécurité"
                message="Votre compte vient d'être ouvert sur un autre appareil. Par sécurité, un seul appareil peut rester connecté à la fois. Reconnectez-vous ici pour reprendre la main."
              />
            </div>
          )}

          {inviteInfo && (
            <div className="mb-5 rounded-xl border border-brand-200 bg-brand-50/70 p-4 text-xs text-brand-900 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-100 space-y-1">
              <p className="font-bold">
                Invitation du cabinet {inviteInfo.cabinetName || "d'expertise comptable"}
              </p>
              <p>
                Connectez-vous avec votre compte entreprise existant : la liaison avec votre cabinet sera établie automatiquement dès la connexion, puis vous pourrez ajuster ses permissions dans <strong>Paramètres → Cabinet</strong>.
              </p>
            </div>
          )}

          {error && (
            <div className="mb-5 space-y-2">
              <Alert variant="error" title="Erreur de connexion" message={error} />
              {/mot de passe|identifiants/i.test(error) && (
                <div className="rounded-lg bg-brand-500/10 border border-brand-500/20 px-3.5 py-2 text-xs text-brand-700 dark:text-brand-300 flex items-center justify-between">
                  <span>Vous ne vous souvenez plus de votre mot de passe ?</span>
                  <Link
                    href={AUTH_ROUTES.forgotPassword}
                    className="font-bold underline hover:text-brand-800 dark:hover:text-brand-200 shrink-0 ml-2"
                  >
                    Réinitialiser &rarr;
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={onSubmit}>
            <div className="space-y-6">
              <div>
                <Label>
                  E-mail <span className="text-error-500">*</span>
                </Label>
                <Input
                  type="email"
                  placeholder="vous@entreprise.com"
                  {...register("email")}
                  error={Boolean(errors.email)}
                  hint={errors.email?.message}
                />
              </div>

              <div>
                <Label>
                  Mot de passe <span className="text-error-500">*</span>
                </Label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    placeholder="Votre mot de passe"
                    {...register("password")}
                    error={Boolean(errors.password)}
                    hint={errors.password?.message}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2"
                  >
                    {showPassword ? (
                      <EyeIcon className="fill-gray-500 dark:fill-gray-400" />
                    ) : (
                      <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <Controller
                  name="rememberMe"
                  control={control}
                  render={({ field }) => (
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={field.value ?? false}
                        onChange={field.onChange}
                      />
                      <span className="block font-normal text-gray-700 text-theme-sm dark:text-gray-400">
                        Rester connecté
                      </span>
                    </div>
                  )}
                />
                <Link
                  href={AUTH_ROUTES.forgotPassword}
                  className="text-sm text-brand-500 hover:text-brand-600 dark:text-brand-400"
                >
                  Mot de passe oublié ?
                </Link>
              </div>

              <div>
                <Button
                  type="submit"
                  className="w-full"
                  size="sm"
                  disabled={isLoading}
                  loading={isLoading}
                >
                  {isLoading ? "Connexion..." : "Se connecter"}
                </Button>
              </div>
            </div>
          </form>

          <div className="mt-5 space-y-3">
            <p className="text-sm font-normal text-center text-gray-700 dark:text-gray-400 sm:text-start">
              Pas encore de compte ?{" "}
              <Link
                href={AUTH_ROUTES.signUp}
                className="text-brand-500 hover:text-brand-600 dark:text-brand-400 font-medium"
              >
                Créer un compte
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
