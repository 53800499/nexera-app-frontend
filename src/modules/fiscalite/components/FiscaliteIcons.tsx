/**
 * Icônes du module Fiscalité — basées sur lucide-react.
 * Les noms d'export historiques sont conservés pour compatibilité.
 */
import React from "react";
import type { LucideIcon, LucideProps } from "lucide-react";
import {
  ReceiptText,
  CalendarDays,
  BadgePercent,
  Calculator,
  HandCoins,
  Landmark,
  FileSpreadsheet,
  FileSearch,
  Scale,
  ScrollText,
  RefreshCw,
  Printer,
  CreditCard,
  Signature,
  Rocket,
  Sparkles,
  MapPin,
  Building2,
} from "lucide-react";

type IconProps = Omit<LucideProps, "ref"> & { className?: string };

function make(Icon: LucideIcon, name: string): React.FC<IconProps> {
  const C: React.FC<IconProps> = ({ className = "h-5 w-5", ...props }) => (
    <Icon className={className} strokeWidth={1.75} aria-hidden="true" {...props} />
  );
  C.displayName = name;
  return C;
}

export const TaxBadgeIcon = make(ReceiptText, "TaxBadgeIcon");
export const CalendarIcon = make(CalendarDays, "CalendarIcon");
export const PercentBadgeIcon = make(BadgePercent, "PercentBadgeIcon");
export const CalculatorIcon = make(Calculator, "CalculatorIcon");
export const WithholdingTaxIcon = make(HandCoins, "WithholdingTaxIcon");
export const LandmarkIcon = make(Landmark, "LandmarkIcon");
export const LiasseFiscaleIcon = make(FileSpreadsheet, "LiasseFiscaleIcon");
export const FileAuditIcon = make(FileSearch, "FileAuditIcon");
export const ScaleJusticeIcon = make(Scale, "ScaleJusticeIcon");
export const ScrollLegalIcon = make(ScrollText, "ScrollLegalIcon");
export const SyncIcon = make(RefreshCw, "SyncIcon");
export const PrinterIcon = make(Printer, "PrinterIcon");
export const CreditCardIcon = make(CreditCard, "CreditCardIcon");
export const SignatureIcon = make(Signature, "SignatureIcon");
export const RocketSendIcon = make(Rocket, "RocketSendIcon");
export const SparklesIcon = make(Sparkles, "SparklesIcon");
export const MapPinIcon = make(MapPin, "MapPinIcon");
export const BuildingIcon = make(Building2, "BuildingIcon");
