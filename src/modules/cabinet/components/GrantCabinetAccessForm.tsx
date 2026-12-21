"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { AppError } from "@/shared/core/AppError";
import { useActionFeedback } from "@/shared/components/feedback";
import { cabinetApi } from "../services/cabinetApi.service";
import { useCabinetAccessGrant } from "../hooks/useCabinetAccessGrant";
import { CabinetPermissionPicker } from "./CabinetPermissionPicker";
import {
  grantCabinetAccessSchema,
  type GrantCabinetAccessFormValues,
} from "../schemas/grantCabinetAccess.schema";
import {
  DEFAULT_CABINET_SCOPE_PERMISSIONS,
  type CabinetScopePermissionCode,
} from "../constants/cabinetPermissionLabels";

type Props = {
  canManage: boolean;
};

export function GrantCabinetAccessForm({ canManage }: Props) {
  const { showResult } = useActionFeedback();
  const { grantMutation } = useCabinetAccessGrant();
  const [permissions, setPermissions] = useState<CabinetScopePermissionCode[]>([]);
  const [lookupInfo, setLookupInfo] = useState<{
    cabinetName?: string;
    alreadyAuthorized: boolean;
  } | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<Pick<GrantCabinetAccessFormValues, "inviteCode">>({
    resolver: zodResolver(grantCabinetAccessSchema.pick({ inviteCode: true })),
    defaultValues: { inviteCode: "" },
  });

  const watchedCode = watch("inviteCode");

  useEffect(() => {
    const code = (watchedCode || "").trim();
    if (code.length < 8) {
      setLookupInfo(null);
      setPermissions([]);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await cabinetApi.lookupCabinetByInviteCode(code);
        if (cancelled) return;
        if (res.found) {
          setLookupInfo({
            cabinetName: res.cabinetName,
            alreadyAuthorized: res.alreadyAuthorized,
          });
          if (res.alreadyAuthorized && res.permissions.length > 0) {
            setPermissions(res.permissions as CabinetScopePermissionCode[]);
          } else {
            setPermissions([]);
          }
        } else {
          setLookupInfo(null);
          setPermissions([]);
        }
      } catch {
        if (!cancelled) {
          setLookupInfo(null);
          setPermissions([]);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [watchedCode]);

  const onSubmit = handleSubmit(async (values) => {
    if (permissions.length === 0) {
      await showResult({
        variant: "error",
        title: "Droits requis",
        message: "Sélectionnez au moins un droit à accorder au cabinet.",
      });
      return;
    }

    try {
      await grantMutation.mutateAsync({
        inviteCode: values.inviteCode.trim(),
        permissions,
      });
      await showResult({
        variant: "success",
        title: "Cabinet autorisé",
        message:
          "Les droits sélectionnés ont été enregistrés. Vous pouvez les consulter ou les modifier à tout moment dans la section « Cabinets autorisés » ci-dessous.",
      });
      reset();
    } catch (error) {
      const message =
        error instanceof AppError
          ? error.message
          : "Impossible d'autoriser ce cabinet.";
      await showResult({
        variant: "error",
        title: "Autorisation impossible",
        message,
      });
    }
  });

  if (!canManage) {
    return (
      <p className="text-sm text-gray-500">
        Vous n&apos;avez pas la permission de modifier les accès cabinet.
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <Label htmlFor="inviteCode">
          Code d&apos;invitation cabinet <span className="text-error-500">*</span>
        </Label>
        <Input
          id="inviteCode"
          placeholder="NEXR-A7K9-M3P2"
          autoComplete="off"
          spellCheck={false}
          {...register("inviteCode")}
          error={Boolean(errors.inviteCode)}
          hint={errors.inviteCode?.message}
        />
        <p className="mt-2 text-xs text-gray-500">
          Demandez ce code à votre expert-comptable (Paramètres → Code
          d&apos;invitation cabinet).
        </p>
        {lookupInfo && (
          <div
            className={`mt-2 rounded-lg border px-3 py-2 text-xs font-medium ${
              lookupInfo.alreadyAuthorized
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                : "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/30 dark:text-blue-300"
            }`}
          >
            {lookupInfo.alreadyAuthorized
              ? `✓ Cabinet « ${lookupInfo.cabinetName} » déjà autorisé : ses permissions actives ont été pré-cochées ci-dessous.`
              : `✓ Cabinet identifié : « ${lookupInfo.cabinetName} ». Sélectionnez les droits à lui accorder.`}
          </div>
        )}
      </div>

      <CabinetPermissionPicker
        value={permissions}
        onChange={setPermissions}
        disabled={grantMutation.isPending}
      />

      <Button size="sm" disabled={grantMutation.isPending}>
        {grantMutation.isPending ? "Autorisation..." : "Autoriser le cabinet"}
      </Button>
    </form>
  );
}
