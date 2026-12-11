import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { ActionConfirmVariant, ActionResultVariant } from "./types";
import { Check, X, AlertTriangle, AlertOctagon } from "lucide-react";

type IconProps = {
  className?: string;
};

function BlobBackground({
  fillClass,
  children,
}: {
  fillClass: string;
  children: ReactNode;
}) {
  return (
    <div className="relative mb-7 flex items-center justify-center">
      <svg
        className={fillClass}
        width="90"
        height="90"
        viewBox="0 0 90 90"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
      >
        <path d="M34.364 6.85053C38.6205 -2.28351 51.3795 -2.28351 55.636 6.85053C58.0129 11.951 63.5594 14.6722 68.9556 13.3853C78.6192 11.0807 86.5743 21.2433 82.2185 30.3287C79.7862 35.402 81.1561 41.5165 85.5082 45.0122C93.3019 51.2725 90.4628 63.9451 80.7747 66.1403C75.3648 67.3661 71.5265 72.2695 71.5572 77.9156C71.6123 88.0265 60.1169 93.6664 52.3918 87.3184C48.0781 83.7737 41.9219 83.7737 37.6082 87.3184C29.8831 93.6664 18.3877 88.0266 18.4428 77.9156C18.4735 72.2695 14.6352 67.3661 9.22531 66.1403C-0.462787 63.9451 -3.30193 51.2725 4.49185 45.0122C8.84391 41.5165 10.2138 35.402 7.78151 30.3287C3.42572 21.2433 11.3808 11.0807 21.0444 13.3853C26.4406 14.6722 31.9871 11.951 34.364 6.85053Z" />
      </svg>
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        {children}
      </span>
    </div>
  );
}

export function SuccessResultIcon({ className }: IconProps) {
  return (
    <BlobBackground fillClass="fill-success-50 dark:fill-success-500/15">
      <Check
        className={cn("text-success-600 dark:text-success-500", className)}
        size={38}
        strokeWidth={3}
        aria-hidden="true"
      />
    </BlobBackground>
  );
}

export function ErrorResultIcon({ className }: IconProps) {
  return (
    <BlobBackground fillClass="fill-error-50 dark:fill-error-500/15">
      <X
        className={cn("text-error-600 dark:text-error-500", className)}
        size={36}
        strokeWidth={3}
        aria-hidden="true"
      />
    </BlobBackground>
  );
}

export function WarningConfirmIcon({ className }: IconProps) {
  return (
    <BlobBackground fillClass="fill-warning-50 dark:fill-warning-500/15">
      <AlertTriangle
        className={cn("text-warning-600 dark:text-warning-500", className)}
        size={36}
        strokeWidth={2.5}
        aria-hidden="true"
      />
    </BlobBackground>
  );
}

export function DangerConfirmIcon({ className }: IconProps) {
  return (
    <BlobBackground fillClass="fill-error-50 dark:fill-error-500/15">
      <AlertOctagon
        className={cn("text-error-600 dark:text-error-500", className)}
        size={36}
        strokeWidth={2.5}
        aria-hidden="true"
      />
    </BlobBackground>
  );
}

export function BrandResultIcon({ className }: IconProps) {
  return (
    <BlobBackground fillClass="fill-brand-50 dark:fill-brand-500/15">
      <Check
        className={cn("text-brand-500 dark:text-brand-400", className)}
        size={38}
        strokeWidth={3}
        aria-hidden="true"
      />
    </BlobBackground>
  );
}

export function ConfirmIcon({ variant }: { variant: ActionConfirmVariant }) {
  if (variant === "danger") return <DangerConfirmIcon />;
  if (variant === "warning") return <WarningConfirmIcon />;
  return <WarningConfirmIcon />;
}

export function ResultIcon({ variant }: { variant: ActionResultVariant }) {
  if (variant === "error") return <ErrorResultIcon />;
  if (variant === "brand") return <BrandResultIcon />;
  return <SuccessResultIcon />;
}
