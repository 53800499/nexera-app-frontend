"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import { formatComptaErrorMessage } from "@/modules/comptabilite/utils/comptaErrorGuide";
import { ResultIcon } from "./ActionFeedbackIcons";
import { useActionFeedbackStore } from "./actionFeedbackStore";
import type { ActionResultVariant } from "./types";

const resultButtonStyles: Record<ActionResultVariant, string> = {
  brand: "bg-brand-500 hover:bg-brand-600 text-white",
  success: "bg-success-500 hover:bg-success-600 text-white",
  error: "bg-error-500 hover:bg-error-600 text-white",
};

export function ActionResultDialog() {
  const pathname = usePathname();
  const resultDialog = useActionFeedbackStore((state) => state.resultDialog);
  const closeResult = useActionFeedbackStore((state) => state.closeResult);

  useEffect(() => {
    if (!resultDialog?.isOpen || !resultDialog.autoCloseMs) return;

    const timer = setTimeout(() => {
      closeResult();
    }, resultDialog.autoCloseMs);

    return () => clearTimeout(timer);
  }, [resultDialog?.isOpen, resultDialog?.autoCloseMs, closeResult]);

  if (!resultDialog?.isOpen) return null;

  const variant = resultDialog.variant;
  const displayedMessage =
    resultDialog.message && variant === "error" && pathname?.startsWith("/comptabilite")
      ? formatComptaErrorMessage(resultDialog.message)
      : resultDialog.message;

  return (
    <Modal
      isOpen
      onClose={closeResult}
      showCloseButton={false}
      className="max-w-[560px] p-6 lg:p-10"
    >
      <div className="text-center">
        <ResultIcon variant={variant} />
        <h4
          className={cn(
            "mb-2 text-2xl font-semibold sm:text-title-sm",
            variant === "error"
              ? "text-error-700 dark:text-error-300"
              : "text-gray-800 dark:text-white/90",
          )}
        >
          {resultDialog.title}
        </h4>
        {displayedMessage ? (
          <p className="whitespace-pre-line text-sm leading-6 text-gray-500 dark:text-gray-400">
            {displayedMessage}
          </p>
        ) : null}

        <div className="mt-8 flex items-center justify-center">
          <button
            type="button"
            onClick={closeResult}
            className={cn(
              "w-full rounded-lg px-5 py-3 text-sm font-medium shadow-theme-xs sm:w-auto",
              resultButtonStyles[variant],
            )}
          >
            {resultDialog.closeLabel ?? "Fermer"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
