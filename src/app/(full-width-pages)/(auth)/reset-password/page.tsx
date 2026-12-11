import ResetPasswordForm from "@/modules/auth/components/ResetPasswordForm";
import { Metadata } from "next";
import { Suspense } from "react";
import { LoadingBlock } from "@/shared/components/feedback";

export const metadata: Metadata = {
  title: "Réinitialiser le mot de passe | NEXERA ERP",
  description: "Définissez un nouveau mot de passe pour votre compte NEXERA",
};

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={<LoadingBlock fullScreen label="Chargement..." />}
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
