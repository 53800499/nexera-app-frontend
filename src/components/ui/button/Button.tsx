import React, { ReactNode } from "react";
import { Spinner } from "@/shared/components/feedback/Spinner";

export type ButtonVariant =
  | "primary"
  | "outline"
  | "neutral"
  | "brand"
  | "success"
  | "warning"
  | "danger";

export type ButtonSize = "xs" | "sm" | "md";

interface ButtonProps {
  children: ReactNode; // Button text or content
  size?: ButtonSize; // Button size (xs for table row actions, sm/md for page/modal actions)
  variant?: ButtonVariant; // Semantic button variant
  type?: "button" | "submit" | "reset"; // Button HTML type
  startIcon?: ReactNode; // Icon before the text
  endIcon?: ReactNode; // Icon after the text
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void; // Click handler
  disabled?: boolean; // Disabled state
  loading?: boolean; // Loading spinner state
  title?: string; // Hover guidance tooltip
  ariaLabel?: string; // Accessible label
  className?: string; // Additional classes
}

const Button: React.FC<ButtonProps> = ({
  children,
  size = "md",
  variant = "primary",
  type,
  startIcon,
  endIcon,
  onClick,
  className = "",
  disabled = false,
  loading = false,
  title,
  ariaLabel,
}) => {
  // Size Classes
  const sizeClasses: Record<ButtonSize, string> = {
    xs: "px-2.5 py-1.5 text-xs gap-1.5",
    sm: "px-4 py-2.5 text-sm gap-2",
    md: "px-5 py-3 text-sm gap-2",
  };

  // Semantic Variant Classes (uniform across all tables, headers & modals)
  const variantClasses: Record<ButtonVariant, string> = {
    primary:
      "bg-brand-500 text-white shadow-theme-xs hover:bg-brand-600 disabled:bg-brand-300",
    outline:
      "bg-white text-gray-700 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-200 dark:ring-gray-700 dark:hover:bg-white/[0.05]",
    neutral:
      "border border-gray-200 bg-white text-gray-700 shadow-theme-xs hover:bg-gray-50 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700",
    brand:
      "border border-brand-200 bg-brand-50/70 text-brand-700 shadow-theme-xs hover:bg-brand-100 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20",
    success:
      "border border-emerald-200 bg-emerald-50/70 text-emerald-700 shadow-theme-xs hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20",
    warning:
      "border border-amber-200 bg-amber-50/70 text-amber-800 shadow-theme-xs hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20",
    danger:
      "border border-rose-200 bg-rose-50/70 text-rose-700 shadow-theme-xs hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20",
  };

  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      title={title}
      aria-label={ariaLabel}
      className={`inline-flex items-center justify-center font-medium rounded-lg transition whitespace-nowrap focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 ${
        sizeClasses[size]
      } ${variantClasses[variant]} ${
        isDisabled ? "cursor-not-allowed opacity-50" : ""
      } ${className}`}
      onClick={onClick}
      disabled={isDisabled}
    >
      {loading ? (
        <span className="flex items-center gap-1.5">
          <Spinner size="xs" variant="current" />
          {children}
        </span>
      ) : (
        <>
          {startIcon && <span className="flex items-center shrink-0">{startIcon}</span>}
          {children}
          {endIcon && <span className="flex items-center shrink-0">{endIcon}</span>}
        </>
      )}
    </button>
  );
};

export default Button;
