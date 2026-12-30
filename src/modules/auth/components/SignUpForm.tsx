"use client";

import Alert from "@/components/ui/alert/Alert";
import Checkbox from "@/components/form/input/Checkbox";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Radio from "@/components/form/input/Radio";
import Button from "@/components/ui/button/Button";
import { ChevronLeftIcon, EyeCloseIcon, EyeIcon } from "@/icons";
import { NexeraLogo } from "@/components/brand/NexeraLogo";
import { useSignupWorkspace } from "../context/SignupWorkspaceContext";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiValidationError } from "@/shared/core/ApiValidationError";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { env } from "@/shared/config/env";
import { AUTH_ROUTES } from "../constants/routes";
import { WORKSPACE_LABELS } from "../constants/roles";
import { useAuth } from "../hooks/useAuth";
import {
  signUpSchema,
  type SignUpFormValues,
} from "../schemas/signUp.schema";

export default function SignUpForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [inviteInfo, setInviteInfo] = useState<{ cabinetName?: string; companyName?: string; email?: string } | null>(null);
  const { register: registerUser, isLoading, error, clearError } = useAuth();

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    setError: setFieldError,
    formState: { errors },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      tenantType: "company",
      tenantName: "",
      acceptTerms: false,
    },
  });

  const tenantType = watch("tenantType");
  const isCabinet = tenantType === "cabinet";
  const signupWorkspace = useSignupWorkspace();

  useEffect(() => {
    signupWorkspace?.setWorkspace(isCabinet ? "cabinet" : "entreprise");
  }, [isCabinet, signupWorkspace]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const typeParam = (params.get("type") || params.get("espace") || "").toLowerCase();
    if (typeParam === "cabinet") {
      setValue("tenantType", "cabinet");
    } else if (typeParam === "company" || typeParam === "entreprise") {
      setValue("tenantType", "company");
    }

    const token = params.get("invite");
    if (!token) return;
    setInviteToken(token);
    fetch(`${env.apiBaseUrl}/public/cabinet-invitations/${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setInviteInfo(data);
        if (data.companyName) setValue("tenantName", data.companyName);
        if (data.email) setValue("email", data.email);
        setValue("tenantType", "company");
      })
      .catch(() => {});
  }, [setValue]);

  const onSubmit = handleSubmit(async (values) => {
    clearError();
    try {
      await registerUser({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
        tenantName: values.tenantName,
        tenantType: values.tenantType,
      });
    } catch (err) {
      if (err instanceof ApiValidationError) {
        Object.entries(err.fieldErrors).forEach(([field, msg]) => {
          if (
            field === "email" ||
            field === "password" ||
            field === "firstName" ||
            field === "lastName" ||
            field === "tenantName" ||
            field === "tenantType" ||
            field === "acceptTerms"
          ) {
            setFieldError(field as keyof SignUpFormValues, {
              type: "server",
              message: msg,
            });
          }
        });
      }
    }
  });


  return (
    <div className="flex flex-col flex-1 lg:w-1/2 w-full overflow-y-auto no-scrollbar">
      <div className="w-full max-w-md sm:pt-10 mx-auto mb-5">
        <Link
          href={AUTH_ROUTES.signIn}
          className="inline-flex items-center text-sm text-gray-500 transition-colors hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
        >
          <ChevronLeftIcon />
          Retour à la connexion
        </Link>
      </div>
      <div className="flex flex-col justify-center flex-1 w-full max-w-md mx-auto">
        <div className="mb-6 lg:hidden">
          <NexeraLogo
            workspace={isCabinet ? "cabinet" : "entreprise"}
            showContext
          />
        </div>
        <div>
          <div className="mb-5 sm:mb-8">
            <h1 className="mb-2 font-semibold text-gray-800 text-title-sm dark:text-white/90 sm:text-title-md">
              Créer un compte
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {isCabinet
                ? "Inscrivez votre cabinet comptable sur NEXERA"
                : "Inscrivez votre entreprise sur NEXERA ERP"}
            </p>
          </div>

          {inviteToken && (
            <div className="mb-5 rounded-xl border border-brand-200 bg-brand-50/70 p-4 text-xs text-brand-900 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-100 space-y-2.5">
              <p className="font-bold text-sm">
                Invitation du cabinet {inviteInfo?.cabinetName || "d'expertise comptable"}
              </p>
              <p>
                <strong>Nouvelle entreprise ?</strong> Complétez le formulaire ci-dessous : votre compte sera créé et automatiquement relié au cabinet.
              </p>
              <div className="rounded-lg border border-brand-200 bg-white/90 p-3 dark:border-brand-500/30 dark:bg-gray-900/70 space-y-2">
                <p className="font-semibold text-gray-800 dark:text-gray-100">
                  Votre entreprise possède déjà un compte Nexera ?
                </p>
                <p className="text-gray-600 dark:text-gray-300">
                  Ne créez pas de doublon : connectez-vous directement avec vos identifiants existants pour relier automatiquement votre entreprise à ce cabinet (ou saisissez le code d&apos;invitation du cabinet dans <em>Paramètres → Cabinet</em>).
                </p>
                <Link
                  href={`${AUTH_ROUTES.signIn}?invite=${encodeURIComponent(inviteToken)}`}
                  className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-600 transition"
                >
                  J&apos;ai déjà un compte - Se connecter &amp; relier le cabinet →
                </Link>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-5 space-y-2">
              <Alert variant="error" title="Erreur lors de l'inscription" message={error} />
              {/déjà.*(compte|adresse|utilisée)|compte.*existe/i.test(error) && (
                <div className="rounded-lg bg-brand-500/10 border border-brand-500/20 px-3.5 py-2 text-xs text-brand-700 dark:text-brand-300 flex items-center justify-between">
                  <span>Vous possédez déjà un compte avec cette adresse ?</span>
                  <Link
                    href={AUTH_ROUTES.signIn}
                    className="font-bold underline hover:text-brand-800 dark:hover:text-brand-200 shrink-0 ml-2"
                  >
                    Se connecter &rarr;
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={onSubmit}>
            <div className="space-y-5">
              <div>
                <Label>
                  Type d&apos;organisation <span className="text-error-500">*</span>
                </Label>
                <Controller
                  name="tenantType"
                  control={control}
                  render={({ field }) => (
                    <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:gap-6">
                      <Radio
                        id="tenant-company"
                        name="tenantType"
                        value="company"
                        checked={field.value === "company"}
                        onChange={field.onChange}
                        label={WORKSPACE_LABELS.entreprise}
                      />
                      <Radio
                        id="tenant-cabinet"
                        name="tenantType"
                        value="cabinet"
                        checked={field.value === "cabinet"}
                        onChange={field.onChange}
                        label={WORKSPACE_LABELS.cabinet}
                      />
                    </div>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <Label>
                    Prénom <span className="text-error-500">*</span>
                  </Label>
                  <Input
                    type="text"
                    placeholder="Prénom"
                    {...register("firstName")}
                    error={Boolean(errors.firstName)}
                    hint={errors.firstName?.message}
                  />
                </div>
                <div>
                  <Label>
                    Nom <span className="text-error-500">*</span>
                  </Label>
                  <Input
                    type="text"
                    placeholder="Nom"
                    {...register("lastName")}
                    error={Boolean(errors.lastName)}
                    hint={errors.lastName?.message}
                  />
                </div>
              </div>

              <div>
                <Label>
                  {isCabinet ? "Nom du cabinet" : "Nom de l'entreprise"}{" "}
                  <span className="text-error-500">*</span>
                </Label>
                <Input
                  type="text"
                  placeholder={isCabinet ? "Cabinet Dupont & Associés" : "Raison sociale"}
                  {...register("tenantName")}
                  error={Boolean(errors.tenantName)}
                  hint={errors.tenantName?.message}
                />
              </div>

              <div>
                <Label>
                  E-mail <span className="text-error-500">*</span>
                </Label>
                <Input
                  type="email"
                  placeholder={isCabinet ? "vous@cabinet.com" : "vous@entreprise.com"}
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
                    placeholder="Minimum 8 caractères"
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

              <Controller
                name="acceptTerms"
                control={control}
                render={({ field }) => (
                  <div className="flex items-start gap-3">
                    <Checkbox
                      className="w-5 h-5 mt-0.5"
                      checked={field.value}
                      onChange={field.onChange}
                    />
                    <p className="font-normal text-gray-500 dark:text-gray-400 text-sm">
                      J&apos;accepte les conditions générales et la politique
                      de confidentialité de NEXERA.
                    </p>
                  </div>
                )}
              />
              {errors.acceptTerms && (
                <p className="text-xs text-error-500">
                  {errors.acceptTerms.message}
                </p>
              )}

              <div>
                <Button
                  type="submit"
                  className="w-full"
                  size="sm"
                  disabled={isLoading}
                  loading={isLoading}
                >
                  {isLoading ? "Création du compte..." : "Créer mon compte"}
                </Button>
              </div>
            </div>
          </form>

          <div className="mt-5">
            <p className="text-sm font-normal text-center text-gray-700 dark:text-gray-400 sm:text-start">
              Déjà un compte ?{" "}
              <Link
                href={AUTH_ROUTES.signIn}
                className="text-brand-500 hover:text-brand-600 dark:text-brand-400"
              >
                Se connecter
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
