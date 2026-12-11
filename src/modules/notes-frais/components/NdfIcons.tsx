/**
 * Icônes du module Notes de Frais — basées sur lucide-react.
 * Les noms d'export historiques sont conservés pour compatibilité.
 */
import React from "react";
import type { LucideIcon, LucideProps } from "lucide-react";
import {
  Receipt,
  Car,
  Bike,
  Hotel,
  Utensils,
  Sparkles,
  Zap,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  XCircle,
  X,
  Paperclip,
  MapPin,
  Search,
  BarChart3,
  CreditCard,
  Banknote,
  Inbox,
  Check,
} from "lucide-react";

type IconProps = Omit<LucideProps, "ref"> & { className?: string; size?: number };

function make(Icon: LucideIcon, name: string): React.FC<IconProps> {
  const C: React.FC<IconProps> = ({ className = "size-4", size, ...props }) => (
    <Icon
      className={className}
      strokeWidth={2}
      aria-hidden="true"
      {...(size !== undefined ? { size } : {})}
      {...props}
    />
  );
  C.displayName = name;
  return C;
}

export const IconReceipt = make(Receipt, "IconReceipt");
export const IconCar = make(Car, "IconCar");
export const IconBike = make(Bike, "IconBike");
export const IconHotel = make(Hotel, "IconHotel");
export const IconUtensils = make(Utensils, "IconUtensils");
export const IconSparkles = make(Sparkles, "IconSparkles");
export const IconBolt = make(Zap, "IconBolt");
export const IconCheckCircle = make(CheckCircle2, "IconCheckCircle");
export const IconAlertTriangle = make(AlertTriangle, "IconAlertTriangle");
export const IconShieldAlert = make(ShieldAlert, "IconShieldAlert");
export const IconXCircle = make(XCircle, "IconXCircle");
export const IconClose = make(X, "IconClose");
export const IconPaperclip = make(Paperclip, "IconPaperclip");
export const IconPin = make(MapPin, "IconPin");
export const IconSearch = make(Search, "IconSearch");
export const IconChartBar = make(BarChart3, "IconChartBar");
export const IconCreditCard = make(CreditCard, "IconCreditCard");
export const IconCash = make(Banknote, "IconCash");
export const IconInboxCheck = make(Inbox, "IconInboxCheck");
export const IconCheck = make(Check, "IconCheck");
